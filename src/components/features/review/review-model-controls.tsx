import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  reviewApi,
  type ReviewBudget,
  type ReviewModelSettings,
} from "#/api/review/review-api";
import { productCopy } from "#/api/review/review-product-copy";
import { managementCopy as copy } from "#/api/review/review-management-copy";
import { reviewCopy } from "#/api/review/review-copy";
import { BrandButton } from "#/components/features/settings/brand-button";
import { SettingsDropdownInput } from "#/components/features/settings/settings-dropdown-input";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { ReviewCell, ReviewRow, ReviewTable } from "./review-table";

const disabledModel = "__disabled__";
const displayNumber = (value: number) => (Number.isNaN(value) ? "" : value);
export const reviewAccountingKey = (project: string) =>
  ["argus-review", "accounting", project] as const;

export function ModelUsageRows({ usage }: Pick<ReviewModelSettings, "usage">) {
  if (!usage.length)
    return <p className="text-sm text-muted">{reviewCopy.noUsage}</p>;
  return (
    <ReviewTable
      columns={[
        productCopy.model,
        reviewCopy.inputTokens,
        reviewCopy.outputTokens,
        reviewCopy.usagePartial,
      ]}
    >
      {usage.map((item) => (
        <ReviewRow key={item.model}>
          <ReviewCell className="font-medium">{item.model}</ReviewCell>
          <ReviewCell className="tabular-nums">
            {item.input_tokens ?? reviewCopy.usageUnavailable}
          </ReviewCell>
          <ReviewCell className="tabular-nums">
            {item.output_tokens ?? reviewCopy.usageUnavailable}
          </ReviewCell>
          <ReviewCell className="tabular-nums">{`${item.incomplete_counts} / ${item.turns}`}</ReviewCell>
        </ReviewRow>
      ))}
    </ReviewTable>
  );
}

export function LocalModelPicker() {
  const client = useQueryClient();
  const [edit, setEdit] = React.useState<{ value: string; revision: number }>();
  const inventory = useQuery({
    queryKey: ["argus-review", "local-models"],
    queryFn: ({ signal }) => reviewApi.localModels(signal),
    retry: false,
    meta: { disableToast: true },
  });
  const save = useMutation({
    mutationFn: ({ value, revision }: { value: string; revision: number }) =>
      reviewApi.selectLocalModel(
        value === disabledModel ? null : value,
        revision,
      ),
    meta: { disableToast: true },
    onSuccess: async () => {
      setEdit(undefined);
      await client.invalidateQueries({ queryKey: ["argus-review"] });
    },
  });
  const models = inventory.data?.inventory;
  const missing =
    inventory.data?.selected &&
    models &&
    !models.includes(inventory.data.selected);
  const selected = inventory.data?.selected ?? disabledModel;
  const items = [
    { key: disabledModel, label: reviewCopy.modelDisabled },
    ...Array.from(
      new Set([
        ...(inventory.data?.inventory ?? []),
        ...(inventory.data?.selected ? [selected] : []),
      ]),
    ).map((model) => ({ key: model, label: model })),
  ];
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (edit) save.mutate(edit);
      }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs"
        role="status"
      >
        <strong>
          {copy.ollamaProvider}
          {inventory.data?.ollama_port && (
            <span className="ml-2 font-mono font-normal text-muted">
              127.0.0.1:{inventory.data.ollama_port}
            </span>
          )}
        </strong>
        <span className="flex items-center gap-2">
          <span
            aria-hidden
            className={`size-2 rounded-full ${inventory.isFetching ? "bg-muted" : inventory.isError || !models || missing ? "bg-warning" : "bg-success"}`}
          />
          {inventory.isFetching
            ? copy.checkingModels
            : inventory.isError
              ? copy.modelCheckFailed
              : !models
                ? copy.offlineProvider
                : missing
                  ? copy.modelMissing
                  : `${models.length} installed`}
        </span>
      </div>
      <SettingsDropdownInput
        testId="local-review-model"
        label={copy.localModel}
        name="local-review-model"
        items={items}
        selectedKey={edit?.value ?? selected}
        isClearable={false}
        isLoading={inventory.isPending}
        isDisabled={save.isPending || !inventory.data}
        onSelectionChange={(value) => {
          if (typeof value === "string" && inventory.data) {
            save.reset();
            setEdit({ value, revision: inventory.data.revision });
          }
        }}
      />
      <p className="text-xs text-muted">{copy.modelHelp}</p>
      {inventory.isError ? (
        <p role="alert">{copy.settingsReadError}</p>
      ) : models === null ? (
        <p className="text-sm">
          {copy.modelUnavailable} {copy.offlineHelp}
        </p>
      ) : models?.length === 0 ? (
        <p className="text-sm">{copy.emptyInventory}</p>
      ) : missing ? (
        <p className="text-sm">{copy.missingHelp}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <BrandButton
          type="submit"
          variant="secondary"
          isDisabled={!edit || edit.value === selected || save.isPending}
        >
          {copy.modelSave}
        </BrandButton>
        <BrandButton
          type="button"
          variant="secondary"
          isDisabled={inventory.isFetching || save.isPending}
          onClick={() => {
            setEdit(undefined);
            save.reset();
            for (const section of [
              "local-models",
              "model-settings",
              "model-profiles",
              "capabilities",
              "system-status",
            ]) {
              void client.invalidateQueries({
                queryKey: ["argus-review", section],
              });
            }
          }}
        >
          {copy.refreshModels}
        </BrandButton>
      </div>
      {save.isSuccess && (
        <p role="status" className="text-sm text-muted">
          {copy.modelSaved}
        </p>
      )}
      {save.isError && (
        <p role="alert" className="text-sm text-danger">
          {copy.modelSaveFailed}
        </p>
      )}
    </form>
  );
}

export function ProjectReviewAccounting({
  project,
  archived,
}: {
  project: string;
  archived: boolean;
}) {
  const client = useQueryClient();
  const [edit, setEdit] =
    React.useState<
      Pick<ReviewBudget, "daily_turn_limit" | "daily_output_limit" | "revision">
    >();
  const accounting = useQuery({
    queryKey: reviewAccountingKey(project),
    queryFn: ({ signal }) => reviewApi.accounting(project, signal),
    retry: false,
    meta: { disableToast: true },
  });
  const save = useMutation({
    mutationFn: (settings: NonNullable<typeof edit>) =>
      reviewApi.saveBudget(project, settings),
    meta: { disableToast: true },
    onSuccess: async () => {
      setEdit(undefined);
      await client.invalidateQueries({
        queryKey: reviewAccountingKey(project),
      });
    },
  });
  const budget = accounting.data?.budget;
  return (
    <section
      id="review-project-usage"
      aria-label={copy.projectAccounting}
      className="flex flex-col gap-3 rounded-lg border border-control bg-base-secondary p-4"
    >
      <h3 className="text-sm font-medium">{copy.projectAccounting}</h3>
      {accounting.isError && (
        <p role="alert" className="text-sm text-danger">
          {copy.failed}
        </p>
      )}
      {budget && accounting.data && (
        <>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (edit) save.mutate(edit);
            }}
          >
            <label className="flex flex-col gap-1 text-sm">
              {copy.turnLimit}
              <input
                type="number"
                className={formControlFieldClassName}
                min={0}
                max={100}
                required
                value={displayNumber((edit ?? budget).daily_turn_limit)}
                readOnly={archived}
                onChange={(event) =>
                  setEdit({
                    ...(edit ?? budget),
                    daily_turn_limit: event.target.valueAsNumber,
                  })
                }
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              {copy.allocationLimit}
              <input
                type="number"
                className={formControlFieldClassName}
                min={0}
                max={32000}
                required
                value={displayNumber((edit ?? budget).daily_output_limit)}
                readOnly={archived}
                onChange={(event) =>
                  setEdit({
                    ...(edit ?? budget),
                    daily_output_limit: event.target.valueAsNumber,
                  })
                }
              />
            </label>
            {!archived && (
              <BrandButton
                type="submit"
                variant="secondary"
                isDisabled={!edit || save.isPending}
              >
                {copy.budgetSave}
              </BrandButton>
            )}
          </form>
          <p className="text-xs text-muted">{copy.budgetHelp}</p>
          {save.isError && (
            <p role="alert" className="text-sm text-danger">
              {copy.failed}
            </p>
          )}
          {save.isSuccess && (
            <p role="status" className="text-sm text-muted">
              {copy.budgetSaved}
            </p>
          )}
          <dl className="grid grid-cols-2 gap-1 text-sm">
            <dt>{copy.attemptsUsed}</dt>
            <dd>{`${budget.attempted_turns} / ${budget.daily_turn_limit}`}</dd>
            <dt>{copy.outputAllocated}</dt>
            <dd>{`${budget.allocated_output_tokens} / ${budget.daily_output_limit}`}</dd>
            <dt>{productCopy.remainingAttempts}</dt>
            <dd>{accounting.data.remaining_attempts}</dd>
            <dt>{productCopy.remainingOutput}</dt>
            <dd>{accounting.data.remaining_output}</dd>
            <dt>{productCopy.failed}</dt>
            <dd>{accounting.data.statuses?.failed ?? 0}</dd>
            <dt>{productCopy.interrupted}</dt>
            <dd>{accounting.data.statuses?.interrupted ?? 0}</dd>
            <dt>{copy.resets}</dt>
            <dd>{new Date(budget.resets_at).toLocaleString()}</dd>
            <dt>{copy.engineUnits}</dt>
            <dd>{accounting.data.linked_engine_operation_units}</dd>
            <dt>{copy.providerCharges}</dt>
            <dd>{copy.chargesUnknown}</dd>
          </dl>
          <ModelUsageRows usage={accounting.data.usage} />
        </>
      )}
    </section>
  );
}
