// SPDX-License-Identifier: Apache-2.0
// Adapted from Strix CoverageRenderer.tsx at 6b7ae2ebe4d47037a927aade23265ff4e4f27e84.
// This projection renders ARGUS observation states and carries no tool events.
import {
  AlertTriangle,
  CheckCircle2,
  CircleSlash,
  Clock,
  HelpCircle,
} from "lucide-react";
import type { Coverage } from "#/api/review/review-product-types";
import { coverageStates } from "#/api/review/review-product-copy";
import { cn } from "#/utils/utils";
import { statusToneTextClassName } from "#/utils/status-tone-classes";

const outcomes = {
  supported: { Icon: CheckCircle2, color: statusToneTextClassName.success },
  contradicted: { Icon: AlertTriangle, color: statusToneTextClassName.danger },
  stale: { Icon: Clock, color: statusToneTextClassName.warning },
  unobserved: { Icon: HelpCircle, color: statusToneTextClassName.info },
  not_applicable: { Icon: CircleSlash, color: "text-muted" },
};

export function CoverageOutcome({
  control,
  children,
}: {
  control: Coverage["controls"][number];
  children?: React.ReactNode;
}) {
  const { Icon, color } = outcomes[control.state];
  return (
    <li className="flex items-start gap-2.5 px-3 py-2.5">
      <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", color)} />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-contrast">{control.label}</p>
        <div className="mt-0.5 text-xs">
          <span className={color}>{coverageStates[control.state]}</span>
          <span className="text-muted">{` · ${control.reason.replaceAll("_", " ")}`}</span>
        </div>
        {children}
      </div>
    </li>
  );
}
