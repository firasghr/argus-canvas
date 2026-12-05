import type { OperationEvent, ReviewAccounting } from "./review-api";

export type CatalogKind = "findings" | "evidence";
export type Severity = "info" | "low" | "medium" | "high" | "critical";
export type RecordedStatus = "validated" | "unverified" | "rejected";

export interface CatalogQuery {
  kind: CatalogKind;
  q: string;
  offset: number;
  severity?: Severity;
  status?: RecordedStatus;
  sort: "newest" | "oldest" | "severity";
  size?: number;
}

export interface CatalogItem {
  id: string;
  run_id: string | null;
  run_label: string | null;
  kind: "finding" | "receipt" | "attachment";
  severity: Severity | null;
  recorded_status: RecordedStatus | null;
  at: string;
  source: string | null;
  provenance: string | null;
  review_decision_count: number;
  remediation_count: number;
  sha256: string | null;
  synthetic: boolean | null;
  evidence_ids: string[];
  supporting_evidence: {
    id: string;
    kind: string;
    sha256: string;
    synthetic: boolean;
  }[];
  assets: { id: string; name: string }[];
  finding_ids: string[];
}
export interface CatalogPage {
  items: CatalogItem[];
  total: number;
  next_offset: number | null;
  severity_counts: Partial<Record<Severity, number>>;
}
export type AuditKind = "approvals" | "diagnostics" | "notifications";
export interface AuditEvent extends OperationEvent {
  id: string;
  category: "notice" | "recovery" | "error";
}

export interface ProjectOverview {
  objective: string | null;
  assets: number;
  runs: number;
  sessions: number;
  attachments: number;
  evidence: number;
  remediation: number;
  unverified_findings: number;
  severity_counts: CatalogPage["severity_counts"];
  coverage_supported: number;
  coverage_applicable: number;
  accounting: ReviewAccounting;
}

export interface InspectedSession {
  id: string;
  title: string;
  created_at: string;
  last_discussion_at: string | null;
  last_status: string | null;
  turns: number;
  input_tokens: number | null;
  output_tokens: number | null;
  models: string[];
  attributed_turns: number;
  records: {
    run_id: string;
    linked_at: string;
    recorded_hermes_phase: string | null;
  }[];
}
export type ControlId =
  "scope_recorded" | "review_evidence" | "remediation_check";
export type Assessment = "supports" | "contradicts" | "not_applicable";
export type CoverageState =
  "supported" | "contradicted" | "unobserved" | "stale" | "not_applicable";
export type ComparisonState =
  | "regression"
  | "stale"
  | "unresolved"
  | "insufficient"
  | "evidence_supported_outcome";
export interface NewObservation {
  control_id: ControlId;
  assessment: Assessment;
  rationale: string;
  source_kind?: "receipt" | "attachment";
  source_id?: string;
  observed_at?: string;
}
export interface NewComparison {
  before_id: string;
  after_id: string;
  recommendation: string;
  operator_change: string;
}
export interface Coverage {
  version: number;
  as_of: string;
  controls: {
    id: ControlId;
    label: string;
    state: CoverageState;
    reason: string;
    observation_ids: string[];
  }[];
  observations: (NewObservation & {
    id: string;
    run_id: string | null;
    created_at: string;
    source_at: string | null;
  })[];
  comparisons: (NewComparison & {
    id: string;
    state: ComparisonState;
    created_at: string;
  })[];
  total_controls: number;
  applicable_controls: number;
  supported_controls: number;
}
export interface ProfileInput {
  name: string;
  model: string;
  revision: number;
}
export interface ModelProfiles {
  active_profile_id: string | null;
  selection_revision: number;
  profiles: (ProfileInput & {
    id: string;
    available: boolean | null;
    updated_at: string;
  })[];
}
