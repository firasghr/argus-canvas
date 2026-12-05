# M4 Phase 03 operator workspace verification

Phase 03 builds on Engine PR #66 at `fd246b8cfb9c81cd510d7b20ab1c1975bc87bf21`
and Canvas PR #8 at `7534b38768af6e8f2cb66d94ef52a4107ebf48ad`.
The paired draft PRs pin the candidate revisions. The application uses the
original OpenHands Application Settings, Projects, project board, and review
conversation views.

## Running application

| macOS application or browser | Screenshot |
| --- | --- |
| ARM64 app and original project shell | [Desktop workspace](phase03-desktop-workspace.png) |
| Managed review service and reachable local model | [Desktop system status](phase03-desktop-health.png) |
| Combined review service, readable Cairn ledger and unavailable configured model after simulated provider failure | [Browser system status](phase03-browser-health.png) |
| Explicit history, synthetic mission relationship, recorded task and approval | [Browser operational history](phase03-browser-operations.png) |
| Retired operator-maintained asset reference | [Browser asset inventory](phase03-browser-assets.png) |

All project, run, asset, and approval records shown are synthetic. System health
uses the real service, SQLite database, local ledger and Ollama inventory. The
screenshots and local checks cover the workspace and its existing local
lifecycle. The original independent native acceptance requirements still
apply, and Engine's Phase 02 blocker register remains in effect.

## Results

| Check | Local result |
| --- | --- |
| Production Chrome smoke | Passed. Actual combined service with separate review and control credentials and one SQLite owner. Verified project editing, asset retirement, explicitly linked history and approvals, archive browsing and read-only notes. Existing responsive layout, persistence, project isolation, evidence, export, theme, and model usage checks passed |
| Real Ollama discussion | Passed streaming, usage reporting, cancellation, persistence, isolation and a simulated provider outage using the existing defensive acceptance fixture |
| Packaged macOS desktop smoke | Passed on Apple Silicon. Verified automatic review authentication, archive and asset persistence across restart, restoration and writable conversation, export, model-disabled startup, live Ollama inventory, recovery, and child cleanup after both normal close and parent termination |
| Canvas quality | Production build and local deep signature verification passed. TypeScript, translation completeness, and 46 focused tests passed. Changed-file ESLint reported one existing theme-token warning and zero errors |
| Engine quality | 21 focused review tests passed. Full macOS `make check` passed lint and type checking, with 973 pytest passes, 46 skips and the five Phase 02 baseline failures |

The first desktop and browser runs found duplicate project sections after
editing. Giving the operations section its own React key fixed the duplicate
on both surfaces. The final smoke follows the conversation link inside the
project card to verify archived session access.

## Reproduce

Use the paired candidate checkouts in sibling `engine` and `canvas` folders.
Use ARM64 Node 24.22.1, npm 11.12.1 and ARM64 `uv` on Apple Silicon.
From the parent folder:

```sh
cd engine
uv venv --python 3.13 .venv
uv pip sync --python .venv/bin/python requirements.lock
cd ../canvas
npm ci --ignore-scripts
npm run build:argus:desktop
codesign --verify --deep --strict dist-argus-desktop/mac-arm64/ARGUS.app
open dist-argus-desktop/mac-arm64/ARGUS.app
```

Start a cloud-disabled local Ollama instance in a separate terminal when
testing real provider behavior. The verification run used `gemma3:1b` and the
[documented loopback configuration](../../ARGUS_NATIVE_REVIEW.md#enable-evidence-discussion).
From `canvas`, run:

```sh
ARGUS_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
  ARGUS_REVIEW_OLLAMA_MODEL=gemma3:1b ARGUS_REVIEW_OLLAMA_PORT=11484 \
  ARGUS_SCREENSHOTS_DIR=/tmp/argus-workspace-browser \
  node tests/e2e/argus-review/smoke.mjs

ARGUS_DESKTOP_TEST_MODEL_PORT=11484 \
  ARGUS_SCREENSHOTS_DIR=/tmp/argus-workspace-desktop \
  node tests/e2e/argus-review/desktop-smoke.mjs
```

To run the browser app interactively with separate control and review tokens,
follow the [combined service commands](../../ARGUS_NATIVE_REVIEW.md#browser-development-and-combined-service).
The desktop package is signed ad hoc for local development.
