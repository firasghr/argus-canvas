import { operatorCopy } from "#/api/review/review-operator-copy";
import React from "react";
import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { I18nKey } from "#/i18n/declaration";
import { BrandButton } from "#/components/features/settings/brand-button";
import { NavigationLink } from "#/components/shared/navigation-link";
import { NewProjectModal } from "#/components/features/projects/new-project-modal";
import { ProjectsOffNotice } from "#/components/features/projects/projects-off-notice";
import {
  useProjectNeedsYouCount,
  useProjects,
  useProjectsEnabled,
} from "#/hooks/query/use-projects";
import type { Project } from "#/api/projects-service/projects-service.api";
import { useNavigation } from "#/context/navigation-context";
import { settingsLikeMainScrollClassName } from "#/utils/settings-like-page-layout-classes";
import { projectPath } from "#/utils/project-paths";
import { ARGUS_REVIEW } from "#/utils/review-mode";
import { reviewCopy } from "#/api/review/review-copy";
import { useQuery } from "@tanstack/react-query";
import { reviewApi } from "#/api/review/review-api";
import { EditProjectModal } from "#/components/features/projects/edit-project-modal";
import { ReviewActionsMenu } from "#/components/features/review/review-actions-menu";
import {
  displaySuccessToast,
  displayErrorToast,
} from "#/utils/custom-toast-handlers";
import { downloadBlob } from "#/utils/utils";
import { asProject } from "#/api/review/review-projects";

/** One project in the list, with how many of its conversations need the user. */
function ProjectRow({
  project,
  archived = false,
}: {
  project: Project;
  archived?: boolean;
}) {
  const { t } = useTranslation("openhands");
  const needsYou = useProjectNeedsYouCount(project.id);
  const { navigate } = useNavigation();
  const [edit, setEdit] = React.useState<"edit" | "archive">();
  const [exporting, setExporting] = React.useState(false);
  const row = (
    <NavigationLink
      to={projectPath(project.id)}
      data-testid="project-row"
      className="flex min-w-0 flex-1 flex-col gap-1 rounded-lg border border-control bg-base-secondary px-4 py-3 hover:bg-contrast/5"
    >
      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-sm font-medium text-foreground">
          {project.name}
        </span>
        {needsYou ? (
          <span
            data-testid="project-row-needs-you"
            className="text-xs font-medium text-foreground"
          >
            {t(I18nKey.PROJECTS$GROUP_NEEDS_YOU)} · {needsYou}
          </span>
        ) : null}
      </span>
      {project.description ? (
        <span className="line-clamp-2 text-sm text-muted">
          {project.description}
        </span>
      ) : null}
    </NavigationLink>
  );
  if (!ARGUS_REVIEW) return row;
  const path = projectPath(project.id);
  return (
    <div className="flex items-center gap-2">
      {row}
      <ReviewActionsMenu
        label={`Actions for ${project.name}`}
        actions={[
          { label: "Open project", run: () => navigate(path) },
          ...(!archived
            ? [
                {
                  label: "Edit project name and summary",
                  run: () => setEdit("edit"),
                },
                {
                  label: "Edit project goal",
                  run: () => navigate(`${path}#knowledge-objective-objective`),
                },
              ]
            : []),
          {
            label: archived
              ? operatorCopy.restoreProject
              : operatorCopy.archiveProject,
            run: () => setEdit("archive"),
          },
          {
            label: reviewCopy.exportProject,
            disabled: exporting,
            run: () => {
              setExporting(true);
              void reviewApi
                .exportKnowledge(project.id)
                .then((blob) => {
                  downloadBlob(blob, `argus-project-${project.id}.json`);
                  displaySuccessToast(reviewCopy.exportReady);
                })
                .catch(() => displayErrorToast(reviewCopy.exportFailed))
                .finally(() => setExporting(false));
            },
          },
        ]}
      />
      {edit && (
        <EditProjectModal
          project={project}
          confirmArchive={edit === "archive"}
          onClose={() => setEdit(undefined)}
          onDeleted={() => setEdit(undefined)}
        />
      )}
    </div>
  );
}

function ProjectList({
  items,
  archived = false,
}: {
  items: Project[];
  archived?: boolean;
}) {
  const [query, setQuery] = React.useState("");
  const term = query.trim().toLocaleLowerCase();
  const rows = [...items]
    .reverse()
    .filter(
      (item) =>
        !term ||
        [item.name, item.description].some((text) =>
          text?.toLocaleLowerCase().includes(term),
        ),
    );
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          className="min-w-0 flex-1 rounded-lg border border-control bg-base-secondary px-3 py-2 text-sm"
          aria-label={reviewCopy.filterProjects}
          placeholder={reviewCopy.projectFilterHint}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <span role="status" className="text-xs tabular-nums text-muted">
          {rows.length} / {items.length}
        </span>
        {query && (
          <button
            type="button"
            className="text-sm text-accent underline"
            onClick={() => setQuery("")}
          >
            {reviewCopy.clearProjectFilter}
          </button>
        )}
      </div>
      {!rows.length && (
        <p className="text-sm text-muted">{reviewCopy.noProjectMatches}</p>
      )}
      <ul
        className="flex flex-col gap-2"
        aria-label={
          archived ? operatorCopy.archivedProjects : operatorCopy.activeProjects
        }
        data-testid="projects-list"
      >
        {rows.map((item) => (
          <li key={item.id}>
            <ProjectRow project={item} archived={archived} />
          </li>
        ))}
      </ul>
    </>
  );
}

function ArchivedProjects() {
  const archive = useQuery({
    queryKey: ["argus-review", "archived-projects"],
    queryFn: ({ signal }) => reviewApi.projects(true, signal),
    retry: false,
    meta: { disableToast: true },
  });
  if (archive.isError)
    return (
      <p role="alert" className="text-sm text-danger">
        {operatorCopy.archiveLoadFailed}
      </p>
    );
  if (!archive.data)
    return (
      <p role="status" className="text-sm text-muted">
        {operatorCopy.archiveLoading}
      </p>
    );
  if (!archive.data.length)
    return (
      <p className="text-sm text-muted">{operatorCopy.noArchivedProjects}</p>
    );
  return (
    <ProjectList items={archive.data.map((item) => asProject(item))} archived />
  );
}

/** /projects: the active backend's projects, and New project. */
export default function ProjectsPage() {
  const { t } = useTranslation("openhands");
  const enabled = useProjectsEnabled();
  const { data: projects, isLoading, isError } = useProjects();
  const { navigate } = useNavigation();
  const [searchParams, setSearchParams] = useSearchParams();
  const showingArchive = ARGUS_REVIEW && searchParams.get("archived") === "1";
  // The sidebar's "+" opens this page with ?new=1.
  const isCreating = enabled && searchParams.get("new") === "1";
  const setIsCreating = (open: boolean) =>
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params);
        if (open) next.set("new", "1");
        else next.delete("new");
        return next;
      },
      { replace: true },
    );

  let body: React.ReactNode;
  if (!enabled) {
    body = <ProjectsOffNotice />;
  } else if (showingArchive) {
    body = <ArchivedProjects />;
  } else if (isLoading) {
    body = <p className="text-sm text-muted">{t(I18nKey.PROJECTS$LOADING)}</p>;
  } else if (isError) {
    body = (
      <p className="text-sm text-danger">{t(I18nKey.PROJECTS$LOAD_FAILED)}</p>
    );
  } else if (!projects?.length) {
    body = (
      <p data-testid="projects-empty" className="text-sm text-muted">
        {ARGUS_REVIEW ? reviewCopy.firstUseNext : t(I18nKey.PROJECTS$EMPTY)}
      </p>
    );
  } else if (ARGUS_REVIEW) {
    body = <ProjectList items={projects} />;
  } else {
    body = (
      <ul className="flex flex-col gap-2" data-testid="projects-list">
        {[...projects].reverse().map((project) => (
          <li key={project.id}>
            <ProjectRow project={project} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div data-testid="projects-page" className="flex h-full">
      <main className={settingsLikeMainScrollClassName}>
        <div className="mx-auto flex w-full min-w-0 max-w-200 flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 basis-64 space-y-1">
              <h1 className="text-xl font-medium leading-6 text-foreground">
                {t(I18nKey.PROJECTS$TITLE)}
              </h1>
              <p className="max-w-2xl text-sm text-muted">
                {ARGUS_REVIEW
                  ? reviewCopy.projectDescription
                  : t(I18nKey.PROJECTS$DESCRIPTION)}
              </p>
            </div>
            {enabled ? (
              <BrandButton
                testId="new-project-button"
                type="button"
                variant="primary"
                startContent={<Plus width={16} height={16} />}
                onClick={() => setIsCreating(true)}
              >
                {t(I18nKey.PROJECTS$NEW)}
              </BrandButton>
            ) : null}
          </div>
          {ARGUS_REVIEW && (
            <div>
              <BrandButton
                type="button"
                variant="secondary"
                onClick={() =>
                  setSearchParams((params) => {
                    const next = new URLSearchParams(params);
                    if (showingArchive) next.delete("archived");
                    else next.set("archived", "1");
                    return next;
                  })
                }
              >
                {showingArchive
                  ? operatorCopy.activeProjects
                  : operatorCopy.archivedProjects}
              </BrandButton>
            </div>
          )}
          {body}
        </div>
      </main>
      {isCreating ? (
        <NewProjectModal
          onClose={() => setIsCreating(false)}
          onCreated={(project) => {
            setIsCreating(false);
            navigate(projectPath(project.id));
          }}
        />
      ) : null}
    </div>
  );
}
