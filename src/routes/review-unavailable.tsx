import { reviewCopy } from "#/api/review/review-copy";
import { NavigationLink } from "#/components/shared/navigation-link";
import { settingsLikeMainScrollClassName } from "#/utils/settings-like-page-layout-classes";

export default function ReviewUnavailablePage() {
  return (
    <main className={settingsLikeMainScrollClassName}>
      <div className="mx-auto flex w-full max-w-200 flex-col gap-3">
        <h1 className="text-xl font-medium">{reviewCopy.unavailable}</h1>
        <p className="text-sm text-muted">{reviewCopy.reviewOnly}</p>
        <NavigationLink
          to="/conversations"
          className="text-sm text-link hover:underline"
        >
          {reviewCopy.sessions}
        </NavigationLink>
      </div>
    </main>
  );
}
