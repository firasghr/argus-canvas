// SPDX-License-Identifier: Apache-2.0
// Adapted from Field in Strix RunDetails.tsx at 6b7ae2ebe4d47037a927aade23265ff4e4f27e84.
import type { ReactNode } from "react";

export function RunDetailsField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
      <dt className="shrink-0 text-xs font-medium text-muted sm:w-32">
        {label}
      </dt>
      <dd className="min-w-0 flex-1 break-words text-sm text-contrast">
        {children}
      </dd>
    </div>
  );
}
