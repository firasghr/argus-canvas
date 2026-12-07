// SPDX-License-Identifier: Apache-2.0
// Adapted from Strix IssueSeveritySummary.tsx at 6b7ae2ebe4d47037a927aade23265ff4e4f27e84.
// ARGUS adds the information severity and uses Canvas appearance tokens.
import type { Severity } from "#/api/review/review-product-types";
import styles from "../review-workspace.module.css";
import { cn } from "#/utils/utils";
import { statusToneBadgeClassName } from "#/utils/status-tone-classes";

const severities = [
  { key: "critical", dotClass: "fill-danger bg-danger", tone: "danger" },
  { key: "high", dotClass: "fill-warning bg-warning", tone: "warning" },
  { key: "medium", dotClass: "fill-warning/65 bg-warning/65", tone: "warning" },
  { key: "low", dotClass: "fill-info bg-info", tone: "info" },
  { key: "info", dotClass: "fill-muted bg-muted", tone: "info" },
] as const;

export function IssueSeverity({ severity }: { severity: string }) {
  const entry = severities.find(({ key }) => key === severity);
  return (
    <span
      data-review-severity={entry?.key}
      className={cn(
        `${styles["review-severity-badge"]} inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium capitalize`,
        entry && statusToneBadgeClassName[entry.tone],
      )}
    >
      <span
        aria-hidden
        className={cn(
          `${styles["review-severity-dot"]} size-1.5 rounded-full`,
          entry?.dotClass,
        )}
      />
      {severity}
    </span>
  );
}

export function IssueSeveritySummary({
  findings,
  unit,
}: {
  findings: Partial<Record<Severity, number>>;
  unit: string;
}) {
  const total = severities.reduce(
    (sum, entry) => sum + (findings[entry.key] ?? 0),
    0,
  );
  let left = 0;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tabular-nums text-contrast">
            {total}
          </span>
          <span className="text-sm text-muted">{unit}</span>
        </div>
        <dl className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {severities.map(({ key }) => (
            <div key={key} className="flex items-center gap-1.5">
              <dt>
                <IssueSeverity severity={key} />
              </dt>
              <dd className="text-sm tabular-nums text-contrast">
                {findings[key] ?? 0}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <svg
        aria-hidden="true"
        className="block h-1.5 w-full overflow-hidden rounded-full bg-surface-raised"
      >
        {severities.map(({ key, dotClass }) => {
          const count = findings[key] ?? 0;
          if (!count) return null;
          const width = (count / total) * 100;
          const x = left;
          left += width;
          return (
            <rect
              key={key}
              x={`${x}%`}
              width={`${width}%`}
              height="100%"
              data-review-severity={key}
              className={dotClass}
            />
          );
        })}
      </svg>
    </div>
  );
}
