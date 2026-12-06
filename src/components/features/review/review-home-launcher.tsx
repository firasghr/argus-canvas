import React from "react";
import { useTranslation } from "react-i18next";
import { HomeHeaderTitle } from "#/components/features/home/home-header/home-header-title";
import { NavigationLink } from "#/components/shared/navigation-link";
import { I18nKey } from "#/i18n/declaration";
import { useProjects } from "#/hooks/query/use-projects";
import { NEW_PROJECT_PATH, PROJECTS_PATH } from "#/utils/project-paths";
import { reviewCopy } from "#/api/review/review-copy";
import { ReviewComposer } from "./review-composer";
import { NewReviewSessionModal } from "./new-review-session-modal";

export function ReviewHomeLauncher() {
  const { t } = useTranslation("openhands");
  const { data: projects, isError, isLoading } = useProjects();
  const [title, setTitle] = React.useState<string>();
  const [invalidTitle, setInvalidTitle] = React.useState(false);

  return (
    <div
      data-testid="home-chat-launcher"
      className="home-launcher-top-space flex w-full flex-col items-center pb-10"
    >
      <div className="flex w-full max-w-200 flex-col gap-4 md:px-4">
        <HomeHeaderTitle
          title={reviewCopy.homeTitle}
          subtitle={reviewCopy.homeSubtitle}
        />
        {projects?.length ? (
          <>
            <ReviewComposer
              placeholder={reviewCopy.sessionTitle}
              submitLabel={reviewCopy.newSession}
              onSubmit={async (value) => {
                if (value.length > 160 || value.includes("\n"))
                  throw new RangeError(reviewCopy.sessionTitleInvalid);
                setInvalidTitle(false);
                setTitle(value);
              }}
              onFailure={() => setInvalidTitle(true)}
            />
            {invalidTitle && (
              <p role="alert" className="text-sm text-danger">
                {reviewCopy.sessionTitleInvalid}
              </p>
            )}
            <NavigationLink
              to={PROJECTS_PATH}
              className="w-fit text-sm text-muted hover:text-foreground"
            >
              {t(I18nKey.PROJECTS$ALL_PROJECTS)}
            </NavigationLink>
          </>
        ) : isLoading || isError ? (
          <p className={isError ? "text-sm text-danger" : "text-sm text-muted"}>
            {t(
              isError ? I18nKey.PROJECTS$LOAD_FAILED : I18nKey.PROJECTS$LOADING,
            )}
          </p>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-composer bg-surface p-4 text-sm text-muted">
            <p>{reviewCopy.firstUseNext}</p>
            <NavigationLink
              to={NEW_PROJECT_PATH}
              className="rounded-md bg-accent px-4 py-2 font-medium text-on-accent hover:opacity-90 focus-visible:outline-2 focus-visible:outline-accent"
            >
              {t(I18nKey.PROJECTS$NEW)}
            </NavigationLink>
          </div>
        )}
        {title !== undefined && (
          <NewReviewSessionModal
            initialTitle={title}
            onClose={() => setTitle(undefined)}
          />
        )}
      </div>
    </div>
  );
}
