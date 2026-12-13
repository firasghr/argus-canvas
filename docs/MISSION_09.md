# Mission 09 · Integrated local validation

13 December 2026 · Debian 13, Linux x86-64, CPython 3.13.5, Node 24.22.3, npm 11.19.1, Chromium 156.0.8078.79

## Result and provenance

The restricted local workflow ran from a synthetic sentinel through a durable Engine receipt. A separate Chromium scenario exercised the production Canvas bundle against the real loopback Engine with its own seeded synthetic records. These are complementary tests. The browser did not drive a native mission.

Both live develop refs matched the requested pair at checkout. Validation branches add tests and this report only. The runtime, locks, admission rules, workflows and evidence gates are unchanged.

- [Engine 16e1fa8b0d8452e095135f1a575f71ce70cea6c7](https://github.com/firasghr/argus-agentic-security/commit/16e1fa8b0d8452e095135f1a575f71ce70cea6c7)
- [Canvas 88b643f684b1be18d9c47815c6f8565eef0f63b9](https://github.com/firasghr/argus-canvas/commit/88b643f684b1be18d9c47815c6f8565eef0f63b9)

## Capability matrix

| Capability | Local verdict | Observation and limit |
|---|---|---|
| Engine fixture mission | Functional | A fresh process replayed a byte-identical receipt. One unit spent, one synthetic evidence item, core_only, zero verified vulnerabilities and no native Strix. |
| Scope and input handling | Functional | API tests rejected an out-of-scope workspace and network targets (403), unexpected job fields and malformed IDs (422). Invalid fixture data produced no finding. |
| Hermes startup and protocol | Simulated | Local stdio peer answered the capability handshake and ping. Tests covered malformed replies, timeout, crash and close. No upstream process was started. |
| Hermes task lifecycle | Partial | Real SQLite mapping, prompt identity, event deduplication, interrupted-session recovery and cancellation exercised with synthetic state. Missing runtime returned 501. The queued job cancelled with zero spend and stayed terminal after reopening. |
| Cairn observation input | Simulated | Local synthetic projections and read-only fixtures supplied graph data. A missing dependency did not produce an integrated success. |
| Cairn persistence and recovery | Functional | SQLite ledger, review journal and Store tested across reopen, rollback, conflicting project IDs, missing facts, orphaned reviews and stale revisions. Historical observations confer no authority. |
| Canvas connectivity and projects | Functional | Chromium connected to the built app and Engine on separate loopback listeners. Review credentials rotated. Project management, selection, isolation, backup and recovery were exercised. |
| Conversation history | Functional | Notes, rename, archive, restore and evidence isolation exercised through the UI across service restarts. |
| Evidence and reports | Functional | Rendered synthetic evidence, linked a run, saved a draft and checked downloaded JSON for project ID, objective, report body, evidence reference and session message. |
| Model responses | Simulated | Local HTTP fixture supplied failure, streaming success and Stop. The browser also tested rejection and uncertain delivery. No inference quality claim. |
| Combined native lifecycle | Blocked | Native prerequisites and independent review remain outstanding. Synthetic integration only. |
| M2 native | Blocked | NO-GO at 0/4. No native admission attempted. |
| macOS desktop, real model, distribution | Untested | Linux browser observations cannot establish packaged desktop, real provider or release behavior. |

## Results

| Check | Result |
|---|---|
| Engine make check | Ruff formatting 229 files, Ruff lint clean, mypy 228 files clean, 1,051 passed and 21 skipped. One Starlette TestClient deprecation warning about httpx. |
| Engine failure triage | Initial 1,049 passed, 21 skipped and one failure. The temporary detached-signature test raised FileNotFoundError for gpgv. Extracted Debian trixie gpgv 2.4.7 into a private tools directory and prepended its usr/bin to PATH. Real test-only signature verification and all four API tests passed, then the full suite passed. No signature bypass or dependency change. |
| Engine cancellation regression | Unavailable Hermes remained cancellable. Reopened Store retained cancelled run and task, unchanged events, no evidence and zero charge. Requeue and duplicate cancellation returned 409. A separate truncated JSON POST to /jobs returned 422 and left the job list empty. |
| Canvas production build | npm run build:argus passed. The browser loaded the generated dist-argus assets. Vite emitted loader, module externalization and chunk warnings. |
| Canvas targeted Vitest | 14 files, 132 tests passed, including Electron policy, projects, conversation history and store tests. Dependency sourcemap warnings. This selection includes the initial 35-test Electron group. The inherited full OpenHands suite was outside this targeted run. |
| Canvas quality | npm run lint passed (type generation, TypeScript, ESLint with 129 warnings and zero errors, and Prettier). The changed browser test passed a separate Prettier check. |
| Browser regression | Both baseline and extended smoke runs passed. After restarting the Engine and signing back in, Chromium showed exactly three turns in order (failed, complete, cancelled), retained the synthetic answer and the fixture provider saw exactly three chat requests. No replay. |

The only failed Engine case was environmental. No reproducible runtime integration defect remained in the exercised paths. The two regression additions preserve the observed behavior. These results establish local behavior only. Canvas used the available Node and npm versions above which differ from the historical desktop toolchain. Canvas Issues is disabled, so the upstream ready-for-dev issue prerequisite cannot be fulfilled locally. Human review remains outstanding.

## Reproduce

Use the paired validation branches in sibling directories named engine and canvas. Keep native opt-ins and real provider variables unset. Use a fresh private workspace. Install GnuPG including gpgv, xz, Make and Chromium. Install the locked dependencies before running the local fixtures.

```bash
cd engine
uv venv --python 3.13
uv pip install -r requirements.lock
make check
cd ../canvas
npm ci --ignore-scripts --no-audit --no-fund
npm run build:argus
npm run lint
npm test -- --maxWorkers=1 electron/lib __tests__/components/features/projects \
  __tests__/routes/project __tests__/hooks/query/use-conversation-history \
  __tests__/stores/conversation-store __tests__/utils/project-message-header
ARGUS_ENGINE_DIR="$(realpath ../engine)" ARGUS_BROWSER=/usr/bin/chromium \
  ARGUS_DISCUSSION_OUTCOMES_TEST=1 node tests/e2e/argus-review/smoke.mjs
```

The focused Engine checks live in tests/test_api.py, test_hermes_protocol.py, test_hermes_storage.py, test_cairn_ledger.py, test_cairn_recovery.py, test_mission.py and test_local_service.py. The optional Canvas regression lives in tests/e2e/argus-review/discussion-outcomes.mjs.

### Independent command-line replay

Run from the Engine root. The temporary directory contains only local synthetic data.

```bash
set -eu
export PYTHONPATH=src:.
python=.venv/bin/python
work=$(mktemp -d)
mkdir -m 700 "$work/fixture" "$work/state"
"$python" -c 'from argus.fixture import SENTINEL; import sys; sys.stdout.buffer.write(SENTINEL)' > "$work/fixture/argus-synthetic.txt"
mission() {
  "$python" -m argus.mission_cli --database "$work/state/db.sqlite" \
    --workspace-root "$work/fixture" "$@"
}
mission --workspace "$work/fixture" --project-id m09 --idempotency-key once > "$work/first"
run=$("$python" -c 'import json,sys; print(json.load(sys.stdin)["run_id"])' < "$work/first")
mission --report-run-id "$run" > "$work/replay"
cmp "$work/first" "$work/replay"
"$python" - "$work/first" <<'PY'
import json, sys
r = json.load(open(sys.argv[1]))
assert r['run_state'] == 'completed' and r['outcome'] == 'core_only'
assert r['spent_units'] == 1 and len(r['evidence']) == 1 and r['evidence'][0]['synthetic']
assert not r['native_strix_executed'] and not r['security_assessment_performed']
assert r['verified_vulnerability_count'] == 0
print('Synthetic mission and independent replay passed')
PY
```

## Remaining requirements

- The 21 opt-in skips cover 12 Hermes, eight Cairn and one combined test. Require reviewed pinned Hermes source and Python 3.14 environment, verified Cairn 0.2.1 Linux socket environment and approved sandbox prerequisites before any native validation. No opt-ins were enabled.
- Preserve Candidate 6 sealed inputs, independent signed decision, qualified host and four-case requirements. M3 source association, cross-database restore policy, operator identity and independent runtime provenance remain open.
- Hosted exact-head verification, independent combined acceptance, Canvas fork checks and commercial distribution review remain separate. No workflow rerun was requested. See the [existing blocker register](https://github.com/firasghr/argus-agentic-security/blob/16e1fa8b0d8452e095135f1a575f71ce70cea6c7/docs/technical-completion/MISSION_06_FINAL_ENGINEERING_ACCEPTANCE.md#consolidated-blocker-register).
