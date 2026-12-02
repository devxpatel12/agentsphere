import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";

const databaseUrl = process.env["DATABASE_URL"];
if (!databaseUrl) {
  throw new Error("DATABASE_URL environment variable is required");
}

const poolSize = process.env["DATABASE_POOL_SIZE"]
  ? parseInt(process.env["DATABASE_POOL_SIZE"], 10)
  : 10;

const queryClient = postgres(databaseUrl, {
  max: poolSize,
  idle_timeout: 30,
  connect_timeout: 10,
});

export const db = drizzle(queryClient, { schema });

export type Db = typeof db;
