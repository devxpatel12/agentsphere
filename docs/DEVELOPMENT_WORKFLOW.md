# AgentSphere — Development Workflow

**Version:** 0.1 — Architecture stage  
**Last updated:** 2026-12-03

---

## 1. Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | ≥ 20.10.0 | `nvm install 22` |
| pnpm | 12.x | `npm i -g pnpm` |
| Docker Desktop | latest | docker.com |

---

## 2. Known Issues to Fix Before Development Begins

These must be resolved during the first implementation sprint before any feature work starts.

### 2a. Fix `pnpm-workspace.yaml`

The file is currently missing the `packages:` declaration. Without it, workspace packages are not linked.

Replace the contents with:

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

(Remove the existing broken `allowBuilds` block.)

### 2b. Convert `apps/web` from sub-repository to workspace member

`apps/web` has its own `.git` directory and lock file. It was bootstrapped as a standalone app and must be integrated into the monorepo.

Steps:
1. Remove `apps/web/.git` (after confirming no uncommitted changes you need to keep).
2. Remove `apps/web/pnpm-lock.yaml` and `apps/web/pnpm-workspace.yaml`.
3. Update `apps/web/package.json` to reference internal packages as workspace dependencies when needed.
4. Run `pnpm install` from the repo root.

### 2c. Fix `docker-compose.yml`

Current file has `POSTGRES_USER=mcp` duplicated (should have `POSTGRES_PASSWORD`), and is missing Redis and MinIO services.

Replace with:

```yaml
services:
  postgres:
    image: postgres:17-alpine
    container_name: agentsphere-postgres
    restart: unless-stopped
    ports:
      - "5432:5432"
    environment:
      - POSTGRES_USER=agentsphere
      - POSTGRES_PASSWORD=agentsphere_dev
      - POSTGRES_DB=agentsphere
    volumes:
      - pg_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    container_name: agentsphere-redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data

  minio:
    image: minio/minio:latest
    container_name: agentsphere-minio
    restart: unless-stopped
    ports:
      - "9000:9000"
      - "9001:9001"
    environment:
      - MINIO_ROOT_USER=agentsphere
      - MINIO_ROOT_PASSWORD=agentsphere_dev
    command: server /data --console-address ":9001"
    volumes:
      - minio_data:/data

volumes:
  pg_data:
  redis_data:
  minio_data:
```

### 2d. Fix root `package.json` dependencies

Add missing `deepagents` peer dependencies and fix `@types/node`:

```json
{
  "dependencies": {
    "@langchain/langgraph": "^1.7.6",
    "@langchain/langgraph-sdk": "^1.17.0",
    "@langchain/langgraph-checkpoint": "^1.2.3",
    "langsmith": "^0.14.3"
  },
  "devDependencies": {
    "@types/node": "^22"
  }
}
```

### 2e. Read Next.js 16 docs before writing Next.js code

```bash
# Read the Next.js 16 App Router docs before writing frontend code
cat apps/web/node_modules/next/dist/docs/01-app/index.md
```

---

## 3. Local Setup

```bash
# 1. Clone
git clone <repo>
cd agentsphere

# 2. Install dependencies (from root — after fixing workspace config)
pnpm install

# 3. Start infrastructure
docker compose up -d

# 4. Copy and populate environment variables
cp .env.example .env
# edit .env with your OPENAI_API_KEY, CLERK_* keys, etc.

# 5. Run database migrations
pnpm --filter packages/database migrate

# 6. Start development servers
pnpm dev        # starts all apps/packages in watch mode
```

---

## 4. Development Commands

```bash
# Start all
pnpm dev

# Start specific app
pnpm --filter apps/web dev
pnpm --filter apps/api dev
pnpm --filter apps/worker dev

# Type check all
pnpm typecheck

# Lint all
pnpm lint

# Test all
pnpm test

# Integration tests (needs Docker)
pnpm test:integration

# Generate Drizzle migration
pnpm --filter packages/database generate

# Apply migrations
pnpm --filter packages/database migrate
```

---

## 5. Environment Variables

```bash
# .env.example

# OpenAI
OPENAI_API_KEY=

# Clerk
CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
CLERK_WEBHOOK_SECRET=

# Database
DATABASE_URL=postgresql://agentsphere:agentsphere_dev@localhost:5432/agentsphere

# Redis
REDIS_URL=redis://localhost:6379

# Object Storage
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=agentsphere
S3_SECRET_KEY=agentsphere_dev
S3_BUCKET=agentsphere
S3_REGION=us-east-1

# LangSmith (optional for local dev)
LANGCHAIN_TRACING_V2=false
LANGCHAIN_API_KEY=
LANGCHAIN_PROJECT=agentsphere

# Internal MCP server URLs
MCP_SEARCH_URL=http://localhost:3100/mcp
```

---

## 6. Branch Strategy

- `main` — production-ready. Direct pushes prohibited.
- `dev` — integration branch for completed features.
- Feature branches: `feat/<short-description>`.
- Bug branches: `fix/<short-description>`.

Pull requests require:
- Type check pass.
- Lint pass.
- Tests pass.
- One review.

---

## 7. Package Addition Policy

Before adding a dependency:
1. Check official documentation for the actual API.
2. Verify it's maintained (last release < 12 months, issues responded to).
3. Check compatibility with existing peer dependency constraints.
4. Add to the most specific package that needs it (`packages/database`, not root).
5. Document the reason in the PR description.
