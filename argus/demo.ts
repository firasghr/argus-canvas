// Fabricated presentation sample, not real runtime or acceptance evidence.
export const demoSnapshot = {
  "jobs": [
    {
      "id": "11111111-1111-4111-8111-111111111111",
      "request": {
        "action": "fixture_check",
        "budget_units": 4
      },
      "state": "completed",
      "revision": 3,
      "spent_units": 2,
      "created_at": "2026-12-04T06:00:00Z",
      "updated_at": "2026-12-04T06:01:00Z"
    },
    {
      "id": "22222222-2222-4222-8222-222222222222",
      "request": {
        "action": "hermes_research",
        "budget_units": 5
      },
      "state": "failed",
      "revision": 2,
      "spent_units": 1,
      "created_at": "2026-12-04T06:05:00Z",
      "updated_at": "2026-12-04T06:06:00Z"
    }
  ],
  "evidence": [
    {
      "id": "33333333-3333-4333-8333-333333333333",
      "run_id": "11111111-1111-4111-8111-111111111111",
      "kind": "synthetic_fixture",
      "synthetic": true,
      "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "collected_at": "2026-12-04T06:01:00Z"
    }
  ],
  "events": [
    {
      "run_id": "11111111-1111-4111-8111-111111111111",
      "sequence": 1,
      "at": "2026-12-04T06:00:00Z"
    },
    {
      "run_id": "11111111-1111-4111-8111-111111111111",
      "sequence": 2,
      "at": "2026-12-04T06:01:00Z"
    },
    {
      "run_id": "22222222-2222-4222-8222-222222222222",
      "sequence": 3,
      "at": "2026-12-04T06:06:00Z"
    }
  ]
};
