import styles from "./review-workspace.module.css";
import {
  Activity,
  Boxes,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Files,
  Fingerprint,
  LayoutDashboard,
  MessageSquare,
  ShieldAlert,
} from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import { productCopy as copy } from "#/api/review/review-product-copy";
import { NavigationLink } from "#/components/shared/navigation-link";
import { SidebarNavLink } from "#/components/features/sidebar/sidebar-nav-link";
import { PROJECTS_PATH, projectPath } from "#/utils/project-paths";
import { cn } from "#/utils/utils";
import { useNavigation } from "#/context/navigation-context";
import { useProjects } from "#/hooks/query/use-projects";
import { formControlFieldClassName } from "#/utils/form-control-classes";

const sections = {
  overview: LayoutDashboard,
  chat: MessageSquare,
  operations: Activity,
  findings: ShieldAlert,
  assets: Boxes,
  intelligence: Fingerprint,
  evidence: Files,
  reports: ClipboardList,
};

export type ProjectView = keyof typeof sections;
const views = Object.keys(sections) as ProjectView[];

export const productView = (value: string | null): ProjectView =>
  views.find((entry) => entry === value) ?? "overview";

export function productPath(
  project: string,
  view: ProjectView,
  search?: string,
) {
  return `${projectPath(project)}?${new URLSearchParams({ view, ...(search ? { search } : {}) })}`;
}

export function ReviewProjectSelector({
  project,
  name,
  view,
}: {
  project: string;
  name: string;
  view: ProjectView;
}) {
  const { data } = useProjects();
  const { navigate } = useNavigation();
  const choices = data?.filter(({ id }) => id !== project) ?? [];

  return (
    <div className="relative min-w-0">
      <select
        aria-label={copy.reviewProject}
        title={name}
        value={project}
        onChange={(event) => navigate(productPath(event.target.value, view))}
        className={cn(
          formControlFieldClassName,
          `${styles["review-control"]} appearance-none truncate pr-8 text-sm font-medium`,
        )}
      >
        <option value={project}>{name}</option>
        {choices.map(({ id, name: title }) => (
          <option key={id} value={id}>
            {title}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-2 top-2.5 size-3 text-muted"
      />
    </div>
  );
}

export function useReviewProjectSection(): ProjectView {
  const { currentPath, currentSearch, conversationId } = useNavigation();
  const params = new URLSearchParams(currentSearch);
  if (conversationId) return "chat";
  if (currentPath === "/records") {
    const tab = params.get("tab");
    if (tab === "report") return "reports";
    if (tab === "activity") return "operations";
    return "evidence";
  }
  return productView(params.get("view"));
}

export function ReviewProjectRail({
  project,
  collapsed = false,
}: {
  project: string;
  collapsed?: boolean;
}) {
  const view = useReviewProjectSection();
  return (
    <nav
      aria-label={copy.areas}
      className={cn("mb-4", !collapsed && styles["review-project-links"])}
    >
      {views.map((entry) => {
        const Icon = sections[entry];
        return (
          <SidebarNavLink
            key={entry}
            label={copy[entry]}
            to={productPath(project, entry)}
            icon={<Icon aria-hidden className="size-4" />}
            collapsed={collapsed}
            forceActive={entry === view}
            forceInactive={entry !== view}
          />
        );
      })}
    </nav>
  );
}

/** Narrow-screen shortcuts. Desktop uses the native vertical rail, even collapsed. */
export function ReviewProjectMobileNavigation({
  project,
  view,
}: {
  project: string;
  view: ProjectView;
}) {
  return (
    <nav
      aria-label={copy.areas}
      className={`${styles["review-workspace-tabs"]} flex max-w-full items-center gap-0.5 overflow-x-auto px-4 py-1 text-sm md:hidden`}
    >
      {views.map((entry) => (
        <NavigationLink
          key={entry}
          to={productPath(project, entry)}
          aria-current={entry === view ? "page" : false}
          className={cn(
            "rounded px-2.5 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-accent",
            entry === view
              ? "bg-interactive-hover font-medium text-contrast"
              : "text-muted hover:text-contrast",
          )}
        >
          {copy[entry]}
        </NavigationLink>
      ))}
    </nav>
  );
}

export function ReviewProjectToolbar({
  project,
  name,
  view,
  actions,
}: {
  project?: string;
  name?: string;
  view: ProjectView;
  actions?: ReactNode;
}) {
  const { t } = useTranslation("openhands");
  return (
    <>
      <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">
        <NavigationLink
          to={PROJECTS_PATH}
          className={cn(
            "shrink-0 text-muted hover:text-contrast",
            project && "hidden md:inline",
          )}
        >
          {t(I18nKey.PROJECTS$ALL_PROJECTS)}
        </NavigationLink>
        {project && name && (
          <>
            <ChevronRight
              aria-hidden
              className="hidden size-3 shrink-0 text-muted md:block"
            />
            <NavigationLink
              to={productPath(project, "overview")}
              aria-current={view === "overview" ? "page" : false}
              data-testid={view === "overview" ? undefined : "project-name"}
              className="hidden truncate font-medium text-contrast md:inline"
            >
              {name}
            </NavigationLink>
            <ChevronRight
              aria-hidden
              className="hidden size-3 shrink-0 text-muted md:block"
            />
            <span
              aria-current="page"
              className="hidden shrink-0 text-muted md:inline"
            >
              {copy[view]}
            </span>
            <div className="min-w-0 flex-1 md:hidden">
              <ReviewProjectSelector
                project={project}
                name={name}
                view={view}
              />
            </div>
          </>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      )}
    </>
  );
}
