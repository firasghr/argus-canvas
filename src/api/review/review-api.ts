export interface ReviewProject {
  id: string;
  name: string;
  created_at: string;
}

export interface ReviewSessionSummary {
  id: string;
  project_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ReviewSession {
  id: string;
  title: string;
  messages: { source: "user"; message: string }[];
}

export interface ReviewSelection {
  project_id: string | null;
  session_id: string | null;
}

export interface RunSummary {
  id: string;
  project_id: string;
  action: string;
  state: string;
  revision: number;
  spent_units: number;
  created_at: string;
  updated_at: string;
}

export interface RunEvidence {
  id: string;
  kind: string;
  source: string;
  sha256: string;
  summary: string;
  synthetic: boolean;
  collected_at: string;
}

export interface RunRecords {
  run: RunSummary;
  evidence: RunEvidence[];
  report_metadata: {
    evidence_count: number;
    synthetic_evidence_count: number;
    recorded_finding_count: number;
    recorded_validated_finding_count: number;
  };
}

export interface RunActivity {
  sequence: number;
  kind: string;
  actor: string;
  at: string;
}

export class ReviewApiError extends Error {
  constructor(readonly status: number) {
    super(`ARGUS review request failed (${status})`);
  }
}

let credential: string | null = null;
let connectionRevision = 0;
const listeners = new Set<() => void>();

export function subscribeReviewConnection(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const isReviewConnected = () => credential !== null;
export const getReviewConnectionRevision = () => connectionRevision;

function setCredential(value: string | null) {
  credential = value;
  connectionRevision += 1;
  listeners.forEach((listener) => listener());
}

export function disconnectReview() {
  setCredential(null);
}

type RequestOptions = { body?: object; signal?: AbortSignal };

async function request<T>(
  path: string,
  options: RequestOptions = {},
  token = credential,
) {
  if (!token) throw new ReviewApiError(401);
  const { body, signal } = options;
  const response = await fetch(`/review-api${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body && { "Content-Type": "application/json" }),
    },
    body: body ? JSON.stringify(body) : undefined,
    credentials: "omit",
    redirect: "error",
    cache: "no-store",
    signal,
  });
  if (response.status === 401 && token === credential) disconnectReview();
  if (!response.ok) throw new ReviewApiError(response.status);
  return (await response.json()) as T;
}

export async function connectReview(token: string) {
  const selection = await request<ReviewSelection>("/selection", {}, token);
  setCredential(token);
  return selection;
}

const projectPath = (projectId: string) =>
  `/projects/${encodeURIComponent(projectId)}`;
const sessionPath = (projectId: string, sessionId: string) =>
  `${projectPath(projectId)}/sessions/${encodeURIComponent(sessionId)}`;

export const reviewApi = {
  projects: () => request<ReviewProject[]>("/projects"),
  project: (projectId: string) =>
    request<ReviewProject>(projectPath(projectId)),
  createProject: (name: string) =>
    request<ReviewProject>("/projects", { body: { name } }),
  sessions: (signal?: AbortSignal) =>
    request<ReviewSessionSummary[]>("/sessions", { signal }),
  createSession: (projectId: string, name: string) =>
    request<{ id: string }>(`${projectPath(projectId)}/sessions`, {
      body: { name },
    }),
  session: (projectId: string, sessionId: string, signal?: AbortSignal) =>
    request<ReviewSession>(sessionPath(projectId, sessionId), { signal }),
  appendNote: (projectId: string, sessionId: string, message: string) =>
    request(`${sessionPath(projectId, sessionId)}/notes`, {
      body: { message },
    }),
  saveSelection: (selection: ReviewSelection) =>
    request("/selection", { body: selection }),
  records: (offset: number, signal?: AbortSignal) =>
    request<RunSummary[]>(`/records?offset=${offset}`, { signal }),
  record: (runId: string, signal?: AbortSignal) =>
    request<RunRecords>(`/records/${encodeURIComponent(runId)}`, { signal }),
  activity: (runId: string, after: number, signal?: AbortSignal) =>
    request<RunActivity[]>(
      `/records/${encodeURIComponent(runId)}/activity?after=${after}`,
      { signal },
    ),
};
