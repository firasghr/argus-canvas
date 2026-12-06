import ArrowSendIcon from "#/icons/arrow-send.svg?react";

interface ScrollToBottomButtonProps {
  onClick: () => void;
  label?: string;
}

export function ScrollToBottomButton({
  onClick,
  label,
}: ScrollToBottomButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      data-testid="scroll-to-bottom"
      className="flex items-center justify-center size-8 rounded-full bg-surface text-muted hover:bg-tertiary hover:text-contrast rotate-180 cursor-pointer transition-colors"
    >
      <ArrowSendIcon width={15} height={15} />
    </button>
  );
}
