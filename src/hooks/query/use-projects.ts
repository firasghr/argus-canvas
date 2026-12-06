import { useQuery } from "@tanstack/react-query";
import { HttpError } from "@openhands/typescript-client";

import ProjectsService from "#/api/projects-service/projects-service.api";
import { useActiveBackend } from "#/contexts/active-backend-context";
import { needsUser } from "#/utils/project-conversation-state";
import { useIsExperimentalFeatureEnabled } from "./use-experimental-features";
import { ARGUS_REVIEW } from "#/utils/review-mode";
import { ReviewApiError } from "#/api/review/review-api";
import { asProjectBoard } from "#/api/review/review-projects";
import { useReviewSessions } from "./use-review";

/** The experimental feature that turns Projects on, per backend. */
export const PROJECTS_FEATURE_KEY = "projects";

/**
 * Every Projects query sits under ["projects", backend, revision], so one
 * invalidation of {@link projectsQueryRoot} refreshes them all, and switching
 * backends never shows the previous backend's projects.
 */
export const projectsQueryRoot = (backend: {
  id: string;
  connectionRevision?: number;
}) => ["projects", backend.id, backend.connectionRevision ?? 0] as const;

const isNotFound = (error: unknown) =>
  (error instanceof HttpError || error instanceof ReviewApiError) &&
  error.status === 404;

/**
 * Whether the active backend has Projects turned on (Settings › Experimental).
 * Everything project-related in Canvas hides while this is false.
 */
function useOpenHandsProjectsEnabled(): boolean {
  const { backend } = useActiveBackend();
  const enabled = useIsExperimentalFeatureEnabled(PROJECTS_FEATURE_KEY);
  return backend.kind === "local" && enabled;
}

export const useProjectsEnabled = ARGUS_REVIEW
  ? () => true
  : useOpenHandsProjectsEnabled;

/** The active backend's projects, oldest first. */
export function useProjects(options?: { enabled?: boolean }) {
  const { backend } = useActiveBackend();
  const enabled = useProjectsEnabled();
  return useQuery({
    queryKey: [...projectsQueryRoot(backend), "list"],
    queryFn: () => ProjectsService.listProjects(),
    enabled: enabled && (options?.enabled ?? true),
    staleTime: 15_000,
    meta: { disableToast: true },
    retry: (count, error) => !isNotFound(error) && count < 2,
  });
}

export function useProject(projectId: string | undefined) {
  const { backend } = useActiveBackend();
  const enabled = useProjectsEnabled();
  return useQuery({
    queryKey: [...projectsQueryRoot(backend), "project", projectId],
    queryFn: () => ProjectsService.getProject(projectId!),
    enabled: enabled && !!projectId,
    meta: { disableToast: true },
    retry: (count, error) => !isNotFound(error) && count < 2,
  });
}

/**
 * The project's board: its coordinator and its other conversations, grouped
 * by what they need from the user. Polled, since workers change state on
 * their own.
 */
function useOpenHandsProjectConversations(projectId: string | undefined) {
  const { backend } = useActiveBackend();
  const enabled = useProjectsEnabled();
  return useQuery({
    queryKey: [...projectsQueryRoot(backend), "conversations", projectId],
    queryFn: () => ProjectsService.listConversations(projectId!),
    enabled: enabled && !!projectId,
    refetchInterval: 5_000,
    refetchIntervalInBackground: false,
    meta: { disableToast: true },
  });
}

function useReviewProjectConversations(projectId: string | undefined) {
  const catalog = useReviewSessions(Boolean(projectId));
  return {
    isError: catalog.isError,
    isLoading: catalog.isLoading,
    data:
      catalog.data && projectId
        ? asProjectBoard(projectId, catalog.data)
        : undefined,
  };
}

export const useProjectConversations = ARGUS_REVIEW
  ? useReviewProjectConversations
  : useOpenHandsProjectConversations;

/**
 * How many of a project's conversations need the user, its coordinator
 * included, for the Projects list. Polled more slowly than an open board.
 */
function useOpenHandsProjectNeedsYouCount(projectId: string): number {
  const { backend } = useActiveBackend();
  const enabled = useProjectsEnabled();
  const { data } = useQuery({
    queryKey: [...projectsQueryRoot(backend), "conversations", projectId],
    queryFn: () => ProjectsService.listConversations(projectId),
    enabled,
    staleTime: 10_000,
    refetchInterval: 20_000,
    refetchIntervalInBackground: false,
    meta: { disableToast: true },
  });
  if (!data) return 0;
  return [data.coordinator, ...data.conversations].filter(
    (c) => c && needsUser(c),
  ).length;
}

export const useProjectNeedsYouCount = ARGUS_REVIEW
  ? () => 0
  : useOpenHandsProjectNeedsYouCount;

export function useProjectMemory(projectId: string | undefined) {
  const { backend } = useActiveBackend();
  const enabled = useProjectsEnabled();
  return useQuery({
    queryKey: [...projectsQueryRoot(backend), "memory", projectId],
    queryFn: () => ProjectsService.listMemory(projectId!),
    enabled: !ARGUS_REVIEW && enabled && !!projectId,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
    meta: { disableToast: true },
  });
}

export function useProjectMemoryFile(
  projectId: string | undefined,
  name: string | null,
  revision: string | undefined,
) {
  const { backend } = useActiveBackend();
  return useQuery({
    queryKey: [
      ...projectsQueryRoot(backend),
      "memory-file",
      projectId,
      name,
      revision,
    ],
    queryFn: () => ProjectsService.readMemory(projectId!, name!),
    enabled: !!projectId && !!name,
    staleTime: Infinity,
    meta: { disableToast: true },
  });
}

export function useProjectArtifacts(projectId: string | undefined) {
  const { backend } = useActiveBackend();
  const enabled = useProjectsEnabled();
  return useQuery({
    queryKey: [...projectsQueryRoot(backend), "artifacts", projectId],
    queryFn: () => ProjectsService.listArtifacts(projectId!),
    enabled: !ARGUS_REVIEW && enabled && !!projectId,
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
    meta: { disableToast: true },
  });
}

export function useProjectArtifactText(
  projectId: string | undefined,
  name: string | null,
  updatedAt: string | undefined,
) {
  const { backend } = useActiveBackend();
  return useQuery({
    queryKey: [
      ...projectsQueryRoot(backend),
      "artifact-text",
      projectId,
      name,
      updatedAt,
    ],
    queryFn: () => ProjectsService.readArtifactText(projectId!, name!),
    enabled: !!projectId && !!name,
    staleTime: Infinity,
    meta: { disableToast: true },
  });
}

/** A file's bytes for an image or PDF preview; refetched when it changes. */
export function useProjectArtifactBlob(
  projectId: string | undefined,
  name: string | null,
  updatedAt: string | undefined,
) {
  const { backend } = useActiveBackend();
  return useQuery({
    queryKey: [
      ...projectsQueryRoot(backend),
      "artifact-blob",
      projectId,
      name,
      updatedAt,
    ],
    queryFn: () => ProjectsService.downloadArtifact(projectId!, name!),
    enabled: !!projectId && !!name,
    staleTime: Infinity,
    gcTime: 60_000,
    meta: { disableToast: true },
  });
}
