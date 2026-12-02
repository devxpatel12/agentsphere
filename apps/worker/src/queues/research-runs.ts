import { Worker, Queue } from "bullmq";
import type { ConnectionOptions } from "bullmq";

export const RESEARCH_RUNS_QUEUE = "research-runs";

export interface ResearchRunJobData {
  runId: string;
  orgId: string;
  userId: string;
  projectId: string;
}

export function createResearchRunsQueue(connection: ConnectionOptions) {
  return new Queue<ResearchRunJobData>(RESEARCH_RUNS_QUEUE, { connection });
}

export function createResearchRunsWorker(
  connection: ConnectionOptions,
  processor: (job: { data: ResearchRunJobData }) => Promise<void>,
) {
  return new Worker<ResearchRunJobData>(
    RESEARCH_RUNS_QUEUE,
    async (job) => {
      await processor(job);
    },
    {
      connection,
      concurrency: parseInt(process.env["WORKER_CONCURRENCY"] ?? "2", 10),
    },
  );
}
