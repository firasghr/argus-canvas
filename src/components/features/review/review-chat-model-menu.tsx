import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { reviewApi } from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";
import { managementCopy } from "#/api/review/review-management-copy";
import { ReviewContextLink } from "./review-history-navigation";

export const reviewChatMenuItem =
  "block w-full rounded px-2 py-1.5 text-left text-sm text-contrast hover:bg-interactive-hover focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50";

export function ReviewChatModelMenu({
  asking,
  remaining,
  changeMode,
  close,
}: {
  asking: boolean;
  remaining?: number;
  changeMode: (mode: "ask" | "note") => void;
  close: () => void;
}) {
  const client = useQueryClient();
  const models = useQuery({
    queryKey: ["argus-review", "local-models"],
    queryFn: ({ signal }) => reviewApi.localModels(signal),
    retry: false,
    meta: { disableToast: true },
  });
  const select = useMutation({
    mutationFn: (model: string) =>
      reviewApi.selectLocalModel(model, models.data!.revision),
    meta: { disableToast: true },
    onSuccess: async () => {
      changeMode("ask");
      await client.invalidateQueries({ queryKey: ["argus-review"] });
      close();
    },
  });
  return (
    <div data-testid="review-model-menu" className="space-y-1">
      {models.data?.inventory?.map((model) => (
        <button
          type="button"
          key={model}
          className={reviewChatMenuItem}
          disabled={select.isPending}
          aria-pressed={models.data?.selected === model}
          onClick={() => select.mutate(model)}
        >
          {model}
          {models.data?.selected === model && (
            <Check className="ml-1 inline size-3" aria-hidden />
          )}
        </button>
      ))}
      {models.isPending && (
        <p className="px-2 text-xs text-muted" role="status">
          {reviewCopy.modelChecking}
        </p>
      )}
      {select.isError && (
        <p className="px-2 text-xs text-danger" role="alert">
          {reviewCopy.modelSelectionFailed}
        </p>
      )}
      <ReviewContextLink
        className={reviewChatMenuItem}
        to="/settings#review-models"
      >
        {reviewCopy.modelHelp}
      </ReviewContextLink>
      {remaining !== undefined && (
        <p className="px-2 py-1 text-xs text-muted">
          {managementCopy.messagesRemaining}: {remaining}
        </p>
      )}
      <button
        type="button"
        className={reviewChatMenuItem}
        onClick={() => {
          changeMode(asking ? "note" : "ask");
          close();
        }}
      >
        {asking ? reviewCopy.writeNote : reviewCopy.ask}
      </button>
    </div>
  );
}
