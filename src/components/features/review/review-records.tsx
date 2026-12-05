import React from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Activity, FileText, Fingerprint } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { reviewApi, type RunRecords } from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";
import { I18nKey } from "#/i18n/declaration";
import { BrandButton } from "#/components/features/settings/brand-button";
import { ChatActionTooltip } from "#/components/features/chat/chat-action-tooltip";
import { ConversationTabNav } from "#/components/features/conversation/conversation-tabs/conversation-tab-nav";
import { CONVERSATION_TAB_PANEL_ID } from "#/components/features/conversation/conversation-tabs/conversation-tab-ids";
import { settingsLikeMainScrollClassName } from "#/utils/settings-like-page-layout-classes";
import { cn } from "#/utils/utils";

const tabs = [
  { id: "evidence", label: reviewCopy.evidence, icon: Fingerprint },
  { id: "activity", label: reviewCopy.activity, icon: Activity },
  { id: "report", label: reviewCopy.report, icon: FileText },
] as const;

const runPageSize = 50;
const activityPageSize = 100;
const evidenceDigestAlgorithm = "SHA-256";
const queryOptions = { retry: false, meta: { disableToast: true } } as const;

function RecordedActivity({ runId }: { runId: string }) {
  const { t } = useTranslation("openhands");
  const query = useInfiniteQuery({
    ...queryOptions,
    queryKey: ["argus-review", "activity", runId],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      reviewApi.activity(runId, pageParam, signal),
    getNextPageParam: (last) =>
      last.length === activityPageSize ? last.at(-1)?.sequence : undefined,
  });
  if (query.isPending)
    return <p className="text-sm text-muted">{t(I18nKey.PROJECTS$LOADING)}</p>;
  if (query.isError)
    return (
      <p className="text-sm text-danger" role="alert">
        {reviewCopy.recordsFailed}
      </p>
    );
  const events = query.data.pages.flat();
  return (
    <>
      {events.length ? (
        <ol className="flex flex-col gap-2">
          {events.map((event) => (
            <li
              key={event.sequence}
              className="rounded-lg border border-control bg-base-secondary p-3 text-sm"
            >
              <div className="break-words font-medium">{event.kind}</div>
              <div className="break-words text-xs text-muted">
                {event.actor} · {new Date(event.at).toLocaleString()}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted">{reviewCopy.noActivity}</p>
      )}
      {query.hasNextPage ? (
        <BrandButton
          type="button"
          variant="secondary"
          isDisabled={query.isFetchingNextPage}
          onClick={() => {
            void query.fetchNextPage();
          }}
        >
          {reviewCopy.more}
        </BrandButton>
      ) : null}
    </>
  );
}

function RecordedEvidence({ records }: { records: RunRecords }) {
  if (!records.evidence.length)
    return <p className="text-sm text-muted">{reviewCopy.noEvidence}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {records.evidence.map((item, index) => (
        <li
          key={`${item.sha256}-${index}`}
          className="flex flex-col gap-1 rounded-lg border border-control bg-base-secondary p-3 text-sm"
        >
          <strong>
            {item.synthetic
              ? reviewCopy.synthetic
              : reviewCopy.recordedEvidence}
          </strong>
          <span className="break-words text-xs text-muted">
            {item.kind} · {item.source} ·{" "}
            {new Date(item.collected_at).toLocaleString()}
          </span>
          <code className="break-all text-xs text-muted">
            {evidenceDigestAlgorithm} {item.sha256}
          </code>
        </li>
      ))}
    </ul>
  );
}

function ReportMetadata({ records }: { records: RunRecords }) {
  const { run, report_metadata: report } = records;
  const rows = [
    [reviewCopy.state, run.state],
    [reviewCopy.revision, run.revision],
    [reviewCopy.spentUnits, run.spent_units],
    [reviewCopy.evidence, report.evidence_count],
    [reviewCopy.syntheticEvidence, report.synthetic_evidence_count],
    [reviewCopy.findings, report.recorded_finding_count],
    [reviewCopy.validatedFindings, report.recorded_validated_finding_count],
  ];
  return (
    <>
      <p className="text-sm text-muted">{reviewCopy.reportHint}</p>
      <dl className="flex flex-col gap-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt>{label}</dt>
            <dd className="text-muted">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function RecordDetail({
  runId,
  onBack,
}: {
  runId: string;
  onBack: () => void;
}) {
  const { t } = useTranslation("openhands");
  const [selected, setSelected] =
    React.useState<(typeof tabs)[number]["id"]>("evidence");
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const { data, isError } = useQuery({
    ...queryOptions,
    queryKey: ["argus-review", "record", runId],
    queryFn: ({ signal }) => reviewApi.record(runId, signal),
  });

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <button
        type="button"
        className="w-fit text-sm text-muted hover:text-foreground"
        onClick={onBack}
      >
        {t(I18nKey.COMMON$BACK)}
      </button>
      {data ? (
        <>
          <div className="min-w-0 space-y-1">
            <h2 className="break-words text-base font-medium">
              {data.run.project_id}
            </h2>
            <p className="break-all text-xs text-muted">
              {data.run.action} · {data.run.id}
            </p>
          </div>
          <div
            role="tablist"
            aria-label={reviewCopy.records}
            className="flex flex-wrap items-center gap-1 border-b border-border pb-1"
          >
            {tabs.map(({ id, label, icon }, index) => (
              <ChatActionTooltip key={id} tooltip={label} ariaLabel={label}>
                <ConversationTabNav
                  tabValue={id}
                  label={label}
                  icon={icon}
                  isActive={selected === id}
                  isSelected={selected === id}
                  tabIndex={selected === id ? 0 : -1}
                  onClick={() => setSelected(id)}
                  buttonRef={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  onKeyDown={(event) => {
                    const next =
                      event.key === "ArrowRight"
                        ? (index + 1) % tabs.length
                        : event.key === "ArrowLeft"
                          ? (index + tabs.length - 1) % tabs.length
                          : event.key === "Home"
                            ? 0
                            : event.key === "End"
                              ? tabs.length - 1
                              : null;
                    if (next === null) return;
                    event.preventDefault();
                    setSelected(tabs[next].id);
                    tabRefs.current[next]?.focus();
                  }}
                />
              </ChatActionTooltip>
            ))}
          </div>
          <div
            role="tabpanel"
            id={CONVERSATION_TAB_PANEL_ID}
            aria-label={tabs.find(({ id }) => id === selected)?.label}
            className="flex flex-col gap-3"
          >
            {selected === "evidence" && <RecordedEvidence records={data} />}
            {selected === "activity" && <RecordedActivity runId={runId} />}
            {selected === "report" && <ReportMetadata records={data} />}
          </div>
        </>
      ) : (
        <p
          role={isError ? "alert" : "status"}
          className={isError ? "text-sm text-danger" : "text-sm text-muted"}
        >
          {isError ? reviewCopy.recordsFailed : t(I18nKey.PROJECTS$LOADING)}
        </p>
      )}
    </div>
  );
}

function RecordedRuns({
  linkedRun,
  onClearLink,
}: {
  linkedRun: string | null;
  onClearLink: () => void;
}) {
  const { t } = useTranslation("openhands");
  const [offset, setOffset] = React.useState(0);
  const [runId, setRunId] = React.useState(linkedRun ?? undefined);
  const { data, isError } = useQuery({
    ...queryOptions,
    queryKey: ["argus-review", "records", offset],
    queryFn: ({ signal }) => reviewApi.records(offset, signal),
    enabled: !runId,
  });
  return runId ? (
    <RecordDetail
      key={runId}
      runId={runId}
      onBack={() => {
        if (linkedRun) onClearLink();
        setRunId(undefined);
      }}
    />
  ) : (
    <>
      <p className="text-sm text-muted">{reviewCopy.recordsHint}</p>
      {!data ? (
        <p
          role={isError ? "alert" : "status"}
          className={isError ? "text-sm text-danger" : "text-sm text-muted"}
        >
          {isError ? reviewCopy.recordsFailed : t(I18nKey.PROJECTS$LOADING)}
        </p>
      ) : null}
      {data?.length ? (
        <ul className="flex flex-col gap-2">
          {data.map((run) => (
            <li key={run.id}>
              <button
                type="button"
                className="flex w-full min-w-0 flex-col gap-1 rounded-lg border border-control bg-base-secondary px-4 py-3 text-left hover:bg-contrast/5"
                onClick={() => setRunId(run.id)}
              >
                <span className="break-words text-sm font-medium">
                  {run.project_id}
                </span>
                <span className="break-words text-xs text-muted">
                  {run.action} · {run.state} ·{" "}
                  {new Date(run.updated_at).toLocaleString()}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : data && !offset ? (
        <p className="text-sm text-muted">{reviewCopy.noRecords}</p>
      ) : null}
      {offset || data?.length === runPageSize ? (
        <div className="flex gap-2">
          <BrandButton
            type="button"
            variant="secondary"
            isDisabled={offset === 0}
            onClick={() => setOffset(offset - runPageSize)}
          >
            {reviewCopy.previous}
          </BrandButton>
          <BrandButton
            type="button"
            variant="secondary"
            isDisabled={data?.length !== runPageSize}
            onClick={() => setOffset(offset + runPageSize)}
          >
            {reviewCopy.next}
          </BrandButton>
        </div>
      ) : null}
    </>
  );
}

export function ReviewRecords({
  compact = false,
  linkedRuns = [],
}: {
  compact?: boolean;
  linkedRuns?: string[];
}) {
  const [params, setParams] = useSearchParams();
  const linkedRun = params.get("run");
  const Container = compact ? "section" : "main";
  return (
    <Container
      className={cn(
        compact
          ? "flex h-full flex-col overflow-y-auto p-4 custom-scrollbar"
          : settingsLikeMainScrollClassName,
      )}
    >
      <div className="mx-auto flex w-full min-w-0 max-w-200 flex-col gap-4">
        {compact ? (
          <>
            <h2 className="text-base font-medium">
              {reviewCopy.sessionEvidence}
            </h2>
            {linkedRuns.length ? (
              <ul className="flex flex-col gap-2 text-sm">
                {linkedRuns.map((run) => (
                  <li key={run}>
                    <Link
                      className="break-all underline"
                      to={`/records?run=${run}`}
                    >
                      {run}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">
                {reviewCopy.noLinkedEvidence}
              </p>
            )}
            <Link to="/records" className="w-fit text-sm underline">
              {reviewCopy.openRecordedRuns}
            </Link>
          </>
        ) : (
          <>
            <h1 className="text-xl font-medium">{reviewCopy.records}</h1>
            <RecordedRuns
              key={linkedRun}
              linkedRun={linkedRun}
              onClearLink={() => setParams({}, { replace: true })}
            />
          </>
        )}
      </div>
    </Container>
  );
}
