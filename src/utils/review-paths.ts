export const REVIEW_RECORDS_PATH = "/records";
export const reviewConversationPath = (sessionId: string) =>
  `/conversations/${encodeURIComponent(sessionId)}`;
