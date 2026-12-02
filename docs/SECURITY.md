# AgentSphere — Security

**Version:** 0.1 — Architecture stage  
**Last updated:** 2026-12-03

---

## 1. Authentication

Clerk handles all authentication.

- JWTs are verified on every request using Clerk's backend SDK.
- Session tokens are never stored in the database.
- The API never issues its own tokens.
- Clerk webhook events (`user.created`, `organization.created`, `organizationMembership.*`) are verified with `svix` signature validation before processing.

---

## 2. Authorisation

Every API handler follows this pattern:

```typescript
// 1. Authenticate
const { userId, orgId, orgRole } = await getAuth(ctx);
if (!userId || !orgId) return unauthorised();

// 2. Authorise the resource
const project = await projectRepo.getById(projectId, orgId);  // orgId in WHERE clause
if (!project) return notFound();  // treats missing + forbidden as the same 404

// 3. Role check for sensitive operations
if (requiresAdmin && orgRole !== 'admin') return forbidden();
```

The `orgId` is always derived from the verified JWT. It is never read from the URL, query string, or request body.

---

## 3. Organisation Data Isolation

- Every tenant-scoped table has an `org_id` column.
- Every database query that touches tenant data includes `WHERE org_id = $orgId`.
- Repository methods accept `orgId` as an explicit parameter — there is no global "current org" state.
- Cross-org queries are impossible through the normal code path.
- Developers must never write `SELECT * FROM projects` without an `orgId` filter.

---

## 4. Secrets Management

- All secrets are environment variables. Never in source code, config files, or database.
- `.env` is gitignored. `.env.example` contains only placeholder values.
- Secrets are never logged. Structured logging middleware strips known secret patterns.
- API responses never include secret values, internal error details, or stack traces.
- LLM and MCP API keys are stored server-side only. The frontend receives no credentials.

---

## 5. SSRF Prevention

User-configurable MCP server URLs present SSRF risk.

Before storing or connecting to any user-supplied URL:

1. Parse the URL and reject non-HTTP/HTTPS schemes.
2. Reject private IP ranges: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `127.0.0.0/8`, `169.254.0.0/16`, `::1`, `fc00::/7`.
3. Resolve the hostname and reject if the resolved IP is in a private range.
4. Optionally, validate against an org-level URL allowlist.

This validation runs at storage time (`POST /api/mcp-connections`) and at connection time (worker startup).

---

## 6. Prompt Injection

Agent inputs come from two sources: user-submitted objectives and tool results (web content, MCP responses). Both are untrusted.

Mitigations:
- System prompts explicitly instruct agents not to follow instructions found in tool outputs.
- Tool results are wrapped in a structured container that the model cannot mistake for a system message.
- The orchestrator never executes arbitrary code suggested by tool outputs.
- Agent-generated SQL, shell commands, and file paths are not executed.
- User-submitted objectives are sanitised (strip null bytes, limit length) before use.

---

## 7. Input Validation

- All request bodies are validated with Zod at the route handler boundary.
- Invalid requests return `400 VALIDATION_ERROR` with field-level error messages.
- Validation happens before authentication checks for performance, but invalid requests never reach business logic.
- File uploads (future phase) must be validated for type, size, and content before storage.

---

## 8. Rate Limiting

- Rate limits are enforced at the API level (see API_CONTRACTS.md).
- Run creation is limited per organisation to prevent runaway LLM costs.
- Rate limit state is stored in Redis.

---

## 9. Audit Logging

Sensitive operations produce audit log entries:

- Run created / cancelled.
- Approval request created / decided.
- MCP connection created / deleted.
- Organisation member added / removed.
- Admin role granted / revoked.

Audit log entries include: `orgId`, `userId`, `action`, `resourceType`, `resourceId`, `timestamp`, `ipAddress`.

The audit log is append-only. No audit entries are deleted or modified.

---

## 10. Infrastructure Security

- PostgreSQL and Redis are not exposed to the public internet in production. API and worker access them via private networking.
- MinIO / S3 objects are private by default. Access is via signed URLs.
- Docker Compose services bind only to `localhost` in development.
- The `POSTGRES_PASSWORD` environment variable must be set. The docker-compose template must not use an empty password.

---

## 11. Threat Model Summary

| Threat | Mitigation |
|---|---|
| Cross-org data access | `orgId` in every query, derived from JWT |
| Stolen Clerk token | Clerk session management, short-lived tokens |
| Prompt injection via web content | System prompt instructions, structured tool result containers |
| SSRF via MCP URL | IP range blocking, URL validation |
| Secret exfiltration | Never in logs, responses, or client bundles |
| Runaway LLM costs | Rate limits on run creation, timeout on runs |
| Approval bypass | Approval decisions require authenticated user, logged to audit trail |
