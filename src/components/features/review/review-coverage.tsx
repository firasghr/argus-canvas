import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { reviewApi } from "#/api/review/review-api";
import {
  productCopy as copy,
  assessmentLabels,
  comparisonStates,
  coverageStates,
} from "#/api/review/review-product-copy";
import type {
  Assessment,
  ControlId,
  Coverage,
  NewComparison,
  NewObservation,
} from "#/api/review/review-product-types";
import { BrandButton } from "#/components/features/settings/brand-button";
import {
  formControlFieldClassName,
  formControlMultilineFieldClassName,
} from "#/utils/form-control-classes";
import {
  productPath,
  ProductFeedback,
  reviewProductQuery,
} from "./review-product-workspace";

function ObservationForm({
  project,
  data,
}: {
  project: string;
  data: Coverage;
}) {
  const client = useQueryClient();
  const [control, setControl] = React.useState<ControlId>("scope_recorded");
  const [assessment, setAssessment] = React.useState<Assessment>("supports");
  const [source, setSource] = React.useState("");
  const [date, setDate] = React.useState("");
  const [rationale, setRationale] = React.useState("");
  const [draft, setDraft] = React.useState("");
  const [search, setSearch] = React.useState("");
  const evidence = useQuery({
    ...reviewProductQuery,
    queryKey: ["argus-review", "coverage-evidence", project, search],
    queryFn: ({ signal }) =>
      reviewApi.catalog(
        project,
        { kind: "evidence", q: search, offset: 0, size: 50, sort: "newest" },
        signal,
      ),
  });
  const save = useMutation({
    meta: reviewProductQuery.meta,
    mutationFn: (input: NewObservation) => reviewApi.observe(project, input),
    onSuccess: async () => {
      setRationale("");
      setSource("");
      setDate("");
      await client.invalidateQueries({ queryKey: ["argus-review"] });
    },
  });
  const selected = evidence.data?.items.find((item) => item.id === source);
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-control p-3">
      <h3 className="font-medium">{copy.observation}</h3>
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setSource("");
          setSearch(draft);
        }}
      >
        <label className="flex min-w-0 flex-1 flex-col gap-1">
          {copy.search}
          <input
            type="search"
            value={draft}
            className={formControlFieldClassName}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={160}
          />
        </label>
        <BrandButton type="submit" variant="secondary">
          {copy.apply}
        </BrandButton>
      </form>
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const base = { control_id: control, assessment, rationale };
          if (assessment === "not_applicable") save.mutate(base);
          else if (
            selected?.kind === "receipt" ||
            selected?.kind === "attachment"
          ) {
            save.mutate({
              ...base,
              source_id: selected.id,
              source_kind: selected.kind,
              observed_at:
                selected.kind === "attachment"
                  ? `${date}T00:00:00Z`
                  : undefined,
            });
          }
        }}
      >
        <label className="flex flex-col gap-1">
          {copy.control}
          <select
            aria-label={copy.control}
            className={formControlFieldClassName}
            value={control}
            onChange={(event) => setControl(event.target.value as ControlId)}
          >
            {data.controls.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          {copy.assessment}
          <select
            aria-label={copy.assessment}
            className={formControlFieldClassName}
            value={assessment}
            onChange={(event) =>
              setAssessment(event.target.value as Assessment)
            }
          >
            {Object.entries(assessmentLabels).map(([key, value]) => (
              <option key={key} value={key}>
                {value}
              </option>
            ))}
          </select>
        </label>
        {assessment !== "not_applicable" && (
          <>
            <label className="flex flex-col gap-1">
              {copy.sourceKind}
              <select
                aria-label={copy.sourceKind}
                className={formControlFieldClassName}
                required
                value={source}
                onChange={(event) => setSource(event.target.value)}
              >
                <option value="">{copy.choose}</option>
                {evidence.data?.items.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >{`${item.source} · ${item.id.slice(0, 8)}`}</option>
                ))}
              </select>
            </label>
            {selected?.kind === "attachment" && (
              <label className="flex flex-col gap-1">
                {copy.observationDate}
                <input
                  className={formControlFieldClassName}
                  type="date"
                  required
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </label>
            )}
          </>
        )}
        <label className="flex flex-col gap-1">
          {copy.rationale}
          <textarea
            className={formControlMultilineFieldClassName}
            required
            maxLength={800}
            rows={2}
            value={rationale}
            onChange={(event) => setRationale(event.target.value)}
          />
        </label>
        <div>
          <BrandButton
            type="submit"
            variant="secondary"
            isDisabled={!rationale.trim() || save.isPending}
          >
            {copy.save}
          </BrandButton>
        </div>
        <ProductFeedback
          loading={false}
          error={save.isError || evidence.isError}
        />
      </form>
    </div>
  );
}

function ComparisonForm({
  project,
  observations,
}: {
  project: string;
  observations: Coverage["observations"];
}) {
  const client = useQueryClient();
  const [before, setBefore] = React.useState("");
  const [after, setAfter] = React.useState("");
  const [recommendation, setRecommendation] = React.useState("");
  const [change, setChange] = React.useState("");
  const earlier = observations.find((item) => item.id === before);
  const completed = observations.filter((item) => item.source_at);
  const later = completed.filter(
    (item) =>
      earlier?.source_at &&
      earlier.control_id === item.control_id &&
      Date.parse(item.source_at ?? "") > Date.parse(earlier.source_at) &&
      item.source_id !== earlier.source_id,
  );
  const save = useMutation({
    meta: reviewProductQuery.meta,
    mutationFn: (body: NewComparison) =>
      reviewApi.compareEvidence(project, body),
    onSuccess: async () => {
      setBefore("");
      setAfter("");
      setRecommendation("");
      setChange("");
      await client.invalidateQueries({ queryKey: ["argus-review"] });
    },
  });
  const option = (item: Coverage["observations"][number]) => (
    <option
      key={item.id}
      value={item.id}
    >{`${item.rationale.slice(0, 70)} · ${new Date(item.source_at ?? item.created_at).toLocaleDateString()}`}</option>
  );
  return (
    <form
      className="flex flex-col gap-2 rounded-lg border border-control p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (before && after)
          save.mutate({
            before_id: before,
            after_id: after,
            recommendation,
            operator_change: change,
          });
      }}
    >
      <label className="flex flex-col gap-1">
        {copy.before}
        <select
          aria-label={copy.before}
          className={formControlFieldClassName}
          required
          value={before}
          onChange={(event) => {
            setBefore(event.target.value);
            setAfter("");
          }}
        >
          <option value="">{copy.choose}</option>
          {completed.map(option)}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        {copy.after}
        <select
          aria-label={copy.after}
          className={formControlFieldClassName}
          required
          value={after}
          onChange={(event) => setAfter(event.target.value)}
        >
          <option value="">{copy.choose}</option>
          {later.map(option)}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        {copy.recommendation}
        <textarea
          className={formControlMultilineFieldClassName}
          required
          maxLength={1500}
          rows={2}
          value={recommendation}
          onChange={(event) => setRecommendation(event.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1">
        {copy.change}
        <textarea
          className={formControlMultilineFieldClassName}
          required
          maxLength={1500}
          rows={2}
          value={change}
          onChange={(event) => setChange(event.target.value)}
        />
      </label>
      <div>
        <BrandButton
          type="submit"
          variant="secondary"
          isDisabled={!before || !after || save.isPending}
        >
          {copy.paired}
        </BrandButton>
      </div>
      <ProductFeedback loading={false} error={save.isError} />
    </form>
  );
}

export function ReviewCoverage({
  project,
  archived,
}: {
  project: string;
  archived: boolean;
}) {
  const coverage = useQuery({
    ...reviewProductQuery,
    queryKey: ["argus-review", "coverage", project],
    queryFn: ({ signal }) => reviewApi.coverage(project, signal),
  });
  const data = coverage.data;
  const observations = new Map(
    data?.observations.map((item) => [item.id, item]),
  );
  const reference = (id: string) => {
    const item = observations.get(id);
    if (!item) return copy.unknown;
    return (
      <>
        <span>{item.rationale}</span>
        {item.source_id && (
          <Link
            className="ml-2 underline"
            to={productPath(project, "evidence", item.source_id)}
          >
            {copy.evidenceSource}
          </Link>
        )}
        {item.source_at && (
          <time dateTime={item.source_at} className="ml-2 text-muted">
            {new Date(item.source_at).toLocaleString()}
          </time>
        )}
      </>
    );
  };
  return (
    <section
      aria-label={copy.coverage}
      className="flex flex-col gap-3 rounded-lg border border-control p-3 text-sm"
    >
      <h2 className="text-base font-medium">{copy.coverage}</h2>
      <p className="text-muted">{copy.coverageHelp}</p>
      <ProductFeedback loading={coverage.isPending} error={coverage.isError} />
      {data && (
        <>
          <p>{`v${data.version} · ${copy.supportedControls} ${data.supported_controls} · ${copy.applicableControls} ${data.applicable_controls} · ${copy.totalControls} ${data.total_controls}`}</p>
          <ul className="divide-y divide-border">
            {data.controls.map((item) => (
              <li key={item.id} className="py-2">
                <strong>{item.label}</strong>
                <p>{`${coverageStates[item.state]} · ${item.reason.replaceAll("_", " ")}`}</p>
                {item.observation_ids.length > 0 && (
                  <details className="my-1">
                    <summary className="cursor-pointer">{copy.source}</summary>
                    <ul>
                      {item.observation_ids.map((id) => (
                        <li key={id}>{reference(id)}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            ))}
          </ul>
          {!archived && <ObservationForm project={project} data={data} />}
          <section aria-label={copy.compare} className="flex flex-col gap-2">
            <h3 className="text-base font-medium">{copy.compare}</h3>
            {data.comparisons.length === 0 && (
              <p className="text-muted">{copy.noComparisons}</p>
            )}
            <ul className="divide-y divide-border">
              {data.comparisons.map((item) => (
                <li key={item.id} className="flex flex-col gap-1 py-2">
                  <strong>{comparisonStates[item.state]}</strong>
                  <dl className="grid grid-cols-2 gap-2 break-words">
                    <dt>{copy.before}</dt>
                    <dd>{reference(item.before_id)}</dd>
                    <dt>{copy.after}</dt>
                    <dd>{reference(item.after_id)}</dd>
                    <dt>{copy.recommendation}</dt>
                    <dd>{item.recommendation}</dd>
                    <dt>{copy.change}</dt>
                    <dd>{item.operator_change}</dd>
                  </dl>
                </li>
              ))}
            </ul>
            {!archived && (
              <ComparisonForm
                project={project}
                observations={data.observations}
              />
            )}
          </section>
        </>
      )}
    </section>
  );
}
