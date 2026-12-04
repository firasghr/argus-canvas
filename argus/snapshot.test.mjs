import test from "node:test";
import assert from "node:assert/strict";
import { parseSnapshot } from "./snapshot.mjs";
const fixture = {
  "jobs": [
    {
      "id": "11111111-1111-4111-8111-111111111111",
      "request": {
        "action": "fixture_check",
        "budget_units": 1,
        "workspace": "private-path"
      },
      "state": "completed",
      "revision": 3,
      "spent_units": 1,
      "created_at": "2026-12-04T06:00:00Z",
      "updated_at": "2026-12-04T06:00:00Z",
      "error": "private-error"
    }
  ],
  "evidence": [
    {
      "id": "22222222-2222-4222-8222-222222222222",
      "run_id": "11111111-1111-4111-8111-111111111111",
      "kind": "synthetic_fixture",
      "synthetic": true,
      "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "collected_at": "2026-12-04T06:00:00Z",
      "summary": "private-summary",
      "source": "private-source"
    }
  ],
  "events": [
    {
      "run_id": "11111111-1111-4111-8111-111111111111",
      "sequence": 1,
      "at": "2026-12-04T06:00:00Z",
      "detail": {
        "secret": "private-detail"
      }
    }
  ]
};
test("valid snapshot retains only bounded display metadata", () => {
  const result = parseSnapshot(fixture);
  assert.equal(result.jobs.length, 1);
  assert.equal(result.evidence.length, 1);
  assert.equal(result.events.length, 1);
  assert.ok(!JSON.stringify(result).includes("private-"));
});
test("empty snapshot", () => assert.deepEqual(parseSnapshot({ jobs: [], evidence: [], events: [] }), { jobs: [], evidence: [], events: [] }));
const bad = [
  (v) => { v.evidence[0].synthetic = false; },
  (v) => { v.jobs[0].request.action = "active_validation"; },
  (v) => { v.jobs.push(v.jobs[0]); },
  (v) => { v.evidence.push(v.evidence[0]); },
  (v) => { v.evidence[0].run_id = fixture.evidence[0].id; },
  (v) => { v.events[0].run_id = fixture.evidence[0].id; },
  (v) => { v.evidence[0].sha256 = "x".repeat(64); },
  (v) => { v.jobs[0].spent_units = 2; },
  (v) => { v.jobs[0].updated_at = "today"; },
  (v) => { v.events.push(v.events[0]); },
  (v) => { v.jobs = Array(101).fill(v.jobs[0]); },
  (v) => { v.jobs = null; },
];
bad.forEach((change, i) => test("invalid snapshot " + i, () => {
  const value = structuredClone(fixture);
  change(value);
  assert.throws(() => parseSnapshot(value), /Invalid or unsupported/);
}));
