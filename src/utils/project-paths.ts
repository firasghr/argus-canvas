import { projectIdKey } from "#/api/projects-service/projects-service.api";
import { ARGUS_REVIEW } from "./review-mode";

export const PROJECTS_PATH = "/projects";

/** The Projects page with the New project dialog open. */
export const NEW_PROJECT_PATH = `${PROJECTS_PATH}?new=1`;

/** Keep the service's canonical project identifier in the route. */
export const projectPath = (projectId: string) =>
  `${PROJECTS_PATH}/${encodeURIComponent(ARGUS_REVIEW ? projectId : projectIdKey(projectId))}`;
