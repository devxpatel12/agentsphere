# AgentSphere — Architecture

**Version:** 0.1 — Architecture stage  
**Last updated:** 2026-12-03

---

## 1. Monorepo Structure

```
agentsphere/
├── apps/
│   ├── web/           # Next.js 16 frontend (App Router)
│   ├── api/           # Hono.js HTTP API + SSE
│   └── worker/        # BullMQ background job processor
├── packages/
│   ├── agent/         # deepagents + LangGraph orchestration
│   ├── mcp-servers/   # Custom FastMCP servers
│   ├── database/      # Drizzle ORM schema, migrations, repositories
│   ├── shared/        # Shared TypeScript types and Zod schemas
│   └── ui/            # Shared React components (shadcn/ui)
├── docker-compose.yml
├── pnpm-workspace.yaml
└── CLAUDE.md
```

**Package manager:** pnpm workspaces  
**Language:** TypeScript 7 (strict)  
**Node.js:** ≥ 20.10.0 (required by `@langchain/mcp-adapters`)

---

## 2. Application Boundaries

### apps/web

- Next.js 16 App Router.
- Renders the user interface.
- Communicates with `apps/api` over HTTP and SSE.
- Uses `packages/ui` for shared components.
- Uses `packages/shared` for API response types.
- Contains no business logic, database calls, or LLM calls.

### apps/api

- Hono.js HTTP server.
- Exposes REST endpoints and an SSE endpoint.
- Authenticates requests via Clerk middleware.
- Enqueues background jobs into BullMQ.
- Publishes SSE events from Redis pub/sub.
- Uses `packages/database` for all data access.
- Uses `packages/shared` for contracts.
- Does not contain agent orchestration logic.

### apps/worker

- BullMQ worker process.
- Picks up `research-run` jobs from the queue.
- Invokes `packages/agent` to execute runs.
- Publishes run events to Redis pub/sub so the API SSE endpoint can relay them.
- Uses `packages/database` to persist events, notes and artifacts.

### packages/agent

- Contains Deep Agents definitions and LangGraph graph configurations.
- Exposes a `runResearchAgent(input, config)` function called only by `apps/worker`.
- Manages agent lifecycle, tool invocation, approval pausing and checkpointing.
- Uses `@langchain/mcp-adapters` for MCP tool discovery and invocation.
- Uses `deepagents` (`createDeepAgent`) for the agent execution loop.
- Uses `@langchain/langgraph` for stateful graph execution and checkpointing.
- Has no HTTP, SSE, or UI dependencies.

### packages/mcp-servers

- Custom MCP servers built with FastMCP.
- Each server is independently deployable.
- Servers expose tools, resources and prompts.
- Business logic lives in service classes, not tool handlers.
- Has no dependency on `apps/*`.

### packages/database

- Drizzle ORM schema definitions.
- Migration files.
- Repository classes for each domain entity.
- Exports a configured `db` client.
- No HTTP, agent, or UI dependencies.

### packages/shared

- TypeScript types for API request/response bodies.
- Zod validation schemas used by both frontend and backend.
- Shared constants and enums.
- No runtime dependencies beyond Zod.

### packages/ui

- Shared React component library.
- Built on shadcn/ui and Tailwind CSS.
- Generic components only (Button, Card, Badge, Input, etc.).
- Domain-specific components live in `apps/web`.

---

## 3. Technology Stack (verified versions)

| Layer | Technology | Package | Version |
|---|---|---|---|
| Frontend framework | Next.js 16 App Router | `next` | 16.5.0 |
| UI library | React 19 | `react` | 19.3.0 |
| Styling | Tailwind CSS 4 | `tailwindcss` | 4.3.3 |
| Component library | shadcn/ui | `shadcn-ui` (CLI) | latest |
| Icons | Lucide | `lucide-react` | latest |
| Server state | TanStack Query v5 | `@tanstack/react-query` | ^5 |
| Forms | React Hook Form + Zod | — | — |
| API framework | Hono.js | `hono` | 4.13.23 |
| Authentication | Clerk | `@clerk/nextjs` / `@clerk/backend` | 7.x / 3.x |
| Agent harness | Deep Agents | `deepagents` | 1.17.1 |
| Agent state | LangGraph | `@langchain/langgraph` | 1.7.6 |
| LLM integration | LangChain | `langchain` / `@langchain/openai` | 1.6.9 / 1.8.6 |
| MCP client | LangChain MCP Adapters | `@langchain/mcp-adapters` | 2.0.3 |
| MCP servers | FastMCP | `fastmcp` | 4.30.5 |
| Database ORM | Drizzle | `drizzle-orm` | 0.45.4 |
| Background jobs | BullMQ | `bullmq` | 6.7.11 |
| Observability | LangSmith | `langsmith` | 0.14.3 |
| Validation | Zod | `zod` | ^4.3.6 |
| Testing (unit) | Vitest | `vitest` | latest |
| Testing (e2e) | Playwright | `@playwright/test` | latest |
| Language | TypeScript | `typescript` | 7.0.2 |

**Infrastructure:**

| Service | Purpose | Local | Production |
|---|---|---|---|
| PostgreSQL 17 | Source of truth | Docker | Managed PG |
| Redis | BullMQ queues + SSE pub/sub | Docker | Managed Redis |
| MinIO | Object storage | Docker | AWS S3 / R2 |

---

## 4. Data Flow

### Research run lifecycle

```
Browser
  │
  ├─ POST /api/projects/:id/runs  →  apps/api
  │                                    │
  │                                    ├─ Validates + authorises
  │                                    ├─ Creates run record (status: queued)
  │                                    └─ Enqueues BullMQ job
  │
  ├─ GET /api/runs/:id/events (SSE)  →  apps/api
  │                                       │
  │                                       └─ Subscribes Redis pub/sub channel
  │                                              ↑
  │                                        apps/worker
  │                                              │
  │                                        Picks up job
  │                                              │
  │                                        packages/agent
  │                                              │
  │                                        createDeepAgent() loop
  │                                              │
  │                                        ├─ MCP tool calls
  │                                        ├─ Persists run_events
  │                                        ├─ Persists research_notes
  │                                        ├─ Publishes SSE events → Redis
  │                                        └─ LangGraph checkpoint on each step
  │
  └─ Displays live event feed
```

### Human approval flow

```
packages/agent
  │
  ├─ Pauses execution (LangGraph interrupt)
  └─ Emits approval_request event → Redis pub/sub

apps/api (SSE)
  └─ Relays approval_request to browser

Browser
  └─ Shows approval card

User approves/rejects
  └─ POST /api/runs/:runId/approvals/:approvalId

apps/api
  └─ Updates approval record
  └─ Publishes approval_response → Redis pub/sub

apps/worker
  └─ Receives approval_response
  └─ Resumes or aborts LangGraph execution
```

---

## 5. Authentication and Organisation Isolation

- Clerk handles authentication (JWTs, session tokens).
- Clerk Organizations maps to the `organizations` table using the Clerk org ID as the primary key.
- Every API route is protected by Clerk middleware.
- Every repository query filters by `orgId` derived from the validated Clerk JWT — never from the request body.
- The `orgId` is extracted server-side and injected by the API layer. The frontend never supplies it.

---

## 6. Known Issues (must fix before implementation)

| # | Issue | File | Fix |
|---|---|---|---|
| 1 | `pnpm-workspace.yaml` has no `packages:` array | `pnpm-workspace.yaml` | Add `packages: ['apps/*', 'packages/*']` |
| 2 | `apps/web` is a sub-repository | `apps/web/.git` | Convert to plain directory (see DEVELOPMENT_WORKFLOW.md) |
| 3 | `docker-compose.yml` missing `POSTGRES_PASSWORD`, missing Redis, missing MinIO | `docker-compose.yml` | See DEVELOPMENT_WORKFLOW.md |
| 4 | `deepagents` peer deps not in root `package.json` | `package.json` | Add `@langchain/langgraph`, `@langchain/langgraph-sdk`, `@langchain/langgraph-checkpoint`, `langsmith` |
| 5 | `@types/node ^26.6.11` vs runtime Node.js v22 | `package.json` | Pin to `@types/node@^22` |
| 6 | Next.js 16 has breaking changes from prior versions | `apps/web/` | Read `node_modules/next/dist/docs/` before writing Next.js code |
