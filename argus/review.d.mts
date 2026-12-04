import type { Snapshot } from "./snapshot.mjs";
export function selectRecords(snapshot: Snapshot, query: string, state: string): Snapshot["jobs"];
export function recordDetail(snapshot: Snapshot, id: string): { job: Snapshot["jobs"][number]; evidence: Snapshot["evidence"]; events: Snapshot["events"] } | null;
