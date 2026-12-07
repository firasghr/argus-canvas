import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { reviewApi } from "#/api/review/review-api";
import { managementCopy as copy } from "#/api/review/review-management-copy";
import { BrandButton } from "#/components/features/settings/brand-button";
import { ConfirmationModal } from "#/components/shared/modals/confirmation-modal";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import {
  settingsListContainerClassName,
  settingsListDividerClassName,
  settingsListRowClassName,
} from "#/utils/settings-list-classes";
import { cn } from "#/utils/utils";
import { ErrorAlert } from "#/components/shared/error-alert";

type Confirmation =
  { kind: "recover"; id: string } | { kind: "prune"; ids: string[] };
const backupsKey = ["argus-review", "backups"] as const;

export function ReviewDataManagement() {
  const client = useQueryClient();
  const [retention, setRetention] = React.useState<number>();
  const [confirm, setConfirm] = React.useState<Confirmation>();
  const inventory = useQuery({
    queryKey: backupsKey,
    queryFn: ({ signal }) => reviewApi.backupInventory(signal),
    retry: false,
    meta: { disableToast: true },
  });
  const refresh = () => client.invalidateQueries({ queryKey: backupsKey });
  const backup = useMutation({
    mutationFn: reviewApi.createBackup,
    onSuccess: refresh,
    meta: { disableToast: true },
  });
  const policy = useMutation({
    mutationFn: reviewApi.saveRetention,
    onSuccess: async () => {
      await refresh();
      setRetention(undefined);
    },
    meta: { disableToast: true },
  });
  const action = useMutation({
    mutationFn: async (proposal: Confirmation) =>
      proposal.kind === "recover"
        ? { recovery: await reviewApi.recoverBackup(proposal.id) }
        : { removed: await reviewApi.pruneBackups(proposal.ids) },
    onSuccess: async () => {
      setConfirm(undefined);
      await refresh();
    },
    meta: { disableToast: true },
  });
  const managed = inventory.data;
  return (
    <section aria-label={copy.data} className="flex flex-col gap-3">
      <h2 className="text-base font-medium">{copy.data}</h2>
      <p className="text-sm text-muted">{copy.backupHelp}</p>
      {(inventory.isError || backup.isError || policy.isError) && (
        <ErrorAlert>{copy.failed}</ErrorAlert>
      )}
      {managed && (
        <>
          <p className="text-sm text-muted">
            {copy.archived} · {managed.archived_projects}
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <BrandButton
              type="button"
              variant="secondary"
              isDisabled={backup.isPending}
              onClick={() => backup.mutate()}
            >
              {copy.backup}
            </BrandButton>
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (retention !== undefined) policy.mutate(retention);
              }}
            >
              <label className="flex flex-col gap-1 text-sm">
                {copy.retained}
                <input
                  type="number"
                  className={formControlFieldClassName}
                  min={1}
                  max={30}
                  required
                  value={
                    Number.isNaN(retention)
                      ? ""
                      : (retention ?? managed.keep_latest)
                  }
                  onChange={(event) => setRetention(event.target.valueAsNumber)}
                />
              </label>
              <BrandButton
                type="submit"
                variant="secondary"
                isDisabled={
                  retention === undefined ||
                  retention === managed.keep_latest ||
                  policy.isPending
                }
              >
                {copy.retentionSave}
              </BrandButton>
            </form>
          </div>
          {managed.snapshots.length === 0 && (
            <p className="text-sm text-muted">{copy.noBackups}</p>
          )}
          {managed.snapshots.length > 0 && (
            <ul
              className={cn(
                settingsListContainerClassName,
                settingsListDividerClassName,
                "text-sm",
              )}
            >
              {managed.snapshots.map((item) => (
                <li
                  key={item.id}
                  className={cn(
                    settingsListRowClassName,
                    "h-auto flex-wrap justify-between gap-2 py-2",
                  )}
                >
                  <span>{`${new Date(item.created_at).toLocaleString()} · ${item.id.slice(0, 8)} · ${item.size_bytes.toLocaleString()} B`}</span>
                  <BrandButton
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      action.reset();
                      setConfirm({ kind: "recover", id: item.id });
                    }}
                  >
                    {copy.recover}
                  </BrandButton>
                </li>
              ))}
            </ul>
          )}
          {managed.prune_snapshot_ids.length > 0 && (
            <div>
              <BrandButton
                type="button"
                variant="secondary"
                onClick={() => {
                  action.reset();
                  setConfirm({
                    kind: "prune",
                    ids: managed.prune_snapshot_ids,
                  });
                }}
              >
                {copy.prune} · {managed.prune_snapshot_ids.length}
              </BrandButton>
            </div>
          )}
          {action.data && "removed" in action.data && (
            <p role="status">{copy.pruneDone}</p>
          )}
          {action.data?.recovery && (
            <div
              role="status"
              className="rounded-lg border border-control p-3 text-sm"
            >
              <strong>{copy.recovered}</strong>
              <p
                className="break-all font-mono"
                data-testid="review-recovery-directory"
              >
                {action.data.recovery.relative_directory}
              </p>
              <p className="text-muted">{copy.recoveryHelp}</p>
            </div>
          )}
        </>
      )}
      {confirm && (
        <ConfirmationModal
          text={
            confirm.kind === "prune" ? copy.prunePrompt : copy.recoverPrompt
          }
          confirmText={confirm.kind === "prune" ? copy.prune : copy.recover}
          isConfirming={action.isPending}
          onCancel={() => setConfirm(undefined)}
          onConfirm={() => action.mutate(confirm)}
        >
          <p className="break-all text-sm text-muted">
            {(confirm.kind === "prune" ? confirm.ids : [confirm.id])
              .map((id) => id.slice(0, 8))
              .join(" · ")}
          </p>
          {action.isError && (
            <p role="alert" className="text-sm text-danger">
              {copy.failed}
            </p>
          )}
        </ConfirmationModal>
      )}
    </section>
  );
}
