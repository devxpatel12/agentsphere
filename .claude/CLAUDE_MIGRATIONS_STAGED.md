# Staged CLAUDE.md Migrations

Once the monorepo directory structure is created, move these sections from the
root CLAUDE.md into package-level files. Package-level CLAUDE.md files load
only when Claude works with files inside that directory, saving ~1,239 est.
tokens of always-resident context per session.

## packages/agent/CLAUDE.md ← CLAUDE.md §5

Move "## 5. AI Agent Engineering Rules" (and its full content) here.

## packages/mcp-servers/CLAUDE.md ← CLAUDE.md §6

Move "## 6. MCP Engineering Rules" (and its full content) here.

## apps/api/CLAUDE.md ← CLAUDE.md §7

Move "## 7. Backend Engineering Rules" (and its full content) here.

## apps/web/CLAUDE.md ← CLAUDE.md §8

Move "## 8. Frontend Engineering Rules" (and its full content) here.

## packages/database/CLAUDE.md ← CLAUDE.md §10

Move "## 10. Database Engineering Rules" (and its full content) here.

---
After moving all five sections, delete this file and re-run /doctor to verify.
