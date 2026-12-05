import React from "react";
import type { RunRecords } from "#/api/review/review-api";
import { productCopy as copy } from "#/api/review/review-product-copy";
import { BrandButton } from "#/components/features/settings/brand-button";
import { formControlFieldClassName } from "#/utils/form-control-classes";

type Graph = Extract<NonNullable<RunRecords["cairn"]>, { status: "recorded" }>;
const rowHeight = 31;
const width = 620;

export function ReviewCairnGraph({ graph }: { graph: Graph }) {
  const [selected, setSelected] = React.useState("");
  const rows = Math.max(graph.facts.length, graph.intents.length, 5);
  const height = (rows + 1) * rowHeight;
  const [viewport, setViewport] = React.useState({ x: 0, y: 0, zoom: 1 });
  const facts = graph.facts.map((item, index) => ({
    key: item.cairn_id,
    x: 100,
    y: (index + 1) * rowHeight,
    kind: copy.fact,
    digest: item.description_sha256,
  }));
  const intents = graph.intents.map((item, index) => ({
    key: item.cairn_id,
    x: 394,
    y: (index + 1) * rowHeight,
    kind: copy.intent,
    digest: item.description_sha256,
  }));
  const nodes = [...facts, ...intents];
  const byId = new Map(nodes.map((node) => [node.key, node]));
  const focused = byId.get(selected);
  const previous = graph.previous_fact_digests?.find(
    (fact) => fact.cairn_id === selected,
  );
  const relationship = graph.intents.find((item) => item.cairn_id === selected);
  const show = (value: string) => setSelected(value);
  const pan = (x: number, y: number) =>
    setViewport((previous) => ({
      ...previous,
      x: previous.x + (x * width) / previous.zoom,
      y: previous.y + (y * height) / previous.zoom,
    }));
  const zoom = (delta: number) =>
    setViewport((previous) => {
      const next = Math.max(1, Math.min(16, previous.zoom + delta));
      return {
        x: previous.x + (width * (1 / previous.zoom - 1 / next)) / 2,
        y: previous.y + (height * (1 / previous.zoom - 1 / next)) / 2,
        zoom: next,
      };
    });

  return (
    <section aria-label={copy.graph} className="flex min-w-0 flex-col gap-2">
      <h4 className="font-medium">{copy.graph}</h4>
      <div className="flex flex-wrap gap-2">
        {(
          [
            [copy.zoomIn, () => zoom(0.75)],
            [copy.zoomOut, () => zoom(-0.75)],
            [copy.panLeft, () => pan(-0.15, 0)],
            [copy.panRight, () => pan(0.15, 0)],
            [copy.panUp, () => pan(0, -0.15)],
            [copy.panDown, () => pan(0, 0.15)],
            [copy.fit, () => setViewport({ x: 0, y: 0, zoom: 1 })],
          ] as const
        ).map(([title, action]) => (
          <BrandButton
            key={title}
            type="button"
            variant="secondary"
            onClick={action}
          >
            {title}
          </BrandButton>
        ))}
      </div>
      <svg
        className="h-64 w-full rounded-lg border border-control bg-base-secondary"
        aria-hidden
        viewBox={`${viewport.x} ${viewport.y} ${width / viewport.zoom} ${height / viewport.zoom}`}
      >
        <defs>
          <marker
            id="cairn-arrow"
            orient="auto"
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
          >
            <path d="M 0 0 L 6 3 L 0 6 Z" fill="currentColor" />
          </marker>
        </defs>
        {graph.intents.map((edge) => {
          const intent = byId.get(edge.cairn_id);
          if (!intent) return null;
          const target = edge.destination_id && byId.get(edge.destination_id);
          return (
            <g key={edge.cairn_id} className="text-muted" stroke="currentColor">
              {edge.source_ids.slice(0, 12).map((id) => {
                const source = byId.get(id);
                return (
                  source && (
                    <line
                      key={id}
                      x1={source.x + 58}
                      y1={source.y}
                      x2={intent.x - 58}
                      y2={intent.y}
                      markerEnd="url(#cairn-arrow)"
                    />
                  )
                );
              })}
              {target ? (
                <path
                  fill="none"
                  d={`M ${intent.x + 58} ${intent.y} Q 580 ${intent.y + 17} ${target.x + 58} ${target.y + 7}`}
                  markerEnd="url(#cairn-arrow)"
                />
              ) : (
                <line
                  x1={intent.x + 58}
                  y1={intent.y}
                  x2={560}
                  y2={intent.y}
                  strokeDasharray="4 4"
                />
              )}
            </g>
          );
        })}
        {nodes.map((node) => (
          <g
            key={node.key}
            onClick={() => show(node.key)}
            className="cursor-pointer text-foreground"
          >
            <rect
              x={node.x - 58}
              y={node.y - 10}
              width="116"
              height="20"
              rx={node.kind === copy.intent ? 10 : 2}
              strokeDasharray={node.kind === copy.intent ? "3 2" : undefined}
              stroke="currentColor"
              strokeWidth={node.key === selected ? 3 : 1}
              className="fill-base-secondary"
            />
            <text
              x={node.x}
              y={node.y + 4}
              textAnchor="middle"
              fill="currentColor"
              fontSize="11"
            >
              {node.key}
            </text>
          </g>
        ))}
      </svg>
      <label className="flex flex-col gap-1">
        {copy.graphNode}
        <select
          aria-label={copy.graphNode}
          className={formControlFieldClassName}
          value={selected}
          onChange={(event) => show(event.target.value)}
        >
          <option value="">{copy.choose}</option>
          {nodes.map((node) => (
            <option
              value={node.key}
              key={node.key}
            >{`${node.kind} · ${node.key}`}</option>
          ))}
        </select>
      </label>
      {focused && (
        <div
          className="flex flex-col gap-1 rounded-lg border border-control p-3 text-xs"
          role="status"
        >
          <strong>{`${focused.kind} · ${focused.key} · ${graph.receipt.verification ?? "unverified"}`}</strong>
          <p>{`${graph.receipt.project_id} · #${graph.receipt.sequence} · ${new Date(graph.receipt.recorded_at).toLocaleString()}`}</p>
          <code className="break-all">{`${copy.original} · SHA-256 ${focused.digest}`}</code>
          {previous && (
            <code className="break-all">{`${copy.superseded} · SHA-256 ${previous.description_sha256}`}</code>
          )}
          {graph.changed_fact_ids?.includes(focused.key) && (
            <p>{copy.changed}</p>
          )}
          {relationship && (
            <p>{`${relationship.source_ids.join(", ")} → ${relationship.destination_id ?? copy.openEndpoint}`}</p>
          )}
        </div>
      )}
    </section>
  );
}
