# AgentSphere — System Design

**Version:** 0.1 — Architecture stage  
**Last updated:** 2026-12-03

---

## 1. Agent Orchestration Design

### Harness: `deepagents`

The `createDeepAgent()` function from `deepagents` is the entry point for agent execution. It wraps a LangGraph `StateGraph` internally and exposes a clean `agent.invoke(input)` interface.

```typescript
// packages/agent/src/agents/orchestrator.ts
import { createDeepAgent } from "deepagents";
import { ChatOpenAI } from "@langchain/openai";
import type { Tool } from "@langchain/core/tools";

export function createOrchestratorAgent(tools: Tool[], config: AgentConfig) {
  const model = new ChatOpenAI({
    model: config.model,
    temperature: 0,
  });

  return createDeepAgent({
    model,
    tools,
    systemPrompt: ORCHESTRATOR_SYSTEM_PROMPT,
    checkpointer: config.checkpointer,  // LangGraph MemorySaver or PostgresSaver
  });
}
```

### Checkpointing: LangGraph

Each agent run uses a LangGraph checkpointer keyed by `thread_id` = the `run_id` (UUID). This enables:
- Resuming a run after process restart.
- Pausing on human approval and resuming after the user responds.
- Inspecting the execution trace for debugging.

For Phase 1: `MemorySaver` (in-process, for MVP simplicity).  
For Phase 2: `PostgresSaver` from `@langchain/langgraph-checkpoint-postgres` for durable recovery.

### Subagent pattern

The orchestrator spawns specialised subagents for specific tasks:
- **ResearchAgent** — searches and reads sources using MCP tools.
- **SynthesisAgent** — combines notes into a structured report.

Subagents are created with `createDeepAgent()` with narrower tool sets and focused system prompts. The orchestrator coordinates them via message passing — it does not share state directly.

Subagents are only created for tasks that justify specialisation. Trivial tool calls are executed by the orchestrator itself.

### Model configuration

Model names, temperatures and context limits are configured centrally in `packages/agent/src/config.ts`. No model names are hardcoded in agent or tool files.

---

## 2. MCP Integration Design

### Client side (`packages/agent`)

`MCPAdapter` from `@langchain/mcp-adapters` handles MCP server connections and tool discovery.

```typescript
import { MCPAdapter } from "@langchain/mcp-adapters";

const mcp = new MCPAdapter({
  servers: {
    // Built-in servers (FastMCP, running in process or as sidecar)
    search: { url: process.env.MCP_SEARCH_URL },
    // User-configured external servers (from DB)
    ...userConfiguredServers,
  },
});

const tools = await mcp.listTools();
// tools are LangChain-compatible Tool objects
// Pass to createDeepAgent({ tools })
```

Connection lifecycle: `MCPAdapter` is created per run. `mcp.close()` is called in a `finally` block.

### Server side (`packages/mcp-servers`)

Custom MCP servers are built with FastMCP:

```typescript
import { FastMCP } from "fastmcp";

const server = new FastMCP("agentsphere-search");

server.addTool({
  name: "web_search",
  description: "Search the web for information",
  parameters: z.object({ query: z.string() }),
  execute: async ({ query }) => {
    // Business logic in a service, not here
    return await searchService.search(query);
  },
});

server.start();
```

Each custom server validates all tool arguments with Zod. Tool results are plain objects — no raw DB rows exposed.

### User-configured external MCP servers

Users can configure external MCP server URLs per organisation. These are stored in the `mcp_connections` table (org-scoped). The worker loads active connections at run start and passes them to `MCPAdapter`. SSRF protection is enforced before any connection is attempted (see SECURITY.md).

---

## 3. Background Job Design

BullMQ is used for all asynchronous agent execution.

### Queue: `research-runs`

Payload:
```typescript
{
  runId: string;      // UUID
  orgId: string;      // Clerk org ID
  userId: string;     // Clerk user ID
  projectId: string;
}
```

The worker fetches the full run record and project context from the database using the IDs. It does not trust payload data for authorisation — it re-fetches and re-validates.

### Job lifecycle

| State | BullMQ job state | DB run status |
|---|---|---|
| Enqueued | waiting | queued |
| Processing | active | running |
| Paused for approval | active (sleeping) | awaiting_approval |
| Completed | completed | completed |
| Failed | failed | failed |

### Retry policy

- Maximum 3 retries with exponential backoff.
- LangGraph checkpointing means a retry resumes from the last checkpoint, not from scratch.
- Permanent failures (tool auth error, run cancelled) are not retried.

---

## 4. SSE Event Design

The API exposes:
```
GET /api/runs/:runId/events
```

The connection is kept alive for the duration of the run. Events are published by the worker to a Redis pub/sub channel keyed by `run:{runId}:events`. The API subscribes and forwards to the SSE connection.

### Event schema

```typescript
type RunEvent =
  | { type: "run.started"; runId: string; timestamp: string }
  | { type: "agent.thinking"; runId: string; agentName: string; summary: string }
  | { type: "tool.called"; runId: string; toolName: string; inputSummary: string }
  | { type: "tool.result"; runId: string; toolName: string; resultSummary: string }
  | { type: "note.saved"; runId: string; noteId: string; title: string }
  | { type: "approval.requested"; runId: string; approvalId: string; action: string; context: string }
  | { type: "approval.resolved"; runId: string; approvalId: string; decision: "approved" | "rejected" }
  | { type: "run.completed"; runId: string; artifactId?: string }
  | { type: "run.failed"; runId: string; error: string };
```

**What is NOT streamed:** Raw model output, raw tool results, intermediate reasoning, chain-of-thought. Only structured summaries are exposed.

All events are also persisted to the `run_events` table so they can be replayed if the SSE connection is lost.

---

## 5. Report Generation Design

At run completion, the orchestrator invokes the `SynthesisAgent` with all collected research notes. The agent produces a structured Markdown report.

The Markdown is stored as an artifact in object storage (S3/MinIO). The API returns a signed URL for download.

PDF export (Phase 3) will use a headless Markdown-to-PDF renderer (e.g. Puppeteer or a dedicated service).

---

## 6. Object Storage Design

| Object type | Key pattern | Retention |
|---|---|---|
| Research report (Markdown) | `{orgId}/runs/{runId}/report.md` | Permanent |
| Research report (PDF) | `{orgId}/runs/{runId}/report.pdf` | Permanent |
| Supporting file (uploaded) | `{orgId}/artifacts/{artifactId}/{filename}` | Permanent |

All objects are private. Access is via signed URLs with 1-hour expiry. The signed URL is generated by the API and returned to the client — object storage is never accessed directly by the browser.

---

## 7. Human Approval Design

```
Agent (packages/agent)
  │
  ├─ Detects sensitive action (e.g. "execute script on user system")
  ├─ Creates approval_request record in DB (status: pending)
  ├─ Publishes approval.requested SSE event (via Redis)
  └─ Calls LangGraph interrupt() — suspends execution

apps/api SSE
  └─ Forwards approval.requested to browser

Browser (apps/web)
  └─ Shows ApprovalCard component with action description + context

User clicks Approve or Reject
  └─ POST /api/runs/:runId/approvals/:approvalId { decision: "approved" | "rejected" }

apps/api
  ├─ Updates approval_request.status
  ├─ Publishes approval_response message to Redis
  └─ BullMQ job receives message, resumes LangGraph with the decision

packages/agent
  └─ Resumes from interrupt, takes action or aborts
```

Approval timeout: 24 hours. If the user does not respond, the run is marked as `timed_out`.

The sensitive action classification is explicit in code — the agent code must call a `requestApproval(actionDescription)` function. There is no automatic detection of "sensitive" actions; the classification is in the agent's decision logic.

---

## 8. Configuration Management

All environment variables are validated at startup with Zod. Unknown variables at startup cause a process exit — fail fast.

Environment variable groups:
- `CLERK_*` — Clerk API keys and webhook secrets
- `OPENAI_*` — OpenAI API key
- `DATABASE_URL` — PostgreSQL connection string
- `REDIS_URL` — Redis connection string
- `S3_*` — Object storage credentials and bucket
- `LANGCHAIN_*` — LangSmith configuration
- `MCP_*` — Internal MCP server URLs

No secrets appear in logs. Redaction middleware strips known secret patterns from structured log entries.
