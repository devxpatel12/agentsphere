import { pgTable, text, timestamp, uuid, real, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { researchRuns } from "./research-runs.js";

export const researchNotes = pgTable(
  "research_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    runId: uuid("run_id")
      .notNull()
      .references(() => researchRuns.id, { onDelete: "cascade" }),
    orgId: text("org_id").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    sourceUrl: text("source_url"),
    confidence: real("confidence"),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_notes_run_id").on(table.runId),
    index("idx_notes_org_id").on(table.orgId),
  ],
);

export type ResearchNote = typeof researchNotes.$inferSelect;
export type NewResearchNote = typeof researchNotes.$inferInsert;
