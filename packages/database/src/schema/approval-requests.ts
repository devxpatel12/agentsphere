import { pgTable, text, timestamp, uuid, jsonb, check, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { researchRuns } from "./research-runs.js";
import { users } from "./users.js";

export const approvalRequests = pgTable(
  "approval_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    runId: uuid("run_id")
      .notNull()
      .references(() => researchRuns.id, { onDelete: "cascade" }),
    orgId: text("org_id").notNull(),
    action: text("action").notNull(),
    context: jsonb("context").notNull().default({}),
    status: text("status").notNull().default("pending"),
    decidedBy: text("decided_by").references(() => users.id),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_approvals_run_id").on(table.runId),
    index("idx_approvals_org_pending").on(table.orgId, table.status),
    check(
      "chk_approval_status",
      sql`${table.status} IN ('pending', 'approved', 'rejected', 'timed_out')`,
    ),
  ],
);

export type ApprovalRequest = typeof approvalRequests.$inferSelect;
export type NewApprovalRequest = typeof approvalRequests.$inferInsert;
