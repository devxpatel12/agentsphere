import { pgTable, text, timestamp, uuid, integer, check, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { researchRuns } from "./research-runs.js";

export const artifacts = pgTable(
  "artifacts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    runId: uuid("run_id")
      .notNull()
      .references(() => researchRuns.id, { onDelete: "cascade" }),
    orgId: text("org_id").notNull(),
    artifactType: text("artifact_type").notNull(),
    storageKey: text("storage_key").notNull(),
    filename: text("filename").notNull(),
    sizeBytes: integer("size_bytes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_artifacts_run_id").on(table.runId),
    check(
      "chk_artifact_type",
      sql`${table.artifactType} IN ('report_md', 'report_pdf', 'file')`,
    ),
  ],
);

export type Artifact = typeof artifacts.$inferSelect;
export type NewArtifact = typeof artifacts.$inferInsert;
