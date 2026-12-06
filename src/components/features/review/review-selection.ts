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
let savedRevision = -1;
const lastConversations = new Map<string, string>();

function savedConversations() {
  const revision = getReviewConnectionRevision();
  if (savedRevision !== revision) {
    lastConversations.clear();
    savedRevision = revision;
  }
  return lastConversations;
}

export function forgetReviewConversation(project: string, session: string) {
  const remembered = savedConversations();
  if (remembered.get(project) === session) remembered.delete(project);
}

export function hydrateReviewSelection({
  project_id: project,
  session_id: session,
}: ReviewSelection) {
  if (project && session) savedConversations().set(project, session);
}

export function rememberReviewSelection(selection: ReviewSelection) {
  const revision = getReviewConnectionRevision();
  if (selection.project_id) hydrateReviewSelection(selection);
  else savedConversations().clear();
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
  sessionId?: string,
) {
  React.useEffect(() => {
    if (!projectId) return;
    void rememberReviewSelection({
      project_id: projectId,
      session_id: sessionId ?? savedConversations().get(projectId) ?? null,
    }).catch(() => {
      if (isReviewConnected()) displayErrorToast(reviewCopy.selectionFailed);
    });
  }, [projectId, sessionId]);
}
