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
    meta: { disableToast: true },
  });
  const data = report.data;
  return (
    <section aria-label={copy.report} className="flex flex-col gap-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">{copy.report}</h3>
        {data && (
          <BrandButton
            type="button"
            variant="secondary"
            isDisabled={download.isPending}
            onClick={() => download.mutate()}
          >
            {copy.reportExport}
          </BrandButton>
        )}
      </div>
      {(report.isError || download.isError) && (
        <p role="alert" className="text-danger">
          {copy.failed}
        </p>
      )}
      {data && (
        <>
          <p>
            {copy.integrity} · {integrityLabels[data.integrity]}
          </p>
          {data.replay_outcome && (
            <p className="text-muted">
              {copy.replayOutcome} · {data.replay_outcome}
            </p>
          )}
          <p className="text-muted">{copy.reportMeaning}</p>
          {data.truncated && <p className="text-muted">{copy.truncated}</p>}
          <section aria-label={copy.findings}>
            <h4 className="font-medium">{copy.findings}</h4>
            {data.findings.length === 0 ? (
              <p className="text-muted">{copy.noFindings}</p>
            ) : (
              <ul className="divide-y divide-border">
                {data.findings.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-1 break-words py-2"
                  >
                    <span>{`${item.id} · ${item.severity} · ${item.recorded_status}`}</span>
                    <span className="text-muted">
                      {item.synthetic_evidence
                        ? copy.synthetic
                        : copy.recordedEvidence}
                    </span>
                    {!item.links_intact && <span>{copy.incompleteLinks}</span>}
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
                  </li>
                ))}
              </ul>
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
                  <code>{`SHA-256 ${item.sha256}`}</code>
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
