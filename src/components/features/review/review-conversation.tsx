import { operatorCopy } from "#/api/review/review-operator-copy";
import React from "react";
import {
  displayErrorToast,
  displaySuccessToast,
} from "#/utils/custom-toast-handlers";
import { copyToClipboard } from "#/utils/copy-to-clipboard";
import { SegmentedToggle } from "#/components/features/files-tab/segmented-toggle";
import { useCloseOnEscape } from "#/hooks/use-close-on-escape";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import {
  ReviewSessionManagement,
  type SessionAction,
} from "./review-session-management";
import { ReviewActionsMenu } from "./review-actions-menu";
import { ReviewContextLink } from "./review-history-navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "react-router";
import {
  reviewApi,
  reviewRecordPath,
  type DiscussionTurn,
  type ProjectSource,
  type ReviewSession,
  type ReviewSessionSummary,
} from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";
import { intelligenceCopy } from "#/api/review/review-intelligence-copy";
import { managementCopy } from "#/api/review/review-management-copy";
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
import { useProject } from "#/hooks/query/use-projects";
import { SidebarMobileMenuToggle } from "#/components/features/sidebar/sidebar-mobile-menu-toggle";
import {
  ReviewProjectMobileNavigation,
  ReviewProjectToolbar,
} from "./review-project-navigation";
import { ReviewWorkspaceLayout } from "./strix/workspace-layout";
import { useConversationId } from "#/hooks/use-conversation-id";
import { useConversationPanelRoute } from "#/hooks/use-conversation-panel-route";
import {
  reviewKnowledgeKey,
  reviewSessionKey,
  useRefreshReviewSessions,
  useReviewKnowledge,
  useReviewSession,
} from "#/hooks/query/use-review";
import { cn } from "#/utils/utils";
import { projectPath } from "#/utils/project-paths";
import { reviewConversationPath } from "#/utils/review-paths";
import { ReviewComposer } from "./review-composer";
import { useRememberReviewSelection } from "./review-selection";
import { ReviewRecords } from "./review-records";
import { ReviewEvidencePicker } from "./review-evidence-picker";
import { reviewAccountingKey } from "./review-model-controls";
import {
  knowledgeSearchKey,
  ReviewDiscussionSources,
  ReviewKnowledgeSearch,
} from "./review-knowledge-search";

const turnStatusLabels = {
  pending: reviewCopy.discussionPending,
  cancelled: reviewCopy.discussionCancelled,
  interrupted: reviewCopy.discussionInterrupted,
  failed: reviewCopy.discussionFailed,
};

function DiscussionMessages({
  turn,
  project,
}: {
  turn: DiscussionTurn;
  project: string;
}) {
  const { status, input_tokens: input, output_tokens: output } = turn;
  const usage = [
    input === null ? null : `${input} input tokens`,
    output === null ? null : `${output} output tokens`,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div
      id={`review-turn-${turn.id}`}
      className="flex flex-col"
      data-testid="review-discussion-turn"
      data-discussion-status={status}
    >
      <ChatMessage type="user" message={turn.message} plainText />
      <span className="mt-1 self-end text-xs text-muted">
        {turn.run_id ? (
          <>
            {reviewCopy.evidenceQuestion} ·{" "}
            <Link
              className="underline"
              to={reviewRecordPath(turn.run_id, project)}
            >
              {turn.run_id.slice(0, 8)}
            </Link>
          </>
        ) : (
          intelligenceCopy.question
        )}
      </span>
      {turn.answer && (
        <>
          <ChatMessage
            type="agent"
            message={turn.answer}
            plainText
            isStreaming={status === "pending"}
          />
          <span className="mt-1 text-xs text-muted">
            {reviewCopy.modelResponse} · {turn.model}
            {status === "complete" &&
              ` · ${usage || reviewCopy.usageUnavailable}`}
          </span>
        </>
      )}
      {status !== "complete" && (
        <p className="mt-2 text-sm text-muted" role="status">
          {turnStatusLabels[status]}
        </p>
      )}
      <ReviewDiscussionSources
        project={project}
        sources={turn.sources}
        complete={status === "complete"}
      />
    </div>
  );
}

function ReviewChat({
  session,
  history,
  searching,
  onCloseSearch,
}: {
  session: ReviewSessionSummary;
  history: ReviewSession;
  searching: boolean;
  onCloseSearch: () => void;
}) {
  const client = useQueryClient();
  const refresh = useRefreshReviewSessions();
  const scroll = React.useRef<HTMLDivElement>(null);
  const [error, setError] = React.useState<string>();
  const [showPicker, setShowPicker] = React.useState(false);
  const [showContext, setShowContext] = React.useState(false);
  const [sources, setSources] = React.useState<ProjectSource[]>([]);
  const knowledge = useReviewKnowledge(session.project_id, showPicker);
  const [run, setRun] = React.useState<{ id: string; label: string }>();
  const [mode, setMode] = React.useState<"note" | "ask">("note");
  const [search, setSearch] = React.useState("");
  const asking = mode === "ask";
  const model = useQuery({
    queryKey: ["argus-review", "model-settings"],
    queryFn: ({ signal }) => reviewApi.modelSettings(signal),
    retry: false,
    meta: { disableToast: true },
  });
  const accounting = useQuery({
    queryKey: reviewAccountingKey(session.project_id),
    queryFn: ({ signal }) => reviewApi.accounting(session.project_id, signal),
    enabled: history.discussion_enabled,
    retry: false,
    meta: { disableToast: true },
  });
  const remaining = accounting.data?.remaining_attempts;
  const modelReady =
    history.discussion_enabled && model.data?.availability === "available";
  const blocked =
    asking &&
    (!modelReady ||
      (!run && !sources.length) ||
      remaining === 0 ||
      accounting.data?.remaining_output === 0);
  const [savedNote, setSavedNote] = React.useState(false);
  const [liveTurn, setLiveTurn] = React.useState<DiscussionTurn>();
  const [generating, setGenerating] = React.useState(false);
  const abort = React.useRef<AbortController | null>(null);
  const queryKey = reviewSessionKey(session.project_id, session.id);
  const messages = history.messages.filter(
    (entry) => entry.id !== liveTurn?.id || !liveTurn,
  );
  const term = searching ? search.trim().toLocaleLowerCase() : "";
  const visibleMessages = term
    ? messages.filter(
        (entry) =>
          entry.message.toLocaleLowerCase().includes(term) ||
          (entry.kind === "turn" &&
            entry.answer?.toLocaleLowerCase().includes(term)),
      )
    : messages;
  const count = messages.length + Number(Boolean(liveTurn));
  const previousTurn = history.messages
    .filter((entry) => entry.kind === "turn" && entry.run_id)
    .at(-1);
  const { hash } = useLocation();
  useCloseOnEscape(searching, onCloseSearch);

  React.useEffect(() => () => abort.current?.abort(), []);

  React.useLayoutEffect(() => {
    if (hash) {
      document
        .getElementById(hash.slice(1))
        ?.scrollIntoView({ block: "nearest" });
    } else if (scroll.current) {
      scroll.current.scrollTop = scroll.current.scrollHeight;
    }
  }, [count, hash, liveTurn?.answer]);

  const refreshHistory = () =>
    Promise.all([
      client.invalidateQueries({ queryKey, exact: true }),
      client.invalidateQueries({
        queryKey: reviewKnowledgeKey(session.project_id),
      }),
      client.invalidateQueries({
        queryKey: knowledgeSearchKey(session.project_id),
      }),
      client.invalidateQueries({
        queryKey: reviewAccountingKey(session.project_id),
      }),
      refresh(),
    ]);

  const discuss = async (selectedRun: string | undefined, question: string) => {
    if (Array.from(question).length > 2000 || question.includes("\0")) {
      setError(reviewCopy.questionInvalid);
      throw new RangeError(reviewCopy.questionInvalid);
    }
    const controller = new AbortController();
    abort.current = controller;
    setGenerating(true);
    let started = false;
    let rejected: string | undefined;
    try {
      await reviewApi.discuss(
        session.project_id,
        session.id,
        selectedRun,
        question,
        sources,
        (event) => {
          if (event.type === "started") {
            started = true;
            setLiveTurn({
              kind: "turn",
              id: event.id,
              model: event.model,
              run_id: selectedRun ?? null,
              sources: event.sources,
              status: "pending",
              message: question,
              answer: null,
              input_tokens: null,
              output_tokens: null,
            });
          } else if (event.type === "delta") {
            setLiveTurn(
              (current) =>
                current && {
                  ...current,
                  answer: (current.answer ?? "") + event.text,
                },
            );
          } else if (event.type === "error" && !started) {
            rejected =
              event.code === "budget_exhausted"
                ? managementCopy.budgetExhausted
                : reviewCopy.discussionBusy;
            setError(rejected);
          }
        },
        controller.signal,
      );
      if (rejected) throw new RangeError(rejected);
    } catch (failure) {
      if (!started) throw failure;
    } finally {
      abort.current = null;
      await refreshHistory();
      setLiveTurn(undefined);
      setGenerating(false);
    }
  };

  return (
    <div className={CHAT_BODY_CLASS_NAME} data-testid="chat-interface">
      {!count && <ChatSuggestions title={reviewCopy.noteEmpty} />}
      {searching && (
        <form
          role="search"
          className="flex items-center gap-2 px-4 py-2"
          onSubmit={(event) => event.preventDefault()}
        >
          <input
            className={formControlFieldClassName}
            type="search"
            aria-label={reviewCopy.findInConversation}
            placeholder={reviewCopy.findInConversation}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            ref={(node) => {
              node?.focus();
            }}
          />
          <button
            className="shrink-0 text-sm underline"
            type="button"
            onClick={onCloseSearch}
          >
            {reviewCopy.closeSearch}
          </button>
          {term && (
            <span className="shrink-0 text-xs text-muted" role="status">
              {visibleMessages.length === 1
                ? reviewCopy.oneMatch
                : `${visibleMessages.length} ${reviewCopy.matches}`}
            </span>
          )}
        </form>
      )}
      <div
        ref={scroll}
        data-testid="chat-scroll-container"
        className={cn(
          CHAT_SCROLL_CLASS_NAME,
          CHAT_SCROLL_BOTTOM_PADDING_CLASS_NAME,
        )}
      >
        {visibleMessages.map((entry, index) =>
          entry.kind === "turn" ? (
            <DiscussionMessages
              key={entry.id}
              turn={entry}
              project={session.project_id}
            />
          ) : (
            <div
              id={`review-note-${entry.id ?? index}`}
              key={`note-${entry.id ?? index}`}
              className="flex flex-col"
            >
              <ChatMessage type="user" message={entry.message} plainText />
              <span className="mt-1 self-end text-xs text-muted">
                {reviewCopy.note}
              </span>
            </div>
          ),
        )}
        {liveTurn && (
          <DiscussionMessages turn={liveTurn} project={session.project_id} />
        )}
      </div>
      {history.archived_at || session.archived_at ? (
        <p className="p-4 text-center text-sm text-muted">
          {history.session_archived_at && !history.project_archived_at
            ? reviewCopy.archivedSessionReadOnly
            : operatorCopy.archivedConversation}
        </p>
      ) : (
        <div className={CHAT_COMPOSER_CLASS_NAME}>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
            <SegmentedToggle
              value={mode}
              ariaLabel={reviewCopy.chatMode}
              options={[
                { value: "note", label: reviewCopy.writeNote },
                { value: "ask", label: reviewCopy.ask },
              ]}
              onChange={(selected) => {
                if (generating) return;
                setMode(selected);
                setError(undefined);
                setSavedNote(false);
                setShowPicker(false);
                setShowContext(false);
              }}
            />
            <span role="status">
              {modelReady
                ? model.data?.model
                : model.isPending
                  ? reviewCopy.modelChecking
                  : reviewCopy.modelUnavailable}
            </span>
            {remaining !== undefined && (
              <span>
                {managementCopy.messagesRemaining}: {remaining}
              </span>
            )}
          </div>
          {asking && !modelReady && !model.isPending && (
            <p className="mb-2 text-sm text-muted">
              {reviewCopy.modelNotReady}{" "}
              <ReviewContextLink
                className="underline"
                to="/settings#review-models"
              >
                {reviewCopy.modelHelp}
              </ReviewContextLink>
            </p>
          )}
          {asking && modelReady && !run && !sources.length && (
            <p className="mb-2 text-sm text-muted">
              {reviewCopy.chooseContext} {reviewCopy.sampleQuestion}
            </p>
          )}
          {asking &&
            (remaining === 0 || accounting.data?.remaining_output === 0) && (
              <p className="mb-2 text-sm text-muted">
                {managementCopy.budgetExhausted}{" "}
                <ReviewContextLink
                  className="underline"
                  to={`${projectPath(session.project_id)}#review-project-usage`}
                >
                  {managementCopy.projectLimitsLink}
                </ReviewContextLink>
              </p>
            )}
          {history.discussion_enabled && (
            <div className="mb-2 flex flex-wrap items-center gap-3 text-sm">
              {run && (
                <Link
                  className="underline"
                  to={reviewRecordPath(run.id, session.project_id)}
                >
                  {run.label}
                </Link>
              )}
              <button
                type="button"
                className="underline"
                disabled={generating}
                aria-expanded={showPicker}
                onClick={() => {
                  setMode("ask");
                  setShowContext(false);
                  setShowPicker(!showPicker);
                }}
              >
                {run ? reviewCopy.chooseDifferentEvidence : reviewCopy.discuss}
              </button>
              <button
                type="button"
                className="underline"
                disabled={generating}
                aria-expanded={showContext}
                onClick={() => {
                  setMode("ask");
                  setShowPicker(false);
                  setShowContext(!showContext);
                }}
              >
                {intelligenceCopy.sourcePicker}
                {sources.length > 0 && ` · ${sources.length}`}
              </button>
              {!asking &&
                previousTurn?.kind === "turn" &&
                previousTurn.run_id && (
                  <button
                    type="button"
                    className="underline"
                    onClick={() => {
                      if (!previousTurn.run_id) return;
                      setMode("ask");
                      setRun({
                        id: previousTurn.run_id,
                        label: previousTurn.run_id.slice(0, 8),
                      });
                      setShowPicker(false);
                      setError(undefined);
                    }}
                  >
                    {reviewCopy.resumeDiscussion}
                  </button>
                )}
            </div>
          )}
          {showPicker &&
            knowledge.data &&
            knowledge.data.records.length > 0 && (
              <ReviewEvidencePicker
                options={knowledge.data.records.map((entry) => entry.run)}
                onSelect={(selected) => {
                  setRun({ id: selected.id, label: "Selected evidence" });
                  setShowPicker(false);
                  setError(undefined);
                }}
              />
            )}
          {showPicker && knowledge.data?.records.length === 0 && (
            <p className="mb-2 text-sm text-muted">
              {reviewCopy.noProjectEvidence}{" "}
              <Link className="underline" to={projectPath(session.project_id)}>
                {reviewCopy.knowledge}
              </Link>
            </p>
          )}
          {showPicker && knowledge.isError && (
            <p role="alert" className="text-sm text-danger">
              {reviewCopy.knowledgeLoadFailed}
            </p>
          )}
          {showContext && !generating && (
            <ReviewKnowledgeSearch
              project={session.project_id}
              context={{ selected: sources, onChange: setSources }}
            />
          )}
          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
          {savedNote && (
            <p role="status" className="mb-2 text-xs text-muted">
              {reviewCopy.noteSaved}
            </p>
          )}
          <ReviewComposer
            submissionDisabled={blocked}
            placeholder={
              asking
                ? reviewCopy.questionPlaceholder
                : reviewCopy.notePlaceholder
            }
            submitLabel={asking ? reviewCopy.ask : reviewCopy.noteSave}
            onStop={asking ? () => abort.current?.abort() : undefined}
            onSubmit={async (message) => {
              setError(undefined);
              setSavedNote(false);
              if (asking) {
                setShowContext(false);
                await discuss(run?.id, message);
                return;
              }
              if (
                Array.from(message).length > 8000 ||
                new TextEncoder().encode(message).length > 16000 ||
                message.includes("\0")
              ) {
                setError(reviewCopy.noteInvalid);
                throw new RangeError(reviewCopy.noteInvalid);
              }
              await reviewApi.appendNote(
                session.project_id,
                session.id,
                message,
              );
              await refreshHistory();
              setSavedNote(true);
            }}
            onFailure={(failure) => {
              if (!(
                failure instanceof RangeError ||
                (failure instanceof Error && failure.name === "AbortError")
              ))
                setError(
                  asking
                    ? reviewCopy.discussionRejected
                    : reviewCopy.noteFailed,
                );
            }}
          />
        </div>
      )}
    </div>
  );
}

export function ReviewConversation() {
  const { conversationId } = useConversationId();
  const navigate = useNavigate();
  const [management, setManagement] = React.useState<{
    id: string;
    action: SessionAction;
  }>();
  const [searching, setSearching] = React.useState(false);
  const isMobilePanel = useConversationPanelRoute(conversationId);
  const { session, history, isLoading, isError, isNotFound } =
    useReviewSession(conversationId);
  const { data: project } = useProject(session?.project_id);
  const loaded = history.data ? session : undefined;
  const archived = history.data?.archived_at || loaded?.archived_at;
  useRememberReviewSelection(
    archived ? undefined : loaded?.project_id,
    loaded?.id,
  );

  const panel = (
    <ReviewRecords
      compact
      linkedRuns={history.data?.linked_run_ids}
      project={loaded?.project_id}
    />
  );
  const conversationActions = history.data && (
    <ReviewActionsMenu
      label={reviewCopy.conversationActions}
      actions={[
        ...(session &&
        history.data.revision !== undefined &&
        !history.data.project_archived_at
          ? history.data.session_archived_at
            ? [
                {
                  label: reviewCopy.restoreConversation,
                  run: () =>
                    setManagement({ id: session.id, action: "restore" }),
                },
              ]
            : [
                {
                  label: reviewCopy.renameConversation,
                  run: () =>
                    setManagement({ id: session.id, action: "rename" }),
                },
                {
                  label: reviewCopy.archiveConversation,
                  run: () =>
                    setManagement({ id: session.id, action: "archive" }),
                },
              ]
          : []),
        { label: reviewCopy.findInConversation, run: () => setSearching(true) },
        {
          label: reviewCopy.copyConversation,
          disabled: !history.data.messages.length,
          run: () => {
            const transcript = history.data.messages
              .map((entry) =>
                entry.kind === "turn"
                  ? `Question: ${entry.message}${entry.answer ? `\nARGUS (${entry.model}): ${entry.answer}` : ""}`
                  : `Note: ${entry.message}`,
              )
              .join("\n\n");
            void copyToClipboard(transcript).then((ok) => {
              if (ok) displaySuccessToast(reviewCopy.conversationCopied);
              else displayErrorToast(reviewCopy.conversationCopyFailed);
            });
          },
        },
      ]}
    />
  );
  const closeSearch = () => {
    setSearching(false);
    document
      .querySelector<HTMLButtonElement>(
        `button[aria-label="${reviewCopy.conversationActions}"]`,
      )
      ?.focus();
  };
  const header = (
    <div className="flex h-full items-center gap-3 px-3 text-sm font-medium">
      <span className="min-w-0 flex-1 truncate">
        <ConversationTitleText title={session?.title ?? reviewCopy.session} />
      </span>
      {conversationActions}
      {loaded ? <RightPanelToggle /> : null}
    </div>
  );
  const chat =
    loaded && history.data ? (
      <ReviewChat
        key={loaded.id}
        session={loaded}
        history={history.data}
        searching={searching}
        onCloseSearch={closeSearch}
      />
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

  if (isMobilePanel && loaded)
    return (
      <ConversationMobilePanelPage
        reviewPanel={panel}
        onNavigateBack={() => navigate(reviewConversationPath(loaded.id))}
      />
    );
  if (!session)
    return <ConversationMain review={{ header, chat, panel: null }} />;
  return (
    <ReviewWorkspaceLayout
      contained
      toolbar={
        <>
          <div className="md:hidden">
            <SidebarMobileMenuToggle />
          </div>
          <ReviewProjectToolbar
            project={session.project_id}
            name={project?.name}
            view="chat"
            actions={
              <>
                <span className="hidden max-w-56 truncate text-sm text-contrast lg:block">
                  <ConversationTitleText title={session.title} />
                </span>
                {conversationActions}
                {loaded && <RightPanelToggle />}
              </>
            }
          />
        </>
      }
      navigation={
        <ReviewProjectMobileNavigation
          project={session.project_id}
          view="chat"
        />
      }
    >
      <ConversationMain review={{ chat, panel: loaded ? panel : null }} />
      {management?.id === session.id &&
        history.data?.revision !== undefined && (
          <ReviewSessionManagement
            key={session.id}
            action={management.action}
            project={session.project_id}
            session={session.id}
            revision={history.data.revision}
            title={history.data.title}
            onClose={() => setManagement(undefined)}
          />
        )}
    </ReviewWorkspaceLayout>
  );
}
