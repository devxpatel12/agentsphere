import { z } from "zod";

export const createRunSchema = z.object({
  objective: z
    .string()
    .min(10, "Objective must be at least 10 characters")
    .max(2000, "Objective must be 2000 chars or less"),
  modelConfig: z
    .object({
      model: z.string().optional(),
    })
    .optional(),
});

export const runIdParamSchema = z.object({
  runId: z.string().uuid("runId must be a UUID"),
});

export const approvalDecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
});

export const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type CreateRunSchema = z.infer<typeof createRunSchema>;
export type ApprovalDecisionSchema = z.infer<typeof approvalDecisionSchema>;
export type ListQuerySchema = z.infer<typeof listQuerySchema>;
