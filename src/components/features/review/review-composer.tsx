import React from "react";
import { create } from "zustand";
import { ChatInputContainer } from "#/components/features/chat/components/chat-input-container";
import { ChatInputGrip } from "#/components/features/chat/components/chat-input-grip";
import { useGripResize } from "#/hooks/chat/use-grip-resize";
import {
  getTextContent,
  insertTextAtCaret,
  focusContentEditableAtEnd,
} from "#/components/features/chat/utils/chat-input.utils";

// Review drafts may contain private evidence. Keep them in renderer memory.
const useReviewDrafts = create<ReadonlyMap<string, { text: string }>>(
  () => new Map(),
);

export function ReviewComposer({
  scope,
  placeholder,
  submitLabel,
  onSubmit,
  onFailure,
  onStop,
  suggestion,
  toolbar,
  context,
  submissionDisabled = false,
}: {
  scope?: { projectId: string; conversationId: string };
  placeholder: string;
  submitLabel: string;
  onSubmit: (message: string) => Promise<void>;
  onFailure: (error: unknown) => void;
  onStop?: () => void;
  suggestion?: { text: string };
  toolbar?: React.ReactNode;
  context?: React.ReactNode;
  submissionDisabled?: boolean;
}) {
  const input = React.useRef<HTMLDivElement>(null);
  const container = React.useRef<HTMLDivElement>(null);
  const saving = React.useRef(false);
  const [pending, setPending] = React.useState(false);
  const draftKey =
    scope && JSON.stringify([scope.projectId, scope.conversationId]);
  const savedDraft = useReviewDrafts((drafts) =>
    draftKey ? drafts.get(draftKey) : undefined,
  );
  const [localText, setLocalText] = React.useState("");
  const draftText = draftKey ? (savedDraft?.text ?? "") : localText;
  const hasText = Boolean(draftText.trim());
  const { canResize, handleGripMouseDown, handleGripTouchStart, smartResize } =
    useGripResize(input, null);

  React.useLayoutEffect(() => {
    const element = input.current;
    if (element && getTextContent(element) !== draftText)
      element.textContent = draftText;
    smartResize();
  }, [draftText, smartResize]);

  const update = React.useCallback(() => {
    const text = getTextContent(input.current);
    if (!draftKey) {
      setLocalText(text);
      return;
    }
    useReviewDrafts.setState((current) => {
      const next = new Map(current);
      if (text.trim()) next.set(draftKey, { text });
      else next.delete(draftKey);
      return next;
    }, true);
  }, [draftKey]);

  const appliedSuggestion = React.useRef(suggestion);
  React.useEffect(() => {
    const element = input.current;
    if (!element || !suggestion || appliedSuggestion.current === suggestion)
      return;
    appliedSuggestion.current = suggestion;
    if (saving.current) return;
    const draft = element.innerText.trimEnd();
    element.textContent = draft
      ? `${draft}\n\n${suggestion.text}`
      : suggestion.text;
    focusContentEditableAtEnd(element);
    update();
  }, [suggestion, update]);

  const submit = async () => {
    const element = input.current;
    const submittedDraft = draftKey && useReviewDrafts.getState().get(draftKey);
    const message = getTextContent(element).trim();
    if (!element || !message || saving.current || submissionDisabled) return;
    saving.current = true;
    setPending(true);
    try {
      await onSubmit(message);
      if (!draftKey) {
        setLocalText("");
        return;
      }
      useReviewDrafts.setState((current) => {
        // An in-flight submission can finish after the composer remounts.
        if (current.get(draftKey) !== submittedDraft) return current;
        const next = new Map(current);
        next.delete(draftKey);
        return next;
      }, true);
    } catch (error) {
      onFailure(error);
    } finally {
      saving.current = false;
      setPending(false);
      requestAnimationFrame(() => {
        if (element.isConnected && element.isContentEditable)
          focusContentEditableAtEnd(element);
      });
    }
  };

  return (
    <div className="relative w-full">
      <ChatInputGrip
        canResize={canResize}
        handleGripMouseDown={handleGripMouseDown}
        handleGripTouchStart={handleGripTouchStart}
      />
      <ChatInputContainer
        chatContainerRef={container}
        chatInputRef={input}
        isDragOver={false}
        disabled={pending}
        canSubmit={hasText && !submissionDisabled}
        showButton
        isNewConversationPending={pending}
        buttonClassName=""
        placeholder={placeholder}
        textOnlySubmitLabel={submitLabel}
        textOnlyToolbar={toolbar}
        textOnlyContext={context}
        onStopTextOnly={pending ? onStop : undefined}
        handleSubmit={() => {
          void submit();
        }}
        onInput={update}
        onDrop={(event) => event.preventDefault()}
        onPaste={(event) => {
          event.preventDefault();
          if (saving.current) return;
          insertTextAtCaret(
            input.current,
            event.clipboardData.getData("text/plain"),
          );
          update();
        }}
        onKeyDown={(event) => {
          if (
            event.key !== "Enter" ||
            event.shiftKey ||
            event.nativeEvent.isComposing
          )
            return;
          event.preventDefault();
          void submit();
        }}
      />
    </div>
  );
}
