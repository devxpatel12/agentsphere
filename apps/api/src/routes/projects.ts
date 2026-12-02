import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { requireAuth } from "../middleware/auth.js";
import { successResponse, notFound, errorResponse } from "../lib/errors.js";
import {
  createProjectSchema,
  updateProjectSchema,
  projectIdParamSchema,
  listQuerySchema,
} from "@agentsphere/shared";

export const projectRoutes = new Hono();

projectRoutes.use("*", requireAuth);

projectRoutes.get("/", zValidator("query", listQuerySchema), async (c) => {
  const { orgId } = c.get("auth");
  const { limit, offset } = c.req.valid("query");

  // TODO: implement repository call
  void orgId;
  void limit;
  void offset;

  return successResponse(c, { projects: [], total: 0, limit, offset, hasMore: false });
});

projectRoutes.post("/", zValidator("json", createProjectSchema), async (c) => {
  const { orgId, userId } = c.get("auth");
  const input = c.req.valid("json");

  // TODO: implement repository call
  void orgId;
  void userId;
  void input;

  return errorResponse(c, 500, "INTERNAL_ERROR", "Not yet implemented.");
});

projectRoutes.get("/:projectId", zValidator("param", projectIdParamSchema), async (c) => {
  const { orgId } = c.get("auth");
  const { projectId } = c.req.valid("param");

  // TODO: implement repository call
  void orgId;
  void projectId;

  return notFound(c, "Project");
});

projectRoutes.patch(
  "/:projectId",
  zValidator("param", projectIdParamSchema),
  zValidator("json", updateProjectSchema),
  async (c) => {
    const { orgId } = c.get("auth");
    const { projectId } = c.req.valid("param");
    const input = c.req.valid("json");

    void orgId;
    void projectId;
    void input;

    return notFound(c, "Project");
  },
);

projectRoutes.delete("/:projectId", zValidator("param", projectIdParamSchema), async (c) => {
  const { orgId, orgRole } = c.get("auth");
  const { projectId } = c.req.valid("param");

  void orgId;
  void projectId;

  if (orgRole !== "org:admin") {
    return errorResponse(c, 403, "FORBIDDEN", "Only organisation admins can archive projects.");
  }

  return notFound(c, "Project");
});
