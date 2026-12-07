import { route } from "@react-router/dev/routes";

const reviewPaths = new Set([
  "conversations",
  "conversations/:conversationId",
  "projects",
  "projects/:projectId",
  "settings",
]);

/** Keep the upstream layout and supported route modules in the review build. */
export function reviewRoutes([layout]: ReturnType<typeof route>[]) {
  const children = (layout.children ?? [])
    .filter((entry) => entry.index || reviewPaths.has(entry.path ?? ""))
    .map((entry) =>
      entry.path === "conversations/:conversationId"
        ? { ...entry, path: "conversations/:conversationId/panel?" }
        : entry.path === "settings"
          ? {
              ...entry,
              children: entry.children?.filter(
                (child) => child.index || child.path === "app",
              ),
            }
          : entry,
    );
  return [
    {
      ...layout,
      children: [
        ...children,
        route("records", "routes/review-records.tsx"),
        route("*", "routes/review-unavailable.tsx"),
      ],
    },
  ];
}
