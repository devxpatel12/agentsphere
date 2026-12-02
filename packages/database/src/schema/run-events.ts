import { pgTable, text, timestamp, uuid, jsonb, index } from "drizzle-orm/pg-core";
import { researchRuns } from "./research-runs.js";

export const runEvents = pgTable(
  "run_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    runId: uuid("run_id")
      .notNull()
      .references(() => researchRuns.id, { onDelete: "cascade" }),
    // Denormalised for query efficiency — avoids a join when replaying events.
    orgId: text("org_id").notNull(),
    eventType: text("event_type").notNull(),
    payload: jsonb("payload").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_run_events_run_id").on(table.runId, table.createdAt)],
);

export type RunEvent = typeof runEvents.$inferSelect;
export type NewRunEvent = typeof runEvents.$inferInsert;
