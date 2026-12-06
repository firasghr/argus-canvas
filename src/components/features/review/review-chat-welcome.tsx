import { ScanEye } from "lucide-react";
import { Suggestions } from "#/components/features/suggestions/suggestions";
import { BrandButton } from "#/components/features/settings/brand-button";
import { reviewCopy } from "#/api/review/review-copy";
import { useReviewDiscussionModel } from "#/hooks/query/use-review";
import { ReviewContextLink } from "./review-history-navigation";

const questions = [
  {
    label: "Summarize evidence",
    value: "What does the selected evidence show, and what remains uncertain?",
  },
  {
    label: "Plan a fix",
    value: "What defensive fixes should we prioritize based on these sources?",
  },
  {
    label: "Verify a fix",
    value: "What records should I collect to verify that this fix worked?",
  },
  {
    label: "Draft a summary",
    value:
      "Draft a concise review summary with source references and limitations.",
  },
];

export function ReviewChatWelcome({
  project,
  onQuestion,
  onStart,
  archived = false,
}: {
  project?: string;
  onQuestion?: (text: string) => void;
  onStart?: () => void;
  archived?: boolean;
}) {
  const model = useReviewDiscussionModel(Boolean(onStart));
  return (
    <section
      className="mx-auto flex w-full max-w-2xl flex-col items-center gap-5 px-2 py-8 text-center sm:py-12"
      data-testid="review-chat-welcome"
    >
      <ScanEye aria-hidden className="size-10 text-accent" strokeWidth={1.6} />
      {project && (
        <p className="max-w-full break-words text-xs font-medium text-muted">
          {project}
        </p>
      )}
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-contrast sm:text-3xl">
          {reviewCopy.chatWelcome}
        </h1>
        <p className="mx-auto max-w-md text-sm leading-6 text-muted">
          {archived ? reviewCopy.noSessions : reviewCopy.chatWelcomeHelp}
        </p>
      </div>
      {onQuestion && (
        <Suggestions suggestions={questions} onSuggestionClick={onQuestion} />
      )}
      {onStart && (
        <div className="space-y-3">
          <p className="text-xs text-muted" role="status">
            {model.isPending
              ? reviewCopy.modelChecking
              : model.data?.availability === "available"
                ? model.data.model
                : reviewCopy.modelNotReady}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
            <BrandButton type="button" variant="primary" onClick={onStart}>
              {reviewCopy.newSession}
            </BrandButton>
            <ReviewContextLink
              className="text-accent underline"
              to="/settings#review-models"
            >
              {reviewCopy.modelHelp}
            </ReviewContextLink>
          </div>
        </div>
      )}
    </section>
  );
}
