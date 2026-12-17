import React from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Maximize,
  Minus,
  Plus,
} from "lucide-react";
import type { RunRecords } from "#/api/review/review-api";
import { productCopy as copy } from "#/api/review/review-product-copy";
import { BrandButton } from "#/components/features/settings/brand-button";
import { ChatActionTooltip } from "#/components/features/chat/chat-action-tooltip";
import { formControlFieldClassName } from "#/utils/form-control-classes";
import { cn } from "#/utils/utils";
import { ReviewStatus } from "./review-table";

type Graph = Extract<NonNullable<RunRecords["cairn"]>, { status: "recorded" }>;
const rowHeight = 47;
const width = 620;

export function ReviewCairnGraph({ graph }: { graph: Graph }) {
  const id = React.useId();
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
  const related = new Set<string>();
  for (const edge of graph.intents) {
    if (edge.cairn_id === selected) {
      for (const source of edge.source_ids) related.add(source);
      if (edge.destination_id) related.add(edge.destination_id);
    } else if (
      edge.source_ids.includes(selected) ||
      edge.destination_id === selected
    )
      related.add(edge.cairn_id);
  }
  const show = (value: string) => {
    setSelected(value);
    const node = byId.get(value);
    if (!node) {
      setViewport({ x: 0, y: 0, zoom: 1 });
      return;
    }
    const scale = Math.max(1, Math.min(16, height / 350));
    setViewport({
      x: Math.max(
        0,
        Math.min(width - width / scale, node.x - width / (2 * scale)),
      ),
      y: Math.max(
        0,
        Math.min(height - height / scale, node.y - height / (2 * scale)),
      ),
      zoom: scale,
    });
  };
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
    <section aria-label={copy.graph} className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="font-semibold text-contrast">{copy.graph}</h4>
        <div className="flex flex-wrap items-center gap-2">
          <ReviewStatus tone="info">{copy.fact}</ReviewStatus>
          <ReviewStatus tone="warning">{copy.intent}</ReviewStatus>
          <ReviewStatus>{copy.openEndpoint}</ReviewStatus>
        </div>
      </div>
      {/* Dot grid and compact controls adapted from Strix AgentGraph.tsx at
          6b7ae2ebe4d47037a927aade23265ff4e4f27e84 (Apache-2.0). */}
      <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface-deep">
        <div className="flex flex-wrap items-center gap-1 border-b border-border bg-surface p-2">
          {(
            [
              [copy.zoomIn, Plus, () => zoom(0.75)],
              [copy.zoomOut, Minus, () => zoom(-0.75)],
              [copy.panLeft, ArrowLeft, () => pan(-0.15, 0)],
              [copy.panRight, ArrowRight, () => pan(0.15, 0)],
              [copy.panUp, ArrowUp, () => pan(0, -0.15)],
              [copy.panDown, ArrowDown, () => pan(0, 0.15)],
              [copy.fit, Maximize, () => setViewport({ x: 0, y: 0, zoom: 1 })],
            ] as const
          ).map(([title, Icon, action]) => (
            <ChatActionTooltip key={title} tooltip={title} ariaLabel={title}>
              <BrandButton
                type="button"
                variant="secondary"
                ariaLabel={title}
                onClick={action}
              >
                <Icon className="size-4" aria-hidden />
              </BrandButton>
            </ChatActionTooltip>
          ))}
        </div>
        <svg
          className="h-72 w-full"
          aria-hidden
          viewBox={`${viewport.x} ${viewport.y} ${width / viewport.zoom} ${height / viewport.zoom}`}
        >
          <defs>
            <pattern
              id={`${id}-grid`}
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="0.9" className="fill-muted opacity-35" />
            </pattern>
            <marker
              id={`${id}-arrow`}
              orient="auto"
              markerWidth="6"
              markerHeight="6"
              refX="5"
              refY="3"
            >
              <path d="M 0 0 L 6 3 L 0 6 Z" fill="currentColor" />
            </marker>
          </defs>
          <rect
            x={viewport.x}
            y={viewport.y}
            width={width / viewport.zoom}
            height={height / viewport.zoom}
            fill={`url(#${id}-grid)`}
          />
          {graph.intents.map((edge) => {
            const intent = byId.get(edge.cairn_id);
            if (!intent) return null;
            const target = edge.destination_id && byId.get(edge.destination_id);
            return (
              <g
                key={edge.cairn_id}
                className="text-muted"
                stroke="currentColor"
              >
                {edge.source_ids.slice(0, 12).map((sourceId) => {
                  const source = byId.get(sourceId);
                  return (
                    source && (
                      <line
                        key={sourceId}
                        x1={source.x + 58}
                        y1={source.y}
                        x2={intent.x - 58}
                        y2={intent.y}
                        markerEnd={`url(#${id}-arrow)`}
                      />
                    )
                  );
                })}
                {target ? (
                  <path
                    fill="none"
                    d={`M ${intent.x + 58} ${intent.y} Q 580 ${intent.y + 17} ${target.x + 58} ${target.y + 7}`}
                    markerEnd={`url(#${id}-arrow)`}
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
              opacity={
                !focused || node.key === selected || related.has(node.key)
                  ? 1
                  : 0.38
              }
              onClick={() => show(node.key)}
              className={cn(
                "cursor-pointer",
                node.kind === copy.intent ? "text-warning" : "text-info",
              )}
            >
              <rect
                x={node.x - 58}
                y={node.y - 14}
                width="116"
                height="28"
                rx="6"
                strokeDasharray={node.kind === copy.intent ? "3 2" : undefined}
                stroke="currentColor"
                strokeWidth={node.key === selected ? 3 : 1}
                className={
                  node.key === selected ? "fill-surface-raised" : "fill-surface"
                }
              />
              <circle cx={node.x - 47} cy={node.y} r="3" fill="currentColor" />
              <text
                x={node.x}
                y={node.y + 4}
                textAnchor="middle"
                fill="currentColor"
                className="fill-contrast"
                fontSize="11"
              >
                {node.key}
              </text>
            </g>
          ))}
        </svg>
      </div>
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
          <div className="flex flex-wrap items-center gap-2 py-2">
            {Array.from(related)
              .filter((key) => byId.has(key))
              .map((key) => (
                <button
                  key={key}
                  type="button"
                  className="rounded-md border border-control px-2 py-1 text-accent"
                  onClick={() => show(key)}
                >
                  {copy.goToNode} {key}
                </button>
              ))}
            <button
              className="underline"
              type="button"
              onClick={() => show("")}
            >
              {copy.clearNode}
            </button>
          </div>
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
