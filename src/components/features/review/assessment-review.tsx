import { assessmentCopy as words } from "#/api/review/assessment-copy";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { ChevronDown, Download, FileUp } from "lucide-react";
import {
  reviewApi,
  type ImportedClaim,
  type Assessment,
  type ReviewAsset,
} from "#/api/review/review-api";
import { BrandButton } from "#/components/features/settings/brand-button";
import { downloadBlob } from "#/utils/utils";
import { formControlFieldClassName as field } from "#/utils/form-control-classes";
import { productPath } from "./review-project-navigation";
import styles from "./review-workspace.module.css";

const labels: Record<string, string> = {
  investigate: "Investigate",
  remediate: "Plan remediation",
  unsupported: "Unsupported",
  retest: "Request retest",
  accepted_risk: "Accept risk",
};
const queryKey = (project: string) =>
  ["argus-review", "assessments", project] as const;
function useRefresh(project: string) {
  const cache = useQueryClient();
  return () =>
    Promise.all(
      ["assessments", "knowledge-search", "operations", "audit"].map((kind) =>
        cache.invalidateQueries({ queryKey: ["argus-review", kind, project] }),
      ),
    );
}
export function AssessmentExport({ project }: { project: string }) {
  const save = useMutation({
    mutationFn: async () =>
      downloadBlob(
        await reviewApi.exportAssessments(project),
        "argus-assessment.html",
      ),
    meta: { disableToast: true },
  });
  return (
    <div>
      <BrandButton
        type="button"
        variant="secondary"
        isDisabled={save.isPending}
        startContent={<Download className="size-4" />}
        onClick={() => save.mutate()}
      >
        {" "}
        {words.exportReport}{" "}
      </BrandButton>
      {save.isError && <p role="alert"> {words.exportFailed} </p>}
    </div>
  );
}
function ImportForm({
  project,
  assets,
  onFinish,
}: {
  project: string;
  assets: ReviewAsset[];
  onFinish: (message: string) => void;
}) {
  const refresh = useRefresh(project);
  const upload = useMutation({
    meta: { disableToast: true },
    mutationFn: async (data: FormData) => {
      const file = data.get("file");
      const asset = assets.find((a) => a.id === data.get("asset"));
      if (!(file instanceof File) || file.size > 12000 || !asset) throw Error();
      const sarif = new TextDecoder("utf-8", {
        fatal: true,
        ignoreBOM: true,
      }).decode(await file.arrayBuffer());
      const body = {
        asset_id: asset.id,
        asset_revision: asset.revision,
        revision: String(data.get("revision")).trim(),
        synthetic: data.has("synthetic"),
        collected_at: new Date(String(data.get("collected"))).toISOString(),
        sarif,
      };
      if (new TextEncoder().encode(JSON.stringify(body)).length > 32000)
        throw Error();
      return reviewApi.importAssessment(project, body);
    },
    onSuccess: async (result) => {
      await refresh();
      onFinish(
        result.reused
          ? "Already imported for this asset. Original attribution retained."
          : "Assessment imported. Review each unverified claim below.",
      );
    },
  });
  if (!assets.length)
    return (
      <Link className="underline" to={productPath(project, "assets")}>
        {" "}
        {words.needAsset}{" "}
      </Link>
    );
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        upload.mutate(new FormData(e.currentTarget));
      }}
    >
      <p className="text-xs text-muted"> {words.formatHelp} </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          {" "}
          {words.asset}{" "}
          <select className={field} name="asset" required defaultValue="">
            <option value="" disabled>
              {" "}
              {words.selectAsset}{" "}
            </option>
            {assets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} · {a.reference}
              </option>
            ))}
          </select>
        </label>
        <label>
          {" "}
          {words.revision}{" "}
          <input
            className={field}
            name="revision"
            placeholder={words.build}
            maxLength={120}
            required
          />
        </label>
        <label>
          {" "}
          {words.collected}{" "}
          <input
            type="datetime-local"
            className={field}
            required
            name="collected"
          />
        </label>
        <label>
          {" "}
          {words.file}{" "}
          <input
            className={field}
            type="file"
            name="file"
            required
            accept=".sarif,.json"
          />
        </label>
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="synthetic" /> {words.synthetic}{" "}
      </label>
      <BrandButton
        variant="primary"
        type="submit"
        isDisabled={upload.isPending}
      >
        {" "}
        {words.importReport}{" "}
      </BrandButton>
      {upload.isError && <p role="alert"> {words.importFailed} </p>}
    </form>
  );
}
function ClaimDetail({
  project,
  item,
  claim,
  readOnly,
}: {
  project: string;
  item: Assessment;
  claim: ImportedClaim;
  readOnly: boolean;
}) {
  const refresh = useRefresh(project);
  const [note, setNote] = useState("");
  const [disposition, setDisposition] = useState("");
  const save = useMutation({
    meta: { disableToast: true },
    mutationFn: () =>
      reviewApi.decideClaim(project, claim.id, {
        revision: claim.history.length,
        disposition,
        note,
      }),
    onSuccess: async () => {
      await refresh();
      setNote("");
      setDisposition("");
    },
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    if (disposition && !save.isPending) save.mutate();
  }
  return (
    <div className="space-y-3 break-words px-4 pb-4">
      <p className="whitespace-pre-wrap">{claim.message}</p>
      <p className="text-xs text-muted">
        {" "}
        {words.level} {claim.level} {words.confidence} {claim.confidence} ·{" "}
        {claim.path ?? words.missing}
        {claim.line ? `:${claim.line}` : ""}
      </p>
      {claim.duplicate_of && (
        <Link
          className="underline"
          to={`${productPath(project, "findings")}&claim=${claim.duplicate_of}`}
        >
          {" "}
          {words.previous}{" "}
        </Link>
      )}
      <details className="text-xs text-muted">
        <summary className="cursor-pointer"> {words.attribution} </summary>
        <dl className="mt-2 space-y-1">
          <dt>
            {item.asset.name} · {item.asset.reference}
          </dt>
          <dd>
            {item.asset.owner || words.owner} ·{" "}
            {item.asset.authorization_reference}
          </dd>
          <dd>
            {item.tool} · {item.revision} {words.result} {claim.ordinal}
          </dd>
          <dd>
            {" "}
            {words.collectedLabel} {item.collected_at} {words.imported}{" "}
            {item.imported_at}
          </dd>
          <dd className="break-all font-mono">
            {" "}
            {words.hash} {item.sha256}
          </dd>
          <dd>
            {" "}
            {words.claim} {claim.id}
          </dd>
        </dl>
      </details>
      <p className="text-xs text-muted">
        {" "}
        {words.inChat}{" "}
        <Link className="underline" to={productPath(project, "chat")}>
          {" "}
          {words.chat}{" "}
        </Link>{" "}
        {words.searchFor} {claim.rule} {words.excerpts}{" "}
      </p>
      {claim.history.map((entry) => (
        <div className="border-l-2 pl-3" key={entry.revision}>
          <p className="text-xs text-muted">
            {labels[entry.disposition]} ·{" "}
            {new Date(entry.created_at).toLocaleString()}
          </p>
          <p className="whitespace-pre-wrap">{entry.note}</p>
        </div>
      ))}
      {!readOnly && (
        <form onSubmit={submit} className="space-y-2">
          <label>
            {" "}
            {words.decision}{" "}
            <select
              required
              disabled={save.isPending}
              value={disposition}
              onChange={(e) => setDisposition(e.target.value)}
              className={field}
            >
              <option value="" disabled>
                {words.chooseDecision}
              </option>
              {Object.entries(labels).map(([id, text]) => (
                <option key={id} value={id}>
                  {text}
                </option>
              ))}
            </select>
          </label>
          <label>
            {" "}
            {words.rationale}{" "}
            <textarea
              required
              maxLength={1000}
              className={field}
              disabled={save.isPending}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <BrandButton
            variant="primary"
            type="submit"
            isDisabled={save.isPending || !disposition || !note.trim()}
          >
            {" "}
            {words.save}{" "}
          </BrandButton>
          {save.isError && <p role="alert"> {words.saveFailed} </p>}
        </form>
      )}
    </div>
  );
}

export function AssessmentReview({ project }: { project: string }) {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("");
  const data = useQuery({
    queryKey: queryKey(project),
    queryFn: ({ signal }) => reviewApi.assessments(project, signal),
    meta: { disableToast: true },
  });
  const assets = useQuery({
    queryKey: ["argus-review", "assets", project],
    queryFn: ({ signal }) => reviewApi.assets(project, signal),
    enabled: open,
  });
  const items = data.data?.imports ?? [];
  const all = items.flatMap((item) =>
    item.claims.map((claim) => ({ item, claim })),
  );
  const readOnly = Boolean(data.data?.project.archived_at);
  const match = all.filter(({ item, claim }) =>
    [
      item.asset.name,
      item.tool,
      item.revision,
      claim.rule,
      claim.message,
      claim.path,
      claim.severity,
      claim.history.at(-1)?.disposition,
    ]
      .join(" ")
      .toLowerCase()
      .includes(filter.trim().toLowerCase()),
  );
  const active = params.get("claim");
  return (
    <section
      aria-label={words.region}
      className={`${styles["review-outline"]} space-y-3 p-4`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">
          {" "}
          {words.heading} {all.length}
        </h3>
        <div className="flex flex-wrap gap-2">
          {all.length > 0 && <AssessmentExport project={project} />}
          {!readOnly && (
            <BrandButton
              type="button"
              variant="secondary"
              startContent={<FileUp className="size-4" />}
              onClick={() => {
                setOpen(!open);
                setMessage("");
              }}
            >
              {open ? words.cancel : words.upload}
            </BrandButton>
          )}
        </div>
      </div>
      <p className="text-xs text-muted"> {words.caution} </p>
      {data.isPending && <p role="status"> {words.loading} </p>}
      {data.isError && (
        <button type="button" onClick={() => data.refetch()}>
          {" "}
          {words.retry}{" "}
        </button>
      )}
      {open &&
        !readOnly &&
        (assets.data ? (
          <ImportForm
            project={project}
            assets={assets.data.filter((a) => !a.retired_at)}
            onFinish={(text) => {
              setOpen(false);
              setFilter("");
              setMessage(text);
            }}
          />
        ) : (
          <p>{assets.isError ? words.assetsError : words.loadingAssets}</p>
        ))}
      {message && <p role="status">{message}</p>}
      {all.length > 0 && (
        <input
          type="search"
          aria-label={words.filter}
          placeholder={words.placeholder}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className={field}
        />
      )}
      {filter && !match.length && <p> {words.noMatch} </p>}
      {match.map(({ item, claim }) => {
        const selected = active === claim.id;
        const current = claim.history.at(-1);
        return (
          <article key={claim.id} className={styles["review-outline"]}>
            <button
              type="button"
              className="flex w-full flex-wrap items-center gap-3 p-4 text-left hover:bg-tertiary"
              aria-expanded={selected}
              onClick={() => {
                const next = new URLSearchParams(params);
                if (selected) next.delete("claim");
                else next.set("claim", claim.id);
                setParams(next, { replace: true });
              }}
            >
              <ChevronDown
                className={selected ? "size-4" : "size-4 -rotate-90"}
              />
              <span className="min-w-0 flex-1 break-words">
                <strong>{claim.rule}</strong> · {item.asset.name}
                <span className="block text-xs text-muted">
                  {item.tool} · {item.revision} {words.number} {claim.ordinal}
                  {item.synthetic ? words.tag : ""}
                </span>
              </span>
              {claim.duplicate_of && (
                <span className="text-xs"> {words.duplicate} </span>
              )}
              <span className="text-xs capitalize">{claim.severity}</span>
              <span className="rounded-md bg-tertiary px-2 py-1 text-xs">
                {current ? labels[current.disposition] : words.open}
              </span>
            </button>
            {selected && (
              <ClaimDetail
                project={project}
                item={item}
                claim={claim}
                readOnly={readOnly}
              />
            )}
          </article>
        );
      })}
    </section>
  );
}
