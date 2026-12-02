# AgentSphere — Database Design

**Version:** 0.1 — Architecture stage  
**Last updated:** 2026-12-03  
**Engine:** PostgreSQL 17  
**ORM:** Drizzle ORM 0.45.4

---

## 1. Schema Overview

```
organizations (Clerk org ID as PK)
    └── organization_members
    └── projects
          └── research_runs
                └── run_events
                └── research_notes
                └── artifacts
                └── approval_requests
    └── mcp_connections
    └── usage_records
users (Clerk user ID as PK)
```

---

## 2. Table Definitions

### `organizations`

```sql
CREATE TABLE organizations (
  id           TEXT PRIMARY KEY,         -- Clerk org ID (org_xxx)
  name         TEXT NOT NULL,
  slug         TEXT NOT NULL UNIQUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

The `id` is the Clerk Organization ID, not a generated UUID. This avoids a lookup join on every authenticated request.

### `users`

```sql
CREATE TABLE users (
  id           TEXT PRIMARY KEY,         -- Clerk user ID (user_xxx)
  email        TEXT NOT NULL,
  display_name TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### `organization_members`

```sql
CREATE TABLE organization_members (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id      TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('member', 'admin')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (org_id, user_id)
);

CREATE INDEX idx_org_members_org_id ON organization_members(org_id);
CREATE INDEX idx_org_members_user_id ON organization_members(user_id);
```

### `projects`

```sql
CREATE TABLE projects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id      TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by  TEXT NOT NULL REFERENCES users(id),
  title       TEXT NOT NULL,
  description TEXT,
  status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_projects_org_id ON projects(org_id);
CREATE INDEX idx_projects_org_status ON projects(org_id, status);
```

### `research_runs`

```sql
CREATE TABLE research_runs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id          TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  created_by      TEXT NOT NULL REFERENCES users(id),
  objective       TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'queued'
                    CHECK (status IN ('queued', 'running', 'awaiting_approval',
                                      'completed', 'failed', 'cancelled', 'timed_out')),
  model_config    JSONB NOT NULL DEFAULT '{}',
  error_message   TEXT,
  started_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_runs_project_id ON research_runs(project_id);
CREATE INDEX idx_runs_org_status ON research_runs(org_id, status);
CREATE INDEX idx_runs_org_created ON research_runs(org_id, created_at DESC);
```

### `run_events`

```sql
CREATE TABLE run_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id      UUID NOT NULL REFERENCES research_runs(id) ON DELETE CASCADE,
  org_id      TEXT NOT NULL,              -- denormalised for query efficiency
  event_type  TEXT NOT NULL,
  payload     JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_run_events_run_id ON run_events(run_id, created_at ASC);
```

Events are append-only. Never updated. The `payload` schema matches the SSE event types defined in SYSTEM_DESIGN.md.

### `research_notes`

```sql
CREATE TABLE research_notes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id      UUID NOT NULL REFERENCES research_runs(id) ON DELETE CASCADE,
  org_id      TEXT NOT NULL,
  title       TEXT NOT NULL,
  content     TEXT NOT NULL,
  source_url  TEXT,
  confidence  REAL CHECK (confidence >= 0 AND confidence <= 1),
  tags        TEXT[] NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notes_run_id ON research_notes(run_id);
CREATE INDEX idx_notes_org_id ON research_notes(org_id);
```

### `artifacts`

```sql
CREATE TABLE artifacts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id        UUID NOT NULL REFERENCES research_runs(id) ON DELETE CASCADE,
  org_id        TEXT NOT NULL,
  artifact_type TEXT NOT NULL CHECK (artifact_type IN ('report_md', 'report_pdf', 'file')),
  storage_key   TEXT NOT NULL,            -- S3 object key
  filename      TEXT NOT NULL,
  size_bytes    INTEGER,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_artifacts_run_id ON artifacts(run_id);
```

### `approval_requests`

```sql
CREATE TABLE approval_requests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id          UUID NOT NULL REFERENCES research_runs(id) ON DELETE CASCADE,
  org_id          TEXT NOT NULL,
  action          TEXT NOT NULL,          -- human-readable description of the action
  context         JSONB NOT NULL DEFAULT '{}',
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'approved', 'rejected', 'timed_out')),
  decided_by      TEXT REFERENCES users(id),
  decided_at      TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ NOT NULL,   -- created_at + 24h
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_approvals_run_id ON approval_requests(run_id);
CREATE INDEX idx_approvals_org_pending ON approval_requests(org_id, status)
  WHERE status = 'pending';
```

### `mcp_connections`

```sql
CREATE TABLE mcp_connections (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id      TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by  TEXT NOT NULL REFERENCES users(id),
  name        TEXT NOT NULL,
  server_url  TEXT NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (org_id, name)
);

CREATE INDEX idx_mcp_connections_org ON mcp_connections(org_id) WHERE is_active = TRUE;
```

Server URLs are validated against an allowlist before storage and before each connection (SSRF protection).

### `usage_records`

```sql
CREATE TABLE usage_records (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id          UUID NOT NULL REFERENCES research_runs(id) ON DELETE CASCADE,
  org_id          TEXT NOT NULL,
  model           TEXT NOT NULL,
  prompt_tokens   INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
  recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_usage_run_id ON usage_records(run_id);
CREATE INDEX idx_usage_org_id ON usage_records(org_id, recorded_at DESC);
```

One record per model invocation. Multiple records per run are expected.

---

## 3. Tenant Isolation Rules

1. Every table with tenant data has an `org_id` column.
2. Every repository method accepts `orgId` as an explicit parameter and includes it in every WHERE clause.
3. The `orgId` is extracted from the validated Clerk JWT server-side. It is never trusted from the request body.
4. Row-level security (PostgreSQL RLS) is not used in Phase 1 — isolation is enforced at the application layer. RLS can be added in a later phase as a defence-in-depth measure.

---

## 4. Migration Strategy

- Migrations live in `packages/database/migrations/`.
- Drizzle Kit generates migration files from schema changes.
- Migrations are run with `drizzle-kit migrate` before each deployment.
- The migration history is tracked in the `__drizzle_migrations` table.
- Never modify production schema manually.
- Every schema change requires a migration file committed with the application code.

---

## 5. Connection Management

- The `db` client in `packages/database/src/client.ts` uses a connection pool (via `postgres` driver).
- Pool size: 10 connections max per process (configurable via `DATABASE_POOL_SIZE` env var).
- The worker process and the API process each have their own pool.
- Transactions are used for multi-table writes.
