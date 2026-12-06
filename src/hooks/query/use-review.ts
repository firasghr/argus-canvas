import { useQuery, useQueryClient } from "@tanstack/react-query";
import { projectIdKey } from "#/api/projects-service/projects-service.api";
import { reviewApi } from "#/api/review/review-api";
import { ARGUS_REVIEW } from "#/utils/review-mode";

export const reviewSessionsKey = ["argus-review", "sessions"] as const;
export const reviewSessionKey = (projectId?: string, sessionId?: string) =>
  ["argus-review", "session", projectId, sessionId] as const;
export const reviewKnowledgeKey = (project: string) =>
  ["argus-review", "knowledge", project] as const;
export function useReviewDiscussionModel(enabled = true) {
  return useQuery({
    queryKey: ["argus-review", "model-settings"],
    queryFn: ({ signal }) => reviewApi.modelSettings(signal),
    enabled,
    retry: false,
    meta: { disableToast: true },
  });
}

export function useReviewKnowledge(project: string, enabled = true) {
  return useQuery({
    queryKey: reviewKnowledgeKey(project),
    queryFn: ({ signal }) => reviewApi.knowledge(project, signal),
    enabled,
    retry: false,
    meta: { disableToast: true },
  });
}

export function useReviewSessions(enabled = true) {
  return useQuery({
    queryKey: reviewSessionsKey,
    queryFn: ({ signal }) => reviewApi.sessions(signal),
    enabled: ARGUS_REVIEW && enabled,
    staleTime: 10_000,
    retry: false,
    meta: { disableToast: true },
  });
}

export function useReviewSession(conversationId?: string | null) {
  const catalog = useReviewSessions(Boolean(conversationId));
  const session = catalog.data?.find(
    (item) => projectIdKey(item.id) === projectIdKey(conversationId ?? ""),
  );
  const history = useQuery({
    queryKey: reviewSessionKey(session?.project_id, session?.id),
    queryFn: ({ signal }) =>
      reviewApi.session(session!.project_id, session!.id, signal),
    enabled: Boolean(session),
    retry: false,
    meta: { disableToast: true },
    refetchInterval: (query) =>
      query.state.data?.messages.some(
        (entry) => entry.kind === "turn" && entry.status === "pending",
      )
        ? 600
        : false,
  });

  return {
    session,
    history,
    isLoading: catalog.isLoading || history.isLoading,
    isError: catalog.isError || history.isError,
    isNotFound: catalog.isSuccess && !session,
  };
}

export function useRefreshReviewSessions() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: reviewSessionsKey }),
      queryClient.invalidateQueries({ queryKey: ["projects"] }),
    ]);
}
