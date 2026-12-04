// Offline, synthetic-only display projection. No I/O or runtime control.
export function parseSnapshot(input) {
  const fail = () => { throw new Error("Invalid or unsupported local snapshot."); };
  const object = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  const uuid = (v) => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
  const date = (v) => typeof v === "string" && v.length <= 40 && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(v) && Number.isFinite(Date.parse(v));
  const integer = (v) => Number.isSafeInteger(v) && v >= 0;
  const states = ["created","queued","running","awaiting_approval","completed","failed","cancelled"];
  if (!object(input) || !Array.isArray(input.jobs) || !Array.isArray(input.evidence) ||
      !Array.isArray(input.events) || input.jobs.length > 100 ||
      input.evidence.length > 500 || input.events.length > 1000) fail();
  const ids = new Set();
  const jobs = input.jobs.map((v) => {
    if (!object(v) || !uuid(v.id) || ids.has(v.id.toLowerCase()) ||
        !object(v.request) || !["fixture_check","hermes_research"].includes(v.request.action) ||
        !states.includes(v.state) || !integer(v.revision) ||
        !integer(v.spent_units) || !integer(v.request.budget_units) ||
        v.request.budget_units < 1 || v.request.budget_units > 1000 ||
        v.spent_units > v.request.budget_units || !date(v.created_at) ||
        !date(v.updated_at) || Date.parse(v.updated_at) < Date.parse(v.created_at)) fail();
    const id = v.id.toLowerCase();
    ids.add(id);
    return {id, action:v.request.action, state:v.state, revision:v.revision,
      spentUnits:v.spent_units, budgetUnits:v.request.budget_units,
      createdAt:v.created_at, updatedAt:v.updated_at};
  });
  const evidenceIds = new Set();
  const evidence = input.evidence.map((v) => {
    if (!object(v) || !uuid(v.id) || evidenceIds.has(v.id.toLowerCase()) ||
        !uuid(v.run_id) || !ids.has(v.run_id.toLowerCase()) ||
        v.synthetic !== true || !["synthetic_fixture","normalized_observation"].includes(v.kind) ||
        typeof v.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(v.sha256) ||
        !date(v.collected_at)) fail();
    const id = v.id.toLowerCase();
    evidenceIds.add(id);
    return {id, runId:v.run_id.toLowerCase(), kind:v.kind, sha256:v.sha256,
      collectedAt:v.collected_at, synthetic:true};
  });
  const sequences = new Set();
  const events = input.events.map((v) => {
    if (!object(v) || !uuid(v.run_id) || !ids.has(v.run_id.toLowerCase()) ||
        !integer(v.sequence) || v.sequence < 1 || sequences.has(v.sequence) ||
        !date(v.at)) fail();
    sequences.add(v.sequence);
    return {runId:v.run_id.toLowerCase(), sequence:v.sequence, at:v.at};
  });
  return {jobs, evidence, events};
}
