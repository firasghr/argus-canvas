import {
  Activity,
  Boxes,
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

export function ReviewProjectRail({ project }: { project: string }) {
  const [params] = useSearchParams();
  const view = productView(params.get("view"));
  if (!usesReviewWorkspaceLayout(view)) return null;
  return (
    <nav aria-label={copy.areas} className="max-md:hidden mb-3 px-1">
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
          ? "border-t border-border px-4 py-1.5"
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
