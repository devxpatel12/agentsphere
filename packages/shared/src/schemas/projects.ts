import { z } from "zod";

export const createProjectSchema = z.object({
  title: z.string().min(1, "Title is required").max(120, "Title must be 120 chars or less"),
  description: z.string().max(500, "Description must be 500 chars or less").optional(),
});

export const updateProjectSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  description: z.string().max(500).optional(),
  status: z.enum(["active", "archived"]).optional(),
});

export const projectIdParamSchema = z.object({
  projectId: z.string().uuid("projectId must be a UUID"),
});

export type CreateProjectSchema = z.infer<typeof createProjectSchema>;
export type UpdateProjectSchema = z.infer<typeof updateProjectSchema>;
