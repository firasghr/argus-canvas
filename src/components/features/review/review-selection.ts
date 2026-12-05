import React from "react";
import {
  reviewApi,
  type ReviewSelection,
  isReviewConnected,
  getReviewConnectionRevision,
} from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";
import { displayErrorToast } from "#/utils/custom-toast-handlers";

// Route transitions can arrive faster than SQLite writes. Serialize selection
// updates so reopening follows navigation order instead of request timing.
let selectionWrites = Promise.resolve();

export function rememberReviewSelection(selection: ReviewSelection) {
  const revision = getReviewConnectionRevision();
  const write = selectionWrites.then(async () => {
    if (!isReviewConnected() || revision !== getReviewConnectionRevision())
      return;
    await reviewApi.saveSelection(selection);
  });
  selectionWrites = write.catch(() => {});
  return write;
}

export function useRememberReviewSelection(
  projectId?: string,
  sessionId: string | null = null,
) {
  React.useEffect(() => {
    if (!projectId) return;
    void rememberReviewSelection({
      project_id: projectId,
      session_id: sessionId,
    }).catch(() => {
      if (isReviewConnected()) displayErrorToast(reviewCopy.selectionFailed);
    });
  }, [projectId, sessionId]);
}
