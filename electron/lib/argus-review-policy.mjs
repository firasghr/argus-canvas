/** Review credentials are applied to same-window API fetches only. */
export function matchesReviewOrigin(raw, origin) {
  try {
    const url = new URL(raw);
    return (
      url.protocol === "http:" &&
      url.origin === origin &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function authorizesReviewRequest(details, origin, windowId) {
  if (details.webContentsId !== windowId || details.resourceType !== "xhr")
    return false;
  if (!["GET", "POST"].includes(details.method)) return false;
  return (
    matchesReviewOrigin(details.frame?.url, origin) &&
    matchesReviewOrigin(details.url, origin) &&
    new URL(details.url).pathname.startsWith("/review-api/")
  );
}
