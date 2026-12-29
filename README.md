# Claims classifier

Claims intake and classification (Phase 1: classify and suggest actions, nothing is executed). Sign-in with JWT, role-based access and a Tailwind + Angular Material UI.

The UI and the backend text shown to users are in Spanish (es locale); code, API contract (enum codes, error bodies), logs and this documentation stay in English. Role, status, tier and priority labels are mapped in one place, `claims-frontend/src/app/core/labels.es.ts`. There is no locale switching yet (see BACKLOG B25).

## Screenshots

Spanish UI, dark theme (a light theme is available from the user menu: [dashboard in light theme](docs/screenshots/06-dashboard-light.png)). Screenshots were taken against the real stack (PostgreSQL, MCP server, orchestrator, Angular dev server) with four sample claims.

| | |
| --- | --- |
| ![Sign in page in Spanish ("Inicia sesión en tu cuenta") with the seeded test users and their role labels](docs/screenshots/01-login.png) **Sign in** ("Iniciar sesión") | ![Claims dashboard ("Reclamos") with priority counters, status summary and the claims table; sidebar user "Usuario Analista", role "Analista"](docs/screenshots/02-dashboard.png) **Dashboard** (analyst) |
| ![New claim form ("Nuevo reclamo") with customer ID, tier, claim text and metadata](docs/screenshots/03-new-claim.png) **New claim** (ADMIN / ANALYST) | ![Claim detail ("Detalle del reclamo") with classification, Spanish justification and applied rules, active incidents and suggested actions](docs/screenshots/04-claim-detail.png) **Claim detail** with suggested actions |
| ![Dashboard as viewer ("Usuario Visor", role "Visor"): no "Nuevo reclamo" button and no menu entry](docs/screenshots/05-viewer-dashboard.png) **Viewer**: read-only, no New claim | ![Access denied page for a viewer opening /claims/new ("No tienes acceso a esta página")](docs/screenshots/07-viewer-forbidden.png) **Viewer** opening `/claims/new`: forbidden page |

## Modules and ports

| Module | What it is | Default port | Alternative dev port |
| --- | --- | --- | --- |
| `claims-contract` | Shared DTOs | - | - |
| `claims-mcp-server` | Read-only domain MCP server (modules catalog, incidents, available actions) | 8081 | 8091 |
| `claims-orchestrator` | Spring Boot + Spring AI + LangGraph4j API: auth (`/api/auth/*`) and claims (`/api/claims`) | 8080 | 8090 |
| `claims-frontend` | Angular 22 UI (Tailwind + Angular Material): login, dashboard, new claim, claim detail | 4200 | 4201 |
| PostgreSQL (`docker-compose.yml`) | Claims, classifications, users | 5432 | 5433 (`POSTGRES_PORT`) |

The alternative ports are what we used to run the stack next to another project that already occupies the default ones. Everything is configurable, nothing is hardcoded:

```bash
POSTGRES_PORT=5433 docker compose up -d
java -jar claims-mcp-server/target/claims-mcp-server-0.1.0-SNAPSHOT.jar --server.port=8091
DB_URL=jdbc:postgresql://localhost:5433/claims MCP_SERVER_URL=http://localhost:8091 \
  java -jar claims-orchestrator/target/claims-orchestrator-0.1.0-SNAPSHOT.jar --server.port=8090
cd claims-frontend && API_URL=http://localhost:8090 npx ng serve --port 4201   # http://localhost:4201
```

## Run locally (JDK 17+, Node 20+)

```bash
docker compose up -d                      # PostgreSQL (Flyway creates the schema and the test users on startup)
mvn install                               # build + tests
java -jar claims-mcp-server/target/claims-mcp-server-0.1.0-SNAPSHOT.jar
java -jar claims-orchestrator/target/claims-orchestrator-0.1.0-SNAPSHOT.jar
cd claims-frontend && npm install && npm start   # http://localhost:4200 (proxies /api to :8080, override with API_URL)
```

The orchestrator uses a keyword-based assessor by default. To use the LLM:
`CLAIMS_ASSESSOR=llm OPENAI_API_KEY=... java -jar ...`.

## Authentication and authorization

Spring Security with stateless JWT (HS256, Nimbus, 8 hours). The Angular app keeps the session in `sessionStorage` and sends `Authorization: Bearer <token>` on every `/api/` call.

- `POST /api/auth/login` (public) with `{username, password}` returns `{token, tokenType:"Bearer", expiresAt, user:{username, displayName, roles}}`; bad credentials return `401 {"error":"Invalid credentials"}`.
- `GET /api/auth/me` returns the authenticated user.
- No/invalid/expired token: `401 {"error":"Unauthorized"}` (the UI clears the session and goes to `/login`). Valid token but wrong role: `403 {"error":"Forbidden"}`.
- Claims are stamped with the creator (`createdBy`, taken from the token) and the list endpoint `GET /api/claims?page=0&size=10` is paged, newest first.

### Test users (seeded by Flyway, TEST ONLY)

These accounts exist only for local development and demos. Never keep them, or the default JWT secret, outside a local environment.

| Username | Password | Role |
| --- | --- | --- |
| `admin` | `Admin123!` | ADMIN |
| `analyst` | `Analyst123!` | ANALYST |
| `viewer` | `Viewer123!` | VIEWER |

The login page lists them for convenience in development. Their display names are in Spanish (migration V5): `Usuario Administrador`, `Usuario Analista`, `Usuario Visor`; the UI shows roles as Administrador, Analista and Visor.

### Roles

| Action | ADMIN | ANALYST | VIEWER |
| --- | --- | --- | --- |
| Sign in, `GET /api/auth/me` | yes | yes | yes |
| `GET /api/claims`, `GET /api/claims/{id}` (dashboard, claim detail) | yes | yes | yes |
| `POST /api/claims` (New claim page) | yes | yes | no (403; the UI hides the button and redirects `/claims/new` to an access denied page) |

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `JWT_SECRET` | public dev-only value in `application.yml` | HS256 signing secret, at least 32 bytes. **Always set it outside local development.** |
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | `jdbc:postgresql://localhost:5432/claims`, `claims`, `claims` | Database |
| `MCP_SERVER_URL` | `http://localhost:8081` | Domain MCP server |
| `SERVER_PORT` | `8080` | Orchestrator port (or `--server.port`) |
| `API_URL` | `http://localhost:8080` | Target of the frontend dev proxy |

### Database migrations (Flyway)

Applied automatically by the orchestrator in `claims-orchestrator/src/main/resources/db/migration`; verified on PostgreSQL 16 (V2 to V4 applied on top of an existing V1 database; V5 applied on top of an existing V4 database and on an empty one).

- `V1__init.sql`: `claims` and `claim_classifications` tables.
- `V2__auth_users_and_roles.sql`: `users` and `user_roles` tables (roles ADMIN, ANALYST, VIEWER).
- `V3__seed_test_users.sql`: the three test users with BCrypt password hashes.
- `V4__claims_created_by.sql`: nullable `claims.created_by` (claims created before authentication have no creator and show as "unknown").
- `V5__localize_seed_display_names.sql`: plain `UPDATE`s that set the seeded display names to `Usuario Administrador`, `Usuario Analista` and `Usuario Visor` (idempotent, keyed by username).

## Tests

```bash
mvn test                                  # contract, MCP server and orchestrator (Java; the orchestrator suites use H2)
cd claims-frontend && npm test            # Angular unit tests (ng test)
```

## Diagrams

Interactive versions (open the HTML files in a browser):

- [Component architecture: modules, auth, ports/adapters and external systems (architecture)](docs/diagrams/component-architecture/component-architecture.html)
- [Login and JWT authorization flow (sequence)](docs/diagrams/login-auth-sequence/login-auth-sequence.html)
- [Submit claim: authenticated POST /api/claims happy path (sequence)](docs/diagrams/submit-claim-sequence/submit-claim-sequence.html)
- [ClaimGraph LangGraph4j workflow and PriorityPolicy rules](docs/diagrams/claim-graph-workflow/claim-graph-workflow.html)
- [Failure paths: 401/403 at the gate and processing error returns 502 (sequence)](docs/diagrams/failure-path-sequence/failure-path-sequence.html)

### Component architecture

![Component architecture: Angular frontend (feature pages, route guards, AuthService, auth interceptor, ClaimsApi) to the orchestrator (SecurityConfig JWT filter chain, AuthController, DatabaseUserDetailsService, ClaimController, ClaimService, ClaimGraph, ports with MCP/heuristic/LLM adapters, repositories), the MCP server, the Spanish label maps (labels.es.ts, pipes, es locale, Spanish paginator), PostgreSQL with Flyway V1-V5 and the optional OpenAI call](docs/diagrams/component-architecture/component-architecture.svg)

### Login and JWT authorization

![Sequence of the login: Login form to AuthService, POST /api/auth/login, AuthenticationManager with BCrypt and DatabaseUserDetailsService against Postgres, JWT issued and stored in sessionStorage, then the interceptor adds the Bearer token; a 401 clears the session and redirects to /login ("Tu sesión expiró. Inicia sesión de nuevo."), a 403 shows the forbidden message ("Acceso denegado")](docs/diagrams/login-auth-sequence/login-auth-sequence.svg)

### Submit claim: happy path

![Sequence of the authenticated POST /api/claims: Bearer JWT validated and role ANALYST/ADMIN checked by the JWT filter chain before ClaimController, then ClaimService, ClaimGraph, the MCP server and PriorityPolicy until the claim is CLASSIFIED (shown as "Clasificado") with createdBy from the token and a Spanish justification](docs/diagrams/submit-claim-sequence/submit-claim-sequence.svg)

### ClaimGraph workflow

![LangGraph4j flow: detectModule, fetchIncidents, classify with PriorityPolicy, suggestActions; no module ends as NEEDS_REVIEW](docs/diagrams/claim-graph-workflow/claim-graph-workflow.svg)

### Failure paths

![Sequence of the failure paths: 401 for a missing or expired token and 403 for a VIEWER stop at the JWT filter chain; when the MCP server or assessor throws the claim is marked FAILED, HTTP 502 is returned and the UI shows "El reclamo se guardó pero no pudo procesarse (servicio de dominio no disponible)."](docs/diagrams/failure-path-sequence/failure-path-sequence.svg)
