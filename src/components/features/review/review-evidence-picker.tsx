import React from "react";
import { useQuery } from "@tanstack/react-query";
import { BrandButton } from "#/components/features/settings/brand-button";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { reviewApi, type RunSummary } from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";

const pageSize = 50;

export function ReviewEvidencePicker({
  onSelect,
  options,
}: {
  onSelect: (run: RunSummary) => void;
  options?: RunSummary[];
}) {
  const [offset, setOffset] = React.useState(0);
  const query = useQuery({
    queryKey: ["argus-review", "records", offset],
    queryFn: ({ signal }) => reviewApi.records(offset, signal),
    meta: { disableToast: true },
    retry: false,
    enabled: options === undefined,
  });
  const runs = options ?? query.data ?? [];
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
      <select
        className={formControlFieldClassName}
        aria-label={reviewCopy.chooseEvidence}
        value=""
        disabled={!runs.length}
        onChange={(event) => {
          const chosen = runs.find((run) => run.id === event.target.value);
          if (chosen) onSelect(chosen);
        }}
      >
        <option value="">{reviewCopy.chooseEvidence}</option>
        {runs.map((run) => (
          <option key={run.id} value={run.id}>
            {run.project_id} · {run.id.slice(0, 8)}
          </option>
        ))}
      </select>
      {offset > 0 && (
        <BrandButton
          type="button"
          variant="secondary"
          onClick={() => setOffset(offset - pageSize)}
        >
          {reviewCopy.previous}
        </BrandButton>
      )}
      {options === undefined && runs.length === pageSize && (
        <BrandButton
          type="button"
          variant="secondary"
          onClick={() => setOffset(offset + pageSize)}
        >
          {reviewCopy.next}
        </BrandButton>
      )}
      {query.isError && <span role="alert">{reviewCopy.recordsFailed}</span>}
      {query.isSuccess && !runs.length && <span>{reviewCopy.noRecords}</span>}
    </div>
  );
}
