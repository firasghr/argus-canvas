import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ThemeInput } from "#/components/features/settings/app-settings/theme-input";
import { LanguageInput } from "#/components/features/settings/app-settings/language-input";
import { AvailableLanguages } from "#/i18n";
import { BrandButton } from "#/components/features/settings/brand-button";
import { disconnectReview, reviewApi } from "#/api/review/review-api";
import { SettingsInput } from "#/components/features/settings/settings-input";
import { reviewCopy } from "#/api/review/review-copy";
import { managementCopy } from "#/api/review/review-management-copy";
import { rememberReviewSelection } from "./review-selection";
import { ReviewSystemStatus } from "./review-system-status";
import { ReviewCapabilities } from "./review-capabilities";
import { LocalModelPicker, ModelUsageRows } from "./review-model-controls";
import {
  ReviewNamedProfiles,
  ReviewSettingsAudit,
  ReviewSettingsNavigation,
} from "./review-product-settings";
import { ReviewDataManagement } from "./review-data-management";
import { ReviewWorkspaceHeading } from "./review-workspace-controls";
import { productCopy } from "#/api/review/review-product-copy";
import styles from "./review-workspace.module.css";

const availabilityLabels = {
  available: reviewCopy.modelAvailable,
  unavailable: reviewCopy.modelUnavailable,
  disabled: reviewCopy.modelDisabled,
};

function ReviewModelUsage() {
  const status = useQuery({
    queryKey: ["argus-review", "model-settings"],
    queryFn: ({ signal }) => reviewApi.modelSettings(signal),
    retry: false,
    meta: { disableToast: true },
  });
  if (status.isError)
    return (
      <p className="text-sm text-danger" role="alert">
        {reviewCopy.modelSettingsFailed}
      </p>
    );
  if (!status.data) return null;
  return (
    <section
      className="flex flex-col gap-3"
      aria-label={reviewCopy.recordedUsage}
    >
      <SettingsInput
        type="text"
        label={reviewCopy.discussionModel}
        isDisabled
        value={[status.data.model, availabilityLabels[status.data.availability]]
          .filter(Boolean)
          .join(" · ")}
      />
      <h3 className="text-sm font-medium">{reviewCopy.recordedUsage}</h3>
      <p className="text-xs text-muted">
        {managementCopy.providerCharges} · {managementCopy.chargesUnknown}
      </p>
      <ModelUsageRows usage={status.data.usage} />
    </section>
  );
}

export function ReviewAppSettings() {
  const { i18n } = useTranslation("openhands");
  const [clearing, setClearing] = React.useState(false);
  const [selectionStatus, setSelectionStatus] = React.useState<
    "cleared" | "error"
  >();

  return (
    <div data-testid="app-settings-screen" className="flex flex-col gap-6">
      <ReviewWorkspaceHeading title={productCopy.settings} />
      <ReviewSettingsNavigation />
      <div
        className={`${styles["review-outline"]} grid gap-4 p-4 sm:grid-cols-2`}
      >
        <LanguageInput
          name="review-language"
          defaultKey={i18n.resolvedLanguage ?? "en"}
          onChange={(label) => {
            const language = AvailableLanguages.find(
              (item) => item.label === label,
            );
            if (language) void i18n.changeLanguage(language.value);
          }}
        />
        <ThemeInput />
      </div>
      <div
        id="review-models"
        className={`${styles["review-outline"]} flex flex-col gap-4 p-4`}
      >
        <LocalModelPicker />
        <ReviewModelUsage />
        <ReviewNamedProfiles />
      </div>
      <div id="review-components" className={`${styles["review-outline"]} p-4`}>
        <ReviewSystemStatus />
      </div>
      <div
        id="review-capabilities"
        className={`${styles["review-outline"]} p-4`}
      >
        <ReviewCapabilities />
      </div>
      <ReviewSettingsAudit />
      <div id="review-storage" className={`${styles["review-outline"]} p-4`}>
        <ReviewDataManagement />
      </div>
      <p className="text-sm text-muted">{reviewCopy.reviewOnly}</p>
      <div className="flex flex-wrap gap-2">
        <BrandButton
          type="button"
          variant="secondary"
          isDisabled={clearing}
          onClick={async () => {
            setClearing(true);
            try {
              await rememberReviewSelection({
                project_id: null,
                session_id: null,
              });
              setSelectionStatus("cleared");
            } catch {
              setSelectionStatus("error");
            } finally {
              setClearing(false);
            }
          }}
        >
          {reviewCopy.clearSelection}
        </BrandButton>
        <BrandButton
          type="button"
          variant="secondary"
          onClick={disconnectReview}
        >
          {reviewCopy.disconnect}
        </BrandButton>
      </div>
      {selectionStatus === "cleared" && (
        <p role="status" className="text-sm text-muted">
          {reviewCopy.selectionCleared}
        </p>
      )}
      {selectionStatus === "error" && (
        <p role="alert" className="text-sm text-danger">
          {reviewCopy.selectionFailed}
        </p>
      )}
    </div>
  );
}
