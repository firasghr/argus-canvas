import styles from "../../features/review/review-workspace.module.css";
import { useTranslation } from "react-i18next";
import OpenHandsLogo from "#/assets/branding/openhands-logo.svg?react";
import { ScanEye } from "lucide-react";
import { NavigationLink } from "#/components/shared/navigation-link";
import { I18nKey } from "#/i18n/declaration";
import { cn } from "#/utils/utils";
import { APP_PRODUCT_NAME, ARGUS_REVIEW } from "#/utils/review-mode";

const DEFAULT_LOGO_WIDTH = 46;
const DEFAULT_LOGO_HEIGHT = 30;

export type OpenHandsLogoButtonProps = {
  className?: string;
  /** Applied to the root `<svg>` (e.g. `max-w-none` so Tailwind preflight doesn’t clamp wide marks inside a narrow flex slot). */
  logoClassName?: string;
  logoWidth?: number;
  logoHeight?: number;
  showReviewWordmark?: boolean;
};

export function OpenHandsLogoButton({
  className,
  logoClassName,
  logoWidth = DEFAULT_LOGO_WIDTH,
  logoHeight = DEFAULT_LOGO_HEIGHT,
  showReviewWordmark = false,
}: OpenHandsLogoButtonProps = {}) {
  const { t } = useTranslation("openhands");

  const ariaLabel = ARGUS_REVIEW
    ? APP_PRODUCT_NAME
    : t(I18nKey.BRANDING$OPENHANDS_LOGO);
  const Logo = ARGUS_REVIEW ? ScanEye : OpenHandsLogo;

  return (
    <NavigationLink
      to="/conversations"
      aria-label={ariaLabel}
      className={cn(
        className,
        ARGUS_REVIEW && showReviewWordmark && styles["review-brand-link"],
      )}
    >
      <Logo
        width={logoWidth}
        height={logoHeight}
        className={cn(
          "shrink-0 text-contrast [&_path[fill=white]]:fill-current",
          logoClassName,
        )}
      />
      {ARGUS_REVIEW && showReviewWordmark && (
        <span aria-hidden className={`${styles["review-wordmark"]} hidden`}>
          {APP_PRODUCT_NAME}
        </span>
      )}
    </NavigationLink>
  );
}
