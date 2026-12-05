import React from "react";
import { useTranslation } from "react-i18next";
import { ThemeInput } from "#/components/features/settings/app-settings/theme-input";
import { LanguageInput } from "#/components/features/settings/app-settings/language-input";
import { AvailableLanguages } from "#/i18n";
import { BrandButton } from "#/components/features/settings/brand-button";
import { disconnectReview } from "#/api/review/review-api";
import { reviewCopy } from "#/api/review/review-copy";
import { rememberReviewSelection } from "./review-selection";

export function ReviewAppSettings() {
  const { i18n } = useTranslation("openhands");
  const [clearing, setClearing] = React.useState(false);
  const [selectionStatus, setSelectionStatus] = React.useState<
    "cleared" | "error"
  >();

  return (
    <div data-testid="app-settings-screen" className="flex flex-col gap-6">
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
