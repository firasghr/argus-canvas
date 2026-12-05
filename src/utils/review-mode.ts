export const ARGUS_REVIEW = import.meta.env.VITE_ARGUS_REVIEW === "true";
export const APP_PRODUCT_NAME = ARGUS_REVIEW ? "ARGUS" : "OpenHands";
