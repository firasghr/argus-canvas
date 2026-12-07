import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router";
import { reviewApi, type ReviewAttachment } from "#/api/review/review-api";
import { intelligenceCopy as copy } from "#/api/review/review-intelligence-copy";
import { BrandButton } from "#/components/features/settings/brand-button";
import { knowledgeSearchKey } from "./review-knowledge-search";

const MAX_BYTES = 12_000;
export const reviewTextExtensions = ".txt,.md,.csv,.json,.log";

export async function attachReviewTextFile(project: string, selected: File) {
  if (
    !selected.size ||
    selected.size > MAX_BYTES ||
    !/\.(txt|md|csv|json|log)$/i.test(selected.name)
  ) {
    throw new RangeError(copy.attachmentInvalid);
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: true,
    }).decode(await selected.arrayBuffer());
  } catch {
    throw new RangeError(copy.attachmentInvalid);
  }
  return reviewApi.attach(project, selected.name, text);
}

function AttachmentText({ project, id }: { project: string; id: string }) {
  const document = useQuery({
    queryKey: ["argus-review", "attachment", project, id],
    queryFn: ({ signal }) => reviewApi.attachment(project, id, signal),
    meta: { disableToast: true },
  });
  if (document.isError) return <p role="alert">{copy.attachmentReadFailed}</p>;
  if (!document.data) return <p role="status">{copy.loading}</p>;
  return (
    <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words text-xs">
      {document.data.body}
    </pre>
  );
}

function AttachmentEntry({
  project,
  item,
}: {
  project: string;
  item: ReviewAttachment;
}) {
  const anchor = `knowledge-attachment-${item.id}`;
  const { hash } = useLocation();
  const [open, setOpen] = React.useState(() => hash === `#${anchor}`);
  React.useEffect(() => {
    if (hash === `#${anchor}`) {
      setOpen(true);
      document.getElementById(anchor)?.scrollIntoView({ block: "nearest" });
    }
  }, [anchor, hash]);
  return (
    <details
      id={anchor}
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="rounded-lg border border-control px-3 py-2"
    >
      <summary className="cursor-pointer break-words">{item.filename}</summary>
      <p className="mb-2 break-all text-xs text-muted">
        {`${item.size_bytes} B · SHA-256 · ${item.sha256}`}
      </p>
      {open && <AttachmentText project={project} id={item.id} />}
    </details>
  );
}

export function ReviewAttachments({
  project,
  archived,
}: {
  project: string;
  archived: boolean;
}) {
  const client = useQueryClient();
  const input = React.useRef<HTMLInputElement>(null);
  const [file, setFile] = React.useState<File>();
  const key = ["argus-review", "attachments", project] as const;
  const attachments = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => reviewApi.attachments(project, signal),
    meta: { disableToast: true },
  });
  const add = useMutation({
    meta: { disableToast: true },
    mutationFn: (selected: File) => attachReviewTextFile(project, selected),
    onSuccess: async () => {
      if (input.current) input.current.value = "";
      setFile(undefined);
      await Promise.all([
        client.invalidateQueries({ queryKey: key }),
        client.invalidateQueries({ queryKey: knowledgeSearchKey(project) }),
      ]);
    },
  });
  return (
    <section
      aria-label={copy.attachments}
      className="flex flex-col gap-2 text-sm"
    >
      <h3 className="font-medium">{copy.attachments}</h3>
      <p className="text-xs text-muted">{copy.attachmentHelp}</p>
      {!archived && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (file) add.mutate(file);
          }}
        >
          <input
            ref={input}
            aria-label={copy.attachmentLabel}
            type="file"
            accept={reviewTextExtensions}
            disabled={add.isPending}
            onChange={(event) => {
              add.reset();
              setFile(event.target.files?.[0]);
            }}
          />
          <BrandButton
            type="submit"
            variant="secondary"
            isDisabled={!file || add.isPending}
          >
            {copy.attachmentAdd}
          </BrandButton>
        </form>
      )}
      {add.isError && (
        <p role="alert" className="text-danger">
          {add.error instanceof RangeError
            ? copy.attachmentInvalid
            : copy.attachmentFailed}
        </p>
      )}
      {attachments.isError && (
        <p role="alert" className="text-danger">
          {copy.attachmentReadFailed}
        </p>
      )}
      {attachments.data?.map((item) => (
        <AttachmentEntry key={item.id} project={project} item={item} />
      ))}
    </section>
  );
}
