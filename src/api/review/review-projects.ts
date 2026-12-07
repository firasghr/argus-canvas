import type {
  Project,
  ProjectConversation,
  ProjectConversations,
} from "#/api/projects-service/projects-service.api";
import { type ReviewProject, type ReviewSessionSummary } from "./review-api";

type ReviewProjectMeta = { revision: number; archivedAt: string | null };

export function reviewProjectMeta(
  project?: Project,
): ReviewProjectMeta | undefined {
  if (project && "review" in project)
    return (project as Project & { review: ReviewProjectMeta }).review;
  return undefined;
}

export function asProject(
  project: ReviewProject,
): Project & { review: ReviewProjectMeta } {
  return {
    ...project,
    description: project.description ?? "",
    coordinator_conversation_id: null,
    worker_agent_profile_id: null,
    updated_at: project.updated_at ?? project.created_at,
    review: {
      revision: project.revision ?? 0,
      archivedAt: project.archived_at ?? null,
    },
  };
}

export function asProjectBoard(
  projectId: string,
  sessions: ReviewSessionSummary[],
): ProjectConversations {
  return {
    project_id: projectId,
    coordinator: null,
    conversations: sessions
      .filter(
        (session) =>
          session.project_id === projectId && !session.session_archived_at,
      )
      .map(asProjectConversation),
  };
}

export function asProjectConversation(
  session: ReviewSessionSummary,
): ProjectConversation {
  return {
    conversation_id: session.id,
    title: session.title,
    execution_status: "",
    attention: "idle",
    resolved: null,
    turn: null,
    ask: null,
    pull_requests: [],
    automation_id: null,
    parent_conversation_id: null,
    created_at: session.created_at,
    updated_at: session.updated_at,
  };
}
