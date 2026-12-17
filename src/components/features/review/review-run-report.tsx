import { ReviewDigest } from "./review-digest";
import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { reviewApi, type ReviewDisposition } from "#/api/review/review-api";
import {
  dispositionLabels,
  integrityLabels,
  managementCopy as copy,
} from "#/api/review/review-management-copy";
import { BrandButton } from "#/components/features/settings/brand-button";
import {
  formControlFieldClassName,
  formControlMultilineFieldClassName,
} from "#/utils/form-control-classes";
import { downloadBlob } from "#/utils/utils";
import { RunDetailsField } from "./strix/run-details-field";
import { IssueSeverity, IssueSeveritySummary } from "./strix/severity-summary";
import {
  ReviewCell,
  ReviewRow,
  ReviewStatus,
  ReviewTable,
} from "./review-table";
import { productCopy, severityLevels } from "#/api/review/review-product-copy";
import { reviewCopy } from "#/api/review/review-copy";
import { displaySuccessToast } from "#/utils/custom-toast-handlers";
import { ErrorAlert } from "#/components/shared/error-alert";
import styles from "./review-workspace.module.css";

export function ReviewRunReport({
  project,
  run,
}: {
  project: string;
  run: string;
}) {
  const client = useQueryClient();
  const [note, setNote] = React.useState("");
  const [disposition, setDisposition] =
    React.useState<ReviewDisposition>("follow_up");
  const key = ["argus-review", "report", project, run] as const;
  const report = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => reviewApi.report(project, run, signal),
    retry: false,
    meta: { disableToast: true },
  });
  const decision = useMutation({
    mutationFn: () =>
      reviewApi.addReportDecision(project, run, disposition, note),
    meta: { disableToast: true },
    onSuccess: async () => {
      setNote("");
      await client.invalidateQueries({ queryKey: key });
    },
  });
  const download = useMutation({
    mutationFn: async () =>
      downloadBlob(
        await reviewApi.exportReport(project, run),
        `argus-report-${run}.html`,
      ),
    onSuccess: () => displaySuccessToast(reviewCopy.exportReady),
    meta: { disableToast: true },
  });
  const data = report.data;
  const counts = Object.fromEntries(
    severityLevels.map((severity) => [
      severity,
      data?.findings.filter((item) => item.severity === severity).length ?? 0,
    ]),
  );
  return (
    <section
      aria-label={copy.report}
      className="flex min-w-0 flex-col gap-4 text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">{copy.report}</h3>
        {data && (
          <BrandButton
            type="button"
            variant="secondary"
            className={styles["review-control"]}
            isDisabled={
              download.isPending || decision.isPending || report.isError
            }
            onClick={() => download.mutate()}
          >
            {download.isPending ? copy.preparingHtml : copy.reportExport}
          </BrandButton>
        )}
      </div>
      {report.isPending && (
        <p role="status" className="text-muted">
          {copy.reportLoading}
        </p>
      )}
      {report.isError && (
        <div className="space-y-2">
          <ErrorAlert>{copy.reportLoadFailed}</ErrorAlert>
          <BrandButton
            type="button"
            variant="secondary"
            onClick={() => void report.refetch()}
          >
            {reviewCopy.retry}
          </BrandButton>
        </div>
      )}
      {download.isError && <ErrorAlert>{copy.reportExportFailed}</ErrorAlert>}
      {data && (
        <>
          <div className={`${styles["review-outline"]} space-y-3 p-4`}>
            <dl className="space-y-2.5">
              <RunDetailsField label={copy.integrity}>
                <ReviewStatus
                  tone={data.integrity === "checked" ? "success" : "warning"}
                >
                  {integrityLabels[data.integrity]}
                </ReviewStatus>
              </RunDetailsField>
              {data.replay_outcome && (
                <RunDetailsField label={copy.replayOutcome}>
                  {data.replay_outcome}
                </RunDetailsField>
              )}
            </dl>
            <p className="text-xs text-muted">{copy.reportMeaning}</p>
          </div>
          {data.truncated && <p className="text-muted">{copy.truncated}</p>}
          {data.findings.length > 0 && (
            <div className={`${styles["review-outline"]} p-4`}>
              <IssueSeveritySummary
                findings={counts}
                unit={productCopy.findings}
              />
            </div>
          )}
          <section aria-label={copy.findings} className="space-y-2">
            <h4 className="font-medium">{copy.findings}</h4>
            {data.findings.length === 0 ? (
              <p className="text-muted">{copy.noFindings}</p>
            ) : (
              <ReviewTable
                columns={[
                  productCopy.label,
                  productCopy.verification,
                  productCopy.references,
                ]}
              >
                {data.findings.map((item) => (
                  <ReviewRow key={item.id}>
                    <ReviewCell className="min-w-36">
                      <IssueSeverity severity={item.severity} />
                      <p className="mt-1 break-all font-mono text-xs text-muted">
                        {item.id}
                      </p>
                    </ReviewCell>
                    <ReviewCell className="min-w-32">
                      <ReviewStatus>{item.recorded_status}</ReviewStatus>
                      <p className="mt-1 text-xs text-muted">
                        {item.synthetic_evidence
                          ? copy.synthetic
                          : copy.recordedEvidence}
                      </p>
                      {!item.links_intact && (
                        <span>{copy.incompleteLinks}</span>
                      )}
                    </ReviewCell>
                    <ReviewCell>
                      <div className="flex flex-wrap gap-2">
                        {item.evidence_ids.map((reference) => (
                          <a
                            key={reference}
                            href={`#report-evidence-${reference}`}
                            className="underline"
                          >
                            {reference.slice(0, 8)}
                          </a>
                        ))}
                      </div>
                    </ReviewCell>
                  </ReviewRow>
                ))}
              </ReviewTable>
            )}
          </section>
          <section aria-label={copy.evidenceLinks}>
            <h4 className="font-medium">{copy.evidenceLinks}</h4>
            <ul className="divide-y divide-border">
              {data.evidence.map((item) => (
                <li
                  id={`report-evidence-${item.id}`}
                  key={item.id}
                  className="flex flex-col break-all py-2"
                >
                  <span>{`${item.id.slice(0, 8)} · ${item.kind} · ${item.source}`}</span>
                  <span className="text-muted">
                    {item.synthetic ? copy.synthetic : copy.recordedEvidence} ·{" "}
                    {new Date(item.collected_at).toLocaleString()}
                  </span>
                  <details className="mt-1 text-xs text-muted">
                    <summary className="cursor-pointer">
                      {productCopy.technicalDetails}
                    </summary>
                    <p>{productCopy.digest}</p>
                    <ReviewDigest digest={item.sha256} />
                  </details>
                </li>
              ))}
            </ul>
          </section>
          {data.remediation.length > 0 && (
            <section aria-label={copy.remediation}>
              <h4 className="font-medium">{copy.remediation}</h4>
              <ul className="divide-y divide-border">
                {data.remediation.map((entry) => (
                  <li key={entry.sequence} className="py-2">
                    <time
                      dateTime={entry.created_at}
                      className="text-xs text-muted"
                    >
                      {new Date(entry.created_at).toLocaleString()}
                    </time>
                    <p className="whitespace-pre-wrap break-words">
                      {entry.body}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-label={copy.decisions} className="flex flex-col gap-2">
            <h4 className="font-medium">{copy.decisions}</h4>
            {!data.archived && (
              <form
                className="flex flex-col gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (note.trim()) decision.mutate();
                }}
              >
                <label className="flex flex-col gap-1">
                  {copy.decisionChoice}
                  <select
                    value={disposition}
                    className={formControlFieldClassName}
                    onChange={(event) =>
                      setDisposition(event.target.value as ReviewDisposition)
                    }
                  >
                    {Object.entries(dispositionLabels).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  {copy.decisionNote}
                  <textarea
                    className={formControlMultilineFieldClassName}
                    maxLength={2000}
                    rows={3}
                    required
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </label>
                <div>
                  <BrandButton
                    type="submit"
                    variant="secondary"
                    isDisabled={!note.trim() || decision.isPending}
                  >
                    {copy.saveDecision}
                  </BrandButton>
                </div>
              </form>
            )}
            {decision.isSuccess && (
              <p role="status" className="text-muted">
                {copy.decisionSaved}
              </p>
            )}
            {decision.isError && (
              <p role="alert" className="text-danger">
                {copy.failed}
              </p>
            )}
            <ul className="divide-y divide-border">
              {data.decisions.map((entry) => (
                <li key={entry.sequence} className="py-2">
                  <strong>{dispositionLabels[entry.disposition]}</strong>
                  <time
                    dateTime={entry.created_at}
                    className="ml-2 text-xs text-muted"
                  >
                    {new Date(entry.created_at).toLocaleString()}
                  </time>
                  <p className="whitespace-pre-wrap break-words">
                    {entry.note}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </section>
  );
}
