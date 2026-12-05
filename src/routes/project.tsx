import styles from "../components/features/review/review-workspace.module.css";
import { operatorCopy } from "#/api/review/review-operator-copy";
import React from "react";
import { useParams, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ChevronRight,
  MessageSquare,
  Pencil,
  Plus,
} from "lucide-react";
import { HttpError } from "@openhands/typescript-client";
import { I18nKey } from "#/i18n/declaration";
import { NavigationLink } from "#/components/shared/navigation-link";
import { ProjectBoard } from "#/components/features/projects/project-board";
import { ProjectFiles } from "#/components/features/projects/project-files";
import { ProjectMemory } from "#/components/features/projects/project-memory";
import { EditProjectModal } from "#/components/features/projects/edit-project-modal";
import { ProjectsOffNotice } from "#/components/features/projects/projects-off-notice";
import { projectIdKey } from "#/api/projects-service/projects-service.api";
import {
  useProject,
  useProjectConversations,
  useProjectsEnabled,
} from "#/hooks/query/use-projects";
import { useNavigation } from "#/context/navigation-context";
import {
  conversationStateLabel,
  needsUser,
} from "#/utils/project-conversation-state";
import { formControlButtonClassName } from "#/utils/form-control-classes";
import { cn } from "#/utils/utils";
import { settingsLikeMainScrollClassName } from "#/utils/settings-like-page-layout-classes";
import { PROJECTS_PATH } from "#/utils/project-paths";
import { ARGUS_REVIEW } from "#/utils/review-mode";
import { ReviewApiError } from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";
import { BrandButton } from "#/components/features/settings/brand-button";
import { NewReviewSessionModal } from "#/components/features/review/new-review-session-modal";
import { useRememberReviewSelection } from "#/components/features/review/review-selection";
import { ReviewProjectKnowledge } from "#/components/features/review/review-project-knowledge";
import { reviewProjectMeta } from "#/api/review/review-projects";
import { ReviewOperatorWorkspace } from "#/components/features/review/review-operator-workspace";

import {
  ReviewCatalogView,
  ReviewOperations,
  ReviewOverview,
  ReviewSessionInspector,
} from "#/components/features/review/review-product-workspace";
import {
  productView,
  ReviewProjectSelector,
  ReviewViewNavigation,
  usesReviewWorkspaceLayout,
} from "#/components/features/review/review-project-navigation";
import { ReviewWorkspaceLayout } from "#/components/features/review/strix/workspace-layout";
import {
  useBreakpoint,
  SIDEBAR_RAIL_COLLAPSE_MAX_WIDTH,
} from "#/hooks/use-breakpoint";
import { useSidebarStore } from "#/stores/sidebar-store";
import { ReviewCoverage } from "#/components/features/review/review-coverage";
import { ReviewAssets } from "#/components/features/review/review-assets";

/** /projects/:projectId: the coordinator, the board, the files and the memory. */
export default function ProjectPage() {
  const { t } = useTranslation("openhands");
  const { projectId } = useParams();
  const [params] = useSearchParams();
  const view = productView(params.get("view"));
  const checkpoint = ARGUS_REVIEW && usesReviewWorkspaceLayout(view);
  const sidebarCollapsed = useSidebarStore((state) => state.collapsed);
  const mobile = useBreakpoint(SIDEBAR_RAIL_COLLAPSE_MAX_WIDTH);
  const enabled = useProjectsEnabled();
  const { data: project, error } = useProject(projectId);
  const {
    data: board,
    isError: boardError,
    isLoading: boardLoading,
  } = useProjectConversations(projectId);
  const { navigate } = useNavigation();
  const [isEditing, setIsEditing] = React.useState(false);
  const [isCreatingSession, setIsCreatingSession] = React.useState(false);
  const archived = Boolean(reviewProjectMeta(project)?.archivedAt);
  useRememberReviewSelection(
    ARGUS_REVIEW && !archived ? project?.id : undefined,
  );
  const editProject = project &&
    (!ARGUS_REVIEW || reviewProjectMeta(project)) && (
      <button
        type="button"
        data-testid="project-edit"
        aria-label={t(I18nKey.PROJECTS$EDIT)}
        title={t(I18nKey.PROJECTS$EDIT)}
        className="rounded p-1 text-muted hover:text-foreground"
        onClick={() => setIsEditing(true)}
      >
        <Pencil width={14} height={14} aria-hidden />
      </button>
    );
  const createSession = (
    <BrandButton
      type="button"
      variant="primary"
      startContent={<Plus size={16} />}
      onClick={() => setIsCreatingSession(true)}
      className={checkpoint ? styles["review-control"] : undefined}
    >
      {reviewCopy.newSession}
    </BrandButton>
  );

  const coordinator = board?.coordinator ?? null;
  const conversations = board?.conversations ?? [];
  const titles = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const c of [...(coordinator ? [coordinator] : []), ...conversations]) {
      if (c.title) map.set(projectIdKey(c.conversation_id), c.title);
    }
    return map;
  }, [coordinator, conversations]);
  const coordinatorId =
    coordinator?.conversation_id ?? project?.coordinator_conversation_id;

  const sessionBoard = projectId && (
    <section
      aria-labelledby="project-board-title"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="project-board-title"
          className="text-base font-medium text-foreground"
        >
          {ARGUS_REVIEW
            ? reviewCopy.sessions
            : t(I18nKey.PROJECTS$CONVERSATIONS)}
        </h2>
        {ARGUS_REVIEW && !archived && !checkpoint && createSession}
      </div>
      {ARGUS_REVIEW && boardLoading ? (
        <p className="text-sm text-muted">{t(I18nKey.PROJECTS$LOADING)}</p>
      ) : ARGUS_REVIEW && boardError ? (
        <p role="alert" className="text-sm text-danger">
          {t(I18nKey.PROJECTS$LOAD_FAILED)}
        </p>
      ) : (
        <ProjectBoard projectId={projectId} conversations={conversations} />
      )}
    </section>
  );

  let body: React.ReactNode;
  if (!enabled) {
    body = <ProjectsOffNotice />;
  } else if (
    (error instanceof HttpError || error instanceof ReviewApiError) &&
    error.status === 404
  ) {
    body = (
      <p className="text-sm text-muted">
        {ARGUS_REVIEW
          ? reviewCopy.projectNotFound
          : t(I18nKey.PROJECTS$NOT_FOUND)}
      </p>
    );
  } else if (ARGUS_REVIEW && error) {
    body = (
      <p className="text-sm text-danger">{t(I18nKey.PROJECTS$LOAD_FAILED)}</p>
    );
  } else if (!project || !projectId) {
    body = <p className="text-sm text-muted">{t(I18nKey.PROJECTS$LOADING)}</p>;
  } else {
    body = (
      <>
        {!(checkpoint && view === "findings") && (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                data-testid="project-name"
                className={cn(
                  "text-foreground",
                  checkpoint
                    ? "text-2xl font-semibold leading-8 tracking-tight"
                    : "text-xl font-medium leading-6",
                )}
              >
                {project.name}
              </h1>
              {editProject}
            </div>
            {archived && (
              <p className="text-sm text-muted">
                {operatorCopy.archivedNotice}
              </p>
            )}
            {project.description ? (
              <p className="max-w-prose whitespace-pre-wrap text-sm text-muted">
                {project.description}
              </p>
            ) : null}
          </div>
        )}
        {checkpoint && view === "findings" && archived && (
          <p className="text-sm text-muted">{operatorCopy.archivedNotice}</p>
        )}

        {!ARGUS_REVIEW && (
          <section
            data-testid="project-coordinator"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-control bg-base-secondary px-4 py-3"
          >
            <div className="min-w-0 space-y-0.5">
              <h2 className="text-sm font-medium text-foreground">
                {t(I18nKey.PROJECTS$COORDINATOR)}
              </h2>
              <p className="text-xs text-muted">
                {coordinatorId
                  ? t(I18nKey.PROJECTS$COORDINATOR_HINT)
                  : t(I18nKey.PROJECTS$NO_COORDINATOR)}
              </p>
              {coordinator ? (
                <p
                  data-testid="project-coordinator-state"
                  data-attention={coordinator.attention}
                  className={cn(
                    "text-xs",
                    needsUser(coordinator)
                      ? "font-medium text-foreground"
                      : "text-muted",
                  )}
                >
                  {t(conversationStateLabel(coordinator))}
                  {coordinator.turn === "asking" && coordinator.ask
                    ? `: ${coordinator.ask}`
                    : null}
                </p>
              ) : null}
            </div>
            {coordinatorId ? (
              <NavigationLink
                to={`/conversations/${projectIdKey(coordinatorId)}`}
                data-testid="project-open-coordinator"
                className={cn(
                  formControlButtonClassName,
                  "flex items-center gap-2 bg-primary text-[var(--oh-accent-foreground)] hover:opacity-80",
                )}
              >
                <MessageSquare width={16} height={16} aria-hidden />
                {t(I18nKey.PROJECTS$OPEN_COORDINATOR)}
              </NavigationLink>
            ) : null}
          </section>
        )}

        {ARGUS_REVIEW && (
          <>
            {!checkpoint && (
              <ReviewViewNavigation project={projectId} view={view} />
            )}
            {view === "overview" && (
              <ReviewOverview project={projectId} sessions={sessionBoard} />
            )}
            {(view === "findings" || view === "evidence") && (
              <ReviewCatalogView
                key={`${projectId}-${view}-${params.get("search") ?? ""}`}
                project={projectId}
                kind={view}
              />
            )}
            {(view === "operations" || view === "reports") && (
              <ReviewOperations
                key={view}
                project={projectId}
                reports={view === "reports"}
              />
            )}
            {view === "chat" && <ReviewSessionInspector project={projectId} />}
            {view === "assets" && (
              <ReviewAssets project={projectId} archived={archived} />
            )}
            {view === "intelligence" && (
              <ReviewCoverage project={projectId} archived={archived} />
            )}
          </>
        )}

        {(!ARGUS_REVIEW || view === "chat") && sessionBoard}

        {!ARGUS_REVIEW && (
          <ProjectFiles projectId={projectId} titles={titles} />
        )}
        {!ARGUS_REVIEW && <ProjectMemory projectId={projectId} />}
        {ARGUS_REVIEW && view === "overview" && (
          <ReviewOperatorWorkspace
            key={`operations-${projectId}`}
            project={projectId}
            archived={archived}
          />
        )}
        {ARGUS_REVIEW && (view === "overview" || view === "intelligence") && (
          <ReviewProjectKnowledge
            key={projectId}
            project={projectId}
            archived={archived}
            sessions={conversations.map((item) => ({
              id: item.conversation_id,
              title: item.title ?? item.conversation_id,
            }))}
          />
        )}
        {ARGUS_REVIEW && !archived && isCreatingSession && (
          <NewReviewSessionModal
            projectId={projectId}
            onClose={() => setIsCreatingSession(false)}
          />
        )}
        {isEditing ? (
          <EditProjectModal
            project={project}
            onClose={() => setIsEditing(false)}
            onDeleted={() => navigate(PROJECTS_PATH)}
          />
        ) : null}
      </>
    );
  }

  const back = (
    <NavigationLink
      to={PROJECTS_PATH}
      end
      className="inline-flex w-fit shrink-0 items-center gap-1 text-sm text-muted hover:text-foreground"
    >
      <ArrowLeft width={14} height={14} aria-hidden />
      {t(I18nKey.PROJECTS$ALL_PROJECTS)}
    </NavigationLink>
  );
  if (checkpoint)
    return (
      <div data-testid="project-page" className="flex h-full min-w-0">
        <ReviewWorkspaceLayout
          toolbar={
            <>
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <div className="hidden md:contents">{back}</div>
                {project && (
                  <>
                    <ChevronRight
                      className="hidden size-3 shrink-0 text-muted md:block"
                      aria-hidden
                    />
                    <span
                      data-testid={
                        view === "findings" ? "project-name" : undefined
                      }
                      className="hidden truncate text-sm font-medium text-contrast md:block"
                    >
                      {project.name}
                    </span>
                    {projectId && (
                      <div className="min-w-0 flex-1 md:hidden">
                        <ReviewProjectSelector
                          project={projectId}
                          name={project.name}
                          view={view}
                        />
                      </div>
                    )}
                    {view === "findings" && editProject}
                  </>
                )}
              </div>
              {view === "overview" && project && !archived && (
                <div className="shrink-0">{createSession}</div>
              )}
            </>
          }
          navigation={
            projectId && (mobile || sidebarCollapsed) ? (
              <ReviewViewNavigation project={projectId} view={view} />
            ) : undefined
          }
        >
          {body}
        </ReviewWorkspaceLayout>
      </div>
    );
  return (
    <div data-testid="project-page" className="flex h-full">
      <main className={settingsLikeMainScrollClassName}>
        <div className="mx-auto flex w-full min-w-0 max-w-260 flex-col gap-6">
          {back}
          {body}
        </div>
      </main>
    </div>
  );
}
