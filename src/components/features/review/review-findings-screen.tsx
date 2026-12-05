import { Fragment, useState, type ReactNode } from "react";
import {
  Bug,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Search,
  ShieldAlert,
} from "lucide-react";
import { reviewRecordPath } from "#/api/review/review-api";
import {
  productCopy as copy,
  recordedStatuses,
  severityLevels,
} from "#/api/review/review-product-copy";
import type {
  CatalogItem,
  CatalogPage,
  CatalogQuery,
  RecordedStatus,
  Severity,
} from "#/api/review/review-product-types";
import { SegmentedToggle } from "#/components/features/files-tab/segmented-toggle";
import { BrandButton } from "#/components/features/settings/brand-button";
import { NavigationLink } from "#/components/shared/navigation-link";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { cn } from "#/utils/utils";
import { productPath } from "./review-project-navigation";
import { ReviewStatus } from "./review-table";
import { IssueSeverity } from "./strix/severity-summary";
import { RunDetailsField } from "./strix/run-details-field";

const severityOptions = [
  { value: "all" as const, label: copy.all },
  ...severityLevels.map((value) => ({
    value,
    label: value[0].toUpperCase() + value.slice(1),
  })),
];
const headings = [
  copy.severity,
  copy.label,
  copy.assets,
  copy.verification,
  copy.date,
  copy.reports,
];

function FindingsSummary({
  counts,
}: {
  counts: CatalogPage["severity_counts"];
}) {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      <div className="rounded-lg border border-border bg-canvas-base px-4 py-3">
        <dt className="text-xs font-medium text-muted">{copy.totalFindings}</dt>
        <dd className="mt-2 flex items-center gap-2 text-2xl font-semibold tabular-nums text-contrast">
          <Bug className="size-4" aria-hidden />
          {total}
        </dd>
      </div>
      {severityLevels.map((severity) => (
        <div
          key={severity}
          className="rounded-lg border border-border bg-canvas-base px-4 py-3"
        >
          <dt className="text-xs font-medium capitalize text-muted">
            {severity}
          </dt>
          <dd className="mt-2 flex items-center gap-2 text-2xl font-semibold tabular-nums text-contrast">
            <ShieldAlert
              className={cn(
                "size-4",
                severity === "critical"
                  ? "text-danger"
                  : severity === "medium" || severity === "high"
                    ? "text-warning"
                    : "text-info",
              )}
              aria-hidden
            />
            {counts[severity] ?? 0}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function EvidenceReferences({
  item,
  project,
}: {
  item: CatalogItem;
  project: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {item.supporting_evidence.map((receipt) => (
        <NavigationLink
          className="rounded-full border border-border px-2 py-0.5 text-xs text-muted hover:text-contrast hover:underline"
          key={receipt.id}
          to={productPath(project, "evidence", receipt.id)}
          aria-label={`${copy.scopedEvidence} · ${receipt.id.slice(0, 8)}`}
        >
          {`${copy.evidence} · ${receipt.id.slice(0, 8)}`}
        </NavigationLink>
      ))}
    </div>
  );
}

// Screen-level composition follows Strix App.tsx's FindingsList → VulnerabilityDetail
// reading flow (6b7ae2ebe4d47037a927aade23265ff4e4f27e84, Apache-2.0), with the
// inline disclosure and field order of the ARTEX findings reference.
function FindingDetail({
  item,
  project,
  id,
}: {
  item: CatalogItem;
  project: string;
  id: string;
}) {
  return (
    <section
      id={id}
      aria-label={copy.findingDetails}
      className="grid gap-5 border-l-2 border-accent bg-surface-raised/45 px-4 py-4 sm:grid-cols-2"
    >
      <div className="min-w-0 space-y-2">
        <h3 className="font-semibold text-contrast">{copy.evidence}</h3>
        <EvidenceReferences item={item} project={project} />
        {item.evidence_ids.length === 0 && (
          <p className="text-xs text-muted">{copy.noRecords}</p>
        )}
        <p className="text-xs text-muted">{`${copy.decisions} ${item.review_decision_count} · ${copy.remediation} ${item.remediation_count}`}</p>
      </div>
      <dl className="min-w-0 space-y-2">
        <RunDetailsField label={copy.label}>
          <code className="break-all text-xs">{item.id}</code>
        </RunDetailsField>
        {item.run_label && (
          <RunDetailsField label={copy.linkedRuns}>
            {item.run_label}
          </RunDetailsField>
        )}
        {item.recorded_status && (
          <RunDetailsField label={copy.verification}>
            <ReviewStatus>{item.recorded_status}</ReviewStatus>
          </RunDetailsField>
        )}
      </dl>
    </section>
  );
}

export function ReviewFindingsScreen({
  project,
  data,
  query,
  draft,
  onDraft,
  onQuery,
  onExport,
  exportPending,
  feedback,
}: {
  project: string;
  data?: CatalogPage;
  query: CatalogQuery;
  draft: string;
  onDraft: (value: string) => void;
  onQuery: (query: CatalogQuery) => void;
  onExport: () => void;
  exportPending: boolean;
  feedback: ReactNode;
}) {
  const [expanded, setExpanded] = useState<string>();
  const change = (patch: Partial<CatalogQuery>) =>
    onQuery({ ...query, offset: 0, ...patch });
  return (
    <section
      aria-label={copy.findings}
      className="flex min-w-0 flex-col gap-5 text-sm"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-contrast">
            {copy.findings}
          </h1>
          <p className="mt-1 text-sm text-muted">{copy.findingHelp}</p>
        </div>
        <BrandButton
          type="button"
          variant="secondary"
          startContent={<Download className="size-4" aria-hidden />}
          onClick={onExport}
          isDisabled={!data || exportPending}
          className="shrink-0 whitespace-nowrap"
        >
          {copy.exportPage}
        </BrandButton>
      </div>
      {data && <FindingsSummary counts={data.severity_counts} />}
      <div className="min-w-0 overflow-hidden rounded-lg border border-border bg-canvas-base">
        <form
          className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-3"
          onSubmit={(event) => {
            event.preventDefault();
            change({ q: draft });
          }}
        >
          <label className="relative min-w-28 flex-1 sm:max-w-64">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              className={cn(formControlFieldClassName, "min-h-8 w-full pl-8")}
              type="search"
              aria-label={copy.searchFindings}
              placeholder={copy.searchFindings}
              value={draft}
              maxLength={160}
              onChange={(event) => onDraft(event.target.value)}
            />
          </label>
          <SegmentedToggle
            ariaLabel={copy.severity}
            value={query.severity ?? "all"}
            options={severityOptions}
            className="flex-wrap"
            onChange={(severity) =>
              change({
                severity:
                  severity === "all" ? undefined : (severity as Severity),
              })
            }
          />
          <select
            aria-label={copy.verification}
            className={cn(
              formControlFieldClassName,
              "min-h-8 w-auto max-w-full text-xs",
            )}
            value={query.status ?? ""}
            onChange={(event) =>
              change({
                status: (event.target.value || undefined) as
                  RecordedStatus | undefined,
              })
            }
          >
            <option value="">{copy.allVerification}</option>
            {recordedStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <select
            aria-label={copy.sort}
            className={cn(
              formControlFieldClassName,
              "min-h-8 w-auto max-w-full text-xs",
            )}
            value={query.sort}
            onChange={(event) =>
              change({ sort: event.target.value as CatalogQuery["sort"] })
            }
          >
            <option value="newest">{copy.latest}</option>
            <option value="oldest">{copy.oldest}</option>
            <option value="severity">{copy.severity}</option>
          </select>
          <BrandButton className="min-h-8" type="submit" variant="secondary">
            {copy.apply}
          </BrandButton>
        </form>
        {feedback && <div className="p-3 empty:hidden">{feedback}</div>}
        {data && data.items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-172 text-left">
              <thead className="border-b border-border bg-surface-raised/55 text-xs font-medium text-muted">
                <tr>
                  {headings.map((heading) => (
                    <th
                      key={heading}
                      className="px-3 py-2.5 font-medium"
                      scope="col"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.items.map((item) => {
                  const open = expanded === item.id;
                  const id = `finding-detail-${item.id}`;
                  return (
                    <Fragment key={item.id}>
                      <tr
                        className={cn(
                          "transition-colors hover:bg-interactive-hover-low",
                          open && "bg-surface-raised/40",
                        )}
                      >
                        <td className="w-24 px-3 py-2">
                          {item.severity && (
                            <IssueSeverity severity={item.severity} />
                          )}
                        </td>
                        <td className="w-2/5 px-3 py-2">
                          <button
                            type="button"
                            aria-expanded={open}
                            aria-controls={open ? id : undefined}
                            className="flex w-full items-center gap-2 text-left font-medium text-contrast hover:underline"
                            onClick={() =>
                              setExpanded(open ? undefined : item.id)
                            }
                          >
                            <ChevronRight
                              className={cn(
                                "size-4 shrink-0 text-muted transition-transform",
                                open && "rotate-90",
                              )}
                              aria-hidden
                            />
                            <span className="break-words">
                              {item.run_label ?? item.id}
                            </span>
                          </button>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 pl-6">
                            <p className="text-xs text-muted">
                              {`#${item.id.slice(0, 8)}`}
                              {(item.synthetic ||
                                item.supporting_evidence.some(
                                  (entry) => entry.synthetic,
                                )) &&
                                ` · ${copy.synthetic}`}
                            </p>
                            <EvidenceReferences project={project} item={item} />
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-xs">
                          {item.assets.map((asset) => (
                            <NavigationLink
                              key={asset.id}
                              className="block break-words text-contrast hover:underline"
                              to={`${productPath(project, "assets")}#asset-${asset.id}`}
                            >
                              {asset.name}
                            </NavigationLink>
                          ))}
                          {item.assets.length === 0 && (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          {item.recorded_status && (
                            <ReviewStatus
                              tone={
                                item.recorded_status === "validated"
                                  ? "success"
                                  : item.recorded_status === "unverified"
                                    ? "warning"
                                    : undefined
                              }
                            >
                              {item.recorded_status}
                            </ReviewStatus>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-xs tabular-nums text-muted">
                          <time dateTime={item.at}>
                            {new Date(item.at).toLocaleString(undefined, {
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </time>
                        </td>
                        <td className="px-3 py-2.5 text-xs">
                          {item.run_id && (
                            <NavigationLink
                              to={reviewRecordPath(
                                item.run_id,
                                project,
                                "report",
                              )}
                              className="inline-flex items-center gap-1.5 whitespace-nowrap text-contrast hover:underline"
                              aria-label={copy.reportLink}
                            >
                              <FileText className="size-4" aria-hidden />
                              {copy.reportShort}
                            </NavigationLink>
                          )}
                        </td>
                      </tr>
                      {open && (
                        <tr>
                          <td colSpan={headings.length} className="p-0">
                            <FindingDetail
                              id={id}
                              item={item}
                              project={project}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {data && (
          <div className="flex items-center justify-between gap-3 border-t border-border px-3 py-2 text-xs tabular-nums text-muted">
            <span>
              {data.total > 0
                ? `${query.offset + 1}–${query.offset + data.items.length} / ${data.total}`
                : "0"}
            </span>
            {(query.offset > 0 || data.next_offset !== null) && (
              <div className="flex gap-1">
                <BrandButton
                  type="button"
                  variant="secondary"
                  ariaLabel={copy.previous}
                  isDisabled={query.offset === 0}
                  onClick={() =>
                    onQuery({
                      ...query,
                      offset: Math.max(0, query.offset - 20),
                    })
                  }
                >
                  <ChevronLeft className="size-4" aria-hidden />
                </BrandButton>
                <BrandButton
                  type="button"
                  variant="secondary"
                  ariaLabel={copy.next}
                  isDisabled={data.next_offset === null}
                  onClick={() =>
                    onQuery({
                      ...query,
                      offset: data.next_offset ?? query.offset,
                    })
                  }
                >
                  <ChevronRight className="size-4" aria-hidden />
                </BrandButton>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
