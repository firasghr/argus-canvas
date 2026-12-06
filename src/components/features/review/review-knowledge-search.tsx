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

const MAX_SOURCES = 4;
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
    selected: ProjectSource[];
    onChange: (sources: ProjectSource[]) => void;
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
                          !selected && context.selected.length >= MAX_SOURCES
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
}: {
  project: string;
  sources: DiscussionSource[] | null | undefined;
  complete: boolean;
}) {
  if (!sources)
    return <p className="text-xs text-muted">{copy.legacySources}</p>;
  return (
    <details className="mt-2 rounded-lg border border-control px-3 py-2 text-xs text-muted">
      <summary className="cursor-pointer text-foreground">
        {complete ? copy.sources : copy.attemptedSources}
      </summary>
      <ol className="mt-2 flex flex-col gap-2">
        {sources.map((source) => (
          <li key={source.number} className="break-words">
            <Link className="underline" to={sourcePath(project, source)}>
              {`[${source.number}] ${sourceLabel(source)}`}
            </Link>
            {source.truncated && <span> · {copy.excerpt}</span>}
            <div
              className="break-all"
              title={source.version ? copy.earlierRevision : undefined}
            >
              {`SHA-256 · ${source.excerpt_sha256}`}
            </div>
            {source.excerpt && (
              <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words">
                {source.excerpt}
              </pre>
            )}
          </li>
        ))}
      </ol>
    </details>
  );
}
