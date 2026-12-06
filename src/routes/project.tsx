import styles from "../components/features/review/review-workspace.module.css";
import { operatorCopy } from "#/api/review/review-operator-copy";
import React from "react";
import {
  Navigate,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, MessageSquare, Pencil, Plus } from "lucide-react";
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
import { useSidebarStore } from "#/stores/sidebar-store";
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
import { productCopy } from "#/api/review/review-product-copy";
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
} from "#/components/features/review/review-product-workspace";
import {
  productView,
  ReviewProjectMobileNavigation,
  ReviewProjectToolbar,
} from "#/components/features/review/review-project-navigation";
import { ReviewWorkspaceLayout } from "#/components/features/review/strix/workspace-layout";
import { ReviewCoverage } from "#/components/features/review/review-coverage";
import { ReviewAssets } from "#/components/features/review/review-assets";
import { ReviewChatWelcome } from "#/components/features/review/review-chat-welcome";
import { reviewConversationPath } from "#/utils/review-paths";

/** /projects/:projectId: the coordinator, the board, the files and the memory. */
export default function ProjectPage() {
  const { t } = useTranslation("openhands");
  const { projectId } = useParams();
  const [params] = useSearchParams();
  const location = useLocation();
  const view = productView(params.get("view"));
  const enabled = useProjectsEnabled();
  const { data: project, error } = useProject(projectId);
  const {
    data: board,
    isError: boardError,
    isLoading: boardLoading,
  } = useProjectConversations(projectId);
  const { navigate } = useNavigation();
  const sidebarCollapsed = useSidebarStore((store) => store.collapsed);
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
      className={`${styles["review-control"]} ${sidebarCollapsed ? "" : "md:hidden"}`}
    >
      {reviewCopy.newSession}
    </BrandButton>
  );

  const coordinator = board?.coordinator ?? null;
  const conversations = board?.conversations ?? [];
  const latestConversation = conversations[0];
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

  const knowledge = projectId && (
    <ReviewProjectKnowledge
      key={projectId}
      project={projectId}
      archived={archived}
      sessions={conversations.map((item) => ({
        id: item.conversation_id,
        title: item.title ?? item.conversation_id,
      }))}
    />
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
        {(!ARGUS_REVIEW || view === "overview") && (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                data-testid="project-name"
                className={cn(
                  "text-foreground",
                  ARGUS_REVIEW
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
        {ARGUS_REVIEW && view !== "overview" && archived && (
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
            {view === "overview" && (
              <ReviewOverview project={projectId} sessions={sessionBoard} />
            )}
            {(view === "findings" || view === "evidence") && (
              <ReviewCatalogView
                key={`${projectId}-${view}`}
                project={projectId}
                kind={view}
              />
            )}
            {(view === "operations" || view === "reports") && (
              <ReviewOperations
                key={`${projectId}-${view}`}
                project={projectId}
                reports={view === "reports"}
              />
            )}
            {view === "chat" &&
              (latestConversation ? (
                <Navigate
                  to={reviewConversationPath(
                    latestConversation.conversation_id,
                  )}
                  state={location.state}
                  replace
                />
              ) : boardLoading ? (
                <p role="status" className="text-sm text-muted">
                  {t(I18nKey.PROJECTS$LOADING)}
                </p>
              ) : boardError ? (
                <p role="alert" className="text-sm text-danger">
                  {t(I18nKey.PROJECTS$LOAD_FAILED)}
                </p>
              ) : (
                <ReviewChatWelcome
                  project={project.name}
                  archived={archived}
                  onStart={
                    archived ? undefined : () => setIsCreatingSession(true)
                  }
                />
              ))}
            {view === "assets" && (
              <ReviewAssets
                key={projectId}
                project={projectId}
                archived={archived}
                workspace
              />
            )}
            {view === "intelligence" && (
              <ReviewCoverage
                key={projectId}
                project={projectId}
                archived={archived}
              />
            )}
          </>
        )}

        {!ARGUS_REVIEW && sessionBoard}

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
        {ARGUS_REVIEW && view === "overview" && knowledge}
        {ARGUS_REVIEW && view === "intelligence" && (
          <details className={`${styles["review-outline"]} px-4 py-3`}>
            <summary className="cursor-pointer text-sm font-semibold text-contrast">
              {productCopy.knowledgeTools}
            </summary>
            <div className="pt-4">{knowledge}</div>
          </details>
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
  if (ARGUS_REVIEW)
    return (
      <div data-testid="project-page" className="flex h-full min-w-0">
        <ReviewWorkspaceLayout
          contentKey={`${projectId}-${view}`}
          toolbar={
            <ReviewProjectToolbar
              project={projectId}
              name={project?.name}
              view={view}
              actions={
                <>
                  {view !== "overview" && editProject}
                  {project && !archived && view !== "chat" && createSession}
                </>
              }
            />
          }
          navigation={
            projectId && (
              <ReviewProjectMobileNavigation project={projectId} view={view} />
            )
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
