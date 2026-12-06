import { useMatch, useParams } from "react-router";
import { useUserConversation } from "#/hooks/query/use-user-conversation";
import { useConversationStateStore } from "#/stores/conversation-state-store";
import { getAgentStateEmoji } from "#/utils/agent-state-emoji";
import {
  selectCanvasExtensionPage,
  useCanvasExtensionsRuntime,
} from "#/components/features/canvas-extensions/canvas-extensions-runtime";

import {
  APP_PRODUCT_NAME as APP_TITLE,
  ARGUS_REVIEW,
} from "#/utils/review-mode";
import { useReviewSession } from "#/hooks/query/use-review";

const useReviewTitle = () => {
  const { conversationId } = useParams<{ conversationId: string }>();
  const { session } = useReviewSession(conversationId);
  return session ? `${session.title} | ${APP_TITLE}` : APP_TITLE;
};

const useOpenHandsTitle = () => {
  const appRoute = useMatch("/extensions/:extensionName/*");
  const { pages } = useCanvasExtensionsRuntime();
  const appPage = selectCanvasExtensionPage(
    pages,
    appRoute?.params.extensionName ?? "",
    appRoute?.params["*"] ?? "",
  );
  const { conversationId } = useParams<{ conversationId: string }>();
  const { data: conversation } = useUserConversation(conversationId ?? null);
  const liveExecutionStatus = useConversationStateStore((state) =>
    conversationId
      ? (state.executionStatusByConversation[conversationId] ?? null)
      : null,
  );

  const conversationTitle = conversation?.title;
  const baseTitle =
    conversationId && conversationTitle
      ? `${conversationTitle} | ${APP_TITLE}`
      : APP_TITLE;

  if (!conversationId) {
    return appPage ? `${appPage.contribution.title} | ${APP_TITLE}` : baseTitle;
  }

  const executionStatus =
    liveExecutionStatus ?? conversation?.execution_status ?? null;
  const emoji = getAgentStateEmoji(executionStatus);

  return emoji ? `${emoji} ${baseTitle}` : baseTitle;
};

export const useAppTitle = ARGUS_REVIEW ? useReviewTitle : useOpenHandsTitle;
