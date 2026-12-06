import { ReviewContextLink } from "./review-history-navigation";
import { ReviewEditDialog } from "./review-edit-dialog";
import { displaySuccessToast } from "#/utils/custom-toast-handlers";
import { productCopy, assetCategories } from "#/api/review/review-product-copy";
import { useReviewKnowledge } from "#/hooks/query/use-review";
import { operatorCopy } from "#/api/review/review-operator-copy";
import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  reviewApi,
  reviewRecordPath,
  type ReviewAsset,
} from "#/api/review/review-api";
import { BrandButton } from "#/components/features/settings/brand-button";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { ReviewWorkspaceHeading } from "./review-workspace-controls";
import styles from "./review-workspace.module.css";
import {
  ReviewCell,
  ReviewRow,
  ReviewStatus,
  ReviewTable,
} from "./review-table";

function AssetEditor({
  project,
  asset,
  onClose,
}: {
  project: string;
  asset?: ReviewAsset;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const [name, setName] = React.useState(asset?.name ?? "");
  const [reference, setReference] = React.useState(asset?.reference ?? "");
  const [authorization, setAuthorization] = React.useState(
    asset?.authorization_reference ?? "",
  );
  const [category, setCategory] = React.useState<ReviewAsset["category"]>(
    asset?.category ?? "other",
  );
  const [owner, setOwner] = React.useState(asset?.owner ?? "");
  const [linkedRun, setLinkedRun] = React.useState(asset?.linked_run_id ?? "");
  const knowledge = useReviewKnowledge(project);
  const [retired, setRetired] = React.useState(Boolean(asset?.retired_at));
  const [confirmRetire, setConfirmRetire] = React.useState(false);
  const wasRetired = Boolean(asset?.retired_at);
  const dirty =
    name !== (asset?.name ?? "") ||
    reference !== (asset?.reference ?? "") ||
    authorization !== (asset?.authorization_reference ?? "") ||
    category !== (asset?.category ?? "other") ||
    owner !== (asset?.owner ?? "") ||
    linkedRun !== (asset?.linked_run_id ?? "") ||
    retired !== wasRetired;
  const title = asset
    ? operatorCopy.editAuthorizedAsset
    : operatorCopy.addAsset;
  const save = useMutation({
    mutationFn: () =>
      reviewApi.saveAsset(project, asset?.id, {
        name,
        reference,
        authorization_reference: authorization,
        revision: asset?.revision ?? 0,
        retired,
        category,
        owner,
        linked_run_id: linkedRun || null,
      }),
    meta: { disableToast: true },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({
          queryKey: ["argus-review", "assets", project],
        }),
        client.invalidateQueries({
          queryKey: ["argus-review", "operations", project],
        }),
      ]);
      await client.invalidateQueries({
        queryKey: ["argus-review", "overview", project],
      });
      displaySuccessToast(
        retired && !wasRetired
          ? "Asset retired. Its history is still available."
          : "Asset saved.",
      );
      onClose();
    },
  });
  const canSave = Boolean(
    name.trim() && reference.trim() && authorization.trim() && !save.isPending,
  );
  return (
    <ReviewEditDialog
      title={confirmRetire ? operatorCopy.assetRetireTitle : title}
      busy={save.isPending}
      dirty={dirty}
      onClose={onClose}
    >
      {(requestClose) =>
        confirmRetire ? (
          <div className="space-y-4 text-sm">
            <p>{operatorCopy.assetRetireHelp}</p>
            {save.isError && (
              <p role="alert" className="text-danger">
                {operatorCopy.assetSaveFailed}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <BrandButton
                type="button"
                variant="secondary"
                isDisabled={save.isPending}
                onClick={() => setConfirmRetire(false)}
              >
                {operatorCopy.cancel}
              </BrandButton>
              <BrandButton
                type="button"
                variant="primary"
                isDisabled={save.isPending}
                onClick={() => save.mutate()}
              >
                {operatorCopy.assetRetire}
              </BrandButton>
            </div>
          </div>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!canSave) return;
              if (retired && !wasRetired) setConfirmRetire(true);
              else save.mutate();
            }}
          >
            <label className="flex flex-col gap-1 text-sm">
              {operatorCopy.assetName}
              <input
                className={formControlFieldClassName}
                required
                maxLength={160}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              {operatorCopy.assetReference}
              <input
                className={formControlFieldClassName}
                required
                maxLength={512}
                value={reference}
                onChange={(event) => setReference(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              {operatorCopy.authorizationReference}
              <input
                className={formControlFieldClassName}
                required
                maxLength={512}
                value={authorization}
                onChange={(event) => setAuthorization(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              {productCopy.assetCategory}
              <select
                className={formControlFieldClassName}
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as ReviewAsset["category"])
                }
              >
                {Object.entries(assetCategories).map(([key, label]) => (
                  <option value={key} key={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              {productCopy.assetOwner}
              <input
                className={formControlFieldClassName}
                value={owner}
                maxLength={160}
                onChange={(event) => setOwner(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              {productCopy.assetRun}
              <select
                className={formControlFieldClassName}
                value={linkedRun}
                onChange={(event) => setLinkedRun(event.target.value)}
              >
                <option value="">{productCopy.noRun}</option>
                {knowledge.data?.records.map(({ run }) => (
                  <option
                    key={run.id}
                    value={run.id}
                  >{`${run.project_id} · ${run.id.slice(0, 8)}`}</option>
                ))}
              </select>
            </label>
            {asset && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={retired}
                  onChange={(event) => setRetired(event.target.checked)}
                />
                {operatorCopy.assetRetireToggle}
              </label>
            )}
            {save.isError && (
              <p role="alert" className="text-sm text-danger">
                {operatorCopy.assetSaveFailed}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <BrandButton
                type="button"
                variant="secondary"
                onClick={requestClose}
              >
                {operatorCopy.cancel}
              </BrandButton>
              <BrandButton
                type="submit"
                variant="primary"
                isDisabled={!canSave}
              >
                {operatorCopy.saveAsset}
              </BrandButton>
            </div>
          </form>
        )
      }
    </ReviewEditDialog>
  );
}

export function ReviewAssets({
  project,
  archived,
  workspace = false,
}: {
  project: string;
  archived: boolean;
  workspace?: boolean;
}) {
  const data = useQuery({
    queryKey: ["argus-review", "assets", project],
    queryFn: ({ signal }) => reviewApi.assets(project, signal),
    retry: false,
    meta: { disableToast: true },
  });
  const [editor, setEditor] = React.useState<ReviewAsset | "new">();
  const add = !archived && (
    <BrandButton
      type="button"
      variant="secondary"
      className={styles["review-control"]}
      onClick={() => setEditor("new")}
    >
      {operatorCopy.addAsset}
    </BrandButton>
  );
  return (
    <section
      className="flex min-w-0 flex-col gap-3"
      aria-label={operatorCopy.authorizedAssets}
    >
      {workspace ? (
        <ReviewWorkspaceHeading
          title={productCopy.assets}
          description={operatorCopy.assetBoundary}
          actions={add}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-contrast">
              {operatorCopy.authorizedAssets}
            </h3>
            {add}
          </div>
          <p className="text-sm text-muted">{operatorCopy.assetBoundary}</p>
        </>
      )}
      {data.isError ? (
        <p role="alert" className="text-sm text-danger">
          {operatorCopy.assetsLoadFailed}
        </p>
      ) : !data.data ? (
        <p role="status" className="text-sm text-muted">
          {operatorCopy.assetsLoading}
        </p>
      ) : !data.data.length ? (
        <p className="text-sm text-muted">{operatorCopy.noAssets}</p>
      ) : (
        <ReviewTable
          columns={[
            operatorCopy.assetName,
            productCopy.assetCategory,
            operatorCopy.authorizationReferenceLabel,
            productCopy.references,
            operatorCopy.updated,
          ]}
        >
          {data.data.map((asset) => (
            <ReviewRow key={asset.id} id={`asset-${asset.id}`}>
              <ReviewCell className="min-w-36">
                <div className="flex flex-wrap items-center gap-2">
                  {archived ? (
                    <strong>{asset.name}</strong>
                  ) : (
                    <button
                      type="button"
                      className={`${styles["review-record-link"]} text-left font-semibold text-contrast`}
                      onClick={() => setEditor(asset)}
                    >
                      {asset.name}
                    </button>
                  )}
                  {asset.retired_at && (
                    <ReviewStatus>{operatorCopy.retiredSuffix}</ReviewStatus>
                  )}
                </div>
                <p className="break-all font-mono text-xs text-muted">
                  {asset.reference}
                </p>
              </ReviewCell>
              <ReviewCell className="min-w-24">
                <ReviewStatus>{assetCategories[asset.category]}</ReviewStatus>
                {asset.owner && (
                  <p className="mt-1 break-words text-xs text-muted">
                    {asset.owner}
                  </p>
                )}
              </ReviewCell>
              <ReviewCell className="min-w-32 break-words text-xs">
                {asset.authorization_reference}
              </ReviewCell>
              <ReviewCell className="min-w-28">
                {asset.linked_run_id && (
                  <ReviewContextLink
                    className="underline"
                    to={reviewRecordPath(asset.linked_run_id, project)}
                  >
                    {productCopy.evidenceSource}
                  </ReviewContextLink>
                )}
              </ReviewCell>
              <ReviewCell className="min-w-28 text-xs text-muted">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <time dateTime={asset.updated_at}>
                    {new Date(asset.updated_at).toLocaleString()}
                  </time>
                  {!archived && (
                    <BrandButton
                      type="button"
                      variant="secondary"
                      className={styles["review-control"]}
                      onClick={() => setEditor(asset)}
                    >
                      {operatorCopy.editAsset}
                    </BrandButton>
                  )}
                </div>
              </ReviewCell>
            </ReviewRow>
          ))}
        </ReviewTable>
      )}
      {!archived && editor && (
        <AssetEditor
          project={project}
          asset={editor === "new" ? undefined : editor}
          onClose={() => setEditor(undefined)}
        />
      )}
    </section>
  );
}
