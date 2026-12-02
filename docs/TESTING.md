# AgentSphere — Testing Strategy

**Version:** 0.1 — Architecture stage  
**Last updated:** 2026-12-03

---

## 1. Tools

| Scope | Tool |
|---|---|
| Unit and integration tests | Vitest |
| E2E browser tests | Playwright |
| Agent trace inspection | LangSmith |

---

## 2. Test Layers

### Unit tests

Located alongside the code: `src/feature.test.ts` next to `src/feature.ts`.

Scope:
- Pure functions and business logic.
- Zod schema validation.
- Repository methods (against a real test database — see below).
- Hono route handlers (using Hono's test client).
- Agent tool definitions (input validation, output shape).

External dependencies (OpenAI, MCP servers) are mocked in unit tests.

### Integration tests

Located in `tests/integration/`.

Scope:
- API endpoint flows (auth → validation → DB → response).
- Agent execution with mock LLM responses.
- MCP tool invocation against a real FastMCP server instance.
- BullMQ job processing.

Integration tests run against a real PostgreSQL database (Docker) and real Redis. They do not hit external APIs.

### E2E tests

Located in `tests/e2e/`.

Playwright tests cover:
- Authentication flow (Clerk test mode).
- Create project → start run → view event feed.
- Approval flow (request, approve, verify run resumes).
- Report download.

E2E tests run against the full application stack in Docker Compose (test environment).

---

## 3. Database Testing

Integration and unit tests that touch the database use a dedicated test database (`agentsphere_test`).

Each test file:
1. Runs migrations before the test suite.
2. Wraps each test in a transaction and rolls it back after — no test data persists between tests.

```typescript
// packages/database/src/test-utils.ts
export async function withTestDb<T>(fn: (db: Db) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    const result = await fn(tx);
    throw new RollbackError(); // always roll back
  }).catch((e) => {
    if (e instanceof RollbackError) return result;
    throw e;
  });
}
```

---

## 4. Tenant Isolation Testing

Every repository method must have a test that verifies cross-org isolation:

```typescript
it("does not return projects from another org", async () => {
  const org1 = await createTestOrg();
  const org2 = await createTestOrg();
  await createTestProject({ orgId: org1.id });

  const result = await projectRepo.list({ orgId: org2.id });
  expect(result).toHaveLength(0);
});
```

This test pattern is mandatory for any method that queries tenant-scoped tables.

---

## 5. Agent Testing

### Mocking LLM calls

Do not make real OpenAI calls in automated tests. Use a mock LLM:

```typescript
import { FakeChatModel } from "@langchain/core/utils/testing";
// or define a fixture that returns a fixed sequence of tool calls + final answer
```

### Testing agent tool definitions

Each tool's `execute` function is a plain async function — test it in isolation:

```typescript
it("web_search validates query length", async () => {
  await expect(webSearchTool.execute({ query: "" }))
    .rejects.toThrow(ZodError);
});
```

### Testing approval flow

Use an in-memory approval resolver that auto-approves or auto-rejects based on configuration:

```typescript
const agent = createOrchestratorAgent(tools, {
  approvalResolver: mockApprovalResolver({ decision: "approved" }),
});
```

---

## 6. MCP Tool Testing

Each custom MCP server in `packages/mcp-servers` has integration tests that:

1. Start the FastMCP server in-process.
2. Connect via `MCPAdapter`.
3. Call each tool with valid and invalid inputs.
4. Verify the response structure.

```typescript
it("returns search results for a valid query", async () => {
  const mcp = new MCPAdapter({ servers: { search: { url: testServerUrl } } });
  const tools = await mcp.listTools();
  const searchTool = tools.find((t) => t.name === "web_search")!;
  const result = await searchTool.invoke({ query: "LangGraph checkpointing" });
  expect(result).toMatchObject({ results: expect.any(Array) });
  await mcp.close();
});
```

---

## 7. What Must Always Have Tests

| Feature | Required tests |
|---|---|
| Input validation (Zod schemas) | Valid + invalid inputs |
| Auth middleware | Unauthenticated → 401, wrong org → 403 |
| Tenant isolation | Cross-org query returns empty |
| Run status transitions | Valid transitions succeed, invalid transitions fail |
| Approval flow | Approve → run resumes; Reject → run aborts |
| Rate limiting | Exceeding limit → 429 |
| SSRF URL validation | Private IPs rejected |
| MCP tool input validation | Invalid args → structured error |

---

## 8. Running Tests

```bash
# All unit tests
pnpm test

# Integration tests (requires Docker)
pnpm test:integration

# E2E tests (requires running app stack)
pnpm test:e2e

# Specific package
pnpm --filter packages/database test
```

Never claim tests passed without running them.
