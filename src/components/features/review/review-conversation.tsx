import { operatorCopy } from "#/api/review/review-operator-copy";
import React from "react";
import { ChevronDown, FileText, Paperclip, ScanEye, X } from "lucide-react";
import { displayErrorToast } from "#/utils/custom-toast-handlers";
import { copyToClipboard } from "#/utils/copy-to-clipboard";
import { useClickOutsideElement } from "#/hooks/use-click-outside-element";
import { useCloseOnEscape } from "#/hooks/use-close-on-escape";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import {
  ReviewSessionManagement,
  type SessionAction,
} from "./review-session-management";
import { ReviewActionsMenu } from "./review-actions-menu";
import { ReviewContextLink } from "./review-history-navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router";
import {
  reviewApi,
  ReviewApiError,
  reviewRecordPath,
  type DiscussionTurn,
  type ReviewSession,
  type ReviewSessionSummary,
} from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";
import { intelligenceCopy } from "#/api/review/review-intelligence-copy";
import { managementCopy } from "#/api/review/review-management-copy";
import { ChatMessage } from "#/components/features/chat/chat-message";
import { ChatMessagesSkeleton } from "#/components/features/chat/chat-messages-skeleton";
import { useScrollToBottom } from "#/hooks/use-scroll-to-bottom";
import { ScrollToBottomButton } from "#/components/shared/buttons/scroll-to-bottom-button";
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
  productPath,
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
  useReviewDiscussionModel,
  useReviewKnowledge,
  useReviewSession,
} from "#/hooks/query/use-review";
import { cn } from "#/utils/utils";
import { projectPath } from "#/utils/project-paths";
import { reviewConversationPath } from "#/utils/review-paths";
import { ReviewComposer } from "./review-composer";
import {
  ReviewChatModelMenu,
  reviewChatMenuItem,
} from "./review-chat-model-menu";
import {
  attachReviewTextFile,
  reviewTextExtensions,
} from "./review-attachments";
import { ReviewChatWelcome } from "./review-chat-welcome";
import { ReviewSessionInspector } from "./review-product-workspace";
import { useRememberReviewSelection } from "./review-selection";
import { ReviewRecords } from "./review-records";
import { ReviewEvidencePicker } from "./review-evidence-picker";
import { reviewAccountingKey } from "./review-model-controls";
import {
  knowledgeSearchKey,
  MAX_REVIEW_SOURCES,
  ReviewDiscussionSources,
  ReviewKnowledgeSearch,
  type SelectedReviewSource,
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
      <div className="mt-5 flex min-w-0 items-start gap-3">
        <span
          className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-raised text-accent"
          aria-label="ARGUS"
          role="img"
        >
          <ScanEye className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 [&>article]:mt-0">
          {turn.answer && (
            <ChatMessage
              type="agent"
              message={turn.answer}
              inertMarkdown
              isStreaming={status === "pending"}
            />
          )}
          {status !== "complete" && (
            <p className="py-1 text-sm text-muted" role="status">
              {turnStatusLabels[status]}
            </p>
          )}
          {status !== "pending" && (
            <div className="mt-2 flex flex-wrap items-start gap-x-4 text-xs text-muted">
              <ReviewDiscussionSources
                project={project}
                sources={turn.sources}
                complete={status === "complete"}
                answer={turn.answer}
              />
              <details data-testid="review-response-details">
                <summary className="cursor-pointer hover:text-contrast">
                  {reviewCopy.responseDetails}
                </summary>
                <p className="mt-1">
                  {reviewCopy.modelResponse} · {turn.model} ·{" "}
                  {usage || reviewCopy.usageUnavailable}
                </p>
              </details>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type ChatContext = {
  run?: { id: string; label: string };
  sources: SelectedReviewSource[];
};

function SelectedContext({
  project,
  context,
  onChange,
}: {
  project: string;
  context: ChatContext;
  onChange?: (context: ChatContext) => void;
}) {
  const { run, sources } = context;
  if (!run && !sources.length) return null;
  const items = [
    ...(run
      ? [
          {
            key: run.id,
            label: run.label,
            to: reviewRecordPath(run.id, project),
            remove: () => onChange?.({ sources }),
          },
        ]
      : []),
    ...sources.map((source) => ({
      key: `${source.kind}-${source.id}`,
      label:
        source.kind === "attachment"
          ? source.label.replace(/^Unverified text attachment · /, "")
          : source.label,
      to: undefined,
      remove: () =>
        onChange?.({ run, sources: sources.filter((item) => item !== source) }),
    })),
  ];
  return (
    <ul
      aria-label={reviewCopy.currentContext}
      className="mb-2 flex min-w-0 flex-wrap gap-1.5"
    >
      {items.map(({ key, label, to, remove }) => (
        <li
          key={key}
          className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-control bg-surface-raised px-2 py-1 text-xs text-contrast"
        >
          <FileText className="size-3 shrink-0 text-muted" aria-hidden />
          {to ? (
            <ReviewContextLink className="truncate hover:underline" to={to}>
              {label}
            </ReviewContextLink>
          ) : (
            <span className="truncate">{label}</span>
          )}
          {onChange && (
            <button
              type="button"
              onClick={remove}
              aria-label={`Remove ${label}`}
              className="shrink-0 rounded text-muted hover:text-contrast focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function ReviewConversationContext({
  session,
  history,
  context,
}: {
  session: ReviewSessionSummary;
  history: ReviewSession;
  context: ChatContext;
}) {
  const [showHistory, setShowHistory] = React.useState(false);
  const [showKnowledge, setShowKnowledge] = React.useState(false);
  return (
    <ReviewRecords
      compact
      linkedRuns={history.linked_run_ids}
      project={session.project_id}
      context={
        <>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-contrast">
              {reviewCopy.contextPanel}
            </h2>
            <p className="break-words text-sm text-muted">{history.title}</p>
          </div>
          <section className="space-y-2 border-t border-border pt-3">
            <h3 className="text-sm font-medium text-contrast">
              {reviewCopy.currentContext}
            </h3>
            {context.run || context.sources.length ? (
              <SelectedContext project={session.project_id} context={context} />
            ) : (
              <p className="text-xs text-muted">
                {reviewCopy.noSelectedContext}
              </p>
            )}
            <ReviewContextLink
              className="text-sm text-accent underline"
              to={productPath(session.project_id, "intelligence")}
            >
              {reviewCopy.projectSources}
            </ReviewContextLink>
            <details
              className="text-sm"
              onToggle={(event) => setShowKnowledge(event.currentTarget.open)}
            >
              <summary className="cursor-pointer text-muted">
                {intelligenceCopy.search}
              </summary>
              {showKnowledge && (
                <div className="pt-2">
                  <ReviewKnowledgeSearch project={session.project_id} />
                </div>
              )}
            </details>
          </section>
          <details
            className="border-b border-border pb-3 text-sm"
            onToggle={(event) => setShowHistory(event.currentTarget.open)}
          >
            <summary className="cursor-pointer text-muted">
              {reviewCopy.sessions}
            </summary>
            {showHistory && (
              <div className="pt-3">
                <ReviewSessionInspector project={session.project_id} />
              </div>
            )}
          </details>
        </>
      }
    />
  );
}

function ReviewChat({
  session,
  history,
  searching,
  onCloseSearch,
  projectName,
  context,
  setContext,
}: {
  session: ReviewSessionSummary;
  history: ReviewSession;
  searching: boolean;
  onCloseSearch: () => void;
  projectName?: string;
  context: ChatContext;
  setContext: (context: ChatContext) => void;
}) {
  const client = useQueryClient();
  const refresh = useRefreshReviewSessions();
  const scroll = React.useRef<HTMLDivElement>(null);
  const [error, setError] = React.useState<string>();
  const [menu, setMenu] = React.useState<"context" | "model">();
  const [contextView, setContextView] = React.useState<
    "sources" | "evidence"
  >();
  const contextButton = React.useRef<HTMLButtonElement>(null);
  const modelButton = React.useRef<HTMLButtonElement>(null);
  const tools = useClickOutsideElement<HTMLDivElement>(() =>
    setMenu(undefined),
  );
  useCloseOnEscape(
    Boolean(menu),
    () => setMenu(undefined),
    menu === "context" ? contextButton : modelButton,
  );
  const { run, sources } = context;
  const [suggestion, setSuggestion] = React.useState<{ text: string }>();
  const knowledge = useReviewKnowledge(
    session.project_id,
    menu === "context" && contextView === "evidence",
  );
  const [mode, setMode] = React.useState<"note" | "ask">("ask");
  const [search, setSearch] = React.useState("");
  const archived = Boolean(history.archived_at || session.archived_at);
  const model = useReviewDiscussionModel(!archived);
  const accounting = useQuery({
    queryKey: reviewAccountingKey(session.project_id),
    queryFn: ({ signal }) => reviewApi.accounting(session.project_id, signal),
    enabled: !archived && history.discussion_enabled,
    retry: false,
    meta: { disableToast: true },
  });
  const remaining = accounting.data?.remaining_attempts;
  const modelReady =
    history.discussion_enabled && model.data?.availability === "available";
  const asking = mode === "ask";
  const budgetExhausted =
    remaining === 0 || accounting.data?.remaining_output === 0;
  const blocked =
    asking && (!modelReady || (!run && !sources.length) || budgetExhausted);
  const fileInput = React.useRef<HTMLInputElement>(null);
  const addFile = useMutation({
    mutationFn: (file: File) => attachReviewTextFile(session.project_id, file),
    meta: { disableToast: true },
    onSuccess: (file) => {
      setContext({
        run,
        sources: [
          ...sources,
          {
            kind: "attachment",
            id: file.id,
            version: file.sha256,
            label: file.filename,
          },
        ],
      });
      setMode("ask");
      setMenu(undefined);
      void client.invalidateQueries({
        queryKey: ["argus-review", "attachments", session.project_id],
      });
      void client.invalidateQueries({
        queryKey: knowledgeSearchKey(session.project_id),
      });
    },
    onError: (failure) =>
      setError(
        failure instanceof RangeError
          ? intelligenceCopy.attachmentInvalid
          : intelligenceCopy.attachmentFailed,
      ),
  });
  const [savedNote, setSavedNote] = React.useState(false);
  const [liveTurn, setLiveTurn] = React.useState<DiscussionTurn>();
  const [receipt, setReceipt] = React.useState<{
    id: string;
    message: string;
  }>();
  const receiptMessage =
    receipt &&
    !history.messages.some(
      (entry) =>
        entry.kind === "turn" &&
        entry.id === receipt.id &&
        entry.status !== "pending",
    ) &&
    receipt.message;
  const [generating, setGenerating] = React.useState(false);
  const { autoScroll, hitBottom, onChatBodyScroll, scrollDomToBottom } =
    useScrollToBottom(scroll, generating && !searching);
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
    }
  }, [count, hash]);

  React.useLayoutEffect(() => {
    const scroller = scroll.current;
    if (searching || hash || !autoScroll || !scroller) return;
    const follow = () => {
      scroller.scrollTop = scroller.scrollHeight;
    };
    follow();
    const resize = new ResizeObserver(follow);
    resize.observe(scroller);
    return () => resize.disconnect();
  }, [autoScroll, count, hash, searching]);

  const refreshHistory = () =>
    Promise.all([
      client.invalidateQueries({
        queryKey: ["argus-review", "model-settings"],
      }),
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
    let acceptedId: string | undefined;
    let rejected = false;
    let feedback: string = reviewCopy.discussionSaved;
    try {
      await reviewApi.discuss(
        session.project_id,
        session.id,
        selectedRun,
        question,
        sources.map(({ kind, id, version }) => ({ kind, id, version })),
        (event) => {
          if (event.type === "started") {
            acceptedId = event.id;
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
          } else if (event.type === "error") {
            if (acceptedId && event.code === "provider_failed")
              feedback = reviewCopy.discussionFailed;
            else if (!acceptedId) rejected = event.code !== "provider_failed";
          }
        },
        controller.signal,
      );
      if (!acceptedId) throw new Error(reviewCopy.discussionUnknown);
    } catch (failure) {
      if (!acceptedId) {
        const rejectedBeforeAcceptance =
          rejected ||
          (failure instanceof ReviewApiError &&
            [400, 401, 403, 404, 409, 415, 422, 429].includes(failure.status));
        setError(
          rejectedBeforeAcceptance
            ? reviewCopy.discussionRejected
            : reviewCopy.discussionUnknown,
        );
        throw failure;
      }
    } finally {
      abort.current = null;
      await refreshHistory();
      // Engine persists the turn before emitting started. A terminal history
      // record owns the outcome, including cancellation after a disconnect.
      if (acceptedId) setReceipt({ id: acceptedId, message: feedback });
      setLiveTurn(undefined);
      setGenerating(false);
    }
  };

  return (
    <div className={CHAT_BODY_CLASS_NAME} data-testid="chat-interface">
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
        onScroll={(event) => onChatBodyScroll(event.currentTarget)}
        className={cn(
          CHAT_SCROLL_CLASS_NAME,
          CHAT_SCROLL_BOTTOM_PADDING_CLASS_NAME,
        )}
      >
        {term && !visibleMessages.length && !liveTurn && (
          <div className="my-auto text-center text-sm text-muted">
            <p>{reviewCopy.noMessageMatches}</p>
            <button
              type="button"
              className="mt-2 text-accent underline"
              onClick={() => setSearch("")}
            >
              {reviewCopy.showAllMessages}
            </button>
          </div>
        )}
        {!count && !searching && (
          <div className="my-auto">
            <ReviewChatWelcome
              project={projectName}
              archived={archived}
              onQuestion={
                archived
                  ? undefined
                  : (text) => {
                      setMode("ask");
                      setSuggestion({ text });
                      setError(undefined);
                    }
              }
            />
          </div>
        )}
        <div className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-3">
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
      </div>
      {!hitBottom && !searching && (
        <div className="relative mx-auto w-full max-w-3xl">
          <div className="absolute -top-10 left-1/2 z-10 -translate-x-1/2">
            <ScrollToBottomButton
              onClick={scrollDomToBottom}
              label={reviewCopy.latestMessage}
            />
          </div>
        </div>
      )}
      {archived ? (
        <p className="p-4 text-center text-sm text-muted">
          {history.session_archived_at && !history.project_archived_at
            ? reviewCopy.archivedSessionReadOnly
            : operatorCopy.archivedConversation}
        </p>
      ) : (
        <div
          className={cn(
            CHAT_COMPOSER_CLASS_NAME,
            "relative mx-auto w-full max-w-3xl",
          )}
        >
          {asking && !modelReady && !model.isPending && (
            <p className="px-1 text-xs text-muted">
              {reviewCopy.modelNotReady}{" "}
              <button
                type="button"
                className="mr-3 text-accent underline"
                onClick={() => {
                  setMode("note");
                  setError(undefined);
                }}
              >
                {reviewCopy.switchNotes}
              </button>
              <ReviewContextLink
                className="text-accent underline"
                to="/settings#review-models"
              >
                {reviewCopy.modelHelp}
              </ReviewContextLink>
            </p>
          )}
          {asking && modelReady && budgetExhausted && (
            <p className="px-1 text-xs text-muted">
              {managementCopy.budgetExhausted}{" "}
              <ReviewContextLink
                className="underline"
                to={`${projectPath(session.project_id)}#review-project-usage`}
              >
                {managementCopy.projectLimitsLink}
              </ReviewContextLink>
            </p>
          )}
          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
          {receiptMessage && (
            <p role="status" className="mb-2 text-xs text-muted">
              {receiptMessage}
            </p>
          )}
          {savedNote && (
            <p role="status" className="mb-2 text-xs text-muted">
              {reviewCopy.noteSaved}
            </p>
          )}
          <ReviewComposer
            scope={{
              projectId: session.project_id,
              conversationId: session.id,
            }}
            suggestion={suggestion}
            submissionDisabled={blocked || addFile.isPending}
            context={
              <SelectedContext
                project={session.project_id}
                context={context}
                onChange={
                  generating || addFile.isPending ? undefined : setContext
                }
              />
            }
            toolbar={
              <div
                ref={tools}
                className="flex min-w-0 items-center gap-1 text-xs"
              >
                <button
                  ref={contextButton}
                  type="button"
                  aria-label="Add context"
                  title="Attach a file or select context"
                  aria-expanded={menu === "context"}
                  disabled={generating || addFile.isPending}
                  className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-interactive-hover hover:text-contrast"
                  onClick={() => {
                    setMenu(menu === "context" ? undefined : "context");
                    setContextView(undefined);
                  }}
                >
                  <Paperclip className="size-4" aria-hidden />
                </button>
                <button
                  ref={modelButton}
                  type="button"
                  aria-label="Model and notes"
                  aria-expanded={menu === "model"}
                  disabled={generating || addFile.isPending}
                  className="flex min-w-0 items-center gap-1 rounded-full px-2 py-1.5 text-muted hover:bg-interactive-hover hover:text-contrast"
                  onClick={() =>
                    setMenu(menu === "model" ? undefined : "model")
                  }
                >
                  <span className="truncate">
                    {asking ? (model.data?.model ?? "Model") : "Note"}
                  </span>
                  <ChevronDown className="size-3.5 shrink-0" aria-hidden />
                </button>
                {asking &&
                  modelReady &&
                  !budgetExhausted &&
                  !run &&
                  !sources.length && (
                    <span className="truncate text-muted">Add a source</span>
                  )}
                {menu && (
                  <div
                    className={cn(
                      "absolute inset-x-3 bottom-12 z-30 max-h-96 overflow-auto rounded-xl border border-control bg-surface p-2 shadow-lg",
                      menu === "context" ? "max-w-96" : "max-w-52",
                    )}
                  >
                    {menu === "model" ? (
                      <ReviewChatModelMenu
                        asking={asking}
                        remaining={remaining}
                        changeMode={setMode}
                        close={() => setMenu(undefined)}
                      />
                    ) : (
                      <div
                        className="space-y-1"
                        data-testid="review-context-menu"
                      >
                        <input
                          ref={fileInput}
                          type="file"
                          accept={reviewTextExtensions}
                          aria-label={intelligenceCopy.attachmentLabel}
                          className="hidden"
                          onChange={(event) => {
                            const input = event.currentTarget;
                            const file = input.files?.[0];
                            input.value = "";
                            if (file && sources.length < MAX_REVIEW_SOURCES) {
                              setMenu(undefined);
                              setError(undefined);
                              addFile.mutate(file);
                            }
                          }}
                        />
                        <button
                          type="button"
                          className={reviewChatMenuItem}
                          disabled={
                            sources.length >= MAX_REVIEW_SOURCES ||
                            addFile.isPending
                          }
                          onClick={() => fileInput.current?.click()}
                        >
                          {addFile.isPending
                            ? "Attaching…"
                            : "Attach text file"}
                        </button>
                        <button
                          type="button"
                          className={reviewChatMenuItem}
                          aria-expanded={contextView === "sources"}
                          onClick={() =>
                            setContextView(
                              contextView === "sources" ? undefined : "sources",
                            )
                          }
                        >
                          {intelligenceCopy.sourcePicker}
                        </button>
                        <button
                          type="button"
                          className={reviewChatMenuItem}
                          aria-expanded={contextView === "evidence"}
                          onClick={() =>
                            setContextView(
                              contextView === "evidence"
                                ? undefined
                                : "evidence",
                            )
                          }
                        >
                          {run
                            ? reviewCopy.chooseDifferentEvidence
                            : reviewCopy.discuss}
                        </button>
                        {!run &&
                          previousTurn?.kind === "turn" &&
                          previousTurn.run_id && (
                            <button
                              type="button"
                              className={reviewChatMenuItem}
                              onClick={() => {
                                if (!previousTurn.run_id) return;
                                setMode("ask");
                                setContext({
                                  sources,
                                  run: {
                                    id: previousTurn.run_id,
                                    label: reviewCopy.evidence,
                                  },
                                });
                                setMenu(undefined);
                                setError(undefined);
                              }}
                            >
                              {reviewCopy.resumeDiscussion}
                            </button>
                          )}
                        {contextView === "sources" && (
                          <div className="px-2 pb-2 pt-1">
                            <ReviewKnowledgeSearch
                              project={session.project_id}
                              context={{
                                selected: sources,
                                onChange: (selected) => {
                                  setContext({ run, sources: selected });
                                  setMode("ask");
                                },
                              }}
                            />
                          </div>
                        )}
                        {contextView === "evidence" && (
                          <div className="px-2 pb-2 pt-1">
                            {knowledge.isPending && (
                              <p role="status" className="text-xs text-muted">
                                {intelligenceCopy.loading}
                              </p>
                            )}
                            {knowledge.isError && (
                              <p role="alert" className="text-xs text-danger">
                                {reviewCopy.knowledgeLoadFailed}
                              </p>
                            )}
                            {knowledge.data?.records.length === 0 && (
                              <p className="text-xs text-muted">
                                {reviewCopy.noProjectEvidence}
                              </p>
                            )}
                            {knowledge.data &&
                              knowledge.data.records.length > 0 && (
                                <ReviewEvidencePicker
                                  options={knowledge.data.records.map(
                                    (entry) => entry.run,
                                  )}
                                  onSelect={(selected) => {
                                    setContext({
                                      sources,
                                      run: {
                                        id: selected.id,
                                        label: selected.project_id,
                                      },
                                    });
                                    setMode("ask");
                                    setMenu(undefined);
                                    setError(undefined);
                                  }}
                                />
                              )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            }
            placeholder={
              asking ? reviewCopy.chatPrompt : reviewCopy.notePlaceholder
            }
            submitLabel={asking ? reviewCopy.ask : reviewCopy.noteSave}
            onStop={asking ? () => abort.current?.abort() : undefined}
            onSubmit={async (message) => {
              if (!searching) scrollDomToBottom();
              setError(undefined);
              setSavedNote(false);
              setReceipt(undefined);
              if (asking) {
                setMenu(undefined);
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
              if (!asking && !(failure instanceof RangeError))
                setError(reviewCopy.noteFailed);
            }}
          />
        </div>
      )}
    </div>
  );
}

export function ReviewConversation() {
  const { conversationId } = useConversationId();
  return (
    <ReviewConversationScreen
      key={conversationId}
      conversationId={conversationId}
    />
  );
}

function ReviewConversationScreen({
  conversationId,
}: {
  conversationId: string;
}) {
  const [context, setContext] = React.useState<ChatContext>({ sources: [] });
  const navigate = useNavigate();
  const [management, setManagement] = React.useState<{
    id: string;
    action: SessionAction;
  }>();
  const [searching, setSearching] = React.useState(false);
  const [feedback, setFeedback] = React.useState("");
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

  const panel =
    loaded && history.data ? (
      <ReviewConversationContext
        session={loaded}
        history={history.data}
        context={context}
      />
    ) : null;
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
              if (ok) setFeedback(reviewCopy.conversationCopied);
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
        projectName={project?.name}
        context={context}
        setContext={setContext}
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

  if (!session)
    return <ConversationMain review={{ header, chat, panel: null }} />;
  const workspace = (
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
      <ConversationMain
        review={{ chat, panel: isMobilePanel ? null : panel }}
      />
      <p className="sr-only" role="status">
        {feedback}
      </p>
      {management?.id === session.id &&
        history.data?.revision !== undefined && (
          <ReviewSessionManagement
            key={session.id}
            action={management.action}
            project={session.project_id}
            session={session.id}
            revision={history.data.revision}
            title={history.data.title}
            onSaved={setFeedback}
            onClose={() => setManagement(undefined)}
          />
        )}
    </ReviewWorkspaceLayout>
  );
  return (
    <>
      {isMobilePanel && loaded && (
        <ConversationMobilePanelPage
          reviewPanel={panel}
          onNavigateBack={() => navigate(reviewConversationPath(loaded.id))}
        />
      )}
      <div className={isMobilePanel && loaded ? "hidden" : "contents"}>
        {workspace}
      </div>
    </>
  );
}
