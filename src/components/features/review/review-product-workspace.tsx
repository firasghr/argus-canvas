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
import { NavigationLink } from "#/components/shared/navigation-link";
import { LoadingSpinner } from "#/components/shared/loading-spinner";
import { ErrorAlert } from "#/components/shared/error-alert";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { projectPath } from "#/utils/project-paths";
import { reviewConversationPath } from "#/utils/review-paths";
import { cn, downloadBlob } from "#/utils/utils";
import { RecordedRun } from "./review-operator-workspace";
import { ReviewSystemStatus } from "./review-system-status";
import {
  ReviewCell,
  ReviewRow,
  ReviewStatus,
  ReviewTable,
} from "./review-table";
import { IssueSeverity, IssueSeveritySummary } from "./strix/severity-summary";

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
    <nav
      aria-label={copy.areas}
      className="flex w-fit max-w-full flex-wrap items-center gap-0.5 rounded-md bg-surface-raised p-0.5"
    >
      {views.map((entry) => (
        <NavigationLink
          key={entry}
          to={productPath(project, entry)}
          aria-current={entry === view ? "page" : false}
          className={cn(
            "rounded px-3 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-accent",
            entry === view
              ? "bg-interactive-hover font-medium text-contrast"
              : "text-muted hover:text-contrast",
          )}
        >
          {copy[entry]}
        </NavigationLink>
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
  if (error) return <ErrorAlert>{copy.requestFailed}</ErrorAlert>;
  if (loading)
    return (
      <div className="flex items-center gap-2 text-sm text-muted" role="status">
        <LoadingSpinner size="small" />
        {copy.loading}
      </div>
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
        <IssueSeveritySummary
          findings={list.data.severity_counts}
          unit={copy.findings}
        />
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
          <ReviewTable
            columns={[
              copy.label,
              kind === "findings" ? copy.verification : copy.source,
              copy.date,
              copy.references,
            ]}
          >
            {list.data.items.map((item) => (
              <ReviewRow key={item.id}>
                <ReviewCell className="min-w-36 align-top">
                  {item.severity && <IssueSeverity severity={item.severity} />}
                  <p className="mt-1 break-words font-medium text-contrast">
                    {item.source ?? item.run_label}
                  </p>
                  <code className="break-all text-xs text-muted">
                    {item.id}
                  </code>
                  {item.sha256 && (
                    <p className="max-w-56 break-all font-mono text-xs text-muted">{`SHA-256 · ${item.sha256}`}</p>
                  )}
                </ReviewCell>
                <ReviewCell className="min-w-32 align-top">
                  {item.recorded_status && (
                    <ReviewStatus>{item.recorded_status}</ReviewStatus>
                  )}
                  {item.provenance && (
                    <p className="break-words text-xs">{item.provenance}</p>
                  )}
                  {(item.synthetic ||
                    item.supporting_evidence.some(
                      (entry) => entry.synthetic,
                    )) && (
                    <p className="mt-1 text-xs text-muted">{copy.synthetic}</p>
                  )}
                  {item.kind === "finding" && (
                    <p className="mt-1 text-xs text-muted">{`${copy.decisions} ${item.review_decision_count} · ${copy.remediation} ${item.remediation_count}`}</p>
                  )}
                </ReviewCell>
                <ReviewCell className="min-w-28 align-top text-xs text-muted">
                  <time dateTime={item.at}>{format(item.at)}</time>
                  {item.source && item.run_label && (
                    <p className="mt-1 break-words">{item.run_label}</p>
                  )}
                </ReviewCell>
                <ReviewCell className="min-w-40 align-top">
                  <div className="flex flex-col gap-1.5 text-xs">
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
                </ReviewCell>
              </ReviewRow>
            ))}
          </ReviewTable>
          <p className="text-xs tabular-nums text-muted">{`${list.data.items.length} / ${list.data.total}`}</p>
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
      {events.data && events.data.length > 0 && (
        <ReviewTable
          columns={[
            copy.label,
            copy.component,
            copy.state,
            copy.date,
            copy.references,
          ]}
        >
          {events.data.slice(0, compact ? 5 : 20).map((event) => (
            <ReviewRow key={event.id}>
              <ReviewCell className="min-w-28 font-medium">
                {label(event.kind)}
              </ReviewCell>
              <ReviewCell>{event.component}</ReviewCell>
              <ReviewCell>
                <ReviewStatus
                  tone={
                    event.category === "error"
                      ? "danger"
                      : event.category === "recovery"
                        ? "info"
                        : undefined
                  }
                >
                  {event.category}
                </ReviewStatus>
              </ReviewCell>
              <ReviewCell className="min-w-28 text-xs text-muted">
                <time dateTime={event.at}>{format(event.at)}</time>
                <p>{label(event.source)}</p>
              </ReviewCell>
              <ReviewCell>
                {event.run_id && (
                  <button
                    type="button"
                    className="underline"
                    onClick={() => setRun(event.run_id ?? "")}
                  >
                    {event.run_id.slice(0, 8)}
                  </button>
                )}
              </ReviewCell>
            </ReviewRow>
          ))}
        </ReviewTable>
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
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {metrics.map(([name, value, view]) => (
              <div
                key={name}
                className="rounded-lg border border-border bg-surface px-4 py-3"
              >
                <dt>
                  <Link
                    to={productPath(project, view)}
                    className="text-xs text-muted hover:text-contrast hover:underline"
                  >
                    {name}
                  </Link>
                </dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-contrast">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <IssueSeveritySummary
            findings={data.severity_counts}
            unit={copy.findings}
          />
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
      {list.data && list.data.length > 0 && (
        <ReviewTable columns={[copy.label, copy.state, copy.date]}>
          {list.data.slice(0, 20).map((row) => (
            <ReviewRow key={row.id}>
              <ReviewCell className="min-w-32 font-medium">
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
              </ReviewCell>
              <ReviewCell>
                <ReviewStatus
                  tone={
                    row.state === "failed"
                      ? "danger"
                      : row.state === "completed"
                        ? "success"
                        : row.state === "awaiting_approval"
                          ? "warning"
                          : undefined
                  }
                >
                  {label(row.state)}
                </ReviewStatus>
              </ReviewCell>
              <ReviewCell className="min-w-28 text-xs text-muted">
                <time dateTime={row.updated_at}>{format(row.updated_at)}</time>
              </ReviewCell>
            </ReviewRow>
          ))}
        </ReviewTable>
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
