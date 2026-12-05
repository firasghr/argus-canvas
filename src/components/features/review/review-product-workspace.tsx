import React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { reviewApi, reviewRecordPath } from "#/api/review/review-api";
import {
  productCopy as copy,
  severityLevels,
  recordedStatuses,
} from "#/api/review/review-product-copy";
import type {
  AuditKind,
  CatalogKind,
  CatalogQuery,
  RecordedStatus,
  Severity,
} from "#/api/review/review-product-types";
import { BrandButton } from "#/components/features/settings/brand-button";
import {
  formControlFieldClassName,
  formControlButtonClassName,
} from "#/utils/form-control-classes";
import { projectPath } from "#/utils/project-paths";
import { reviewConversationPath } from "#/utils/review-paths";
import { cn, downloadBlob } from "#/utils/utils";
import { RecordedRun } from "./review-operator-workspace";
import { ReviewSystemStatus } from "./review-system-status";

const views = [
  "overview",
  "chat",
  "operations",
  "findings",
  "assets",
  "intelligence",
  "evidence",
  "reports",
] as const;
export type ProjectView = (typeof views)[number];
export const productView = (value: string | null): ProjectView =>
  views.find((entry) => entry === value) ?? "overview";

export function productPath(
  project: string,
  view: ProjectView,
  search?: string,
) {
  return `${projectPath(project)}?${new URLSearchParams({ view, ...(search ? { search } : {}) })}`;
}

export function ReviewViewNavigation({
  project,
  view,
}: {
  project: string;
  view: ProjectView;
}) {
  return (
    <nav aria-label={copy.areas} className="flex flex-wrap gap-2">
      {views.map((entry) => (
        <Link
          key={entry}
          to={productPath(project, entry)}
          aria-current={entry === view ? "page" : undefined}
          className={cn(
            formControlButtonClassName,
            entry === view && "bg-base-secondary font-medium text-foreground",
          )}
        >
          {copy[entry]}
        </Link>
      ))}
    </nav>
  );
}

export const reviewProductQuery = {
  retry: false,
  meta: { disableToast: true },
};
const format = (value: string | null) =>
  value ? new Date(value).toLocaleString() : copy.unknown;
const label = (value: string) => value.replaceAll("_", " ");

export function ProductFeedback({
  error,
  loading,
  empty,
}: {
  error: boolean;
  loading: boolean;
  empty?: boolean;
}) {
  if (error)
    return (
      <p className="text-sm text-danger" role="alert">
        {copy.requestFailed}
      </p>
    );
  if (loading)
    return (
      <p className="text-sm text-muted" role="status">
        {copy.loading}
      </p>
    );
  if (empty) return <p className="text-sm text-muted">{copy.noRecords}</p>;
  return null;
}

export function ProductPager({
  offset,
  next,
  onChange,
}: {
  offset: number;
  next: boolean;
  onChange: (offset: number) => void;
}) {
  if (!offset && !next) return null;
  return (
    <div className="flex gap-2">
      <BrandButton
        type="button"
        variant="secondary"
        isDisabled={!offset}
        onClick={() => onChange(offset - 20)}
      >
        {copy.previous}
      </BrandButton>
      <BrandButton
        type="button"
        variant="secondary"
        isDisabled={!next}
        onClick={() => onChange(offset + 20)}
      >
        {copy.next}
      </BrandButton>
    </div>
  );
}

export function ReviewCatalogView({
  project,
  kind,
}: {
  project: string;
  kind: CatalogKind;
}) {
  const [params] = useSearchParams();
  const initial = params.get("search") ?? "";
  const [query, setQuery] = React.useState<CatalogQuery>({
    kind,
    q: initial,
    offset: 0,
    sort: "newest",
  });
  const [draft, setDraft] = React.useState(initial);
  const list = useQuery({
    ...reviewProductQuery,
    queryKey: ["argus-review", "catalog", project, query],
    queryFn: ({ signal }) => reviewApi.catalog(project, query, signal),
  });
  const download = useMutation({
    meta: reviewProductQuery.meta,
    mutationFn: async () =>
      downloadBlob(
        await reviewApi.exportCatalog(project, query),
        `argus-${kind}.html`,
      ),
  });

  return (
    <section aria-label={copy[kind]} className="flex flex-col gap-3 text-sm">
      <h2 className="text-base font-medium">{copy[kind]}</h2>
      <p className="text-muted">
        {kind === "findings" ? copy.findingHelp : copy.evidenceHelp}
      </p>
      {kind === "findings" && list.data && (
        <dl className="flex flex-wrap gap-3 rounded-lg border border-control px-3 py-2">
          {severityLevels.map((severity) => (
            <div key={severity} className="flex gap-2">
              <dt className="capitalize">{severity}</dt>
              <dd>{list.data?.severity_counts[severity] ?? 0}</dd>
            </div>
          ))}
        </dl>
      )}
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery({ ...query, q: draft, offset: 0 });
        }}
      >
        <label className="flex flex-col gap-1">
          {copy.search}
          <input
            type="search"
            className={formControlFieldClassName}
            value={draft}
            maxLength={160}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
        {kind === "findings" && (
          <>
            <label className="flex flex-col gap-1">
              {copy.severity}
              <select
                aria-label={copy.severity}
                className={formControlFieldClassName}
                value={query.severity ?? ""}
                onChange={(event) =>
                  setQuery({
                    ...query,
                    severity: (event.target.value || undefined) as
                      Severity | undefined,
                    offset: 0,
                  })
                }
              >
                <option value="">{copy.all}</option>
                {severityLevels.map((severity) => (
                  <option key={severity}>{severity}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              {copy.verification}
              <select
                aria-label={copy.verification}
                className={formControlFieldClassName}
                value={query.status ?? ""}
                onChange={(event) =>
                  setQuery({
                    ...query,
                    status: (event.target.value || undefined) as
                      RecordedStatus | undefined,
                    offset: 0,
                  })
                }
              >
                <option value="">{copy.all}</option>
                {recordedStatuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
          </>
        )}
        <label className="flex flex-col gap-1">
          {copy.sort}
          <select
            aria-label={copy.sort}
            className={formControlFieldClassName}
            value={query.sort}
            onChange={(event) =>
              setQuery({
                ...query,
                sort: event.target.value as CatalogQuery["sort"],
                offset: 0,
              })
            }
          >
            <option value="newest">{copy.latest}</option>
            <option value="oldest">{copy.oldest}</option>
            {kind === "findings" && (
              <option value="severity">{copy.severity}</option>
            )}
          </select>
        </label>
        <BrandButton type="submit" variant="secondary">
          {copy.apply}
        </BrandButton>
        <BrandButton
          type="button"
          variant="secondary"
          isDisabled={download.isPending || !list.data}
          onClick={() => download.mutate()}
        >
          {copy.exportPage}
        </BrandButton>
      </form>
      <ProductFeedback
        error={list.isError || download.isError}
        loading={list.isPending}
        empty={list.data?.total === 0}
      />
      {list.data && (
        <>
          <p className="text-muted">{`${list.data.items.length} / ${list.data.total}`}</p>
          <ul className="divide-y divide-border rounded-lg border border-control px-3">
            {list.data.items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-1 break-words py-3"
              >
                <strong>
                  {item.source ?? `${item.severity} · ${item.id}`}
                </strong>
                <span className="text-muted">
                  {[
                    `#${item.id.slice(0, 8)}`,
                    item.recorded_status,
                    item.run_label,
                    format(item.at),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                {item.provenance && (
                  <span>{`${copy.source} · ${item.provenance}`}</span>
                )}
                {item.kind === "finding" && (
                  <span className="text-muted">{`${copy.decisions} ${item.review_decision_count} · ${copy.remediation} ${item.remediation_count}`}</span>
                )}
                {item.sha256 && (
                  <code className="break-all">{`SHA-256 · ${item.sha256}`}</code>
                )}
                {(item.synthetic ||
                  item.supporting_evidence.some(
                    (entry) => entry.synthetic,
                  )) && <span className="text-muted">{copy.synthetic}</span>}
                <div className="flex flex-wrap gap-3">
                  {item.run_id ? (
                    <Link
                      to={reviewRecordPath(item.run_id, project, "report")}
                      className="underline"
                    >
                      {copy.reportLink}
                    </Link>
                  ) : (
                    <Link
                      to={`${projectPath(project)}#knowledge-attachment-${item.id}`}
                      className="underline"
                    >
                      {copy.evidenceSource}
                    </Link>
                  )}
                  {item.assets.map((asset) => (
                    <Link
                      key={asset.id}
                      className="underline"
                      to={`${productPath(project, "assets")}#asset-${asset.id}`}
                    >
                      {asset.name}
                    </Link>
                  ))}
                  {item.supporting_evidence.map((receipt) => (
                    <Link
                      key={receipt.id}
                      className="underline"
                      to={productPath(project, "evidence", receipt.id)}
                    >{`${copy.scopedEvidence} · ${receipt.id.slice(0, 8)}`}</Link>
                  ))}
                  {item.finding_ids.map((id) => (
                    <Link
                      key={id}
                      className="underline"
                      to={productPath(project, "findings", id)}
                    >{`${copy.relatedFinding} · ${id.slice(0, 8)}`}</Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <ProductPager
            offset={query.offset}
            next={list.data.next_offset !== null}
            onChange={(offset) => setQuery({ ...query, offset })}
          />
        </>
      )}
    </section>
  );
}

const auditComponents = [
  "engine",
  "hermes",
  "strix",
  "review",
  "ollama",
] as const;

const auditLabels: Record<AuditKind, string> = {
  approvals: copy.approvalAudit,
  diagnostics: copy.diagnostics,
  notifications: copy.notifications,
};

export function ReviewAudit({
  project,
  category,
  compact = false,
}: {
  project: string;
  category: AuditKind;
  compact?: boolean;
}) {
  const [draft, setDraft] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [offset, setOffset] = React.useState(0);
  const [component, setComponent] = React.useState("");
  const [run, setRun] = React.useState("");
  const events = useQuery({
    ...reviewProductQuery,
    queryKey: [
      "argus-review",
      "audit",
      project,
      category,
      query,
      offset,
      component,
    ],
    queryFn: ({ signal }) =>
      reviewApi.audit(project, category, query, offset, component, signal),
  });
  const title = auditLabels[category];
  return (
    <section aria-label={title} className="flex flex-col gap-2 text-sm">
      <h3 className="text-base font-medium">{title}</h3>
      {!compact && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setOffset(0);
            setQuery(draft);
          }}
        >
          <label className="flex flex-col gap-1">
            {copy.search}
            <input
              type="search"
              className={formControlFieldClassName}
              maxLength={160}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1">
            {copy.component}
            <select
              aria-label={copy.component}
              className={formControlFieldClassName}
              value={component}
              onChange={(event) => {
                setComponent(event.target.value);
                setOffset(0);
              }}
            >
              <option value="">{copy.all}</option>
              {auditComponents.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <BrandButton type="submit" variant="secondary">
            {copy.apply}
          </BrandButton>
        </form>
      )}
      <ProductFeedback
        loading={events.isPending}
        error={events.isError}
        empty={events.data?.length === 0}
      />
      {events.data && (
        <ul className="divide-y divide-border rounded-lg border border-control px-3">
          {events.data.slice(0, compact ? 5 : 20).map((event) => (
            <li
              className="flex flex-wrap justify-between gap-2 py-2"
              key={event.id}
            >
              <span>{`${label(event.kind)} · ${event.component} · ${event.category}`}</span>
              <span className="text-muted">{`${format(event.at)} · ${label(event.source)}`}</span>
              {event.run_id && (
                <button
                  type="button"
                  className="underline"
                  onClick={() => setRun(event.run_id ?? "")}
                >
                  {event.run_id.slice(0, 8)}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!compact && (
        <ProductPager
          offset={offset}
          next={(events.data?.length ?? 0) > 20}
          onChange={setOffset}
        />
      )}
      {run && <RecordedRun project={project} id={run} onRun={setRun} />}
    </section>
  );
}

export function ReviewOverview({ project }: { project: string }) {
  const overview = useQuery({
    ...reviewProductQuery,
    queryKey: ["argus-review", "overview", project],
    queryFn: ({ signal }) => reviewApi.overview(project, signal),
  });
  const data = overview.data;
  const metrics = data
    ? ([
        [copy.activeAssets, data.assets, "assets"],
        [copy.linkedRuns, data.runs, "operations"],
        [copy.recordedEvidence, data.evidence, "evidence"],
        [copy.attachments, data.attachments, "evidence"],
        [copy.unresolvedFindings, data.unverified_findings, "findings"],
        [copy.remediation, data.remediation, "intelligence"],
        [
          copy.coverage,
          `${data.coverage_supported} / ${data.coverage_applicable}`,
          "intelligence",
        ],
        [
          copy.remainingAttempts,
          data.accounting.remaining_attempts,
          "intelligence",
        ],
      ] as const)
    : [];
  return (
    <section aria-label={copy.overview} className="flex flex-col gap-3 text-sm">
      <ProductFeedback error={overview.isError} loading={overview.isPending} />
      {data && (
        <>
          {data.objective && (
            <p className="whitespace-pre-wrap break-words">{data.objective}</p>
          )}
          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-control bg-base-secondary p-4 sm:grid-cols-4">
            {metrics.map(([name, value, view]) => (
              <div key={name}>
                <dt>
                  <Link to={productPath(project, view)} className="underline">
                    {name}
                  </Link>
                </dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-muted">
            {severityLevels
              .map(
                (severity) =>
                  `${severity} ${data.severity_counts[severity] ?? 0}`,
              )
              .join(" · ")}
          </p>
        </>
      )}
      <details className="rounded-lg border border-control p-3">
        <summary className="cursor-pointer">{copy.components}</summary>
        <ReviewSystemStatus />
      </details>
      <details className="rounded-lg border border-control p-3">
        <summary className="cursor-pointer">{copy.notifications}</summary>
        <ReviewAudit project={project} category="notifications" compact />
      </details>
    </section>
  );
}

const runStates = [
  "created",
  "queued",
  "running",
  "awaiting_approval",
  "completed",
  "failed",
  "cancelled",
];

export function ReviewOperations({
  project,
  reports = false,
}: {
  project: string;
  reports?: boolean;
}) {
  const [draft, setDraft] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [state, setState] = React.useState("");
  const [offset, setOffset] = React.useState(0);
  const [run, setRun] = React.useState("");
  const list = useQuery({
    ...reviewProductQuery,
    queryKey: ["argus-review", "linked-runs", project, query, state, offset],
    queryFn: ({ signal }) =>
      reviewApi.runs(project, query, state, offset, signal),
  });
  const title = reports ? copy.reports : copy.operations;
  return (
    <section className="flex flex-col gap-3 text-sm" aria-label={title}>
      <h2 className="text-base font-medium">{title}</h2>
      {reports && <p className="text-muted">{copy.reportHelp}</p>}
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setOffset(0);
          setQuery(draft);
        }}
      >
        <label className="flex flex-col gap-1">
          {copy.search}
          <input
            type="search"
            className={formControlFieldClassName}
            value={draft}
            maxLength={160}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          {copy.state}
          <select
            aria-label={copy.state}
            className={formControlFieldClassName}
            value={state}
            onChange={(event) => {
              setState(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">{copy.all}</option>
            {runStates.map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        </label>
        <BrandButton type="submit" variant="secondary">
          {copy.apply}
        </BrandButton>
      </form>
      <ProductFeedback
        loading={list.isPending}
        error={list.isError}
        empty={list.data?.length === 0}
      />
      {list.data && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className="p-2">{copy.label}</th>
                <th className="p-2">{copy.state}</th>
                <th className="p-2">{copy.date}</th>
              </tr>
            </thead>
            <tbody>
              {list.data.slice(0, 20).map((row) => (
                <tr className="border-t border-border" key={row.id}>
                  <td className="p-2">
                    {reports ? (
                      <Link
                        className="underline"
                        to={reviewRecordPath(row.id, project, "report")}
                      >
                        {row.project_id}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="underline"
                        onClick={() => setRun(row.id)}
                      >
                        {row.project_id}
                      </button>
                    )}
                    <p className="text-xs text-muted">{`${label(row.action)} · ${row.id.slice(0, 8)}`}</p>
                  </td>
                  <td className="p-2">{label(row.state)}</td>
                  <td className="p-2">{format(row.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ProductPager
        offset={offset}
        next={(list.data?.length ?? 0) > 20}
        onChange={setOffset}
      />
      {run && <RecordedRun project={project} id={run} onRun={setRun} />}
      {!reports && <ReviewAudit project={project} category="diagnostics" />}
    </section>
  );
}

export function ReviewSessionInspector({ project }: { project: string }) {
  const [offset, setOffset] = React.useState(0);
  const sessions = useQuery({
    ...reviewProductQuery,
    queryKey: ["argus-review", "session-inspector", project, offset],
    queryFn: ({ signal }) => reviewApi.inspectSessions(project, offset, signal),
  });
  return (
    <section className="flex flex-col gap-3 text-sm" aria-label={copy.sessions}>
      <h2 className="text-base font-medium">{copy.sessions}</h2>
      <ProductFeedback
        loading={sessions.isPending}
        error={sessions.isError}
        empty={sessions.data?.length === 0}
      />
      {sessions.data?.slice(0, 20).map((item) => (
        <details key={item.id} className="rounded-lg border border-control p-3">
          <summary className="cursor-pointer">{item.title}</summary>
          <dl className="mt-2 grid grid-cols-2 gap-2">
            <dt>{copy.timestamps}</dt>
            <dd>{`${format(item.created_at)} · ${format(item.last_discussion_at)}`}</dd>
            <dt>{copy.lifecycle}</dt>
            <dd>{item.last_status ?? copy.unknown}</dd>
            <dt>{copy.models}</dt>
            <dd>{item.models.join(", ") || copy.unknown}</dd>
            <dt>{copy.attributed}</dt>
            <dd>{`${item.attributed_turns} / ${item.turns}`}</dd>
            <dt>{copy.recorded}</dt>
            <dd>{`${item.input_tokens ?? copy.unknown} / ${item.output_tokens ?? copy.unknown}`}</dd>
          </dl>
          <Link
            to={reviewConversationPath(item.id)}
            className="mt-2 inline-block underline"
          >
            {copy.chat}
          </Link>
          <ul aria-label={copy.sessionRecords} className="mt-2">
            {item.records.map((record) => (
              <li key={record.run_id}>
                <Link
                  className="underline"
                  to={reviewRecordPath(record.run_id, project)}
                >
                  {`${record.run_id.slice(0, 8)} · ${format(record.linked_at)}`}
                </Link>
                {record.recorded_hermes_phase &&
                  ` · Hermes ${label(record.recorded_hermes_phase)}`}
              </li>
            ))}
          </ul>
        </details>
      ))}
      <ProductPager
        offset={offset}
        next={(sessions.data?.length ?? 0) > 20}
        onChange={setOffset}
      />
    </section>
  );
}
