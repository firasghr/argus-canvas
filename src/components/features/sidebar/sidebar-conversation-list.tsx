import { getMarsBridge } from "#/api/mars/mars-tunnel-backend";
import { ConversationPanel } from "#/components/features/conversation-panel/conversation-panel";
import { useActiveBackend } from "#/contexts/active-backend-context";
import { ProjectSidebar } from "#/components/features/projects/project-sidebar/project-sidebar";
import { useProjectView } from "#/hooks/query/use-conversation-project";
import { useOptionalConversationId } from "#/hooks/use-conversation-id";
import { MarsSessionPanel } from "./mars-session-panel";
import { ARGUS_REVIEW } from "#/utils/review-mode";
import { useReviewSessions } from "#/hooks/query/use-review";
import { asProjectConversation } from "#/api/review/review-projects";
import { ReviewConversationList } from "#/components/features/projects/project-sidebar/project-conversation-list";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import { ReviewProjectRail } from "#/components/features/review/review-project-navigation";

function ReviewHistoryList() {
  const { t } = useTranslation("openhands");
  const { data, isError } = useReviewSessions();
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-border px-2.5 pb-3 pt-3 custom-scrollbar-always">
      {isError ? (
        <p className="text-sm text-danger">{t(I18nKey.PROJECTS$LOAD_FAILED)}</p>
      ) : !data ? (
        <p className="text-sm text-muted">{t(I18nKey.PROJECTS$LOADING)}</p>
      ) : (
        <ReviewConversationList
          conversations={data
            .filter((session) => !session.archived_at)
            .map(asProjectConversation)}
        />
      )}
    </div>
  );
}

interface SidebarConversationListProps {
  /**
   * Whether the surrounding sidebar rail is rendering in its collapsed icon-
   * only variant. Passed from `SidebarRailBody` so the mobile drawer (which
   * renders an expanded rail regardless of the persisted desktop state) can
   * force this list back on.
   */
  collapsed: boolean;
}

/**
 * Conversation list section rendered inside the sidebar nav. The list itself
 * scrolls independently from the rest of the nav.
 *
 * In a project view (a project's page, or a conversation in a project) the
 * project's own conversations replace the list.
 *
 * In the collapsed sidebar variant the list reduces each row to a status
 * indicator + hover-preview.
 *
 * On desktop the aside uses `pr-0` so this list is full width to the rail;
 * nav links above keep their own horizontal padding.
 */
export function SidebarConversationList({
  collapsed,
}: SidebarConversationListProps) {
  const { backend } = useActiveBackend();
  const projectView = useProjectView();
  const { conversationId } = useOptionalConversationId();

  if (collapsed) {
    return ARGUS_REVIEW && projectView ? (
      <ReviewProjectRail project={projectView.projectId} collapsed />
    ) : null;
  }

  // A Managed Agents session's unit of work is the session, so its agent's
  // sessions replace the list, with this session's conversations nested.
  const showMarsSessions =
    Boolean(backend.marsSessionId) && getMarsBridge() !== null;

  if (projectView) {
    return (
      <ProjectSidebar
        projectId={projectView.projectId}
        conversationId={
          projectView.onProjectPage ? undefined : (conversationId ?? undefined)
        }
        onProjectPage={projectView.onProjectPage}
      />
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Avoid overflow-hidden here: ConversationPanel's header uses `-ml-2.5` +
          `w-[calc(100%+0.625rem)]` to full-bleed the divider with `md:pr-0` on
          the aside; clipping would inset the border. Scroll stays on the inner
          list. */}
      <div className="flex min-h-0 w-full flex-1 flex-col">
        {ARGUS_REVIEW ? (
          <ReviewHistoryList />
        ) : showMarsSessions ? (
          <MarsSessionPanel backend={backend} />
        ) : (
          <ConversationPanel />
        )}
      </div>
    </div>
  );
}
