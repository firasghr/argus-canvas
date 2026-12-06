import React from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ReviewEditDialog } from "./review-edit-dialog";
import { BrandButton } from "#/components/features/settings/brand-button";
import { I18nKey } from "#/i18n/declaration";
import { useProjects } from "#/hooks/query/use-projects";
import { reviewApi } from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";
import { useRefreshReviewSessions } from "#/hooks/query/use-review";
import { useNavigation } from "#/context/navigation-context";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { reviewConversationPath } from "#/utils/review-paths";

export function NewReviewSessionModal({
  projectId,
  initialTitle = "",
  onClose,
}: {
  projectId?: string;
  initialTitle?: string;
  onClose: () => void;
}) {
  const { t } = useTranslation("openhands");
  const { navigate } = useNavigation();
  const { data: projects } = useProjects();
  const refresh = useRefreshReviewSessions();
  const pending = React.useRef(false);
  const [selected, setSelected] = React.useState("");
  const [title, setTitle] = React.useState(initialTitle);
  const project = projectId ?? (selected || projects?.[0]?.id);
  const create = useMutation({
    mutationFn: () => reviewApi.createSession(project!, title.trim()),
    retry: false,
    meta: { disableToast: true },
    onSuccess: async ({ id }) => {
      await refresh();
      onClose();
      navigate(reviewConversationPath(id));
    },
    onSettled: () => {
      pending.current = false;
    },
  });

  return (
    <ReviewEditDialog
      title={reviewCopy.newSession}
      testId="new-review-session-modal"
      busy={create.isPending}
      dirty={Boolean(title.trim() && title !== initialTitle)}
      onClose={onClose}
    >
      {(requestClose) => (
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!project || !title.trim() || pending.current) return;
            pending.current = true;
            create.mutate();
          }}
        >
          {projectId ? null : (
            <label className="flex flex-col gap-1.5 text-sm text-foreground">
              {reviewCopy.chooseProject}
              <select
                className={formControlFieldClassName}
                value={project ?? ""}
                onChange={(event) => setSelected(event.target.value)}
                required
              >
                {(projects ?? []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="flex flex-col gap-1.5 text-sm text-foreground">
            {reviewCopy.sessionTitle}
            <input
              className={formControlFieldClassName}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              maxLength={160}
            />
          </label>
          {create.isError ? (
            <p className="text-sm text-danger" role="alert">
              {reviewCopy.createSessionFailed}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <BrandButton
              type="button"
              variant="secondary"
              onClick={requestClose}
              isDisabled={create.isPending}
            >
              {t(I18nKey.BUTTON$CANCEL)}
            </BrandButton>
            <BrandButton
              type="submit"
              variant="primary"
              isDisabled={!project || !title.trim() || create.isPending}
              aria-busy={create.isPending}
            >
              {reviewCopy.newSession}
            </BrandButton>
          </div>
        </form>
      )}
    </ReviewEditDialog>
  );
}
