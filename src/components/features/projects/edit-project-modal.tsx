import { operatorCopy } from "#/api/review/review-operator-copy";
import React from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ModalBackdrop } from "#/components/shared/modals/modal-backdrop";
import { ModalBody } from "#/components/shared/modals/modal-body";
import { ConfirmationModal } from "#/components/shared/modals/confirmation-modal";
import { BrandButton } from "#/components/features/settings/brand-button";
import { I18nKey } from "#/i18n/declaration";
import ProjectsService, {
  type Project,
} from "#/api/projects-service/projects-service.api";
import { useActiveBackend } from "#/contexts/active-backend-context";
import { projectsQueryRoot } from "#/hooks/query/use-projects";
import {
  displaySuccessToast,
  displayApiErrorToast,
} from "#/utils/custom-toast-handlers";
import {
  formControlFieldClassName,
  formControlMultilineFieldClassName,
} from "#/utils/form-control-classes";
import { cn } from "#/utils/utils";
import { reviewApi } from "#/api/review/review-api";
import { reviewProjectMeta } from "#/api/review/review-projects";
import { reviewCopy } from "#/api/review/review-copy";
import { ReviewEditDialog } from "#/components/features/review/review-edit-dialog";

interface EditProjectModalProps {
  project: Project;
  onClose: () => void;
  onDeleted: () => void;
  confirmArchive?: boolean;
}

/** Rename a project, change its goal, or delete it. */
export function EditProjectModal({
  project,
  onClose,
  onDeleted,
  confirmArchive = false,
}: EditProjectModalProps) {
  const { t } = useTranslation("openhands");
  const queryClient = useQueryClient();
  const { backend } = useActiveBackend();
  const review = reviewProjectMeta(project);
  const [revision] = React.useState(review?.revision);
  const archived = Boolean(review?.archivedAt);
  const [name, setName] = React.useState(project.name);
  const [goal, setGoal] = React.useState(project.description);
  const [isConfirmingDelete, setIsConfirmingDelete] =
    React.useState(confirmArchive);
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: projectsQueryRoot(backend) }),
      ...(review
        ? [queryClient.invalidateQueries({ queryKey: ["argus-review"] })]
        : []),
    ]);

  const save = useMutation({
    mutationFn: async () => {
      const values = {
        name: name.trim(),
        description: goal.trim(),
      };
      if (revision !== undefined)
        await reviewApi.editProject(project.id, { ...values, revision });
      else await ProjectsService.updateProject(project.id, values);
    },
    meta: { disableToast: true },
    onSuccess: () => {
      void refresh();
      if (review) displaySuccessToast(reviewCopy.projectGoalSaved);
      onClose();
    },
    onError: (error) =>
      displayApiErrorToast(error, t(I18nKey.PROJECTS$UPDATE_FAILED)),
  });
  const remove = useMutation({
    mutationFn: async () => {
      if (revision !== undefined)
        await reviewApi.archiveProject(project.id, !archived, revision);
      else await ProjectsService.deleteProject(project.id);
    },
    meta: { disableToast: true },
    onSuccess: async () => {
      await refresh();
      if (review)
        displaySuccessToast(
          archived ? reviewCopy.projectRestored : reviewCopy.projectArchived,
        );
      if (archived) onClose();
      else onDeleted();
    },
    onError: (error) => {
      setIsConfirmingDelete(false);
      displayApiErrorToast(
        error,
        review ? reviewCopy.archiveFailed : t(I18nKey.PROJECTS$UPDATE_FAILED),
      );
    },
  });

  const busy = save.isPending || remove.isPending;
  const canSave = !archived && name.trim().length > 0 && !busy;
  const archiveLabel = archived
    ? operatorCopy.restoreProject
    : operatorCopy.archiveProject;

  if (isConfirmingDelete) {
    return (
      <ConfirmationModal
        title={review ? archiveLabel : undefined}
        text={
          review
            ? archived
              ? `Restore ${project.name} to active projects?`
              : `Archive ${project.name}? Saved history and exports will stay available.`
            : t(I18nKey.PROJECTS$DELETE_CONFIRM, { name: project.name })
        }
        confirmText={review ? archiveLabel : t(I18nKey.BUTTON$DELETE)}
        isConfirming={remove.isPending}
        onCancel={() =>
          confirmArchive ? onClose() : setIsConfirmingDelete(false)
        }
        onConfirm={() => remove.mutate()}
      />
    );
  }

  const form = (requestClose: () => void) => (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) save.mutate();
      }}
    >
      {!review && (
        <h2 className="text-lg font-medium text-foreground">
          {t(I18nKey.PROJECTS$EDIT)}
        </h2>
      )}
      <label className="flex flex-col gap-1.5 text-sm text-foreground">
        {t(I18nKey.PROJECTS$NAME)}
        <input
          data-testid="edit-project-name"
          className={formControlFieldClassName}
          value={name}
          maxLength={review ? 160 : 256}
          disabled={archived}
          required
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm text-foreground">
        {review ? operatorCopy.projectSummary : t(I18nKey.PROJECTS$GOAL)}
        <textarea
          data-testid="edit-project-goal"
          className={cn(
            formControlMultilineFieldClassName,
            "min-h-24 px-3 py-2 text-sm text-contrast",
          )}
          value={goal}
          maxLength={review ? 2000 : 4096}
          disabled={archived}
          onChange={(event) => setGoal(event.target.value)}
        />
      </label>
      <div className="flex flex-wrap justify-between gap-2">
        <BrandButton
          testId="edit-project-delete"
          type="button"
          variant="danger"
          isDisabled={busy}
          onClick={() => setIsConfirmingDelete(true)}
        >
          {review ? archiveLabel : t(I18nKey.PROJECTS$DELETE)}
        </BrandButton>
        <span className="flex gap-2">
          <BrandButton type="button" variant="secondary" onClick={requestClose}>
            {t(I18nKey.BUTTON$CANCEL)}
          </BrandButton>
          <BrandButton
            testId="edit-project-save"
            type="submit"
            variant="primary"
            isDisabled={!canSave}
            aria-busy={save.isPending}
          >
            {t(I18nKey.BUTTON$SAVE)}
          </BrandButton>
        </span>
      </div>
    </form>
  );
  if (review)
    return (
      <ReviewEditDialog
        title={t(I18nKey.PROJECTS$EDIT)}
        testId="edit-project-modal"
        busy={busy}
        dirty={name !== project.name || goal !== project.description}
        onClose={onClose}
      >
        {form}
      </ReviewEditDialog>
    );
  return (
    <ModalBackdrop onClose={onClose} aria-label={t(I18nKey.PROJECTS$EDIT)}>
      <ModalBody
        width="md"
        testID="edit-project-modal"
        className="items-stretch"
      >
        {form(onClose)}
      </ModalBody>
    </ModalBackdrop>
  );
}
