import React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import {
  reviewApi,
  type ReviewSession,
  type ReviewSessionSummary,
} from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";
import { ChatMessage } from "#/components/features/chat/chat-message";
import { ChatMessagesSkeleton } from "#/components/features/chat/chat-messages-skeleton";
import { ChatSuggestions } from "#/components/features/chat/chat-suggestions";
import {
  CHAT_BODY_CLASS_NAME,
  CHAT_SCROLL_CLASS_NAME,
  CHAT_COMPOSER_CLASS_NAME,
  CHAT_SCROLL_BOTTOM_PADDING_CLASS_NAME,
} from "#/components/features/chat/chat-layout";
import { ConversationMain } from "#/components/features/conversation/conversation-main/conversation-main";
import { ConversationMobilePanelPage } from "#/components/features/conversation/conversation-main/conversation-mobile-panel-page";
import { RightPanelToggle } from "#/components/features/conversation/right-panel-toggle";
import { ConversationTitleText } from "#/components/features/conversation/conversation-title-text";
import { ProjectBadge } from "#/components/features/conversation/project-badge";
import { useConversationId } from "#/hooks/use-conversation-id";
import { useConversationPanelRoute } from "#/hooks/use-conversation-panel-route";
import {
  reviewSessionKey,
  useRefreshReviewSessions,
  useReviewSession,
} from "#/hooks/query/use-review";
import { cn } from "#/utils/utils";
import { reviewConversationPath } from "#/utils/review-paths";
import { ReviewComposer } from "./review-composer";
import { useRememberReviewSelection } from "./review-selection";
import { ReviewRecords } from "./review-records";

function ReviewChat({
  session,
  history,
}: {
  session: ReviewSessionSummary;
  history: ReviewSession;
}) {
  const client = useQueryClient();
  const refresh = useRefreshReviewSessions();
  const scroll = React.useRef<HTMLDivElement>(null);
  const [error, setError] = React.useState<string>();
  const queryKey = reviewSessionKey(session.project_id, session.id);
  const count = history.messages.length;

  React.useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [count]);

  return (
    <div className={CHAT_BODY_CLASS_NAME} data-testid="chat-interface">
      {!count && <ChatSuggestions title={reviewCopy.noteEmpty} />}
      <div
        ref={scroll}
        data-testid="chat-scroll-container"
        className={cn(
          CHAT_SCROLL_CLASS_NAME,
          CHAT_SCROLL_BOTTOM_PADDING_CLASS_NAME,
        )}
      >
        {history.messages.map((note, index) => (
          <div key={index} className="flex flex-col">
            <ChatMessage type={note.source} message={note.message} plainText />
            <span className="mt-1 self-end text-xs text-muted">
              {reviewCopy.note}
            </span>
          </div>
        ))}
      </div>
      <div className={CHAT_COMPOSER_CLASS_NAME}>
        {error ? (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <ReviewComposer
          placeholder={reviewCopy.notePlaceholder}
          submitLabel={reviewCopy.noteSave}
          onSubmit={async (message) => {
            setError(undefined);
            if (
              Array.from(message).length > 8000 ||
              new TextEncoder().encode(message).length > 16000 ||
              message.includes("\0")
            ) {
              setError(reviewCopy.noteInvalid);
              throw new RangeError(reviewCopy.noteInvalid);
            }
            await reviewApi.appendNote(session.project_id, session.id, message);
            await Promise.all([
              client.invalidateQueries({ queryKey, exact: true }),
              refresh(),
            ]);
          }}
          onFailure={(failure) => {
            if (!(failure instanceof RangeError))
              setError(reviewCopy.noteFailed);
          }}
        />
      </div>
    </div>
  );
}

export function ReviewConversation() {
  const { conversationId } = useConversationId();
  const navigate = useNavigate();
  const isMobilePanel = useConversationPanelRoute(conversationId);
  const { session, history, isLoading, isError, isNotFound } =
    useReviewSession(conversationId);
  const loaded = history.data ? session : undefined;
  useRememberReviewSelection(loaded?.project_id, loaded?.id);

  const panel = <ReviewRecords compact />;
  const header = (
    <div className="flex h-full items-center gap-3 px-3 text-sm font-medium">
      {loaded ? <ProjectBadge tags={{ project: loaded.project_id }} /> : null}
      <span className="min-w-0 flex-1 truncate">
        <ConversationTitleText title={session?.title ?? reviewCopy.session} />
      </span>
      {loaded ? <RightPanelToggle /> : null}
    </div>
  );
  const chat =
    loaded && history.data ? (
      <ReviewChat key={loaded.id} session={loaded} history={history.data} />
    ) : (
      <div className="p-4">
        {isLoading ? <ChatMessagesSkeleton /> : null}
        {isError || isNotFound ? (
          <p role="alert" className="text-sm text-danger">
            {reviewCopy.sessionUnavailable}
          </p>
        ) : null}
      </div>
    );

  return isMobilePanel && loaded ? (
    <ConversationMobilePanelPage
      reviewPanel={panel}
      onNavigateBack={() => navigate(reviewConversationPath(loaded.id))}
    />
  ) : (
    <ConversationMain review={{ header, chat, panel: loaded ? panel : null }} />
  );
}
