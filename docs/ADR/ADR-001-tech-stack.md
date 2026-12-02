# ADR-001 — Technology Stack Selection

**Date:** 2026-12-03  
**Status:** Accepted

---

## Context

AgentSphere is a multi-organisation SaaS platform for AI-driven research. We need to select a technology stack that supports:
- Complex, long-running background jobs (agent execution).
- Real-time progress streaming.
- Multi-tenant data isolation.
- LLM and MCP tool integration.
- A polished developer-focused UI.

## Decisions

### TypeScript throughout

**Decision:** TypeScript 7, strict mode, across all packages.

**Reason:** Strong typing across package boundaries catches integration errors early. TypeScript 7 is now stable (released late 2025). The LangChain / LangGraph ecosystem has first-class TypeScript support.

### pnpm workspaces monorepo

**Decision:** Single repository with pnpm workspaces. Packages: `apps/web`, `apps/api`, `apps/worker`, `packages/agent`, `packages/mcp-servers`, `packages/database`, `packages/shared`, `packages/ui`.

**Reason:** Keeps shared types and contracts in a single repo, enforces dependency direction, and simplifies cross-package refactors. A microservices split is premature for this stage.

### Next.js 16 (App Router)

**Decision:** Next.js 16 with App Router for the frontend.

**Reason:** App Router Server Components reduce client bundle size. Next.js 16 is the current stable version. **Note:** Breaking changes from prior versions — read `node_modules/next/dist/docs/` before writing code.

### Hono.js for API

**Decision:** Hono.js for `apps/api`.

**Reason:** Lightweight, Web Standards-based, excellent TypeScript support, runs in Node.js and edge runtimes. Well-suited for a backend that is primarily an authenticated BullMQ gateway and SSE relay.

### PostgreSQL + Drizzle ORM

**Decision:** PostgreSQL 17 as the source of truth. Drizzle ORM for type-safe queries and migrations.

**Reason:** Drizzle provides TypeScript-native query building without the overhead of an ORM abstraction layer. Migrations are first-class. PostgreSQL offers JSON/JSONB for event payloads, full-text search for future note querying.

### BullMQ + Redis for background jobs

**Decision:** BullMQ with Redis for agent run execution.

**Reason:** Agent runs are long-running, potentially minutes. They must be asynchronous, recoverable, and observable. BullMQ handles retries, priorities, and job state management. Redis is already required for SSE pub/sub.

### Clerk for authentication

**Decision:** Clerk for user auth and organisation management.

**Reason:** Clerk Organizations maps directly to the multi-tenancy model. Avoids building auth from scratch (password management, MFA, session rotation). The Clerk org ID serves as the tenant anchor in the database.

## Alternatives considered

| Alternative | Reason not chosen |
|---|---|
| Turborepo for monorepo | pnpm workspaces is sufficient; Turborepo adds build caching complexity not yet needed |
| Express or Fastify | Hono is lighter and more modern for this use case |
| Prisma ORM | Drizzle is lighter, SQL-closer, and avoids Prisma's migration friction |
| Auth.js / NextAuth | Clerk's org management avoids building multi-tenancy primitives |
| AWS SQS | BullMQ + Redis is simpler for self-hosted and matches the existing Redis requirement |
