import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import {
  reviewApi,
  type KnowledgeResult,
  type ProjectSource,
  type DiscussionSource,
} from "#/api/review/review-api";
import {
  intelligenceCopy as copy,
  knowledgeKindLabels,
} from "#/api/review/review-intelligence-copy";
import { BrandButton } from "#/components/features/settings/brand-button";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { projectPath } from "#/utils/project-paths";
import { reviewRecordPath } from "#/api/review/review-api";

export const MAX_REVIEW_SOURCES = 4;
export type SelectedReviewSource = ProjectSource & { label: string };
export const knowledgeSearchKey = (project: string) =>
  ["argus-review", "knowledge-search", project] as const;

function sourcePath(
  project: string,
  source:
    | Pick<DiscussionSource, "kind" | "id" | "session_id" | "run_id">
    | KnowledgeResult,
) {
  if (source.kind === "evidence_receipts" && source.run_id) {
    return reviewRecordPath(source.run_id, project);
  }
  if (source.kind === "assessment")
    return `${projectPath(project)}?view=findings&claim=${encodeURIComponent(source.id)}`;
  if (source.session_id) {
    const anchor =
      source.kind === "conversation_note" ? "review-note" : "review-turn";
    return `/conversations/${source.session_id}#${anchor}-${source.id}`;
  }
  return `${projectPath(project)}#knowledge-${source.kind}-${source.id}`;
}

function sourceLabel(
  source: Pick<DiscussionSource, "kind" | "label"> | KnowledgeResult,
) {
  const kind = knowledgeKindLabels[source.kind];
  return source.label && source.label !== source.kind
    ? `${kind} · ${source.label}`
    : kind;
}

export function ReviewKnowledgeSearch({
  project,
  context,
}: {
  project: string;
  context?: {
    selected: SelectedReviewSource[];
    onChange: (sources: SelectedReviewSource[]) => void;
  };
}) {
  const [draft, setDraft] = React.useState("");
  const [criterion, setCriterion] = React.useState<{
    text: string;
    offset: number;
  } | null>(context ? { text: "", offset: 0 } : null);
  const results = useQuery({
    queryKey: [...knowledgeSearchKey(project), Boolean(context), criterion],
    queryFn: ({ signal }) =>
      reviewApi.searchKnowledge(
        project,
        criterion?.text ?? "",
        criterion?.offset ?? 0,
        Boolean(context),
        signal,
      ),
    enabled: criterion !== null,
    meta: { disableToast: true },
  });
  return (
    <section aria-label={copy.search} className="flex flex-col gap-3">
      {context && <p className="text-xs text-muted">{copy.sourcePickerHelp}</p>}
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setCriterion({ text: draft, offset: 0 });
        }}
      >
        <input
          type="search"
          aria-label={copy.search}
          placeholder={copy.search}
          maxLength={160}
          value={draft}
          className={formControlFieldClassName}
          onChange={(event) => setDraft(event.target.value)}
        />
        <BrandButton type="submit" variant="secondary">
          {copy.searchSubmit}
        </BrandButton>
      </form>
      {criterion && results.isPending && <p role="status">{copy.loading}</p>}
      {results.isError && (
        <p role="alert" className="text-sm text-danger">
          {copy.searchFailed}
        </p>
      )}
      {results.data?.items.length === 0 && (
        <p className="text-sm text-muted">{copy.noMatches}</p>
      )}
      {results.data && results.data.items.length > 0 && (
        <ul className="max-h-72 divide-y divide-border overflow-auto rounded-lg border border-control px-3">
          {results.data.items.map((item) => {
            const key = `${item.kind}-${item.id}`;
            const selected = context?.selected.find(
              (source) => source.kind === item.kind && source.id === item.id,
            );
            return (
              <li key={key} className="flex flex-col gap-1 py-2 text-sm">
                <Link
                  className="w-fit underline"
                  to={sourcePath(project, item)}
                >
                  {sourceLabel(item)}
                </Link>
                {item.kind === "discussion_question" &&
                  item.status !== "complete" && (
                    <span className="text-xs text-muted">
                      {copy.unresolvedQuestion} · {item.status}
                    </span>
                  )}
                <p className="whitespace-pre-wrap break-words text-xs text-muted">
                  {item.preview}
                </p>
                {context &&
                  item.kind !== "discussion_question" &&
                  item.kind !== "model_response" && (
                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={Boolean(selected)}
                        disabled={
                          !selected &&
                          context.selected.length >= MAX_REVIEW_SOURCES
                        }
                        onChange={() =>
                          context.onChange(
                            selected
                              ? context.selected.filter(
                                  (source) => source !== selected,
                                )
                              : [
                                  ...context.selected,
                                  {
                                    kind: item.kind as ProjectSource["kind"],
                                    id: item.id,
                                    version: item.version,
                                    label: sourceLabel(item),
                                  },
                                ],
                          )
                        }
                      />
                      {sourceLabel(item)}
                    </label>
                  )}
              </li>
            );
          })}
        </ul>
      )}
      {criterion &&
        (criterion.offset > 0 || results.data?.next_offset != null) && (
          <div className="flex gap-2">
            {criterion.offset > 0 && (
              <BrandButton
                type="button"
                variant="secondary"
                onClick={() =>
                  setCriterion({ ...criterion, offset: criterion.offset - 20 })
                }
              >
                {copy.previous}
              </BrandButton>
            )}
            {results.data?.next_offset != null && (
              <BrandButton
                type="button"
                variant="secondary"
                onClick={() =>
                  setCriterion({
                    ...criterion,
                    offset: criterion.offset + 20,
                  })
                }
              >
                {copy.next}
              </BrandButton>
            )}
          </div>
        )}
    </section>
  );
}

export function ReviewDiscussionSources({
  project,
  sources,
  complete,
  answer,
}: {
  project: string;
  sources: DiscussionSource[] | null | undefined;
  complete: boolean;
  answer?: string | null;
}) {
  if (!sources?.length) return null;
  // A bracketed number is model-written text. It does not establish that a
  // source is accurate or that the passage actually supports the statement.
  const prose = (answer ?? "")
    .replace(
      /^[ \t]*(?:```|~~~)[^\n]*\n[\s\S]*?^[ \t]*(?:```|~~~)[^\n]*$/gm,
      "",
    )
    .replace(/`[^`\n]+`/g, "");
  const written = Array.from(
    new Set(
      Array.from(prose.matchAll(/\[(\d+)\](?!\()/g), (match) =>
        Number(match[1]),
      ),
    ),
  );
  const supplied = new Set(sources.map((source) => source.number));
  const partial = sources.some((source) => source.truncated);
  const uncited = complete && !written.some((number) => supplied.has(number));
  const unknown = written.filter((number) => !supplied.has(number));
  return (
    <details className="min-w-0 max-w-full" data-testid="review-references">
      <summary className="cursor-pointer hover:text-contrast">
        {sources.length}{" "}
        {sources.length === 1 ? copy.reference : copy.references}
        {partial && (
          <span className="ml-2 text-warning">{copy.partialContext}</span>
        )}
        {uncited && (
          <span className="ml-2 text-warning">{copy.noSourceNumbers}</span>
        )}
      </summary>
      <div className="mt-2 space-y-2 rounded-lg bg-surface-raised p-3 text-muted">
        <p className="font-medium text-contrast">
          {complete ? copy.providedSources : copy.selectedSources}
        </p>
        {partial && <p>{copy.truncatedContextHelp}</p>}
        {uncited && <p>{copy.checkSourcesHelp}</p>}
        {unknown.length > 0 && (
          <p>
            {copy.unmatchedReferences(
              unknown.map((number) => `[${number}]`).join(", "),
            )}
          </p>
        )}
        <ol className="space-y-3">
          {sources.map((source) => (
            <li key={source.number} className="break-words">
              <Link
                className="text-contrast underline"
                to={sourcePath(project, source)}
              >
                {`[${source.number}] ${sourceLabel(source)}`}
              </Link>
              {written.includes(source.number) && (
                <span>{` · ${copy.modelMention}`}</span>
              )}
              {source.truncated && <span> · {copy.excerpt}</span>}
              {source.excerpt && (
                <p className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap">
                  {source.excerpt}
                </p>
              )}
              <details className="mt-1">
                <summary className="cursor-pointer">
                  {copy.technicalDetails}
                </summary>
                <code className="block break-all">
                  {copy.digestLabel} · {source.excerpt_sha256}
                </code>
              </details>
            </li>
          ))}
        </ol>
      </div>
    </details>
  );
}
