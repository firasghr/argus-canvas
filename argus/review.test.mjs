import test from "node:test";
import assert from "node:assert/strict";
import { selectRecords, recordDetail } from "./review.mjs";
const fixture = {
  "jobs": [
    {
      "id": "11111111-1111-4111-8111-111111111111",
      "action": "fixture_check",
      "state": "completed",
      "updatedAt": "2026-12-04T06:01:00Z"
    },
    {
      "id": "22222222-2222-4222-8222-222222222222",
      "action": "hermes_research",
      "state": "failed",
      "updatedAt": "2026-12-04T06:06:00Z"
    }
  ],
  "evidence": [
    {
      "id": "33333333-3333-4333-8333-333333333333",
      "runId": "11111111-1111-4111-8111-111111111111",
      "collectedAt": "2026-12-04T06:01:00Z"
    }
  ],
  "events": [
    {
      "runId": "11111111-1111-4111-8111-111111111111",
      "sequence": 1,
      "at": "2026-12-04T06:00:00Z"
    },
    {
      "runId": "11111111-1111-4111-8111-111111111111",
      "sequence": 2,
      "at": "2026-12-04T06:01:00Z"
    },
    {
      "runId": "22222222-2222-4222-8222-222222222222",
      "sequence": 3,
      "at": "2026-12-04T06:06:00Z"
    }
  ]
};
const [first,second]=fixture.jobs;
test("newest first without mutating source",()=>{assert.equal(selectRecords(fixture,"","all")[0].id,second.id);assert.equal(fixture.jobs[0].id,first.id);});
test("state and query filters",()=>{assert.equal(selectRecords(fixture,"","completed").length,1);assert.equal(selectRecords(fixture," HERMES ","all").length,1);assert.equal(selectRecords(fixture,"hermes","completed").length,0);});
test("missing record",()=>assert.equal(recordDetail(fixture,"missing"),null));
test("record-scoped evidence and events",()=>{assert.equal(recordDetail(fixture,first.id).evidence.length,1);assert.equal(recordDetail(fixture,second.id).evidence.length,0);assert.equal(recordDetail(fixture,second.id).events.length,1);});
