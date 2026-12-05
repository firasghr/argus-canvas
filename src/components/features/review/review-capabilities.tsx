import { useQuery } from "@tanstack/react-query";
import { reviewApi } from "#/api/review/review-api";
import {
  intelligenceCopy as copy,
  reviewCapabilityLabels,
  reviewPermissionLabels,
} from "#/api/review/review-intelligence-copy";

export function ReviewCapabilities() {
  const inventory = useQuery({
    queryKey: ["argus-review", "capabilities"],
    queryFn: ({ signal }) => reviewApi.capabilities(signal),
    meta: { disableToast: true },
    retry: false,
  });
  return (
    <section
      aria-label={copy.capabilityTitle}
      className="flex flex-col gap-2 text-sm"
    >
      <h2 className="text-base font-medium">{copy.capabilityTitle}</h2>
      <p className="text-xs text-muted">{copy.capabilityNotice}</p>
      {inventory.isError && <p role="alert">{copy.capabilityFailed}</p>}
      {inventory.data && (
        <ul className="divide-y divide-border rounded-lg border border-control bg-base-secondary px-3">
          {inventory.data.capabilities.map((capability) => (
            <li key={capability.id} className="flex flex-col gap-1 py-2">
              <strong>
                {`${reviewCapabilityLabels[capability.id] ?? capability.id} · v${capability.version}`}
              </strong>
              <span className="text-xs text-muted">
                {capability.available
                  ? copy.capabilityAvailable
                  : copy.capabilityUnavailable}
              </span>
              <span className="text-xs text-muted">
                {copy.permission} ·{" "}
                {capability.permissions
                  .map(
                    (permission) =>
                      reviewPermissionLabels[permission] ?? permission,
                  )
                  .join(" · ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
