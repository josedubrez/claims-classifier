# Feature: authentication/authorization + presentable frontend
Spring Security (JWT) with Flyway-versioned users, a login screen, and a Tailwind + Angular Material UI following the Grafo project; then refreshed Archify diagrams.

## Specs
- S1: "necesito que mejores considerablemente el frontend, de modo a que sea presentable para prints pantalla de repositorio, usa tailwind, angular material y mismas decisiones de ui que el proyecto de grafo" (reference project: C:/repos/grafo, its frontend/ folder).
- S2: "agregales autenticacion y autorizacion con spring security, mas pantalla de login, con usuarios sembrados de prueba, versionamiento con flyway".
- S3: "actualices en base a eso los diagramas de archify" (all diagrams under docs/diagrams/ plus README).
- S4 (API contract, decided by the orchestrator, both workers must honor it exactly):
  - `POST /api/auth/login` body `{username,password}` -> 200 `{token, tokenType:"Bearer", expiresAt (ISO-8601), user:{username, displayName, roles:["ADMIN"|"ANALYST"|"VIEWER"]}}`; bad credentials -> 401 `{error:"Invalid credentials"}`. Public endpoint.
  - `GET /api/auth/me` -> `{username, displayName, roles}`.
  - JWT HS256 (Spring Security oauth2-resource-server, Nimbus), secret from env `JWT_SECRET` (dev default allowed, documented), expiry 8h, stateless, CSRF off for the API.
  - Roles: ADMIN and ANALYST may `POST /api/claims`; ADMIN, ANALYST and VIEWER may `GET /api/claims/{id}` and `GET /api/claims`. Unauthenticated -> 401 JSON `{error:"Unauthorized"}`; wrong role -> 403 JSON `{error:"Forbidden"}`.
  - NEW `GET /api/claims?page=0&size=10` -> `{items:[ClaimSummary], page, size, total}` newest first, ClaimSummary = `{id,status,customerId,customerTier,moduleCode,claimType,priority,createdAt,createdBy}`. `ClaimResponse` gains `createdAt` and `createdBy` (username of the authenticated creator).
  - Flyway: V1__init.sql (exists, do not edit), V2__auth_users_and_roles.sql (users, user_roles), V3__seed_test_users.sql (BCrypt hashes), V4__claims_created_by.sql (nullable claims.created_by). Seeded users: `admin`/`Admin123!` ADMIN, `analyst`/`Analyst123!` ANALYST, `viewer`/`Viewer123!` VIEWER.
  - Dev ports used by the orchestrator manager: orchestrator 8090, MCP 8091, Postgres 5433, frontend 4201 (frontend proxy target via API_URL env; do not hardcode).

## Tasks
- T1 (S2,S4) backend auth + Flyway + tests: worker, claims-orchestrator/** - commit: e50fc2c, 0e1aa9b (verified, native review approved)
- T2 (S1,S4) frontend redesign + login + guards + role-aware UI + tests: worker, claims-frontend/** - commit: 55e3911
- T3 (S1-S3) integrate, run stack, screenshots, README, update Archify diagrams: worker - commit: docs commit (see git log)

## Log
- L1: "necesito que mejores considerablemente el frontend, de modo a que sea presentable para prints pantalla de repositorio, usa tailwind, angular material y mismas decisiones de ui que el proyecto de grafo... ademas necesito que le agregues autenticacion y autorizacion con spring security, mas pantalla de login, con usuarios sembrados de prueba, versionamiento con flyway.. por ultimo que actualices en base a eso los diagramas de archify"

- L2 (slice boundary): backend slice 802 lines (e50fc2c+0e1aa9b), frontend slice 55e3911, docs slice last; each reviewed or verified as listed above.
