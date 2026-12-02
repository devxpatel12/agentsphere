# ADR-002 — Agent Orchestration: deepagents + LangGraph

**Date:** 2026-12-03  
**Status:** Accepted

---

## Context

The agent orchestration layer needs to:
- Manage complex, multi-step agent execution loops.
- Support tool use via MCP.
- Maintain recoverable state (checkpointing) so runs can resume after process restart.
- Support human-in-the-loop approval pausing.
- Be traceable and debuggable.

## Decision

**Use `deepagents` (`createDeepAgent()`) as the agent execution loop, with `@langchain/langgraph` providing stateful checkpointing underneath.**

- `createDeepAgent()` from the `deepagents` package (LangChain AI, `github.com/langchain-ai/deepagentsjs`) provides a clean, controllable agent loop built on LangGraph.
- LangGraph checkpointing (initially `MemorySaver`, later `PostgresSaver`) persists state between steps.
- LangGraph's `interrupt()` mechanism is used to pause execution for human approval.
- `@langchain/mcp-adapters` provides LangChain-compatible tools from MCP servers.

## Consequences

**Positive:**
- `createDeepAgent()` abstracts LangGraph's `StateGraph` construction, reducing boilerplate.
- LangGraph's native checkpointing and interrupt are battle-tested patterns for recoverable agent loops.
- The PoC at `packages/agent/src/index.ts` already validates this pattern works.
- LangSmith traces are captured automatically.

**Risks and mitigations:**
- `deepagents` v1.17.1 is a relatively new package. Peer dependency requirements are extensive (`@langchain/langgraph-sdk`, `@langchain/langgraph-checkpoint`, `langsmith`). These must all be added to the root `package.json`.
- LangGraph's `PostgresSaver` is required for production recovery but is a Phase 2 concern. Phase 1 uses `MemorySaver` and accepts that runs are not recoverable across process restarts.
- If `deepagents` does not expose sufficient control over the LangGraph graph structure, we fall back to building the `StateGraph` directly with `@langchain/langgraph`.

## Alternatives considered

| Alternative | Reason not chosen |
|---|---|
| LangGraph StateGraph directly | More boilerplate, deepagents already wraps it well |
| Vercel AI SDK | No LangGraph checkpointing support |
| Custom agent loop | Reinvents what LangGraph already solves for state + persistence |
