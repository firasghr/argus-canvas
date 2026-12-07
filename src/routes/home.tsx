import { PrefetchPageLinks, useLocation } from "react-router";
import { FeedbackButton } from "#/components/features/feedback/feedback-button";
import { HomeChatLauncher } from "#/components/features/home/home-chat-launcher";
import { ReviewHomeLauncher } from "#/components/features/review/review-home-launcher";
import { ARGUS_REVIEW } from "#/utils/review-mode";
import { LlmNotConfiguredBanner } from "#/components/features/home/llm-not-configured-banner";
import {
  isOnboardingPreviewActive,
  OnboardingHost,
} from "#/components/features/onboarding";

<PrefetchPageLinks page="/conversations/:conversationId" />;

function HomeScreen() {
  const location = useLocation();
  const isPreview = isOnboardingPreviewActive(location.search);

  return (
    <div
      data-testid="home-screen"
      className="custom-scrollbar-always h-full overflow-y-auto rounded-xl bg-transparent px-4 md:px-0 lg:px-10.5"
    >
      {!ARGUS_REVIEW && (
        <div className="hidden justify-end pt-3 md:flex">
          <FeedbackButton />
        </div>
      )}
      {!ARGUS_REVIEW && (
        <div className="md:px-4 lg:px-0">
          <LlmNotConfiguredBanner />
        </div>
      )}

      {ARGUS_REVIEW ? <ReviewHomeLauncher /> : <HomeChatLauncher />}

      {!ARGUS_REVIEW && !isPreview ? <OnboardingHost /> : null}
    </div>
  );
}

export default HomeScreen;
