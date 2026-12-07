import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { reviewApi, ReviewApiError } from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";
import { BrandButton } from "#/components/features/settings/brand-button";
import { NavigationLink } from "#/components/shared/navigation-link";
import {
  reviewKnowledgeKey,
  reviewSessionKey,
  useRefreshReviewSessions,
  useReviewSessions,
} from "#/hooks/query/use-review";
import { I18nKey } from "#/i18n/declaration";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { reviewConversationPath } from "#/utils/review-paths";
import { ReviewEditDialog } from "./review-edit-dialog";
import { forgetReviewConversation } from "./review-selection";
import { knowledgeSearchKey } from "./review-knowledge-search";

export type SessionAction = "rename" | "archive" | "restore";

const labels = {
  rename: {
    title: reviewCopy.renameConversation,
    success: reviewCopy.conversationRenamed,
  },
  archive: {
    title: reviewCopy.archiveConversation,
    success: reviewCopy.conversationArchived,
  },
  restore: {
    title: reviewCopy.restoreConversation,
    success: reviewCopy.conversationRestored,
  },
};

export function ReviewSessionManagement({
  action,
  project,
  session,
  revision,
  title,
  onClose,
  onSaved,
}: {
  action: SessionAction;
  project: string;
  session: string;
  revision: number;
  title: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const { t } = useTranslation("openhands");
  const client = useQueryClient();
  const refreshSessions = useRefreshReviewSessions();
  const [name, setName] = useState(title);
  const [expectedRevision] = useState(revision);
  const change = useMutation({
    retry: false,
    meta: { disableToast: true },
    mutationFn: () =>
      action === "rename"
        ? reviewApi.renameSession(
            project,
            session,
            name.trim(),
            expectedRevision,
          )
        : reviewApi.archiveSession(
            project,
            session,
            action === "archive",
            expectedRevision,
          ),
    onSuccess: async () => {
      if (action === "archive") forgetReviewConversation(project, session);
      await Promise.all([
        refreshSessions(),
        client.invalidateQueries({
          queryKey: reviewSessionKey(project, session),
        }),
        client.invalidateQueries({ queryKey: reviewKnowledgeKey(project) }),
        client.invalidateQueries({ queryKey: knowledgeSearchKey(project) }),
        client.invalidateQueries({
          queryKey: ["argus-review", "session-inspector", project],
        }),
      ]);
      onSaved(labels[action].success);
      onClose();
    },
  });

  return (
    <ReviewEditDialog
      title={labels[action].title}
      busy={change.isPending}
      dirty={action === "rename" && name.trim() !== title}
      onClose={onClose}
    >
      {(requestClose) => (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!change.isPending && (action !== "rename" || name.trim()))
              change.mutate();
          }}
        >
          {action === "rename" ? (
            <label className="flex flex-col gap-1.5 text-sm">
              {reviewCopy.sessionTitle}
              <input
                className={formControlFieldClassName}
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={160}
              />
            </label>
          ) : (
            <p className="text-sm text-muted">
              {action === "archive"
                ? reviewCopy.archiveConversationHelp
                : reviewCopy.restoreConversationHelp}
            </p>
          )}
          {change.isError && (
            <p role="alert" className="text-sm text-danger">
              {change.error instanceof ReviewApiError &&
              change.error.status === 409
                ? reviewCopy.conversationConflict
                : reviewCopy.conversationChangeFailed}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <BrandButton
              type="button"
              variant="secondary"
              isDisabled={change.isPending}
              onClick={requestClose}
            >
              {t(I18nKey.BUTTON$CANCEL)}
            </BrandButton>
            <BrandButton
              type="submit"
              variant="primary"
              isDisabled={
                change.isPending || (action === "rename" && !name.trim())
              }
            >
              {action === "rename"
                ? t(I18nKey.BUTTON$SAVE)
                : labels[action].title}
            </BrandButton>
          </div>
        </form>
      )}
    </ReviewEditDialog>
  );
}

export function ArchivedReviewConversations({ project }: { project: string }) {
  const { data } = useReviewSessions();
  const archived = data?.filter(
    (session) => session.project_id === project && session.session_archived_at,
  );
  if (!archived?.length) return null;
  return (
    <details className="mt-2 px-2 py-2 text-sm">
      <summary className="cursor-pointer text-xs text-muted hover:text-contrast">
        {reviewCopy.archivedConversations}
      </summary>
      <ul className="mt-2 space-y-2">
        {archived.map(({ id, title }) => (
          <li key={id}>
            <NavigationLink
              to={reviewConversationPath(id)}
              className="block truncate rounded px-2 py-1 text-contrast hover:bg-interactive-hover"
            >
              {title}
            </NavigationLink>
          </li>
        ))}
      </ul>
    </details>
  );
}
