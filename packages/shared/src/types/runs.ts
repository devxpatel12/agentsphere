export type RunStatus =
  | "queued"
  | "running"
  | "awaiting_approval"
  | "completed"
  | "failed"
  | "cancelled"
  | "timed_out";

export interface ResearchRun {
  id: string;
  orgId: string;
  projectId: string;
  createdBy: string;
  objective: string;
  status: RunStatus;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface ResearchNote {
  id: string;
  runId: string;
  title: string;
  content: string;
  sourceUrl: string | null;
  confidence: number | null;
  tags: string[];
  createdAt: string;
}

export interface Artifact {
  id: string;
  runId: string;
  artifactType: "report_md" | "report_pdf" | "file";
  filename: string;
  sizeBytes: number | null;
  createdAt: string;
}

export interface ApprovalRequest {
  id: string;
  runId: string;
  action: string;
  context: Record<string, unknown>;
  status: "pending" | "approved" | "rejected" | "timed_out";
  decidedBy: string | null;
  decidedAt: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface UsageSummary {
  totalPromptTokens: number;
  totalCompletionTokens: number;
  estimatedCostUsd: number;
}

export interface ResearchRunDetail extends ResearchRun {
  notes: ResearchNote[];
  artifacts: Artifact[];
  usageSummary: UsageSummary;
}

export interface CreateRunInput {
  objective: string;
  modelConfig?: {
    model?: string;
  };
}

/** SSE event types streamed from /api/runs/:runId/events */
export type RunEvent =
  | { type: "run.started"; runId: string; timestamp: string }
  | { type: "agent.thinking"; runId: string; agentName: string; summary: string }
  | { type: "tool.called"; runId: string; toolName: string; inputSummary: string }
  | { type: "tool.result"; runId: string; toolName: string; resultSummary: string }
  | { type: "note.saved"; runId: string; noteId: string; title: string }
  | {
      type: "approval.requested";
      runId: string;
      approvalId: string;
      action: string;
      context: string;
    }
  | {
      type: "approval.resolved";
      runId: string;
      approvalId: string;
      decision: "approved" | "rejected";
    }
  | { type: "run.completed"; runId: string; artifactId?: string }
  | { type: "run.failed"; runId: string; error: string };
