import { pgTable, text, timestamp, uuid, jsonb, check, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizations } from "./organizations.js";
import { projects } from "./projects.js";
import { users } from "./users.js";

export const RUN_STATUSES = [
  "queued",
  "running",
  "awaiting_approval",
  "completed",
  "failed",
  "cancelled",
  "timed_out",
] as const;

export type RunStatus = (typeof RUN_STATUSES)[number];

export const researchRuns = pgTable(
  "research_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: text("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    objective: text("objective").notNull(),
    status: text("status").$type<RunStatus>().notNull().default("queued"),
    modelConfig: jsonb("model_config").notNull().default({}),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_runs_project_id").on(table.projectId),
    index("idx_runs_org_status").on(table.orgId, table.status),
    index("idx_runs_org_created").on(table.orgId, table.createdAt),
    check(
      "chk_run_status",
      sql`${table.status} IN ('queued','running','awaiting_approval','completed','failed','cancelled','timed_out')`,
    ),
  ],
);

export type ResearchRun = typeof researchRuns.$inferSelect;
export type NewResearchRun = typeof researchRuns.$inferInsert;
