import { AssessmentExport } from "./assessment-review";
import { ReviewDigest } from "./review-digest";
import styles from "./review-workspace.module.css";
import { FileText } from "lucide-react";
import {
  ReviewWorkspaceHeading,
  ReviewListToolbar,
  reviewCompactField,
} from "./review-workspace-controls";
import React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useLocation, useSearchParams } from "react-router";
import { reviewApi, reviewRecordPath } from "#/api/review/review-api";
import { productCopy as copy } from "#/api/review/review-product-copy";
import type {
  AuditKind,
  CatalogKind,
  CatalogQuery,
} from "#/api/review/review-product-types";
import { reviewCopy } from "#/api/review/review-copy";
import { displaySuccessToast } from "#/utils/custom-toast-handlers";
import {
  useReviewContextReturn,
  ReviewContextLink,
} from "./review-history-navigation";
import { BrandButton } from "#/components/features/settings/brand-button";
import { LoadingSpinner } from "#/components/shared/loading-spinner";
import { ErrorAlert } from "#/components/shared/error-alert";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { projectPath } from "#/utils/project-paths";
import { reviewConversationPath } from "#/utils/review-paths";
import { downloadBlob } from "#/utils/utils";
import { OperationalHistory, RecordedRun } from "./review-operator-workspace";
import { ReviewSystemStatus } from "./review-system-status";
import {
  ReviewCell,
  ReviewRow,
  ReviewStatus,
  ReviewTable,
} from "./review-table";
import { IssueSeveritySummary } from "./strix/severity-summary";

import { productPath } from "./review-project-navigation";
import { ReviewFindingsScreen } from "./review-findings-screen";

export { productPath } from "./review-project-navigation";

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
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const returnToSource = useReviewContextReturn(() => undefined);
  const q = params.get("search") ?? "";
  const sort = params.get("sort");
  const severity = params.get("severity");
  const status = params.get("status");
  const pageOffset = Number(params.get("offset"));
  const query: CatalogQuery = {
    kind,
    q,
    offset: Number.isSafeInteger(pageOffset) && pageOffset > 0 ? pageOffset : 0,
    sort: sort === "oldest" || sort === "severity" ? sort : "newest",
    severity:
      severity === "critical" ||
      severity === "high" ||
      severity === "medium" ||
      severity === "low" ||
      severity === "info"
        ? severity
        : undefined,
    status:
      status === "validated" || status === "unverified" || status === "rejected"
        ? status
        : undefined,
  };
  const [draft, setDraft] = React.useState(q);
  React.useEffect(() => setDraft(q), [q]);
  const setQuery = (next: CatalogQuery) =>
    setParams(
      (previous) => {
        const values = new URLSearchParams(previous);
        for (const key of [
          "search",
          "offset",
          "sort",
          "severity",
          "status",
          "finding",
        ])
          values.delete(key);
        if (next.q) values.set("search", next.q);
        if (next.offset) values.set("offset", String(next.offset));
        if (next.sort !== "newest") values.set("sort", next.sort);
        if (next.severity) values.set("severity", next.severity);
        if (next.status) values.set("status", next.status);
        return values;
      },
      { replace: true, state },
    );
  const setSelection = (id?: string) =>
    setParams(
      (previous) => {
        const values = new URLSearchParams(previous);
        if (id) values.set("finding", id);
        else values.delete("finding");
        return values;
      },
      { replace: true, state },
    );
  const filtered = Boolean(
    draft ||
    query.q ||
    query.severity ||
    query.status ||
    query.offset ||
    query.sort !== "newest",
  );
  const reset = () => {
    setDraft("");
    setQuery({ kind, q: "", offset: 0, sort: "newest" });
  };
  const list = useQuery({
    ...reviewProductQuery,
    queryKey: ["argus-review", "catalog", project, query],
    queryFn: ({ signal }) => reviewApi.catalog(project, query, signal),
  });
  const download = useMutation({
    meta: reviewProductQuery.meta,
    onSuccess: () => displaySuccessToast(reviewCopy.exportReady),
    mutationFn: async () =>
      downloadBlob(
        await reviewApi.exportCatalog(project, query),
        `argus-${kind}.html`,
      ),
  });

  const feedback = (
    <>
      {list.isError && (
        <div className="space-y-2">
          <ErrorAlert>
            {kind === "findings"
              ? copy.findingsLoadFailed
              : copy.evidenceLoadFailed}
          </ErrorAlert>
          <BrandButton
            type="button"
            variant="secondary"
            onClick={() => void list.refetch()}
          >
            {reviewCopy.retry}
          </BrandButton>
        </div>
      )}
      {download.isError && <ErrorAlert>{copy.catalogExportFailed}</ErrorAlert>}
      <ProductFeedback
        error={false}
        loading={list.isPending}
        empty={list.data?.total === 0}
      />
      {list.data?.total === 0 && (
        <p className="text-xs text-muted">
          {filtered ? copy.clearFiltersHelp : copy.emptyCatalogHelp}
        </p>
      )}
    </>
  );
  if (kind === "findings") {
    return (
      <ReviewFindingsScreen
        project={project}
        data={list.data}
        query={query}
        draft={draft}
        onDraft={setDraft}
        onQuery={setQuery}
        selection={params.get("finding") ?? undefined}
        onSelection={setSelection}
        onReset={filtered ? reset : undefined}
        onExport={() => download.mutate()}
        exportPending={download.isPending}
        feedback={feedback}
      />
    );
  }

  return (
    <section aria-label={copy.evidence} className="flex flex-col gap-3 text-sm">
      {typeof state?.reviewReturn === "string" && (
        <BrandButton
          type="button"
          variant="secondary"
          className="w-fit"
          onClick={returnToSource}
        >
          {reviewCopy.backToPrevious}
        </BrandButton>
      )}
      <ReviewWorkspaceHeading
        title={copy.evidence}
        description={copy.evidenceHelp}
        actions={
          <BrandButton
            type="button"
            variant="secondary"
            className={styles["review-control"]}
            isDisabled={download.isPending || !list.data}
            onClick={() => download.mutate()}
          >
            {copy.exportPage}
          </BrandButton>
        }
      />
      <ReviewListToolbar
        search={copy.searchEvidence}
        value={draft}
        onChange={setDraft}
        onSubmit={(event) => {
          event.preventDefault();
          setQuery({ ...query, q: draft, offset: 0 });
        }}
      >
        <select
          aria-label={copy.sort}
          className={reviewCompactField}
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
        </select>
        {filtered && (
          <BrandButton type="button" variant="secondary" onClick={reset}>
            {reviewCopy.resetFilters}
          </BrandButton>
        )}
      </ReviewListToolbar>
      {feedback}
      {list.data && (
        <>
          <ReviewTable
            columns={[copy.label, copy.source, copy.date, copy.references]}
          >
            {list.data.items.map((item) => (
              <ReviewRow key={item.id}>
                <ReviewCell className="min-w-36 align-top">
                  <p className="break-words font-semibold text-contrast">
                    {item.provenance ||
                      item.run_label ||
                      (item.source ? label(item.source) : copy.unknown)}
                  </p>
                  <details className="mt-1 text-xs text-muted">
                    <summary className="cursor-pointer hover:text-contrast">
                      {copy.technicalDetails}
                    </summary>
                    <dl className="mt-2 space-y-1">
                      <div>
                        <dt>{copy.recordId}</dt>
                        <dd>
                          <code className="break-all">{item.id}</code>
                        </dd>
                      </div>
                      {item.sha256 && (
                        <div>
                          <dt>{copy.digest}</dt>
                          <dd>
                            <ReviewDigest digest={item.sha256} />
                          </dd>
                        </div>
                      )}
                    </dl>
                  </details>
                </ReviewCell>
                <ReviewCell className="min-w-32 align-top">
                  {item.source && (
                    <p className="break-words text-xs">{label(item.source)}</p>
                  )}
                  {item.synthetic && (
                    <p className="mt-1 text-xs text-muted">{copy.synthetic}</p>
                  )}
                </ReviewCell>
                <ReviewCell className="min-w-28 align-top text-xs text-muted">
                  <time dateTime={item.at}>{format(item.at)}</time>
                  {item.run_label && (
                    <p className="mt-1 break-words">{item.run_label}</p>
                  )}
                </ReviewCell>
                <ReviewCell className="min-w-40 align-top">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
                    {item.run_id ? (
                      <ReviewContextLink
                        to={reviewRecordPath(item.run_id, project, "report")}
                        className={`${styles["review-record-link"]} inline-flex items-center gap-1 text-accent`}
                        aria-label={copy.reportLink}
                      >
                        <FileText aria-hidden className="size-3.5" />
                        {copy.reportShort}
                      </ReviewContextLink>
                    ) : (
                      <ReviewContextLink
                        to={`${projectPath(project)}#knowledge-attachment-${item.id}`}
                        className="underline"
                      >
                        {copy.evidenceSource}
                      </ReviewContextLink>
                    )}
                    {item.assets.map((asset) => (
                      <ReviewContextLink
                        key={asset.id}
                        className="underline"
                        to={`${productPath(project, "assets")}#asset-${asset.id}`}
                      >
                        {asset.name}
                      </ReviewContextLink>
                    ))}
                    {item.finding_ids.map((id) => (
                      <ReviewContextLink
                        key={id}
                        className="underline"
                        to={productPath(project, "findings", id)}
                      >{`${copy.relatedFinding} · ${id.slice(0, 8)}`}</ReviewContextLink>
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

export function ReviewOverview({
  project,
  sessions,
}: {
  project: string;
  sessions: React.ReactNode;
}) {
  const overview = useQuery({
    ...reviewProductQuery,
    queryKey: ["argus-review", "overview", project],
    queryFn: ({ signal }) => reviewApi.overview(project, signal),
  });
  const data = overview.data;
  const activity = data
    ? ([
        [copy.linkedRuns, data.runs, "operations"],
        [copy.unresolvedFindings, data.unverified_findings, "findings"],
        [copy.recordedEvidence, data.evidence, "evidence"],
        [copy.activeAssets, data.assets, "assets"],
      ] as const)
    : [];
  const intelligence = data
    ? ([
        [
          copy.coverage,
          `${data.coverage_supported} / ${data.coverage_applicable}`,
          "intelligence",
        ],
        [copy.remediation, data.remediation, "intelligence"],
        [copy.attachments, data.attachments, "evidence"],
        [
          copy.remainingAttempts,
          data.accounting.remaining_attempts,
          "intelligence",
        ],
      ] as const)
    : [];
  return (
    <section
      aria-label={copy.overview}
      className="flex min-w-0 flex-col gap-5 text-sm"
    >
      <ProductFeedback error={overview.isError} loading={overview.isPending} />
      {data && (
        <dl
          className={`${styles["review-outline"]} ${styles["review-soft"]} ${styles["review-metrics"]} ${styles["review-overview-metrics"]} grid grid-cols-2 sm:grid-cols-4`}
        >
          {activity.map(([name, value, view]) => (
            <div key={name} className="px-4 py-3">
              <dt>
                <Link
                  to={productPath(project, view)}
                  className={`${styles["review-record-link"]} text-xs font-medium text-muted`}
                >
                  {name}
                </Link>
              </dt>
              <dd className="mt-1 text-xl font-semibold leading-6 tabular-nums text-contrast">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <div
        className={`${styles["review-overview-columns"]} grid min-w-0 gap-6`}
      >
        <div className="grid min-w-0 content-start gap-5">
          {data?.objective && (
            <section>
              <h2 className="text-sm font-semibold text-contrast">
                {copy.objective}
              </h2>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                {data.objective}
              </p>
            </section>
          )}
          {data && (
            <div className={`${styles["review-rule"]} border-y py-4`}>
              <IssueSeveritySummary
                findings={data.severity_counts}
                unit={copy.findings}
              />
            </div>
          )}
          <OperationalHistory project={project} compact />
          <div className={`${styles["review-rule"]} border-t pt-4`}>
            {sessions}
          </div>
        </div>
        <div
          className={`${styles["review-overview-secondary"]} min-w-0 self-start`}
        >
          {data && (
            <section className={`${styles["review-rule"]} border-b pb-3`}>
              <h2 className="text-sm font-semibold text-contrast">
                {copy.intelligence}
              </h2>
              <dl className="mt-2">
                {intelligence.map(([name, value, view]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between gap-3 py-1.5 text-xs"
                  >
                    <dt>
                      <Link
                        to={productPath(project, view)}
                        className={`${styles["review-record-link"]} text-muted`}
                      >
                        {name}
                      </Link>
                    </dt>
                    <dd className="text-sm font-semibold tabular-nums text-contrast">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <div className="py-4">
            <ReviewSystemStatus compact />
          </div>
          <div className={`${styles["review-rule"]} border-t pt-4`}>
            <ReviewAudit project={project} category="notifications" compact />
          </div>
        </div>
      </div>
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
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const query = params.get("search") ?? "";
  const requestedState = params.get("state") ?? "";
  const state = runStates.includes(requestedState) ? requestedState : "";
  const requestedOffset = Number(params.get("offset"));
  const offset =
    Number.isSafeInteger(requestedOffset) && requestedOffset > 0
      ? requestedOffset
      : 0;
  const [draft, setDraft] = React.useState(query);
  React.useEffect(() => setDraft(query), [query]);
  const change = (values: Record<string, string>) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(values)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true, state: location.state },
    );
  const run = params.get("activity") ?? "";
  const setRun = (id: string) => change({ activity: id });
  const list = useQuery({
    ...reviewProductQuery,
    queryKey: ["argus-review", "linked-runs", project, query, state, offset],
    queryFn: ({ signal }) =>
      reviewApi.runs(project, query, state, offset, signal),
  });
  const title = reports ? copy.reports : copy.operations;
  return (
    <section className="flex flex-col gap-3 text-sm" aria-label={title}>
      <ReviewWorkspaceHeading
        title={title}
        description={reports ? copy.reportHelp : undefined}
        actions={reports ? <AssessmentExport project={project} /> : undefined}
      />
      <ReviewListToolbar
        search={copy.search}
        value={draft}
        onChange={setDraft}
        onSubmit={(event) => {
          event.preventDefault();
          change({ search: draft, offset: "", activity: "" });
        }}
      >
        <select
          aria-label={copy.state}
          className={reviewCompactField}
          value={state}
          onChange={(event) => {
            change({ state: event.target.value, offset: "", activity: "" });
          }}
        >
          <option value="">{copy.allRunStates}</option>
          {runStates.map((value) => (
            <option key={value} value={value}>
              {label(value)}
            </option>
          ))}
        </select>
        {(draft || query || state || offset > 0) && (
          <BrandButton
            type="button"
            variant="secondary"
            onClick={() => {
              setDraft("");
              change({ search: "", state: "", offset: "", activity: "" });
            }}
          >
            {reviewCopy.resetFilters}
          </BrandButton>
        )}
      </ReviewListToolbar>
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
                  <ReviewContextLink
                    className={`${styles["review-record-link"]} inline-flex items-center gap-2 font-semibold text-contrast`}
                    to={reviewRecordPath(row.id, project, "report")}
                  >
                    <FileText
                      aria-hidden
                      className="size-4 shrink-0 text-accent"
                    />
                    {row.project_id}
                  </ReviewContextLink>
                ) : (
                  <button
                    type="button"
                    className={`${styles["review-record-link"]} text-left font-semibold text-contrast`}
                    aria-expanded={run === row.id}
                    onClick={() => setRun(run === row.id ? "" : row.id)}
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
        onChange={(next) =>
          change({ offset: next ? String(next) : "", activity: "" })
        }
      />
      {run && <RecordedRun project={project} id={run} onRun={setRun} />}
      {!reports && (
        <details className={`${styles["review-outline"]} px-4 py-3`}>
          <summary className="cursor-pointer font-medium text-contrast">
            {copy.diagnostics}
          </summary>
          <div className="pt-3">
            <ReviewAudit project={project} category="diagnostics" />
          </div>
        </details>
      )}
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
