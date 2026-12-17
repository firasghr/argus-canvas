import React from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Activity, FileText, Fingerprint } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  ReviewContextLink,
  useReviewContextReturn,
} from "./review-history-navigation";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import {
  reviewApi,
  reviewRecordPath,
  type RunRecords,
} from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";
import { intelligenceCopy } from "#/api/review/review-intelligence-copy";
import { I18nKey } from "#/i18n/declaration";
import { BrandButton } from "#/components/features/settings/brand-button";
import { ChatActionTooltip } from "#/components/features/chat/chat-action-tooltip";
import { ConversationTabNav } from "#/components/features/conversation/conversation-tabs/conversation-tab-nav";
import { CONVERSATION_TAB_PANEL_ID } from "#/components/features/conversation/conversation-tabs/conversation-tab-ids";
import { settingsLikeMainScrollClassName } from "#/utils/settings-like-page-layout-classes";
import { cn } from "#/utils/utils";
import { projectPath } from "#/utils/project-paths";
import { productCopy } from "#/api/review/review-product-copy";
import { ReviewCairnGraph } from "./review-cairn-graph";
import { ReviewRunReport } from "./review-run-report";
import { ReviewCell, ReviewRow, ReviewTable } from "./review-table";
import {
  productPath,
  useReviewProjectSection,
} from "./review-project-navigation";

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
    <ReviewTable
      columns={[productCopy.label, productCopy.source, productCopy.date]}
    >
      {records.evidence.map((item, index) => (
        <ReviewRow key={`${item.sha256}-${index}`}>
          <ReviewCell className="min-w-36">
            <strong>
              {item.synthetic &&
              records.verified_synthetic_digests?.includes(item.sha256)
                ? reviewCopy.verifiedSynthetic
                : item.synthetic
                  ? reviewCopy.synthetic
                  : reviewCopy.recordedEvidence}
            </strong>
            {item.synthetic &&
              records.verified_synthetic_digests?.includes(item.sha256) && (
                <p className="text-xs text-muted">
                  {reviewCopy.verifiedSyntheticDetail}
                </p>
              )}
            <p className="text-xs text-muted">{item.kind}</p>
          </ReviewCell>
          <ReviewCell className="min-w-40">
            <p className="break-words text-xs">{item.source}</p>
            <details className="mt-1 text-xs text-muted">
              <summary className="cursor-pointer">
                {productCopy.technicalDetails}
              </summary>
              <code className="block break-all">
                {evidenceDigestAlgorithm} {item.sha256}
              </code>
            </details>
          </ReviewCell>
          <ReviewCell className="min-w-28 text-xs text-muted">
            <time dateTime={item.collected_at}>
              {new Date(item.collected_at).toLocaleString()}
            </time>
          </ReviewCell>
        </ReviewRow>
      ))}
    </ReviewTable>
  );
}

function CairnFacts({ graph }: { graph: NonNullable<RunRecords["cairn"]> }) {
  return (
    <section
      aria-label={reviewCopy.cairnProvenance}
      className="flex flex-col gap-2 border-t border-border pt-3 text-sm"
    >
      <h3 className="font-medium">{reviewCopy.cairnProvenance}</h3>
      {graph.status === "recorded" ? (
        <>
          <p>{reviewCopy.cairnUnverified}</p>
          <details>
            <summary className="cursor-pointer">{productCopy.graph}</summary>
            <ReviewCairnGraph graph={graph} />
          </details>
          <p className="text-xs text-muted">
            {`${graph.receipt.project_id} · #${graph.receipt.sequence} · ${new Date(graph.receipt.recorded_at).toLocaleString()}`}
          </p>
          <code className="break-all text-xs text-muted">
            {evidenceDigestAlgorithm} {graph.receipt.digest}
          </code>
          <ul className="flex flex-col gap-1">
            {graph.facts.map((fact) => (
              <li key={fact.cairn_id} className="break-all text-xs">
                {`${fact.cairn_id} · ${evidenceDigestAlgorithm} ${fact.description_sha256}`}
              </li>
            ))}
          </ul>
          {graph.facts.length < graph.receipt.fact_count && (
            <p className="text-xs text-muted">
              {graph.facts.length} / {graph.receipt.fact_count}
            </p>
          )}
          {(graph.intents?.length ?? 0) > 0 && (
            <section
              aria-label={intelligenceCopy.cairnRelations}
              className="flex flex-col gap-2"
            >
              <h4 className="font-medium">{intelligenceCopy.cairnRelations}</h4>
              <ol className="flex flex-col gap-2">
                {graph.intents.map((intent) => (
                  <li
                    key={intent.cairn_id}
                    className="break-words rounded border border-control px-3 py-2 text-xs"
                  >
                    <strong>{intent.cairn_id}</strong>
                    <span>{` · ${intent.source_ids.join(", ")} → ${intent.destination_id ?? intelligenceCopy.cairnUnresolved}`}</span>
                    <p className="break-all text-muted">
                      {evidenceDigestAlgorithm} {intent.description_sha256}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {graph.previous_receipt && (
            <p className="break-all text-xs text-muted">
              {intelligenceCopy.cairnSuperseded}
              {` #${graph.previous_receipt.sequence} · ${new Date(graph.previous_receipt.recorded_at).toLocaleString()} · ${graph.previous_receipt.digest}`}
            </p>
          )}
          {graph.changed_fact_ids?.length > 0 && (
            <p className="break-words text-xs">
              {intelligenceCopy.cairnChanged} ·{" "}
              {graph.changed_fact_ids.join(", ")}
            </p>
          )}
          {(graph.intents?.length ?? 0) < graph.receipt.intent_count && (
            <p className="text-xs text-muted">{intelligenceCopy.cairnLimit}</p>
          )}
          <p className="text-xs text-muted">{intelligenceCopy.cairnLimits}</p>
        </>
      ) : (
        <p className="text-muted">
          {graph.status === "no_observation"
            ? reviewCopy.cairnNoObservation
            : reviewCopy.cairnUnavailable}
        </p>
      )}
    </section>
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
  project,
  onBack,
}: {
  runId: string;
  project?: string;
  onBack: () => void;
}) {
  const { t } = useTranslation("openhands");
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const selected =
    tabs.find((tab) => tab.id === params.get("tab"))?.id ?? "evidence";
  const setSelected = (tab: (typeof tabs)[number]["id"]) => {
    const next = new URLSearchParams(params);
    if (tab === "evidence") next.delete("tab");
    else next.set("tab", tab);
    setParams(next, { replace: true, state, preventScrollReset: true });
  };
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const { data, isError, refetch } = useQuery({
    ...queryOptions,
    queryKey: ["argus-review", "record", project, runId],
    queryFn: ({ signal }) => reviewApi.record(runId, signal, project),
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
            <details className="text-xs text-muted">
              <summary className="cursor-pointer">
                {productCopy.technicalDetails}
              </summary>
              <p className="break-all">
                {data.run.action} · {data.run.id}
              </p>
            </details>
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
            {selected === "evidence" && (
              <>
                <RecordedEvidence records={data} />
                {data.cairn && <CairnFacts graph={data.cairn} />}
                {project && Boolean(data.remediation_references?.length) && (
                  <section
                    aria-label={intelligenceCopy.linkedRemediation}
                    className="text-sm"
                  >
                    <h3 className="font-medium">
                      {intelligenceCopy.linkedRemediation}
                    </h3>
                    <ul>
                      {data.remediation_references?.map((entry) => (
                        <li key={entry.sequence}>
                          <Link
                            className="underline"
                            to={`${projectPath(project)}#knowledge-remediation-${entry.sequence}`}
                          >
                            {new Date(entry.created_at).toLocaleString()}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            )}
            {selected === "activity" && <RecordedActivity runId={runId} />}
            {selected === "report" &&
              (project ? (
                <ReviewRunReport key={runId} project={project} run={runId} />
              ) : (
                <ReportMetadata records={data} />
              ))}
          </div>
        </>
      ) : (
        <p
          role={isError ? "alert" : "status"}
          className={isError ? "text-sm text-danger" : "text-sm text-muted"}
        >
          {isError ? (
            <>
              {reviewCopy.recordsFailed}{" "}
              <button
                type="button"
                className="underline"
                onClick={() => void refetch()}
              >
                {reviewCopy.retry}
              </button>
            </>
          ) : (
            t(I18nKey.PROJECTS$LOADING)
          )}
        </p>
      )}
    </div>
  );
}

function RecordedRuns({
  linkedRun,
  project,
  onClearLink,
}: {
  linkedRun: string | null;
  project?: string;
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
      project={project}
      onBack={() => {
        if (linkedRun) return onClearLink();
        setRunId(undefined);
        onClearLink();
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
  framed = false,
  linkedRuns = [],
  project,
  context,
}: {
  compact?: boolean;
  framed?: boolean;
  linkedRuns?: string[];
  project?: string;
  context?: React.ReactNode;
}) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const view = useReviewProjectSection();
  const linkedRun = params.get("run");
  const recordProject = linkedRun
    ? (params.get("project") ?? undefined)
    : undefined;
  const returnToSource = useReviewContextReturn(() => {
    if (framed && recordProject)
      void navigate(productPath(recordProject, view));
    else setParams({}, { replace: true });
  });
  const Container = compact || framed ? "section" : "main";
  return (
    <Container
      className={cn(
        compact
          ? "flex h-full flex-col overflow-y-auto p-4 custom-scrollbar"
          : !framed && settingsLikeMainScrollClassName,
      )}
    >
      <div
        className={cn(
          "flex w-full min-w-0 flex-col gap-4",
          !framed && "mx-auto max-w-200",
        )}
      >
        {compact ? (
          <>
            {context}
            <h2 className="text-base font-medium">
              {reviewCopy.sessionEvidence}
            </h2>
            {linkedRuns.length ? (
              <ul className="flex flex-col gap-2 text-sm">
                {linkedRuns.map((run) => (
                  <li key={run}>
                    <ReviewContextLink
                      className="underline"
                      to={reviewRecordPath(run, project)}
                    >
                      {reviewCopy.sessionEvidence} · {run.slice(0, 8)}
                    </ReviewContextLink>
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
            {!framed && (
              <h1 className="text-xl font-medium">{reviewCopy.records}</h1>
            )}
            <RecordedRuns
              key={`${recordProject ?? ""}/${linkedRun ?? ""}`}
              linkedRun={linkedRun}
              project={recordProject}
              onClearLink={returnToSource}
            />
          </>
        )}
      </div>
    </Container>
  );
}
