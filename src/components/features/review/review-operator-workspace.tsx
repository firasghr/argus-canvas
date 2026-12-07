import { operatorCopy } from "#/api/review/review-operator-copy";
import { productCopy } from "#/api/review/review-product-copy";
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import {
  reviewApi,
  reviewRecordPath,
  type OperationEvent,
} from "#/api/review/review-api";
import { BrandButton } from "#/components/features/settings/brand-button";
import { useReviewKnowledge } from "#/hooks/query/use-review";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { ReviewAssets } from "./review-assets";

const pageSize = 40;
const panel =
  "flex flex-col gap-3 rounded-lg border border-control bg-base-secondary p-4";
const components: Record<string, string> = {
  engine: "Engine",
  hermes: "Hermes",
  strix: "Strix",
  cairn: "Cairn",
  ollama: "Ollama",
  review: "Operator",
};
const labels: Record<string, string> = {
  approval_requested: "Approval requested",
  approval_denied: "Approval denied",
  hermes_approval_proposed: "Hermes approval proposed",
  hermes_approval_denied: "Hermes approval denied",
  strix_authorized: "Strix authorization recorded",
  restart_recovery: "Engine restart recovery",
  hermes_recovery: "Hermes recovery",
  strix_recovery: "Strix recovery",
  discussion_interrupted: "Discussion interrupted",
  discussion_failed: "Discussion failed",
  project_edited: "Project edited",
  project_archived: "Project archived",
  project_restored: "Project restored",
  asset_added: "Asset added",
  asset_edited: "Asset edited",
  asset_retired: "Asset retired",
  asset_restored: "Asset restored",
};
const humanize = (value: string) => value.replaceAll("_", " ");
const formatTime = (at: string) => new Date(at).toLocaleString();

function EventRows({
  events,
  onRun,
}: {
  events: OperationEvent[];
  onRun?: (run: string) => void;
}) {
  return (
    <ul className="divide-y divide-border text-sm">
      {events.map((event, index) => (
        <li
          key={`${event.source}-${event.at}-${event.kind}-${index}`}
          className="flex flex-wrap items-baseline justify-between gap-2 py-2"
        >
          <span>
            {components[event.component] ?? event.component} ·{" "}
            <strong className="font-medium">
              {labels[event.kind] ?? humanize(event.kind)}
            </strong>
          </span>
          <span className="text-xs text-muted">
            <time dateTime={event.at}>{formatTime(event.at)}</time>
            {event.run_id && onRun && (
              <>
                {" "}
                ·{" "}
                <button
                  className="underline"
                  type="button"
                  onClick={() => onRun(event.run_id!)}
                >
                  {operatorCopy.run} {event.run_id.slice(0, 8)}
                </button>
              </>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function RecordedRun({
  project,
  id,
  onRun,
}: {
  project: string;
  id: string;
  onRun: (run: string) => void;
}) {
  const run = useQuery({
    queryKey: ["argus-review", "operations", project, id],
    queryFn: ({ signal }) => reviewApi.operationRun(project, id, signal),
    retry: false,
    meta: { disableToast: true },
  });
  const record = useQuery({
    queryKey: ["argus-review", "record", project, id],
    queryFn: ({ signal }) => reviewApi.record(id, signal, project),
    enabled: run.isSuccess,
    retry: false,
    meta: { disableToast: true },
  });
  if (run.isError)
    return (
      <p className="text-sm text-danger" role="alert">
        {operatorCopy.runLoadFailed}
      </p>
    );
  if (!run.data)
    return (
      <p className="text-sm text-muted" role="status">
        {operatorCopy.runLoading}
      </p>
    );
  const item = run.data;
  const cairn = record.data?.cairn;
  return (
    <section
      aria-label={operatorCopy.recordedRunHistory}
      className="flex flex-col gap-3 border-t border-border pt-3"
    >
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <strong>{humanize(item.run.action)}</strong> ·{" "}
        {humanize(item.run.state)}
        <Link className="underline" to={reviewRecordPath(id, project)}>
          {operatorCopy.openRecordedEvidence}
        </Link>
      </div>
      <p className="text-xs text-muted">
        {operatorCopy.recorded} {formatTime(item.run.created_at)}{" "}
        {operatorCopy.lastUpdated} {formatTime(item.run.updated_at)}
      </p>
      {item.source_run_id && (
        <p className="text-sm">
          {operatorCopy.missionSource}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => onRun(item.source_run_id!)}
          >
            {item.source_run_id.slice(0, 8)}
          </button>{" "}
          {operatorCopy.historicalAssociation}
        </p>
      )}
      <div className="text-sm">
        <h4 className="font-medium">{operatorCopy.recordedTasks}</h4>
        {!item.tasks.length ? (
          <p className="text-muted">{operatorCopy.noTasks}</p>
        ) : (
          <ul>
            {item.tasks.map((task) => (
              <li key={task.id}>
                {components[task.adapter] ?? task.adapter} ·{" "}
                {humanize(task.state)} · {formatTime(task.created_at)} ·{" "}
                {task.id.slice(0, 8)}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="text-sm">
        <h4 className="font-medium">{operatorCopy.diagnostics}</h4>
        {!item.diagnostic &&
          !item.hermes_phase &&
          !item.strix_outcome &&
          item.cleanup_confirmed === null &&
          cairn?.status !== "recorded" && (
            <p className="text-muted">{operatorCopy.noDiagnostics}</p>
          )}
        {item.diagnostic && (
          <p>
            {operatorCopy.engineDiagnostic} {humanize(item.diagnostic)}
          </p>
        )}
        {item.hermes_phase && (
          <p>
            {operatorCopy.hermesRecordedPhase} {humanize(item.hermes_phase)}
          </p>
        )}
        {item.strix_outcome && (
          <p>
            {operatorCopy.strixRecordedOutcome} {humanize(item.strix_outcome)}{" "}
            {operatorCopy.unverified}
          </p>
        )}
        {item.cleanup_confirmed !== null && (
          <p>
            {operatorCopy.strixCleanup}{" "}
            {item.cleanup_confirmed
              ? operatorCopy.cleanupConfirmed
              : operatorCopy.cleanupUnconfirmed}
          </p>
        )}
        {cairn?.status === "recorded" && (
          <p>
            {operatorCopy.cairnObservation}{" "}
            {formatTime(cairn.receipt.recorded_at)} {operatorCopy.unverified}
          </p>
        )}
      </div>
      <section
        className="text-sm"
        aria-label={operatorCopy.authorizationHistory}
      >
        <h4 className="font-medium">{operatorCopy.authorizationHistory}</h4>
        {!item.approvals.length && (
          <p className="text-muted">{operatorCopy.noAuthorizations}</p>
        )}
        <EventRows events={item.approvals} />
        {item.strix_grant_window && (
          <p>
            {operatorCopy.strixAuthorizationIssued}{" "}
            {formatTime(item.strix_grant_window.issued_at)}{" "}
            {operatorCopy.expiry}{" "}
            {formatTime(item.strix_grant_window.expires_at)}
          </p>
        )}
        {item.hermes_approval_states.map((approval, index) => (
          <p key={`${approval.expires_at}-${index}`}>
            {operatorCopy.hermesDecision} {humanize(approval.state)}{" "}
            {operatorCopy.expiry} {formatTime(approval.expires_at)}
          </p>
        ))}
      </section>
    </section>
  );
}

export function OperationalHistory({
  project,
  compact = false,
}: {
  project: string;
  compact?: boolean;
}) {
  const [offset, setOffset] = React.useState(0);
  const [runId, setRunId] = React.useState("");
  const knowledge = useReviewKnowledge(project);
  const events = useQuery({
    queryKey: ["argus-review", "operations", project, offset],
    queryFn: ({ signal }) =>
      reviewApi.operations(project, offset, pageSize + 1, signal),
    retry: false,
    meta: { disableToast: true },
  });
  const title = compact
    ? productCopy.recentActivity
    : operatorCopy.operationalHistory;
  return (
    <section
      aria-label={title}
      className={compact ? "flex min-w-0 flex-col gap-2" : panel}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{title}</h3>
        {!compact && (
          <BrandButton
            type="button"
            variant="secondary"
            isDisabled={events.isFetching}
            onClick={() => void events.refetch()}
          >
            {operatorCopy.refreshHistory}
          </BrandButton>
        )}
      </div>
      {!compact && (
        <p className="text-sm text-muted">{operatorCopy.historyScope}</p>
      )}
      {!compact && knowledge.isError && (
        <p role="alert" className="text-sm text-danger">
          {operatorCopy.linkedRunsLoadFailed}
        </p>
      )}
      {!compact && knowledge.data?.records.length ? (
        <label className="flex flex-col gap-1 text-sm">
          {operatorCopy.inspectRun}
          <select
            className={formControlFieldClassName}
            value={runId}
            onChange={(event) => setRunId(event.target.value)}
          >
            <option value="">{operatorCopy.chooseRun}</option>
            {knowledge.data.records.map(({ run }) => (
              <option key={run.id} value={run.id}>
                {run.project_id} · {humanize(run.action)} · {run.id.slice(0, 8)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {events.isError ? (
        <p role="alert" className="text-sm text-danger">
          {operatorCopy.historyLoadFailed}
        </p>
      ) : !events.data ? (
        <p role="status" className="text-sm text-muted">
          {operatorCopy.historyLoading}
        </p>
      ) : !events.data.length ? (
        <p className="text-sm text-muted">{operatorCopy.noActivity}</p>
      ) : (
        <EventRows
          events={events.data.slice(0, compact ? 3 : pageSize)}
          onRun={setRunId}
        />
      )}
      {!compact && (offset > 0 || (events.data?.length ?? 0) > pageSize) && (
        <div className="flex flex-wrap gap-2">
          <BrandButton
            type="button"
            variant="secondary"
            isDisabled={offset === 0}
            onClick={() => setOffset(offset - pageSize)}
          >
            {operatorCopy.newerEvents}
          </BrandButton>
          <BrandButton
            type="button"
            variant="secondary"
            isDisabled={(events.data?.length ?? 0) <= pageSize}
            onClick={() => setOffset(offset + pageSize)}
          >
            {operatorCopy.olderEvents}
          </BrandButton>
        </div>
      )}
      {runId && <RecordedRun project={project} id={runId} onRun={setRunId} />}
    </section>
  );
}

export function ReviewOperatorWorkspace({
  project,
  archived,
}: {
  project: string;
  archived: boolean;
}) {
  return (
    <details className="border-t border-border/50 py-3">
      <summary className="cursor-pointer text-sm font-medium text-muted">
        {operatorCopy.operatorWorkspace}
      </summary>
      <div className="flex flex-col gap-3 pt-3">
        <ReviewAssets project={project} archived={archived} />
        <OperationalHistory project={project} />
      </div>
    </details>
  );
}
