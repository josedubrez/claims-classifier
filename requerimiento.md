# Clasificador inteligente de reclamos

Quiero construir un sistema personal de atención y clasificación de reclamos en **Java**, utilizando **Spring Boot**, **Spring AI** y **LangGraph4j**, apoyado en un **MCP Server** de consulta/dominio.

### Objetivo del proyecto (Alcance actual — Fase 1)
Los usuarios finales envían reclamos mediante una API (`POST /api/claims`). El sistema debe:
1. Persistir el reclamo y orquestar su procesamiento en un flujo de estados con **LangGraph4j**.
2. Consultar vía **MCP Client (Spring AI)** un **MCP Server de Dominio** para detectar el **módulo o tema** del reclamo a partir de un catálogo vivo de módulos/temas (y opcionalmente consultar incidentes activos del módulo).
3. Clasificar la **prioridad** (`P0` a `P3`) y el tipo de reclamo combinando evaluación con LLM (vía Spring AI) y reglas/metadatos del reclamo (como `customerTier` o incidentes activos).
4. Consultar vía MCP qué **acciones son posibles dentro del sistema** para ese módulo, prioridad y tipo de reclamo (en modo **solo consulta/sugerencia**, sin ejecutar ni programar acciones todavía).
5. Devolver y persistir el resultado: reclamo clasificado, prioridad, justificación y listado de `availableActions` (incluyendo `actionCode`, descripción, si requiere aprobación y `missingParams`).

### Lo que queda fuera de esta primera etapa (Fase 2)
- La **programación o ejecución automática/diferida** de accionables (schedulers, jobs, reintentos, envío real de correos/reembolsos/tickets) queda para una Fase 2. Diseña los modelos y contratos pensando en que luego puedan conectarse a ejecución/programación sin romper la Fase 1.

### Stack y arquitectura esperada
- **Backend / Orquestador:** Java + Spring Boot + Spring AI (`ChatClient`, structured outputs, MCP Client) + LangGraph4j (`StateGraph`, estado tipado `ClaimState`, nodos claros).
- **MCP Server:** Servidor MCP de dominio/catálogo (de solo lectura en Fase 1) con tools como `getModulesCatalog`, `findActiveIncidentsByModule` y `listAvailableActions`.
- **Persistencia:** Base de datos relacional (PostgreSQL) para reclamos, clasificaciones y snapshot de acciones sugeridas.

### Cómo quiero que trabajemos
Empecemos paso a paso y de forma incremental:
1. Propón la estructura de módulos/paquetes del repositorio (orquestador + MCP server).
2. Define el estado (`ClaimState`), los nodos del grafo en LangGraph4j y los DTOs/contratos.
3. Implementemos primero el esqueleto funcional con datos de ejemplo/mocks y pruebas antes de agregar complejidad extra.