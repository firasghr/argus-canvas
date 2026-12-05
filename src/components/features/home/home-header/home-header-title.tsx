import { useTranslation } from "react-i18next";
import { Typography } from "#/ui/typography";
import { I18nKey } from "#/i18n/declaration";

export function HomeHeaderTitle({
  title,
  subtitle,
}: { title?: string; subtitle?: string } = {}) {
  const { t } = useTranslation("openhands");

  return (
    <div className="flex w-full flex-col items-center gap-2 py-2">
      <Typography.H1 className="w-full text-center leading-normal">
        {title ?? t(I18nKey.HOME$WHAT_TO_WORK_ON)}
      </Typography.H1>
      <p
        data-testid="home-header-subtitle"
        className="text-center text-text-tertiary"
      >
        {subtitle ?? t(I18nKey.HOME$ENGINEERING_TASKS_SUBHEADER)}
      </p>
    </div>
  );
}
