# Mission 12 · Desktop development candidate

**Linux source launch passed. macOS validation and hosted verification remain open.** Use these two cumulative candidates together. Both target `develop` and retain Mission 11 as a direct ancestor. No original PR was merged or superseded by a closure.

| Repository | Base | Mission 11 head | Tested Mission 12 code |
|---|---|---|---|
| Engine | `16e1fa8b0d8452e095135f1a575f71ce70cea6c7` | [#81](https://github.com/firasghr/argus-agentic-security/pull/81) · `26377dbb8826ab6f4904baee28df1eee94015b78` | [038bfe72eee12488aa3b79c5d35ecfc47206857d](https://github.com/firasghr/argus-agentic-security/commit/038bfe72eee12488aa3b79c5d35ecfc47206857d) |
| Canvas | `88b643f684b1be18d9c47815c6f8565eef0f63b9` | [#17](https://github.com/firasghr/argus-canvas/pull/17) · `52b693e4c42f17f957a36b48b0635686391e5d0d` | [350150170c82dea4e8bc080f531ab1785256c4a0](https://github.com/firasghr/argus-canvas/commit/350150170c82dea4e8bc080f531ab1785256c4a0) |

Tests ran against the changes before commit. Later commits add screenshots and reports only.

## Launch on macOS or desktop Linux

Use a trusted checkout, Python 3.13, uv, Node 24 and npm 11. Start in a new directory. On macOS use native architecture tools. Linux needs an unprivileged desktop session, Electron system libraries and a working Chromium sandbox.

```sh
git clone -b integration/mission-12 https://github.com/firasghr/argus-agentic-security.git engine
git clone -b integration/mission-12 https://github.com/firasghr/argus-canvas.git canvas
cd engine
git switch --detach 038bfe72eee12488aa3b79c5d35ecfc47206857d
uv venv --python 3.13
uv pip sync requirements.lock
uv pip check
cd ../canvas
git switch --detach 350150170c82dea4e8bc080f531ab1785256c4a0
npm ci --ignore-scripts --no-audit --no-fund
node node_modules/electron/install.js
export ARGUS_ENGINE_DIR="$(cd ../engine && pwd -P)"
npm run dev:argus
```

This builds the review UI and stages the same main process, preload, policy and recovery screen as the packaged app. After the first build, `node scripts/dev-argus.mjs` reuses it. Rebuild after UI changes. The packaged path still uses bundled resources exclusively. No manual API token or separate server is needed.

The default workspace is `ARGUS Development` under Electron's app-data directory, separate from packaged ARGUS. On macOS this is normally `~/Library/Application Support/ARGUS Development`. To isolate a run, export `ARGUS_DESKTOP_DATA_DIR="$(mktemp -d)"` before launch and reuse that absolute path to reopen saved work. Keep state private, outside the build, and never share a live database with another process. The app creates SQLite state on first use. Python excludes the data directory from its import search.

Check the ARGUS menu for connection state and Settings for component probes. Without a local model, notes, history, evidence and reports remain available. Retry after correcting an invalid private configuration or closing a competing database owner. Preserve damaged state and restore a verified backup. Restart Local Review replaces the managed child. Quit drains it. Only saved work survives a restart.

For the separate Apple Silicon package, run `npm run build:argus:desktop` and `open dist-argus-desktop/mac-arm64/ARGUS.app` on an ARM64 Mac. Run the desktop test below without `ARGUS_DESKTOP_DEV` for the bundle. The macOS package, traffic lights, signing, Intel macOS and Linux distribution were untested here.

## Reproduction and results

From Canvas with the Engine path exported, use a fresh screenshot directory for synthetic data.

```sh
node_modules/.bin/vitest run --maxWorkers=1 electron/lib
ARGUS_DESKTOP_DEV=1 ARGUS_SCREENSHOTS_DIR="$(mktemp -d)" node tests/e2e/argus-review/desktop-smoke.mjs
cd "$ARGUS_ENGINE_DIR"
PYTEST_ADDOPTS="-q tests/test_managed_review.py tests/test_local_service.py tests/test_api.py tests/test_review_discussion.py" make check
```

Debian 13 x86-64, CPython 3.13.5, Node 24.22.3, npm 11.19.1 and Electron 45.5.0. The existing locked environments were reused. The npm Electron downloader failed to fetch here. The official Linux x64 release ZIP was retrieved separately and matched the installed package checksum `36b44cd0c3d355ee74557bea2353e4539f96e1a09733a52a052bd093134a6142` before extraction. No sandbox exception was used. The real GUI ran on Xvfb at 1440×960 with TCP disabled. In a minimal container use an init or prefix the test command with `tini -s --` to reap orphan processes after the intentional crash.

| Check | Observed result |
|---|---|
| Launch and isolation | Production build, fresh npm launch and sandboxed Electron smoke passed. Authenticated review returned 200, an external unauthenticated local request returned 401 and GET /jobs returned 404 on review. No renderer Node access or bearer in tested browser stores. |
| Persistence | Created a project, goal, conversation and note. Restored selection and saved content on relaunch, after Engine termination and retry, and after abrupt desktop death. Verified archive, restore and backup recovery. |
| Desktop discussion | Real UI and service with a deterministic loopback model fixture. One completed answer, one observed pending then cancelled via Stop. Both persisted through service restart. Two provider requests total. No live model quality claim. |
| Control tasks | Separate authenticated Engine CLI subprocess using temporary state. Created and queued a synthetic job, read its state, cancelled it and verified unchanged events and zero spend after restart. Review credentials received 401 for creation and cancellation. Desktop remains review-only and cannot dispatch control jobs. |
| Evidence and reporting | Synthetic linked history, scoped graph receipts, evidence, project export and HTML report checks passed. These records provide visualization coverage only. |
| Failure and shutdown | Missing configured ledger showed corrective guidance and Quit exited successfully. Private-state, invalid ledger and corrupt database regressions passed. Engine emits fixed startup codes, keeping raw stderr out of Canvas. Window close and SIGTERM released the managed child. No live Engine remained after crash. The direct launch left two exited Electron helpers awaiting reaping by container PID 1. |
| Focused checks | 17 Engine tests passed with one Starlette test-client deprecation warning. Ruff and mypy passed. uv checked 32 packages. 35 Electron library tests passed. All six touched JS modules passed Node syntax and Prettier checks. Direct ESLint invocation rejected these .mjs files outside its configured TypeScript project. No lint configuration was changed. |

Actual Electron captures show [restored messages](https://github.com/firasghr/argus-canvas/blob/fd03107cd9eb13e8839b5703ab3c3f781853f7c0/docs/mission-12/desktop-tasks.png), [evidence](https://github.com/firasghr/argus-canvas/blob/fd03107cd9eb13e8839b5703ab3c3f781853f7c0/docs/mission-12/desktop-artex-evidence-full.png), [graph review](https://github.com/firasghr/argus-canvas/blob/fd03107cd9eb13e8839b5703ab3c3f781853f7c0/docs/mission-12/desktop-graph.png) and [startup recovery](https://github.com/firasghr/argus-canvas/blob/fd03107cd9eb13e8839b5703ab3c3f781853f7c0/docs/mission-12/desktop-startup-error.png).

## Hosted verification and remaining gates

Engine [PR run](https://github.com/firasghr/argus-agentic-security/actions/runs/49156882564) and [push run](https://github.com/firasghr/argus-agentic-security/actions/runs/49156875722) both ended in `startup_failure` with zero jobs. The PR run started and ended in the same second with empty billable data. GitHub maps workflow 441487631 to a deleted `BuildFailed` placeholder. Even the feature push produced this result despite the main-only push trigger. Both tracked workflow files passed actionlint 1.7.7 with ShellCheck and Pyflakes integrations omitted. This isolates the failure to hosted startup before runner execution. No specific YAML defect, billing issue or policy cause was established.

Canvas is a fork with 25 workflow files, including a pull-request CI trigger, but the Actions API reported zero registered workflows and zero runs. Fork Actions enablement needs owner verification. Both repositories returned 403 for Actions permissions and Engine check-run detail was inaccessible. An administrator should inspect the failed run annotations and repository Actions policy, confirm permitted actions and fork workflow availability, then verify the reviewed heads. Canvas Issues are disabled, preventing the inherited ready-for-dev issue linkage. No policy changes or manual reruns were made.

Keep both candidates under review. Signed admission, isolation, upstream pins, locks and workflows are unchanged from Mission 11. **M2 native remains NO-GO at 0/4.** Mission 11 dependency exceptions, M3, combined acceptance, hosted verification and distribution gates remain open. No new native execution, deployment or release.
