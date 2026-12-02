# AgentSphere — API Contracts

**Version:** 0.1 — Architecture stage  
**Last updated:** 2026-12-03  
**Base URL:** `/api`  
**Auth:** All routes require `Authorization: Bearer <clerk-session-token>` unless noted.

---

## Standard Response Envelope

**Success:**
```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

**Error:**
```json
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "The requested resource was not found."
  }
}
```

**List responses** include pagination in `meta`:
```json
{
  "success": true,
  "data": [...],
  "meta": {
    "total": 42,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

---

## Error Codes

| Code | HTTP Status |
|---|---|
| `VALIDATION_ERROR` | 400 |
| `UNAUTHENTICATED` | 401 |
| `FORBIDDEN` | 403 |
| `RESOURCE_NOT_FOUND` | 404 |
| `CONFLICT` | 409 |
| `RATE_LIMITED` | 429 |
| `INTERNAL_ERROR` | 500 |

---

## Routes

### Projects

#### `GET /api/projects`

List projects for the authenticated organisation.

Query: `?limit=20&offset=0&status=active`

Response `data`: `Project[]`

```typescript
interface Project {
  id: string;
  orgId: string;
  createdBy: string;
  title: string;
  description: string | null;
  status: "active" | "archived";
  runCount: number;
  createdAt: string;
  updatedAt: string;
}
```

---

#### `POST /api/projects`

Create a project.

Body:
```typescript
{
  title: string;        // 1–120 chars
  description?: string; // max 500 chars
}
```

Response `data`: `Project`

---

#### `GET /api/projects/:projectId`

Get a single project. 403 if not in the authenticated org.

Response `data`: `Project`

---

#### `PATCH /api/projects/:projectId`

Update title, description, or status.

Body (all optional):
```typescript
{
  title?: string;
  description?: string;
  status?: "active" | "archived";
}
```

---

#### `DELETE /api/projects/:projectId`

Soft-delete a project. Sets `status = 'archived'`. Requires `admin` role.

---

### Research Runs

#### `GET /api/projects/:projectId/runs`

List runs for a project.

Query: `?limit=20&offset=0&status=running`

Response `data`: `ResearchRun[]`

```typescript
interface ResearchRun {
  id: string;
  orgId: string;
  projectId: string;
  createdBy: string;
  objective: string;
  status: "queued" | "running" | "awaiting_approval" | "completed" | "failed" | "cancelled" | "timed_out";
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}
```

---

#### `POST /api/projects/:projectId/runs`

Start a research run.

Body:
```typescript
{
  objective: string;   // 10–2000 chars
  modelConfig?: {
    model?: string;    // defaults to configured default
  };
}
```

Response `data`: `ResearchRun` (status: "queued")

---

#### `GET /api/runs/:runId`

Get a run. 403 if not in the authenticated org.

Response `data`: `ResearchRunDetail`

```typescript
interface ResearchRunDetail extends ResearchRun {
  notes: ResearchNote[];
  artifacts: Artifact[];
  usageSummary: {
    totalPromptTokens: number;
    totalCompletionTokens: number;
    estimatedCostUsd: number;
  };
}
```

---

#### `DELETE /api/runs/:runId`

Cancel a running or queued run.

---

#### `GET /api/runs/:runId/events` (SSE)

Server-Sent Events stream. Content-Type: `text/event-stream`.

Each event:
```
data: {"type":"agent.thinking","runId":"...","agentName":"...","summary":"..."}
```

Events replay from `?after=<eventId>` to support reconnection.

---

#### `GET /api/runs/:runId/notes`

List research notes for a run.

Response `data`: `ResearchNote[]`

```typescript
interface ResearchNote {
  id: string;
  runId: string;
  title: string;
  content: string;
  sourceUrl: string | null;
  confidence: number | null;
  tags: string[];
  createdAt: string;
}
```

---

### Approvals

#### `GET /api/runs/:runId/approvals`

List approval requests for a run.

---

#### `POST /api/runs/:runId/approvals/:approvalId`

Respond to an approval request.

Body:
```typescript
{
  decision: "approved" | "rejected";
}
```

Response `data`: `ApprovalRequest`

---

### Artifacts

#### `GET /api/runs/:runId/artifacts`

List artifacts for a run.

---

#### `GET /api/artifacts/:artifactId/download`

Returns a signed URL for the artifact.

Response `data`:
```typescript
{
  url: string;        // signed URL, expires in 1 hour
  filename: string;
  expiresAt: string;
}
```

---

### MCP Connections

#### `GET /api/mcp-connections`

List MCP server connections for the org.

---

#### `POST /api/mcp-connections`

Create a new MCP server connection.

Body:
```typescript
{
  name: string;       // 1–50 chars, unique in org
  serverUrl: string;  // validated against SSRF allowlist
}
```

---

#### `DELETE /api/mcp-connections/:connectionId`

Remove an MCP connection.

---

### Organisation

#### `GET /api/org`

Get current organisation details.

---

#### `GET /api/org/members`

List organisation members.

---

#### `GET /api/org/usage`

Get usage summary for the organisation.

Query: `?from=2026-01-01&to=2026-12-31`

---

## Rate Limits

| Endpoint group | Limit |
|---|---|
| `POST /api/projects/*/runs` | 10 runs / minute / org |
| `POST /api/mcp-connections` | 20 / hour / org |
| All other write endpoints | 60 / minute / user |
| All read endpoints | 120 / minute / user |

Rate limit headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.
