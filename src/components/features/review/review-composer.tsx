import React from "react";
import { ChatInputContainer } from "#/components/features/chat/components/chat-input-container";
import { ChatInputGrip } from "#/components/features/chat/components/chat-input-grip";
import { useGripResize } from "#/hooks/chat/use-grip-resize";
import {
  insertTextAtCaret,
  focusContentEditableAtEnd,
} from "#/components/features/chat/utils/chat-input.utils";

export function ReviewComposer({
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
  const [hasText, setHasText] = React.useState(false);
  const { canResize, handleGripMouseDown, handleGripTouchStart, smartResize } =
    useGripResize(input, null);

  const update = React.useCallback(() => {
    setHasText(Boolean(input.current?.innerText.trim()));
    smartResize();
  }, [smartResize]);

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
    const message = element?.innerText.trim();
    if (!element || !message || saving.current || submissionDisabled) return;
    saving.current = true;
    setPending(true);
    try {
      await onSubmit(message);
      element.textContent = "";
      update();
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
