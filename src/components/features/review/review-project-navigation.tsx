import styles from "./review-workspace.module.css";
import {
  Activity,
  Boxes,
  ChevronDown,
  ClipboardList,
  Files,
  Fingerprint,
  LayoutDashboard,
  MessageSquare,
  ShieldAlert,
} from "lucide-react";
import { useSearchParams } from "react-router";
import { productCopy as copy } from "#/api/review/review-product-copy";
import { NavigationLink } from "#/components/shared/navigation-link";
import { SidebarNavLink } from "#/components/features/sidebar/sidebar-nav-link";
import { projectPath } from "#/utils/project-paths";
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

export function usesReviewWorkspaceLayout(view: ProjectView) {
  return view === "overview" || view === "findings";
}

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

export function ReviewProjectRail({ project }: { project: string }) {
  const [params] = useSearchParams();
  const view = productView(params.get("view"));
  if (!usesReviewWorkspaceLayout(view)) return null;
  return (
    <nav
      aria-label={copy.areas}
      className={`${styles["review-project-links"]} max-md:hidden mb-4`}
    >
      {views.map((entry) => {
        const Icon = sections[entry];
        return (
          <SidebarNavLink
            key={entry}
            label={copy[entry]}
            to={productPath(project, entry)}
            icon={<Icon aria-hidden className="size-4" />}
            forceActive={entry === view}
            forceInactive={entry !== view}
          />
        );
      })}
    </nav>
  );
}

export function ReviewViewNavigation({
  project,
  view,
}: {
  project: string;
  view: ProjectView;
}) {
  return (
    <nav
      aria-label={copy.areas}
      className={cn(
        "flex max-w-full flex-wrap items-center gap-0.5 text-sm",
        usesReviewWorkspaceLayout(view)
          ? `${styles["review-workspace-tabs"]} flex-nowrap overflow-x-auto px-4 py-1`
          : "w-fit rounded-md bg-surface-raised p-0.5",
      )}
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
