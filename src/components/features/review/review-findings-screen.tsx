import styles from "./review-workspace.module.css";
import { useRef, useState, type ReactNode } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Paperclip,
  Search,
  X,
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
} from "#/api/review/review-product-types";
import { SegmentedToggle } from "#/components/features/files-tab/segmented-toggle";
import { BrandButton } from "#/components/features/settings/brand-button";
import { NavigationLink } from "#/components/shared/navigation-link";
import { useCloseOnEscape } from "#/hooks/use-close-on-escape";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { cn } from "#/utils/utils";
import { productPath } from "./review-project-navigation";
import { ReviewStatus } from "./review-table";
import { IssueSeverity } from "./strix/severity-summary";

const severityOptions = [
  { value: "all" as const, label: copy.all },
  ...severityLevels.map((value) => ({
    value,
    label: value[0].toUpperCase() + value.slice(1),
  })),
];
const headings = [
  copy.severity,
  copy.recordedLabel,
  copy.assets,
  copy.verificationShort,
  copy.date,
  copy.reports,
];
const detailId = "review-finding-detail";
const date = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const findingLabel = (item: CatalogItem) =>
  item.run_label ?? copy.untitledFinding;
const isSynthetic = (item: CatalogItem) =>
  item.synthetic ||
  item.supporting_evidence.some((receipt) => receipt.synthetic);
const focusDetail = (node: HTMLButtonElement | null) =>
  node?.focus({ preventScroll: true });

function FindingsSummary({
  counts,
}: {
  counts: CatalogPage["severity_counts"];
}) {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return (
    <dl
      className={`${styles["review-outline"]} ${styles["review-soft"]} ${styles["review-metrics"]} ${styles["review-findings-metrics"]} grid grid-cols-3 sm:grid-cols-6`}
    >
      <div className="px-3 py-3 sm:px-4">
        <dt className="text-xs font-medium text-muted">{copy.totalFindings}</dt>
        <dd className="mt-1 text-xl font-semibold leading-6 tabular-nums text-contrast">
          {total}
        </dd>
      </div>
      {severityLevels.map((severity) => (
        <div
          key={severity}
          data-review-severity={severity}
          className="px-3 py-3 sm:px-4"
        >
          <dt className="text-xs font-medium capitalize text-muted">
            {severity}
          </dt>
          <dd
            className={`${styles["review-severity-ink"]} mt-1 text-xl font-semibold leading-6 tabular-nums`}
          >
            {counts[severity] ?? 0}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function RecordedVerification({ status }: { status: RecordedStatus }) {
  return (
    <ReviewStatus
      tone={
        status === "validated"
          ? "success"
          : status === "unverified"
            ? "warning"
            : "danger"
      }
    >
      {status[0].toUpperCase() + status.slice(1)}
    </ReviewStatus>
  );
}

function FindingReportLink({
  project,
  run,
  expanded = false,
}: {
  project: string;
  run: string;
  expanded?: boolean;
}) {
  return (
    <NavigationLink
      to={reviewRecordPath(run, project, "report")}
      className={`${styles["review-record-link"]} inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-accent`}
      aria-label={copy.reportLink}
    >
      <FileText className="size-4 shrink-0" aria-hidden />
      {expanded ? copy.reportLink : copy.reportShort}
    </NavigationLink>
  );
}

function FindingAssets({
  item,
  project,
}: {
  item: CatalogItem;
  project: string;
}) {
  return item.assets.map((asset) => (
    <NavigationLink
      key={asset.id}
      className={`${styles["review-record-link"]} block truncate text-contrast`}
      title={asset.name}
      to={`${productPath(project, "assets")}#asset-${asset.id}`}
    >
      {asset.name}
    </NavigationLink>
  ));
}

// The selected item gets a separate reading area, as in Strix's viewer.
// The table stays mounted so the operator can return to the same trigger.
function FindingDetail({
  item,
  project,
  onClose,
  closeRef,
}: {
  item: CatalogItem;
  project: string;
  onClose: () => void;
  closeRef: React.Ref<HTMLButtonElement>;
}) {
  return (
    <section
      id={detailId}
      aria-label={copy.findingDetails}
      className={`${styles["review-finding-panel"]} flex min-w-0 flex-col`}
    >
      <div
        className={`${styles["review-rule"]} flex items-center justify-between gap-2 border-b px-4 py-2`}
      >
        <h2 className="text-sm font-semibold text-contrast">
          {copy.findingDetails}
        </h2>
        <BrandButton
          ref={closeRef}
          type="button"
          variant="secondary"
          ariaLabel={copy.closeFinding}
          onClick={onClose}
          className={`${styles["review-control"]} shrink-0 px-2`}
        >
          <X className="size-4" aria-hidden />
        </BrandButton>
      </div>
      <div className="space-y-4 overflow-auto px-4 py-4 text-sm">
        <div>
          <h3 className="break-words text-lg font-semibold leading-6 text-contrast">
            {findingLabel(item)}
          </h3>
          <p className="mt-1 text-xs text-muted">
            {isSynthetic(item) ? copy.synthetic : copy.recorded}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {item.severity && <IssueSeverity severity={item.severity} />}
            {item.recorded_status && (
              <RecordedVerification status={item.recorded_status} />
            )}
          </div>
        </div>
        <dl
          className={`${styles["review-rule"]} grid grid-cols-2 gap-x-3 gap-y-3 border-y py-3 text-xs`}
        >
          <div>
            <dt className="text-muted">{copy.date}</dt>
            <dd className="mt-1 text-contrast">
              <time dateTime={item.at}>{date.format(new Date(item.at))}</time>
            </dd>
          </div>
          <div>
            <dt className="text-muted">{copy.assets}</dt>
            <dd className="mt-1">
              <FindingAssets item={item} project={project} />
              {item.assets.length === 0 && copy.unknown}
            </dd>
          </div>
          <div>
            <dt className="text-muted">{copy.decisions}</dt>
            <dd className="mt-1 tabular-nums">{item.review_decision_count}</dd>
          </div>
          <div>
            <dt className="text-muted">{copy.remediation}</dt>
            <dd className="mt-1 tabular-nums">{item.remediation_count}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-muted">{copy.recordId}</dt>
            <dd className="mt-1">
              <code className="break-all">{item.id}</code>
            </dd>
          </div>
        </dl>
        <section className="space-y-2">
          <h4 className="font-semibold text-contrast">{copy.evidence}</h4>
          {item.supporting_evidence.length ? (
            <ul className="space-y-1">
              {item.supporting_evidence.map((receipt) => (
                <li key={receipt.id}>
                  <NavigationLink
                    className={`${styles["review-record-link"]} inline-flex items-center gap-2 text-accent`}
                    to={productPath(project, "evidence", receipt.id)}
                    aria-label={`${copy.scopedEvidence} · ${receipt.id.slice(0, 8)}`}
                  >
                    <Paperclip className="size-3.5" aria-hidden />
                    {`${copy.evidence} · ${receipt.id.slice(0, 8)}`}
                  </NavigationLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted">{copy.noEvidence}</p>
          )}
        </section>
        {item.run_id && (
          <FindingReportLink project={project} run={item.run_id} expanded />
        )}
      </div>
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
  const [selection, setSelection] = useState<string>();
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = data?.items.find(({ id }) => id === selection);
  const change = (patch: Partial<CatalogQuery>) => {
    setSelection(undefined);
    onQuery({ ...query, offset: 0, ...patch });
  };
  const close = () => {
    setSelection(undefined);
    trigger.current?.focus();
  };
  useCloseOnEscape(Boolean(selected), () => setSelection(undefined), trigger);
  const movePage = (offset: number) => {
    setSelection(undefined);
    onQuery({ ...query, offset });
  };
  const filterClass = cn(
    formControlFieldClassName,
    `${styles["review-control"]} w-auto appearance-none pr-8 text-xs`,
  );
  return (
    <section
      aria-label={copy.findings}
      className="flex min-w-0 flex-col gap-4 text-sm"
    >
      <header className="flex flex-wrap items-start justify-between gap-2 sm:flex-nowrap">
        <div>
          <h1 className="text-2xl font-semibold leading-8 tracking-tight text-contrast">
            {copy.findings}
          </h1>
          <p className="mt-1 max-w-prose text-sm text-muted">
            {copy.findingHelp}
          </p>
        </div>
        <BrandButton
          type="button"
          variant="secondary"
          startContent={<Download className="size-4" aria-hidden />}
          onClick={onExport}
          isDisabled={!data || exportPending}
          className={`${styles["review-control"]} whitespace-nowrap`}
        >
          {copy.exportPage}
        </BrandButton>
      </header>
      {data && <FindingsSummary counts={data.severity_counts} />}
      <div className={`${styles["review-outline"]} min-w-0`}>
        <form
          className={`${styles["review-rule"]} flex flex-wrap items-center gap-2 border-b px-3 py-3`}
          onSubmit={(event) => {
            event.preventDefault();
            change({ q: draft });
          }}
        >
          <label className="relative min-w-36 flex-1 sm:max-w-60">
            <Search
              className="pointer-events-none absolute left-2.5 top-2 size-4 text-muted"
              aria-hidden
            />
            <input
              className={cn(
                formControlFieldClassName,
                `${styles["review-control"]} w-full pl-8 text-xs`,
              )}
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
            className={`${styles["review-control"]} ${styles["review-severity-filter"]} overflow-auto whitespace-nowrap px-1`}
            onChange={(severity) =>
              change({ severity: severity === "all" ? undefined : severity })
            }
          />
          <div className="relative">
            <select
              aria-label={copy.verification}
              className={filterClass}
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
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-2.5 size-3 text-muted"
              aria-hidden
            />
          </div>
          <div className="relative">
            <select
              aria-label={copy.sort}
              className={filterClass}
              value={query.sort}
              onChange={(event) =>
                change({ sort: event.target.value as CatalogQuery["sort"] })
              }
            >
              <option value="newest">{copy.latest}</option>
              <option value="oldest">{copy.oldest}</option>
              <option value="severity">{copy.severity}</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-2.5 size-3 text-muted"
              aria-hidden
            />
          </div>
          <BrandButton
            className={styles["review-control"]}
            type="submit"
            variant="secondary"
          >
            {copy.apply}
          </BrandButton>
        </form>
        {feedback && <div className="px-4 py-8 empty:hidden">{feedback}</div>}
        {data && data.items.length > 0 && (
          <div
            className={cn(
              "min-w-0",
              selected && styles["review-with-selection"],
            )}
          >
            <div className={`${styles["review-table-viewport"]} min-w-0`}>
              <table className={`${styles["review-findings-table"]} text-left`}>
                <thead
                  className={`${styles["review-soft"]} text-xs text-muted`}
                >
                  <tr>
                    {headings.map((heading) => (
                      <th key={heading} scope="col">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => {
                    const open = selected?.id === item.id;
                    const receipt =
                      item.supporting_evidence.length === 1
                        ? item.supporting_evidence[0]
                        : undefined;
                    const evidenceCount = (
                      <>
                        <Paperclip className="size-3" aria-hidden />
                        <span className="max-sm:sr-only">{copy.evidence}</span>
                        {item.evidence_ids.length}
                      </>
                    );
                    return (
                      <tr key={item.id} data-selected={open ? "" : undefined}>
                        <td>
                          {item.severity && (
                            <IssueSeverity severity={item.severity} />
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            aria-expanded={open}
                            aria-controls={open ? detailId : undefined}
                            className={`${styles["review-record-button"]} flex min-w-0 items-center gap-1 text-sm font-semibold leading-5 text-contrast`}
                            onClick={(event) => {
                              if (open) {
                                close();
                                return;
                              }
                              trigger.current = event.currentTarget;
                              setSelection(item.id);
                            }}
                          >
                            <span
                              className="truncate"
                              title={findingLabel(item)}
                            >
                              {findingLabel(item)}
                            </span>
                            <ChevronRight
                              className="size-3.5 shrink-0 text-muted"
                              aria-hidden
                            />
                          </button>
                          <p className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted sm:gap-x-3">
                            <span>
                              {isSynthetic(item)
                                ? copy.synthetic
                                : copy.recorded}
                            </span>
                            {receipt ? (
                              <NavigationLink
                                to={productPath(
                                  project,
                                  "evidence",
                                  receipt.id,
                                )}
                                aria-label={`${copy.scopedEvidence} · ${receipt.id.slice(0, 8)}`}
                                className={`${styles["review-record-link"]} inline-flex items-center gap-1 whitespace-nowrap text-accent`}
                              >
                                {evidenceCount}
                              </NavigationLink>
                            ) : (
                              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                {evidenceCount}
                              </span>
                            )}
                          </p>
                        </td>
                        <td className="text-xs">
                          <FindingAssets project={project} item={item} />
                          {item.assets.length === 0 && copy.unknown}
                        </td>
                        <td>
                          {item.recorded_status && (
                            <RecordedVerification
                              status={item.recorded_status}
                            />
                          )}
                        </td>
                        <td className="text-xs tabular-nums text-muted">
                          <time dateTime={item.at}>
                            {date.format(new Date(item.at))}
                          </time>
                        </td>
                        <td>
                          {item.run_id && (
                            <FindingReportLink
                              project={project}
                              run={item.run_id}
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {selected && (
              <FindingDetail
                key={selected.id}
                item={selected}
                project={project}
                onClose={close}
                closeRef={focusDetail}
              />
            )}
          </div>
        )}
        {data && (
          <footer
            className={`${styles["review-rule"]} flex min-h-10 items-center justify-between gap-3 border-t px-3 py-1 text-xs tabular-nums text-muted`}
          >
            <span>
              {data.total
                ? `${query.offset + 1}–${query.offset + data.items.length} / ${data.total}`
                : "0"}
            </span>
            {(query.offset > 0 || data.next_offset !== null) && (
              <div className="flex gap-1">
                <BrandButton
                  type="button"
                  variant="secondary"
                  className={`${styles["review-control"]} px-2`}
                  ariaLabel={copy.previous}
                  isDisabled={query.offset === 0}
                  onClick={() => movePage(Math.max(0, query.offset - 20))}
                >
                  <ChevronLeft className="size-4" aria-hidden />
                </BrandButton>
                <BrandButton
                  type="button"
                  variant="secondary"
                  className={`${styles["review-control"]} px-2`}
                  ariaLabel={copy.next}
                  isDisabled={data.next_offset === null}
                  onClick={() => movePage(data.next_offset ?? query.offset)}
                >
                  <ChevronRight className="size-4" aria-hidden />
                </BrandButton>
              </div>
            )}
          </footer>
        )}
      </div>
    </section>
  );
}
