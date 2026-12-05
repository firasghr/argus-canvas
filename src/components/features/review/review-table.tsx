import type { ComponentPropsWithoutRef, ReactNode } from "react";
import {
  settingsListContainerClassName,
  settingsListTableCellClassName,
  settingsListTableHeadClassName,
  settingsListTableHeaderCellClassName,
  settingsListTableRowClassName,
} from "#/utils/settings-list-classes";
import {
  statusToneBadgeClassName,
  type StatusTone,
} from "#/utils/status-tone-classes";
import { cn } from "#/utils/utils";
import styles from "./review-workspace.module.css";

export function ReviewTable({
  columns,
  children,
  embedded = false,
}: {
  columns: string[];
  children: ReactNode;
  /** Findings embeds the list and reading panel in one existing outline. */
  embedded?: boolean;
}) {
  return (
    <div
      className={cn(
        "min-w-0 overflow-x-auto",
        embedded
          ? styles["review-table-viewport"]
          : cn(settingsListContainerClassName, styles["review-data-table"]),
      )}
    >
      <table
        className={cn(
          "w-full border-collapse text-left",
          embedded && styles["review-findings-table"],
        )}
      >
        <thead
          className={
            embedded
              ? cn(styles["review-soft"], "text-xs text-muted")
              : settingsListTableHeadClassName
          }
        >
          <tr>
            {columns.map((name) => (
              <th
                key={name}
                scope="col"
                className={cn(
                  !embedded && settingsListTableHeaderCellClassName,
                  "whitespace-nowrap text-xs text-muted",
                )}
              >
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function ReviewRow({
  className,
  ...props
}: ComponentPropsWithoutRef<"tr">) {
  return (
    <tr {...props} className={cn(settingsListTableRowClassName, className)} />
  );
}

export function ReviewCell({
  className,
  ...props
}: ComponentPropsWithoutRef<"td">) {
  return (
    <td
      {...props}
      className={cn(settingsListTableCellClassName, "py-2.5", className)}
    />
  );
}

export function ReviewStatus({
  children,
  tone,
}: {
  children: ReactNode;
  tone?: StatusTone;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
        tone ? statusToneBadgeClassName[tone] : "bg-surface-raised text-muted",
      )}
    >
      {children}
    </span>
  );
}
