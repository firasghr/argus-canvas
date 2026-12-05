import type {
  Project,
  ProjectConversation,
  ProjectConversations,
} from "#/api/projects-service/projects-service.api";
import { type ReviewProject, type ReviewSessionSummary } from "./review-api";

export function asProject(project: ReviewProject): Project {
  return {
    ...project,
    description: "",
    coordinator_conversation_id: null,
    worker_agent_profile_id: null,
    updated_at: project.created_at,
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
      .filter((session) => session.project_id === projectId)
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
