import "dotenv/config";
import { Redis } from "ioredis";
import { createResearchRunsWorker } from "./queues/research-runs.js";

const redisUrl = process.env["REDIS_URL"];
if (!redisUrl) {
  throw new Error("REDIS_URL environment variable is required");
}

const connection = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
});

const worker = createResearchRunsWorker(connection, async (job) => {
  const { runId, orgId } = job.data;
  console.log(`Processing run ${runId} for org ${orgId}`);

  // TODO: invoke packages/agent runResearchAgent() in Phase 2
});

worker.on("completed", (job) => {
  console.log(`Run ${job.data.runId} completed`);
});

worker.on("failed", (job, err) => {
  console.error(`Run ${job?.data.runId} failed:`, err);
});

worker.on("error", (err) => {
  console.error("Worker error:", err);
});

console.log("Worker started");

process.on("SIGTERM", async () => {
  await worker.close();
  connection.disconnect();
  process.exit(0);
});
