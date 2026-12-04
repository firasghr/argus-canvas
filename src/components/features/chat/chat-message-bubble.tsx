import type { ComponentPropsWithoutRef } from "react";
import { cn } from "#/utils/utils";

interface ChatMessageBubbleProps extends ComponentPropsWithoutRef<"article"> {
  source: string;
  hasBubbleChildren?: boolean;
  isFromPlanningAgent?: boolean;
  pendingStatus?: "sending" | "error";
}

/** Shared presentation extracted from ChatMessage; no runtime or data imports. */
export function ChatMessageBubble({
  source,
  hasBubbleChildren = false,
  isFromPlanningAgent = false,
  pendingStatus,
  className,
  children,
  ...props
}: ChatMessageBubbleProps) {
  return (
    <article
      {...props}
      data-testid={`${source}-message`}
      data-pending-status={pendingStatus}
      className={cn(
        "rounded-xl relative w-fit max-w-full flex flex-col",
        hasBubbleChildren && "gap-2",
        source === "user" &&
          "mt-6 bg-tertiary scroll-fade-tertiary self-end px-4 py-2.5",
        source === "agent" && "mt-6 w-full max-w-full bg-transparent",
        isFromPlanningAgent &&
          source === "agent" &&
          "border border-[#597ff4] bg-tertiary scroll-fade-tertiary p-4 mt-2",
        pendingStatus === "error" && "border border-status-error/40",
        className,
      )}
    >
      {children}
    </article>
  );
}
