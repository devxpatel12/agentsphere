# AgentSphere — Product Requirements Document

**Version:** 0.1 — Architecture stage  
**Last updated:** 2026-12-03

---

## 1. Product Overview

AgentSphere is an autonomous AI research and productivity platform. Users submit complex research objectives; the platform orchestrates a team of specialised AI agents to plan, delegate, execute and synthesise research findings into structured reports.

The platform is a multi-organisation SaaS application. All tenant data is isolated at the database level using Clerk organisation IDs as the tenancy anchor.

---

## 2. User Personas

| Persona | Description | Primary use case |
|---|---|---|
| **Researcher** | Knowledge worker, analyst, consultant | Submit research objectives, review findings, export reports |
| **Team lead** | Manages a group of researchers | Oversee projects, approve sensitive actions, review usage |
| **Admin** | Manages an organisation account | Manage members, billing context, API key management |

---

## 3. Core Features

### 3.1 Research project management

- Create a research project with a title, description and objective.
- Associate multiple research runs with a project.
- View project history, status and aggregated findings.

### 3.2 Research run execution

- Submit a research objective as a natural-language prompt.
- The orchestrator agent decomposes the objective into tasks.
- Tasks are delegated to specialised subagents.
- Each run has a recoverable execution state via LangGraph checkpointing.

### 3.3 MCP tool integration

- Discover and invoke tools exposed by MCP servers at runtime.
- Support both built-in MCP servers (search, document reader) and user-configured external servers.
- Treat all tool results as untrusted external input.

### 3.4 Real-time execution streaming

- Stream agent activity events (task started, tool called, finding saved) over Server-Sent Events.
- Display structured progress, not raw chain-of-thought.
- Show tool execution summaries, not full tool outputs.

### 3.5 Human approval

- Agents pause execution and emit an approval request event over SSE when a sensitive action is about to be taken.
- Frontend displays an approval card with context and options.
- User approves or rejects; the agent resumes or aborts the action.
- Approvals are logged to the audit trail.

### 3.6 Research findings collection

- Agents persist structured research notes (key fact, source URL, confidence, tags) during execution.
- Notes are attached to runs and queryable after completion.

### 3.7 Report generation

- At run completion, the orchestrator generates a structured report.
- Reports are stored as artifacts in object storage.
- Reports are exportable as PDF and Markdown.

### 3.8 Execution history and observability

- Every run event (agent action, tool call, approval, error) is persisted as a structured event log.
- Execution is traceable via LangSmith.
- Usage records track model token consumption and estimated cost per run.

### 3.9 Artifact management

- Runs produce artifacts: reports, intermediate notes, supporting files.
- Artifacts are stored in S3-compatible object storage with signed URLs.
- Artifacts are scoped to the organisation.

### 3.10 Multi-organisation access

- Authentication via Clerk.
- Organisation management via Clerk Organizations.
- All tenant-owned data scoped by Clerk org ID.
- Org members have roles: member, admin.

---

## 4. Non-Functional Requirements

| Requirement | Target |
|---|---|
| Research run recovery | Resumable after process restart via LangGraph checkpointing |
| Streaming latency | First SSE event within 2s of run start |
| API response time | p95 < 300ms for non-agent endpoints |
| Organisation isolation | No cross-org data access under any circumstances |
| Secrets | Never logged, never returned to client, never committed |
| Report generation | Complete within 60s of run finish |

---

## 5. MVP Scope

**In scope for Phase 1 (foundation):**

- Monorepo structure, database schema, Drizzle migrations.
- Clerk authentication and organisation isolation.
- Project and run CRUD API.
- Basic agent execution (single orchestrator + tool use via MCP).
- SSE event streaming.
- Research notes persistence.
- Frontend: project list, run detail with live event feed.

**In scope for Phase 2 (core agent capabilities):**

- Multi-agent delegation (orchestrator spawns subagents).
- LangGraph stateful checkpointing and run recovery.
- Human approval flow (SSE + UI).
- MCP server management (user-configurable external servers).
- Report generation (Markdown).

**In scope for Phase 3 (polish and export):**

- PDF report export.
- Usage and cost tracking dashboard.
- LangSmith trace integration.
- Artifact management UI.

**Out of scope:**

- Native mobile apps.
- Synchronous agent execution (all runs are asynchronous via BullMQ).
- Real-time collaborative editing of reports.
- Billing integration (track usage but no payment processing in this phase).
