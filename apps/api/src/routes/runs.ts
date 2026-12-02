import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { successResponse, notFound, errorResponse } from "../lib/errors.js";
import {
  createRunSchema,
  runIdParamSchema,
  approvalDecisionSchema,
  projectIdParamSchema,
  listQuerySchema,
} from "@agentsphere/shared";

const projectRunParamSchema = projectIdParamSchema.extend({
  projectId: z.string().uuid(),
});

const approvalParamSchema = runIdParamSchema.extend({
  approvalId: z.string().uuid(),
});

export const runRoutes = new Hono();

runRoutes.use("*", requireAuth);

// List runs for a project
runRoutes.get(
  "/projects/:projectId/runs",
  zValidator("param", projectRunParamSchema),
  zValidator("query", listQuerySchema),
  async (c) => {
    const { orgId } = c.get("auth");
    const { projectId } = c.req.valid("param");
    const { limit, offset } = c.req.valid("query");

    void orgId;
    void projectId;
    void limit;
    void offset;

    return successResponse(c, { runs: [], total: 0, limit, offset, hasMore: false });
  },
);

// Start a run
runRoutes.post(
  "/projects/:projectId/runs",
  zValidator("param", projectRunParamSchema),
  zValidator("json", createRunSchema),
  async (c) => {
    const { orgId, userId } = c.get("auth");
    const { projectId } = c.req.valid("param");
    const input = c.req.valid("json");

    void orgId;
    void userId;
    void projectId;
    void input;

    return errorResponse(c, 500, "INTERNAL_ERROR", "Not yet implemented.");
  },
);

// Get a run
runRoutes.get("/runs/:runId", zValidator("param", runIdParamSchema), async (c) => {
  const { orgId } = c.get("auth");
  const { runId } = c.req.valid("param");

  void orgId;
  void runId;

  return notFound(c, "Run");
});

// Cancel a run
runRoutes.delete("/runs/:runId", zValidator("param", runIdParamSchema), async (c) => {
  const { orgId } = c.get("auth");
  const { runId } = c.req.valid("param");

  void orgId;
  void runId;

  return notFound(c, "Run");
});

// SSE event stream for a run
runRoutes.get("/runs/:runId/events", zValidator("param", runIdParamSchema), async (c) => {
  const { orgId } = c.get("auth");
  const { runId } = c.req.valid("param");

  void orgId;
  void runId;

  // TODO: implement Redis pub/sub subscription and SSE relay
  return c.text("Not yet implemented.", 501);
});

// List notes for a run
runRoutes.get("/runs/:runId/notes", zValidator("param", runIdParamSchema), async (c) => {
  const { orgId } = c.get("auth");
  const { runId } = c.req.valid("param");

  void orgId;
  void runId;

  return successResponse(c, []);
});

// Respond to an approval request
runRoutes.post(
  "/runs/:runId/approvals/:approvalId",
  zValidator("param", approvalParamSchema),
  zValidator("json", approvalDecisionSchema),
  async (c) => {
    const { orgId, userId } = c.get("auth");
    const { runId, approvalId } = c.req.valid("param");
    const { decision } = c.req.valid("json");

    void orgId;
    void userId;
    void runId;
    void approvalId;
    void decision;

    return notFound(c, "Approval request");
  },
);
