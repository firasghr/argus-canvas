import styles from "./review-workspace.module.css";
import { productCopy } from "#/api/review/review-product-copy";
import { operatorCopy } from "#/api/review/review-operator-copy";
import { useQuery } from "@tanstack/react-query";
import { reviewApi } from "#/api/review/review-api";
import { BrandButton } from "#/components/features/settings/brand-button";
import { ReviewStatus } from "./review-table";
import {
  settingsListContainerClassName,
  settingsListDividerClassName,
} from "#/utils/settings-list-classes";
import { cn } from "#/utils/utils";
import { NavigationLink } from "#/components/shared/navigation-link";

const titles = {
  engine: "Engine",
  hermes: "Hermes",
  strix: "Strix",
  cairn: "Cairn",
  ollama: "Ollama",
};
const modes = {
  combined: "Combined local service",
  desktop: "Desktop review service",
  standalone: "Standalone review service",
};
const signals: Record<string, string> = {
  database: "Review database query",
  gateway_ping: "Existing gateway answered a ping",
  gateway_offline: "No live gateway response",
  gateway_unconfigured: "No gateway configured in this service",
  ledger_only: "Local ledger query. Native runtime unchecked",
  ledger_and_transport_configured:
    "Local ledger query. Private transport configured, runtime unchecked",
  no_runtime_probe: "Live runtime status unchecked",
  model_inventory: "Configured local model inventory",
  model_unlisted: "Configured local model absent from the local inventory",
};
const verification = {
  current_probe: "Current probe",
  historical: "Historical verification",
  unverified: "Unverified",
};

export function ReviewSystemStatus({
  compact = false,
}: { compact?: boolean } = {}) {
  const status = useQuery({
    queryKey: ["argus-review", "system-status"],
    queryFn: ({ signal }) => reviewApi.systemStatus(signal),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
    retry: false,
    meta: { disableToast: true },
  });
  return (
    <section
      aria-label={operatorCopy.systemStatus}
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          className={
            compact ? "text-sm font-semibold" : "text-base font-medium"
          }
        >
          {operatorCopy.systemStatus}
        </h2>
        {compact ? (
          <NavigationLink
            to="/settings#review-components"
            className={`${styles["review-record-link"]} text-xs text-accent`}
          >
            {productCopy.statusDetails}
          </NavigationLink>
        ) : (
          <BrandButton
            type="button"
            variant="secondary"
            isDisabled={status.isFetching}
            onClick={() => void status.refetch()}
          >
            {operatorCopy.refreshStatus}
          </BrandButton>
        )}
      </div>
      {status.isError ? (
        <p role="alert" className="text-sm text-danger">
          {operatorCopy.statusCheckFailed}
        </p>
      ) : status.data ? (
        <>
          {!compact && (
            <p className="text-sm text-muted">
              {modes[status.data.mode]} {operatorCopy.checked}{" "}
              {new Date(status.data.checked_at).toLocaleString()}
            </p>
          )}
          <ul
            className={
              compact
                ? "divide-y divide-border/45 text-xs"
                : cn(
                    settingsListContainerClassName,
                    settingsListDividerClassName,
                    "px-3 text-sm",
                  )
            }
          >
            {status.data.components.map((item) => (
              <li
                key={item.component}
                className={compact ? "py-2" : "flex flex-col gap-1 py-3"}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className={compact ? "font-medium" : undefined}>
                    {titles[item.component]}
                    {!compact && item.version ? ` · ${item.version}` : ""}
                  </strong>
                  <ReviewStatus
                    tone={
                      item.available === true
                        ? item.component === "cairn"
                          ? "info"
                          : "success"
                        : item.available === false
                          ? "warning"
                          : undefined
                    }
                  >
                    {item.available === true
                      ? item.component === "cairn"
                        ? operatorCopy.ledgerReadable
                        : operatorCopy.available
                      : item.available === false
                        ? operatorCopy.unavailable
                        : item.configured
                          ? operatorCopy.availabilityUnknown
                          : operatorCopy.unconfigured}
                  </ReviewStatus>
                </div>
                {!compact && (
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
                    <span>
                      {item.installed === true
                        ? item.component === "ollama"
                          ? operatorCopy.modelInstalled
                          : operatorCopy.installed
                        : item.installed === false
                          ? operatorCopy.localModelMissing
                          : operatorCopy.installationUnknown}
                    </span>
                    <span>
                      {item.configured
                        ? operatorCopy.configured
                        : operatorCopy.unconfigured}
                    </span>
                    <span>{verification[item.verification]}</span>
                    <span>
                      {signals[item.signal] ?? operatorCopy.signalUnavailable}
                    </span>
                  </div>
                )}
                {!compact && item.reference_revision && (
                  <p className="break-all text-xs text-muted">{`${productCopy.referenceRevision} · ${item.reference_revision}`}</p>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p role="status" className="text-sm text-muted">
          {operatorCopy.checkingSystemStatus}
        </p>
      )}
      {!compact && (
        <p className="text-sm text-muted">
          {operatorCopy.nativeAcceptanceOpen}
        </p>
      )}
    </section>
  );
}
