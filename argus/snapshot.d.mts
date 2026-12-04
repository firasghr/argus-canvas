export type Snapshot = {
  jobs: {
    id: string; action: "fixture_check" | "hermes_research";
    state: string; revision: number; spentUnits: number; budgetUnits: number;
    createdAt: string; updatedAt: string;
  }[];
  evidence: {
    id: string; runId: string; kind: string; sha256: string;
    collectedAt: string; synthetic: true;
  }[];
  events: {runId: string; sequence: number; at: string}[];
};
export function parseSnapshot(input: unknown): Snapshot;
