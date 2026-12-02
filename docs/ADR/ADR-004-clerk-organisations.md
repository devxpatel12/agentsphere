# ADR-004 — Multi-Tenancy: Clerk Organizations

**Date:** 2026-12-03  
**Status:** Accepted

---

## Context

AgentSphere is a multi-organisation SaaS platform. We need to:
- Authenticate users.
- Manage organisation membership and roles.
- Isolate all data by organisation.
- Not build authentication infrastructure from scratch.

## Decision

**Use Clerk for authentication. Use Clerk Organizations as the tenancy anchor. Store the Clerk org ID directly as the primary key in the `organizations` table.**

- Clerk handles authentication (JWTs, sessions, MFA, social login).
- Clerk Organizations manages org creation, membership, and roles (`member`, `admin`).
- The Clerk org ID (`org_xxx`) is extracted from the verified JWT on every request and used as the `org_id` in every database query.
- The `organizations` table uses the Clerk org ID as its primary key — no UUID mapping table needed.
- Clerk webhook events (`organization.created`, `organizationMembership.*`) keep the local `organizations` and `organization_members` tables in sync.

## Consequences

**Positive:**
- Eliminates custom auth code entirely.
- Clerk's org ID in the JWT means every request carries the tenant identifier with no extra DB lookup.
- Using the Clerk ID as the PK avoids a join table between Clerk IDs and internal UUIDs.

**Risks and mitigations:**
- **Tight coupling to Clerk:** Migrating away from Clerk in the future would require updating every `org_id` column. Accepted — the simplicity is worth it for now. If migration becomes necessary, a mapping layer can be added.
- **Webhook reliability:** Clerk webhooks must be handled idempotently (upsert, not insert) since webhooks can be delivered more than once.
- **Org ID format:** Clerk org IDs begin with `org_`. This is treated as an opaque string in the database. No code should depend on this prefix.

## Alternatives considered

| Alternative | Reason not chosen |
|---|---|
| Auth.js + custom org management | Building org management (invitations, roles, member management) is significant scope |
| Supabase Auth | Supabase's RLS model conflicts with our Hono/Drizzle API layer |
| Custom JWT + internal org table | High auth engineering cost with significant security risk |
