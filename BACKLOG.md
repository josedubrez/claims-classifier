# Backlog

Status of `requerimiento.md` (Phase 1) and follow-up work. Last reviewed on branch `feat/auth-and-ui`.

## Phase 1 coverage

| Requirement | Status | Notes |
| --- | --- | --- |
| `POST /api/claims`, persist claim, orchestrate with LangGraph4j | Done | `ClaimService`, `ClaimGraph` (`StateGraph`, typed `ClaimState`) |
| Module detection from the live catalog via MCP client | Done | Heuristic assessor by default; LLM assessor not exercised against a real model (see B1) |
| Optional active incidents per module via MCP | Done | `findActiveIncidentsByModule` |
| Priority P0-P3 + claim type combining LLM and rules (`customerTier`, incidents) | Done, partly verified | Rules in `PriorityPolicy` are tested; the LLM path has no automated test (B1) |
| Available actions via MCP, suggestion only | Done | `listAvailableActions`, nothing is executed |
| Persist and return result with `actionCode`, description, `requiresApproval`, `missingParams` | Done | `claim_classifications` stores an actions snapshot |
| MCP tools `getModulesCatalog`, `findActiveIncidentsByModule`, `listAvailableActions` | Done | Read-only, sample data |
| PostgreSQL persistence | Done | Flyway V1-V4, verified on real Postgres 16 |
| Phase 2 contracts designed to be executable later | Partial | See B7 |
| Skeleton with mocks and tests first | Done | Extras added beyond the ask: JWT auth/roles, Angular UI, Archify diagrams |

## Pending items

Priority: H = before any real deployment, M = next iteration, L = nice to have.

### Requirement gaps
- **B1 (H) LLM path is unverified.** `LlmClaimAssessor` (Spring AI `ChatClient`, structured outputs) has never run against a real model and has no unit test. Add a test with a stubbed `ChatClient`, then a manual run with `CLAIMS_ASSESSOR=llm`. Add prompt-injection cases (claim text is data) and handle model timeouts/invalid output.
- **B2 (M) MCP integration is only tested by hand.** Add an integration test of `McpDomainCatalog` against the real MCP server on a random port, and a Spring context test for `claims-mcp-server` (a bean-name clash once broke startup and no test caught it).
- **B3 (M) "Live" catalog is static.** `DomainData` is in-memory sample data. Move modules, incidents and actions to a real source (DB or config) so the catalog can change without a release. Action selection rules in `DomainTools` are hardcoded.
- **B4 (M) Failure handling in the graph.** No timeouts, retries or fallback around MCP and LLM calls. A failure marks the claim `FAILED` and returns 502. Consider a fallback to the heuristic assessor and a way to reprocess `FAILED`/`NEEDS_REVIEW` claims.
- **B5 (M) Synchronous processing.** `POST /api/claims` blocks until the graph finishes (slow with a real LLM). Consider 202 + polling, keeping `GET /api/claims/{id}`.
- **B6 (L) Rules use only tier and incidents.** Other claim metadata is not used in classification. `LINK_TO_INCIDENT` reports `incidentId` as missing although an active incident is known; it could be prefilled.
- **B7 (M) Phase 2 design.** Contracts are only partly ready: add an action-instance model (id, status, approval, idempotency key, audit trail), an approval workflow, and the execution/scheduling boundary. Keep Phase 1 response backward compatible.

### Security and operations (from the native review and verifier)
- **B8 (H) Fail closed on `JWT_SECRET`.** Today a missing secret falls back to a public dev default.
- **B9 (H) Seed users only in dev.** Migration `V3__seed_test_users.sql` creates the test accounts (including ADMIN) in every environment. Move seeds to a dev-only Flyway location/profile.
- **B10 (H) Login rate limiting / lockout.** Unbounded password guessing and BCrypt CPU load.
- **B11 (M) Token revocation.** Disabled users or role changes keep working until the 8h token expires. Consider short-lived tokens plus refresh, or a per-request user check.
- **B12 (M) Index `claims(created_at)`** for the newest-first list; deep pages use `OFFSET`.
- **B13 (L) `Collectors.toMap` without merge function** in `ClaimService.list`. Unreachable today (`claim_id` is unique) but cheap to harden.
- **B14 (L) Flaky-prone test.** `ClaimListApiTest.secondPageContinuesTheOrdering` relies on `Thread.sleep` for distinct timestamps.
- **B15 (M) Access scope.** Any authenticated role can read every claim; decide whether VIEWER/ANALYST should only see their own.

### Frontend
- **B16 (M) Mobile layout unchecked in a browser** (drawer and mobile header are only unit-tested).
- **B17 (L) Dashboard stats are computed from the latest 100 claims.** Add a stats endpoint, plus filters, search and sorting in the list.
- **B18 (L) End-to-end tests** (Playwright) for login, roles and claim creation; today only unit tests and manual runs.
- **B19 (L) Remove `claims-frontend/public/favicon.ico`** default or replace it with the CC mark for non-SVG browsers.

### Build, delivery and docs
- **B20 (M) Dockerfiles and a full `docker-compose`** to run all services, plus CI (build, tests, lint).
- **B21 (L) Runtime versions.** Built and run on JDK 17 with Spring Boot 3.5 / Spring AI 1.1; Grafo uses Spring Boot 4. Decide whether to align, and test on newer JDKs.
- **B22 (L) Repository hygiene.** Add `.gitattributes` for line endings (Git warns about LF/CRLF), and drop the stale root-level receipt JSON files in the `docs/diagrams/*` folders (`*.finalize.json`, `*.finalize-summary.json`, `*.browser-check.json`; the current receipts are under `review-3/`, and `review-4/` for submit-claim and failure-path, older `review-*` folders are superseded).
- **B23 (L) Delivery.** The branch `feat/auth-and-ui` has no remote and is not merged into `main`; the diff is far over the 400-line review slice, so publish it as chained PRs per commit.
- **B24 (L) Diagram review.** The mobile views were only checked by automated gates. The `submit-claim-sequence` SVG was visually reviewed after the Spanish update.
- **B25 (M) Spanish text is hardcoded; stored claims keep old text.** Backend text shown to users (heuristic justification, "Reglas aplicadas", MCP `DomainData` names and action descriptions) is hardcoded Spanish and the UI maps API codes in `labels.es.ts`; there is no i18n framework or locale switching. Claims stored before the change keep their old English justification text (no data migration; V5 only localizes the three seeded display names). The Spanish justification written by `LlmClaimAssessor` is unverified (the LLM path has never run against a real model, see B1).
