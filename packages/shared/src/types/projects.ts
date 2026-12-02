export type ProjectStatus = "active" | "archived";

export interface Project {
  id: string;
  orgId: string;
  createdBy: string;
  title: string;
  description: string | null;
  status: ProjectStatus;
  runCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectInput {
  title: string;
  description?: string;
}

export interface UpdateProjectInput {
  title?: string;
  description?: string;
  status?: ProjectStatus;
}
