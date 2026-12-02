# ADR-003 — Custom MCP Servers: FastMCP

**Date:** 2026-12-03  
**Status:** Accepted

---

## Context

AgentSphere needs custom MCP servers to expose internal capabilities (search, document retrieval, internal data access) to agents. The MCP server framework should:
- Be TypeScript-native.
- Support tool, resource, and prompt definitions.
- Integrate with `@langchain/mcp-adapters` on the client side.
- Be lightweight and testable.

## Decision

**Use FastMCP (`fastmcp` v4.30.5) as the framework for all custom MCP servers in `packages/mcp-servers`.**

FastMCP is a TypeScript-native MCP server framework (`github.com/punkpeye/fastmcp`). It provides a clean API for defining tools with Zod schemas, resources, and prompts. Servers are started with `server.start()` and are independently deployable.

## Consequences

**Positive:**
- TypeScript-native with Zod schema validation built in.
- Simple API: `server.addTool({ name, description, parameters, execute })`.
- Compatible with `@langchain/mcp-adapters`'s `MCPAdapter` as a server endpoint.
- Independently deployable — each server can be a separate process.

**Rules for all FastMCP servers in this project:**
- Tool handlers must be thin: validate input, call a service, return a result.
- Business logic lives in service classes, never in tool handlers.
- Never expose unrestricted database operations via a tool.
- Every argument validated with Zod.
- Return predictable structures, not raw DB rows.

## Alternatives considered

| Alternative | Reason not chosen |
|---|---|
| Python FastMCP | TypeScript stack; would require Python sidecar process |
| `@modelcontextprotocol/sdk` directly | More boilerplate; FastMCP wraps it cleanly |
| Custom HTTP endpoints | Not MCP-compliant; would not work with `MCPAdapter` |
