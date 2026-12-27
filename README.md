# Claims classifier

Claims intake and classification (Phase 1: classify and suggest actions, nothing is executed).

| Module | What it is | Port |
| --- | --- | --- |
| `claims-contract` | Shared DTOs | - |
| `claims-mcp-server` | Read-only domain MCP server (modules catalog, incidents, available actions) | 8081 |
| `claims-orchestrator` | Spring Boot + Spring AI + LangGraph4j API (`POST /api/claims`, `GET /api/claims/{id}`) | 8080 |
| `claims-frontend` | Angular UI to submit a claim and see the classification | 4200 |

## Run locally (JDK 17+, Node 20+)

```bash
docker compose up -d                      # PostgreSQL
mvn install                               # build + tests
java -jar claims-mcp-server/target/claims-mcp-server-0.1.0-SNAPSHOT.jar
java -jar claims-orchestrator/target/claims-orchestrator-0.1.0-SNAPSHOT.jar
cd claims-frontend && npm install && npm start   # http://localhost:4200 (proxies /api to :8080)
```

The orchestrator uses a keyword-based assessor by default. To use the LLM:
`CLAIMS_ASSESSOR=llm OPENAI_API_KEY=... java -jar ...`.
