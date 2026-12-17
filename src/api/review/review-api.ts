import type {
  AuditEvent,
  AuditKind,
  CatalogPage,
  CatalogQuery,
  Coverage,
  InspectedSession,
  ModelProfiles,
  NewComparison,
  NewObservation,
  ProfileInput,
  ProjectOverview,
} from "./review-product-types";
import { isManagedDesktopReview } from "#/utils/desktop-shell";

export interface ReviewProject {
  id: string;
  name: string;
  created_at: string;
  description: string;
  updated_at: string;
  revision: number;
  archived_at: string | null;
}

export interface ReviewSessionSummary {
  id: string;
  project_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
  session_archived_at?: string | null;
}

export interface ReviewSession {
  id: string;
  title: string;
  archived_at?: string | null;
  revision?: number;
  session_archived_at?: string | null;
  project_archived_at?: string | null;
  discussion_enabled?: boolean;
  linked_run_ids?: string[];
  messages: ReviewMessage[];
}

export type DiscussionStatus =
  "pending" | "complete" | "failed" | "cancelled" | "interrupted";

export type ProjectSourceKind =
  | "objective"
  | "report"
  | "note"
  | "remediation"
  | "attachment"
  | "assessment"
  | "conversation_note";
export interface ProjectSource {
  kind: ProjectSourceKind;
  id: string;
  version: string;
}
export interface KnowledgeResult {
  kind: ProjectSourceKind | "discussion_question" | "model_response";
  id: string;
  version: string;
  label: string;
  preview: string;
  recorded_at: string;
  session_id: string | null;
  run_id: string | null;
  status: DiscussionStatus | null;
}
export interface DiscussionSource {
  number: number;
  kind: ProjectSourceKind | "evidence_receipts" | "prior_exchange";
  id: string;
  label?: string;
  version?: string;
  recorded_at?: string;
  session_id?: string | null;
  run_id?: string | null;
  excerpt_sha256: string;
  excerpt_bytes: number;
  excerpt?: string;
  truncated?: boolean;
}
export interface ReviewAttachment {
  id: string;
  filename: string;
  sha256: string;
  size_bytes: number;
  created_at: string;
}
export interface ReviewCapabilities {
  engine_version: string;
  runtime_skills: string[];
  capabilities: {
    id: string;
    version: string;
    available: boolean;
    permissions: string[];
  }[];
}

export interface DiscussionTurn {
  kind: "turn";
  id: string;
  message: string;
  run_id: string | null;
  sources?: DiscussionSource[] | null;
  model: string;
  status: DiscussionStatus;
  answer: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
}

export type ReviewMessage =
  DiscussionTurn | { kind?: "note"; id?: string; message: string };

type DiscussionEvent =
  | { type: "started"; id: string; model: string; sources: DiscussionSource[] }
  | { type: "delta"; text: string }
  | { type: "done"; input_tokens: number | null; output_tokens: number | null }
  | {
      type: "error";
      code: "discussion_unavailable" | "provider_failed" | "budget_exhausted";
    };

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
  kind: string;
  source: string;
  sha256: string;
  synthetic: boolean;
  collected_at: string;
}

export interface CairnReceipt {
  sequence: number;
  project_id: string;
  digest: string;
  recorded_at: string;
  fact_count: number;
  intent_count: number;
  verification: "unverified";
}

export interface RunRecords {
  run: RunSummary;
  evidence: RunEvidence[];
  verified_synthetic_digests: string[];
  remediation_references?: { sequence: number; created_at: string }[];
  cairn?:
    | { status: "not_configured" | "no_observation" | "unavailable" }
    | {
        status: "recorded";
        receipt: CairnReceipt;
        facts: { cairn_id: string; description_sha256: string }[];
        intents: {
          cairn_id: string;
          source_ids: string[];
          destination_id: string | null;
          description_sha256: string;
          authority: "none";
        }[];
        previous_receipt: CairnReceipt | null;
        changed_fact_ids: string[];
        previous_fact_digests?: {
          cairn_id: string;
          description_sha256: string;
        }[];
      };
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

export type KnowledgeDocumentKind = "objective" | "report";
export interface KnowledgeDocument {
  body: string;
  revision: number;
  updated_at: string;
}
export type KnowledgeEntryKind = "note" | "remediation";
export interface ReviewKnowledge {
  project: ReviewProject;
  documents: Partial<Record<KnowledgeDocumentKind, KnowledgeDocument>>;
  entries: {
    sequence: number;
    kind: KnowledgeEntryKind;
    body: string;
    run_id: string | null;
    created_at: string;
  }[];
  records: {
    run: RunSummary;
    linked_at: string;
    sessions: { id: string; title: string; linked_at: string }[];
  }[];
}

export interface ReviewModelSettings {
  model: string | null;
  availability: "available" | "unavailable" | "disabled";
  usage: {
    model: string;
    turns: number;
    input_tokens: number | null;
    output_tokens: number | null;
    incomplete_counts: number;
  }[];
}

export interface LocalModelConfiguration {
  selected: string | null;
  revision: number;
  inventory: string[] | null;
  ollama_port?: number;
}
export interface ReviewBudget {
  revision: number;
  resets_at: string;
  daily_turn_limit: number;
  daily_output_limit: number;
  attempted_turns: number;
  allocated_output_tokens: number;
}
export interface ReviewAccounting {
  budget: ReviewBudget;
  usage: ReviewModelSettings["usage"];
  linked_engine_operation_units: number;
  remaining_attempts: number;
  remaining_output: number;
  statuses: Record<string, number>;
  provider_charge: null;
}
export interface ReviewBackup {
  id: string;
  size_bytes: number;
  created_at: string;
}
export interface ReviewBackupInventory {
  snapshots: ReviewBackup[];
  keep_latest: number;
  prune_snapshot_ids: string[];
  archived_projects: number;
}
export type ReviewDisposition =
  "follow_up" | "remediation_review" | "close_review";
export interface ReviewReport {
  project_name: string;
  run: RunSummary;
  integrity:
    "checked" | "rejected" | "scope_unavailable" | "unsupported" | "changed";
  replay_profile: string | null;
  replay_outcome: string | null;
  evidence: (RunEvidence & { id: string })[];
  findings: {
    id: string;
    severity: string;
    recorded_status: "validated" | "unverified" | "rejected";
    evidence_ids: string[];
    links_intact: boolean;
    synthetic_evidence: boolean;
    created_at: string;
  }[];
  remediation: { sequence: number; body: string; created_at: string }[];
  decisions: {
    sequence: number;
    disposition: ReviewDisposition;
    note: string;
    created_at: string;
  }[];
  truncated: boolean;
  archived: boolean;
}

export interface ReviewSystemStatus {
  mode: "combined" | "desktop" | "standalone";
  checked_at: string;
  components: {
    component: "engine" | "hermes" | "strix" | "cairn" | "ollama";
    installed: boolean | null;
    configured: boolean;
    available: boolean | null;
    signal: string;
    verification: "current_probe" | "historical" | "unverified";
    reference_revision?: string | null;
    version: string | null;
  }[];
}

export interface ImportedClaim {
  id: string;
  ordinal: number;
  rule: string;
  message: string;
  path: string | null;
  line: number | null;
  severity: string;
  level: string;
  confidence: string;
  verification: "unverified";
  duplicate_of: string | null;
  history: {
    revision: number;
    disposition: string;
    note: string;
    created_at: string;
  }[];
}
export interface Assessment {
  id: string;
  asset: ReviewAsset;
  tool: string;
  revision: string;
  sha256: string;
  collected_at: string;
  imported_at: string;
  synthetic: number;
  claims: ImportedClaim[];
}
export interface ReviewAsset {
  id: string;
  name: string;
  reference: string;
  authorization_reference: string;
  revision: number;
  updated_at: string;
  retired_at: string | null;
  category: "application" | "service" | "repository" | "data" | "other";
  owner: string;
  linked_run_id: string | null;
}

export interface OperationEvent {
  source: "engine_audit" | "operator_metadata" | "discussion";
  kind: string;
  component: string;
  at: string;
  run_id: string | null;
  asset_id: string | null;
}

export interface OperationRun {
  run: RunSummary;
  source_run_id: string | null;
  tasks: { id: string; adapter: string; state: string; created_at: string }[];
  diagnostic: string | null;
  hermes_phase: string | null;
  strix_outcome: string | null;
  cleanup_confirmed: boolean | null;
  approvals: OperationEvent[];
  hermes_approval_states: { state: string; expires_at: string }[];
  strix_grant_window: { issued_at: string; expires_at: string } | null;
}

export class ReviewApiError extends Error {
  constructor(readonly status: number) {
    super(`ARGUS review request failed (${status})`);
  }
}

const managedCredential = Symbol("desktop review transport");
type ReviewCredential = string | typeof managedCredential | null;
let credential: ReviewCredential = null;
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

function setCredential(value: ReviewCredential) {
  credential = value;
  connectionRevision += 1;
  listeners.forEach((listener) => listener());
}

export function disconnectReview() {
  setCredential(null);
}

type RequestOptions = { body?: object; signal?: AbortSignal };

async function responseFor(
  path: string,
  options: RequestOptions = {},
  token = credential,
) {
  if (!token) throw new ReviewApiError(401);
  const { body, signal } = options;
  const response = await fetch(`/review-api${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      ...(typeof token === "string" && { Authorization: `Bearer ${token}` }),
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
  return response;
}

async function request<T>(
  path: string,
  options?: RequestOptions,
  token?: ReviewCredential,
) {
  const response = await responseFor(path, options, token);
  return (await response.json()) as T;
}

export async function connectReview(token: string) {
  const selection = await request<ReviewSelection>("/selection", {}, token);
  setCredential(token);
  return selection;
}

export async function connectManagedReview() {
  if (!isManagedDesktopReview()) throw new ReviewApiError(401);
  const selection = await request<ReviewSelection>(
    "/selection",
    {},
    managedCredential,
  );
  setCredential(managedCredential);
  return selection;
}

const projectPath = (projectId: string) =>
  `/projects/${encodeURIComponent(projectId)}`;
const sessionPath = (projectId: string, sessionId: string) =>
  `${projectPath(projectId)}/sessions/${encodeURIComponent(sessionId)}`;
const knowledgePath = (projectId: string) =>
  `${projectPath(projectId)}/knowledge`;
const reportPath = (projectId: string, runId: string) =>
  `${projectPath(projectId)}/reports/${encodeURIComponent(runId)}`;

export const reviewRecordPath = (
  runId: string,
  projectId?: string,
  tab?: "report" | "activity",
) =>
  `/records?${new URLSearchParams({ run: runId, ...(projectId ? { project: projectId } : {}), ...(tab ? { tab } : {}) })}`;

async function discuss(
  projectId: string,
  sessionId: string,
  runId: string | undefined,
  question: string,
  sources: ProjectSource[],
  onEvent: (event: DiscussionEvent) => void,
  signal: AbortSignal,
) {
  const response = await responseFor(
    `${sessionPath(projectId, sessionId)}/discussion`,
    {
      body: { run_id: runId, question, sources },
      signal,
    },
  );
  if (
    !response.body ||
    !response.headers.get("Content-Type")?.startsWith("application/x-ndjson")
  )
    throw new Error("Expected a discussion stream");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done)
        throw new Error("Discussion ended without a terminal event");
      const lines = (buffer + chunk.value).split("\n");
      buffer = lines.pop() ?? "";
      if (buffer.length > 64_000)
        throw new Error("Discussion event exceeded limit");
      for (const line of lines) {
        if (!line) continue;
        const event = JSON.parse(line) as DiscussionEvent;
        onEvent(event);
        if (event.type === "done" || event.type === "error") return;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

export const reviewApi = {
  projects: (archived = false, signal?: AbortSignal) =>
    request<ReviewProject[]>(
      archived ? "/projects?archived=true" : "/projects",
      { signal },
    ),
  project: (projectId: string) =>
    request<ReviewProject>(projectPath(projectId)),
  createProject: (name: string) =>
    request<ReviewProject>("/projects", { body: { name } }),
  editProject: (
    id: string,
    body: Pick<ReviewProject, "name" | "description" | "revision">,
  ) => request<ReviewProject>(projectPath(id), { body }),
  archiveProject: (id: string, archived: boolean, revision: number) =>
    request<ReviewProject>(`${projectPath(id)}/archive`, {
      body: { archived, revision },
    }),
  systemStatus: (signal?: AbortSignal) =>
    request<ReviewSystemStatus>("/system-status", { signal }),
  assessments: (id: string, signal?: AbortSignal) =>
    request<{ project: ReviewProject; imports: Assessment[] }>(
      `${projectPath(id)}/assessments`,
      { signal },
    ),
  importAssessment: (
    id: string,
    body: {
      sarif: string;
      asset_id: string;
      asset_revision: number;
      revision: string;
      collected_at: string;
      synthetic: boolean;
    },
  ) =>
    request<{ id: string; reused: boolean }>(`${projectPath(id)}/assessments`, {
      body,
    }),
  decideClaim: (
    id: string,
    claim: string,
    body: { revision: number; disposition: string; note: string },
  ) =>
    request(
      `${projectPath(id)}/assessments/${encodeURIComponent(claim)}/decisions`,
      { body },
    ),
  async exportAssessments(id: string) {
    return (await responseFor(`${projectPath(id)}/assessments/export`)).blob();
  },
  assets: (id: string, signal?: AbortSignal) =>
    request<ReviewAsset[]>(`${projectPath(id)}/assets`, { signal }),
  saveAsset: (
    id: string,
    assetId: string | undefined,
    body: Pick<
      ReviewAsset,
      "name" | "reference" | "authorization_reference" | "revision"
    > &
      Pick<ReviewAsset, "category" | "owner" | "linked_run_id"> & {
        retired: boolean;
      },
  ) =>
    request<ReviewAsset>(
      `${projectPath(id)}/assets${assetId ? `/${encodeURIComponent(assetId)}` : ""}`,
      { body },
    ),
  operations: (
    id: string,
    offset: number,
    limit: number,
    signal?: AbortSignal,
  ) =>
    request<OperationEvent[]>(
      `${projectPath(id)}/operations?offset=${offset}&limit=${limit}`,
      { signal },
    ),
  operationRun: (id: string, runId: string, signal?: AbortSignal) =>
    request<OperationRun>(
      `${projectPath(id)}/operations/${encodeURIComponent(runId)}`,
      { signal },
    ),
  sessions: (signal?: AbortSignal) =>
    request<ReviewSessionSummary[]>("/sessions", { signal }),
  createSession: (projectId: string, name: string) =>
    request<{ id: string }>(`${projectPath(projectId)}/sessions`, {
      body: { name },
    }),
  session: (projectId: string, sessionId: string, signal?: AbortSignal) =>
    request<ReviewSession>(
      `${sessionPath(projectId, sessionId)}?timeline=true`,
      { signal },
    ),
  renameSession: (
    projectId: string,
    sessionId: string,
    name: string,
    revision: number,
  ) =>
    request(`${sessionPath(projectId, sessionId)}/rename`, {
      body: { name, revision },
    }),
  archiveSession: (
    projectId: string,
    sessionId: string,
    archived: boolean,
    revision: number,
  ) =>
    request(`${sessionPath(projectId, sessionId)}/archive`, {
      body: { archived, revision },
    }),
  discuss,
  knowledge: (project: string, signal?: AbortSignal) =>
    request<ReviewKnowledge>(knowledgePath(project), { signal }),
  searchKnowledge: (
    project: string,
    query: string,
    offset: number,
    selectable: boolean,
    signal?: AbortSignal,
  ) =>
    request<{ items: KnowledgeResult[]; next_offset: number | null }>(
      `${knowledgePath(project)}/search`,
      { body: { query, offset, selectable }, signal },
    ),
  attachments: (project: string, signal?: AbortSignal) =>
    request<ReviewAttachment[]>(`${knowledgePath(project)}/attachments`, {
      signal,
    }),
  attach: (project: string, filename: string, body: string) =>
    request<ReviewAttachment>(`${knowledgePath(project)}/attachments`, {
      body: { filename, body },
    }),
  attachment: (project: string, id: string, signal?: AbortSignal) =>
    request<ReviewAttachment & { body: string }>(
      `${knowledgePath(project)}/attachments/${encodeURIComponent(id)}`,
      { signal },
    ),
  capabilities: (signal?: AbortSignal) =>
    request<ReviewCapabilities>("/capabilities", { signal }),
  saveDocument: (
    project: string,
    kind: KnowledgeDocumentKind,
    body: string,
    revision: number,
  ) =>
    request<{ revision: number }>(
      `${knowledgePath(project)}/documents/${kind}`,
      { body: { body, revision } },
    ),
  addKnowledgeEntry: (
    project: string,
    kind: KnowledgeEntryKind,
    body: string,
    runId?: string,
  ) =>
    request(`${knowledgePath(project)}/entries`, {
      body: { kind, body, run_id: runId },
    }),
  linkRecord: (project: string, run: string, session?: string) =>
    request(`${knowledgePath(project)}/records`, {
      body: { run_id: run, session_id: session },
    }),
  async exportKnowledge(project: string) {
    return (await responseFor(`${knowledgePath(project)}/export`)).blob();
  },
  overview: (project: string, signal?: AbortSignal) =>
    request<ProjectOverview>(`${projectPath(project)}/overview`, { signal }),
  catalog: (project: string, body: CatalogQuery, signal?: AbortSignal) =>
    request<CatalogPage>(`${projectPath(project)}/catalog`, { body, signal }),
  async exportCatalog(project: string, body: CatalogQuery) {
    return (
      await responseFor(`${projectPath(project)}/catalog/export`, { body })
    ).blob();
  },
  runs: (
    project: string,
    q: string,
    state: string,
    offset: number,
    signal?: AbortSignal,
  ) =>
    request<RunSummary[]>(
      `${projectPath(project)}/runs?${new URLSearchParams({ q, ...(state ? { state } : {}), offset: String(offset) })}`,
      { signal },
    ),
  inspectSessions: (project: string, offset: number, signal?: AbortSignal) =>
    request<InspectedSession[]>(
      `${projectPath(project)}/session-inspector?offset=${offset}`,
      { signal },
    ),
  audit: (
    project: string,
    category: AuditKind,
    q: string,
    offset: number,
    component: string,
    signal?: AbortSignal,
  ) =>
    request<AuditEvent[]>(
      `${projectPath(project)}/audit?${new URLSearchParams({ category, q, offset: String(offset), ...(component ? { component } : {}) })}`,
      { signal },
    ),
  coverage: (project: string, signal?: AbortSignal) =>
    request<Coverage>(`${projectPath(project)}/coverage`, { signal }),
  observe: (project: string, body: NewObservation) =>
    request(`${projectPath(project)}/coverage/observations`, { body }),
  compareEvidence: (project: string, body: NewComparison) =>
    request(`${projectPath(project)}/coverage/comparisons`, { body }),
  modelProfiles: (signal?: AbortSignal) =>
    request<ModelProfiles>("/model/profiles", { signal }),
  saveProfile: (id: string | undefined, body: ProfileInput) =>
    request(`/model/profiles${id ? `/${encodeURIComponent(id)}` : ""}`, {
      body,
    }),
  activateProfile: (id: string, revision: number) =>
    request(`/model/profiles/${encodeURIComponent(id)}/activate`, {
      body: { revision },
    }),
  modelSettings: (signal?: AbortSignal) =>
    request<ReviewModelSettings>("/model", { signal }),
  localModels: (signal?: AbortSignal) =>
    request<LocalModelConfiguration>("/model/configuration", { signal }),
  selectLocalModel: (model: string | null, revision: number) =>
    request("/model/configuration", { body: { model, revision } }),
  accounting: (project: string, signal?: AbortSignal) =>
    request<ReviewAccounting>(`${projectPath(project)}/accounting`, { signal }),
  saveBudget: (
    project: string,
    {
      daily_turn_limit,
      daily_output_limit,
      revision,
    }: Pick<
      ReviewBudget,
      "daily_turn_limit" | "daily_output_limit" | "revision"
    >,
  ) =>
    request(`${projectPath(project)}/accounting/budget`, {
      body: { daily_turn_limit, daily_output_limit, revision },
    }),
  backupInventory: (signal?: AbortSignal) =>
    request<ReviewBackupInventory>("/backups", { signal }),
  createBackup: () =>
    request<{ id: string }>("/backups", { body: { confirmed: true } }),
  saveRetention: (keep_latest: number) =>
    request("/backups/retention", { body: { keep_latest } }),
  pruneBackups: (snapshot_ids: string[]) =>
    request<{ removed: number }>("/backups/prune", {
      body: { confirmed: true, snapshot_ids },
    }),
  recoverBackup: (id: string) =>
    request<{ relative_directory: string }>(
      `/backups/${encodeURIComponent(id)}/recover`,
      { body: { confirmed: true } },
    ),
  report: (project: string, run: string, signal?: AbortSignal) =>
    request<ReviewReport>(reportPath(project, run), { signal }),
  addReportDecision: (
    project: string,
    run: string,
    disposition: ReviewDisposition,
    note: string,
  ) =>
    request(`${reportPath(project, run)}/decisions`, {
      body: { disposition, note },
    }),
  async exportReport(project: string, run: string) {
    return (await responseFor(`${reportPath(project, run)}/export`)).blob();
  },
  appendNote: (projectId: string, sessionId: string, message: string) =>
    request(`${sessionPath(projectId, sessionId)}/notes`, {
      body: { message },
    }),
  saveSelection: (selection: ReviewSelection) =>
    request("/selection", { body: selection }),
  records: (offset: number, signal?: AbortSignal) =>
    request<RunSummary[]>(`/records?offset=${offset}`, { signal }),
  record: (runId: string, signal?: AbortSignal, project?: string) =>
    request<RunRecords>(
      `${project ? knowledgePath(project) : ""}/records/${encodeURIComponent(runId)}`,
      { signal },
    ),
  activity: (runId: string, after: number, signal?: AbortSignal) =>
    request<RunActivity[]>(
      `/records/${encodeURIComponent(runId)}/activity?after=${after}`,
      { signal },
    ),
};
