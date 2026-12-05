import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import {
  reviewApi,
  reviewRecordPath,
  type KnowledgeDocument,
  type KnowledgeDocumentKind,
  type KnowledgeEntryKind,
  type ReviewKnowledge,
  type RunSummary,
} from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";
import { BrandButton } from "#/components/features/settings/brand-button";
import {
  formControlFieldClassName,
  formControlMultilineFieldClassName,
} from "#/utils/form-control-classes";
import { downloadBlob } from "#/utils/utils";
import { reviewConversationPath } from "#/utils/review-paths";
import {
  reviewKnowledgeKey,
  useReviewKnowledge,
  reviewSessionKey,
} from "#/hooks/query/use-review";
import { ReviewEvidencePicker } from "./review-evidence-picker";
import { ReviewAttachments } from "./review-attachments";
import { ProjectReviewAccounting } from "./review-model-controls";
import {
  knowledgeSearchKey,
  ReviewKnowledgeSearch,
} from "./review-knowledge-search";

const sectionClass =
  "flex flex-col gap-3 rounded-lg border border-control bg-base-secondary p-4";
const mutationMeta = { disableToast: true };

function DocumentEditor({
  project,
  kind,
  document,
  archived,
}: {
  project: string;
  kind: KnowledgeDocumentKind;
  document?: KnowledgeDocument;
  archived: boolean;
}) {
  const client = useQueryClient();
  const [edit, setEdit] = React.useState<{ body: string; revision: number }>();
  const label =
    kind === "objective" ? reviewCopy.objective : reviewCopy.reportDraft;
  const save = useMutation({
    meta: mutationMeta,
    mutationFn: (next: { body: string; revision: number }) =>
      reviewApi.saveDocument(project, kind, next.body, next.revision),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: reviewKnowledgeKey(project) }),
        client.invalidateQueries({ queryKey: knowledgeSearchKey(project) }),
      ]);
      setEdit(undefined);
    },
  });
  return (
    <form
      id={`knowledge-${kind}-${kind}`}
      className={sectionClass}
      onSubmit={(event) => {
        event.preventDefault();
        if (edit && !archived) save.mutate(edit);
      }}
    >
      <label className="flex flex-col gap-2 text-sm font-medium">
        {label}
        <textarea
          className={formControlMultilineFieldClassName}
          rows={kind === "objective" ? 3 : 6}
          maxLength={8000}
          disabled={save.isPending}
          readOnly={archived}
          value={edit?.body ?? document?.body ?? ""}
          onChange={(event) => {
            setEdit({
              body: event.target.value,
              revision: edit?.revision ?? document?.revision ?? 0,
            });
            save.reset();
          }}
        />
      </label>
      {document && (
        <p className="text-xs text-muted">
          {reviewCopy.revision} {document.revision} ·{" "}
          {new Date(document.updated_at).toLocaleString()}
        </p>
      )}
      {!archived && (
        <div className="flex flex-wrap items-center gap-3">
          <BrandButton
            type="submit"
            variant="secondary"
            isDisabled={!edit || save.isPending}
          >
            {kind === "objective"
              ? reviewCopy.saveObjective
              : reviewCopy.saveReport}
          </BrandButton>
          {save.isSuccess && (
            <span className="text-xs text-muted" role="status">
              {reviewCopy.draftSaved}
            </span>
          )}
          {save.isError && (
            <BrandButton
              type="button"
              variant="secondary"
              onClick={async () => {
                await client.invalidateQueries({
                  queryKey: reviewKnowledgeKey(project),
                });
                setEdit(undefined);
                save.reset();
              }}
            >
              {reviewCopy.reopenDraft}
            </BrandButton>
          )}
        </div>
      )}
      {save.isError && (
        <p className="text-sm text-danger" role="alert">
          {reviewCopy.draftConflict}
        </p>
      )}
    </form>
  );
}

function EvidenceReferences({
  project,
  records,
  sessions,
  archived,
}: {
  project: string;
  records: ReviewKnowledge["records"];
  sessions: { id: string; title: string }[];
  archived: boolean;
}) {
  const client = useQueryClient();
  const [picker, setPicker] = React.useState(false);
  const [run, setRun] = React.useState<RunSummary>();
  const [session, setSession] = React.useState("");
  const link = useMutation({
    meta: mutationMeta,
    mutationFn: (record: string) =>
      reviewApi.linkRecord(project, record, session || undefined),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: reviewKnowledgeKey(project) }),
        client.invalidateQueries({
          queryKey: reviewSessionKey(project, session),
        }),
      ]);
      setRun(undefined);
      setPicker(false);
    },
  });
  return (
    <section
      className={sectionClass}
      aria-label={reviewCopy.evidenceReferences}
    >
      <h3 className="text-sm font-medium">{reviewCopy.evidenceReferences}</h3>
      {records.length === 0 && (
        <p className="text-sm text-muted">{reviewCopy.noProjectEvidence}</p>
      )}
      {records.length > 0 && (
        <ul className="divide-y divide-border text-sm">
          {records.map((item) => (
            <li
              key={item.run.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2"
            >
              <Link
                className="break-all underline"
                to={reviewRecordPath(item.run.id, project)}
              >
                {item.run.project_id} · {item.run.id.slice(0, 8)}
              </Link>
              {item.sessions.map((conversation) => (
                <Link
                  key={conversation.id}
                  className="text-xs text-muted underline"
                  to={reviewConversationPath(conversation.id)}
                >
                  {conversation.title}
                </Link>
              ))}
            </li>
          ))}
        </ul>
      )}
      {!archived && (
        <div className="flex flex-wrap items-center gap-2">
          <BrandButton
            type="button"
            variant="secondary"
            isDisabled={link.isPending}
            onClick={() => {
              setPicker(!picker);
              setRun(undefined);
              link.reset();
            }}
          >
            {reviewCopy.linkFromLibrary}
          </BrandButton>
          {link.isError && (
            <span role="alert" className="text-sm text-danger">
              {reviewCopy.recordLinkFailed}
            </span>
          )}
        </div>
      )}
      {!archived && picker && (
        <>
          <ReviewEvidencePicker onSelect={setRun} />
          <label className="flex flex-col gap-2 text-sm">
            {reviewCopy.linkToSession}
            <select
              className={formControlFieldClassName}
              value={session}
              disabled={link.isPending}
              onChange={(event) => setSession(event.target.value)}
            >
              <option value="">{reviewCopy.projectOnly}</option>
              {sessions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
          {run && (
            <p className="break-all text-sm text-muted">
              {run.project_id} · {run.id.slice(0, 8)}
            </p>
          )}
          <BrandButton
            type="button"
            variant="primary"
            isDisabled={!run || link.isPending}
            onClick={() => {
              if (run) link.mutate(run.id);
            }}
          >
            {reviewCopy.linkRecord}
          </BrandButton>
        </>
      )}
    </section>
  );
}

function Journal({
  project,
  records,
  entries,
  archived,
}: {
  project: string;
  records: ReviewKnowledge["records"];
  entries: ReviewKnowledge["entries"];
  archived: boolean;
}) {
  const client = useQueryClient();
  const [kind, setKind] = React.useState<KnowledgeEntryKind>("note");
  const [body, setBody] = React.useState("");
  const [run, setRun] = React.useState("");
  const add = useMutation({
    meta: mutationMeta,
    mutationFn: () =>
      reviewApi.addKnowledgeEntry(project, kind, body, run || undefined),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: reviewKnowledgeKey(project) }),
        client.invalidateQueries({ queryKey: knowledgeSearchKey(project) }),
      ]);
      setBody("");
      setRun("");
    },
  });
  return (
    <section className={sectionClass} aria-label={reviewCopy.projectJournal}>
      <h3 className="text-sm font-medium">{reviewCopy.projectJournal}</h3>
      {!archived && (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (body.trim()) add.mutate();
          }}
        >
          <select
            className={formControlFieldClassName}
            aria-label={reviewCopy.projectJournal}
            value={kind}
            disabled={add.isPending}
            onChange={(event) =>
              setKind(
                event.target.value === "remediation" ? "remediation" : "note",
              )
            }
          >
            <option value="note">{reviewCopy.projectNote}</option>
            <option value="remediation">{reviewCopy.remediation}</option>
          </select>
          <label className="flex flex-col gap-2 text-sm">
            {kind === "note"
              ? reviewCopy.projectNote
              : reviewCopy.remediationSummary}
            <textarea
              className={formControlMultilineFieldClassName}
              rows={3}
              maxLength={4000}
              value={body}
              disabled={add.isPending}
              onChange={(event) => setBody(event.target.value)}
            />
          </label>
          {records.length > 0 && (
            <label className="flex flex-col gap-2 text-sm">
              {reviewCopy.journalEvidence}
              <select
                className={formControlFieldClassName}
                value={run}
                disabled={add.isPending}
                onChange={(event) => setRun(event.target.value)}
              >
                <option value="">{reviewCopy.noRelatedEvidence}</option>
                {records.map(({ run: record }) => (
                  <option key={record.id} value={record.id}>
                    {record.project_id} · {record.id.slice(0, 8)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <BrandButton
            type="submit"
            variant="secondary"
            isDisabled={!body.trim() || add.isPending}
          >
            {reviewCopy.saveEntry}
          </BrandButton>
          {add.isError && (
            <p role="alert" className="text-sm text-danger">
              {reviewCopy.knowledgeFailed}
            </p>
          )}
        </form>
      )}
      {entries.length > 0 && (
        <ol className="divide-y divide-border text-sm">
          {entries.map((item) => (
            <li
              id={`knowledge-${item.kind}-${item.sequence}`}
              key={item.sequence}
              className="flex flex-col gap-1 py-2"
            >
              <div className="flex flex-wrap gap-2 text-xs text-muted">
                <strong>
                  {item.kind === "note"
                    ? reviewCopy.projectNote
                    : reviewCopy.remediationSummary}
                </strong>
                <span>{new Date(item.created_at).toLocaleString()}</span>
                {item.run_id && (
                  <Link
                    className="underline"
                    to={reviewRecordPath(item.run_id, project)}
                  >
                    {item.run_id.slice(0, 8)}
                  </Link>
                )}
              </div>
              <p className="whitespace-pre-wrap break-words">{item.body}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function ReviewProjectKnowledge({
  project,
  sessions,
  archived,
}: {
  project: string;
  sessions: { id: string; title: string }[];
  archived: boolean;
}) {
  const knowledge = useReviewKnowledge(project);
  const download = useMutation({
    meta: mutationMeta,
    mutationFn: () => reviewApi.exportKnowledge(project),
    onSuccess: (blob) => downloadBlob(blob, `argus-project-${project}.json`),
  });
  if (!knowledge.data)
    return knowledge.isError ? (
      <p role="alert" className="text-sm text-danger">
        {reviewCopy.knowledgeLoadFailed}
      </p>
    ) : null;
  const { records, documents, entries } = knowledge.data;
  return (
    <section className="flex flex-col gap-3" aria-label={reviewCopy.knowledge}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-medium">{reviewCopy.knowledge}</h2>
        <BrandButton
          type="button"
          variant="secondary"
          isDisabled={download.isPending}
          onClick={() => download.mutate()}
        >
          {reviewCopy.exportProject}
        </BrandButton>
      </div>
      {download.isError && (
        <p role="alert" className="text-sm text-danger">
          {reviewCopy.exportFailed}
        </p>
      )}
      <ReviewKnowledgeSearch project={project} />
      <ReviewAttachments project={project} archived={archived} />
      <ProjectReviewAccounting project={project} archived={archived} />
      <DocumentEditor
        project={project}
        kind="objective"
        document={documents.objective}
        archived={archived}
      />
      <EvidenceReferences
        project={project}
        records={records}
        sessions={sessions}
        archived={archived}
      />
      <Journal
        project={project}
        records={records}
        entries={entries}
        archived={archived}
      />
      <DocumentEditor
        project={project}
        kind="report"
        document={documents.report}
        archived={archived}
      />
    </section>
  );
}
