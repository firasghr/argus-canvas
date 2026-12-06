# M4 Phase 04 persistent intelligence verification

The paired Phase 04 drafts start at Engine
`d8a9ce7f91a830b5bca63cf2e2bad9ed93ea4e0e` and Canvas
`35923b78795f61825900d50412ac18cbe4eab836`. The draft PRs pin the exact
candidate revisions. Phase 04 uses the original OpenHands project,
conversation and Application Settings surfaces.

## Running application captures

| Surface | Screen |
| --- | --- |
| Chrome project knowledge | [Search results with labeled source types](phase04-browser-knowledge.png) |
| Chrome Cairn evidence | [Recorded relationships, open relation and superseded receipt](phase04-browser-graph.png) |
| ARM64 macOS conversation | [Real local model response and supplied-source snapshot](phase04-desktop-attribution.png) |
| ARM64 macOS Application Settings | [Available review capabilities and permissions](phase04-desktop-capabilities.png) |

Captured records are synthetic. The model response is actual local inference.
The numbered source panel records the context supplied by the application.
Reference markers in generated text remain model output.

## Local results

| Check | Result |
| --- | --- |
| Production Google Chrome | Passed with the real combined local service. Verified project search and isolation, text attachment import, Cairn relationships and remediation links, real local Ollama discussion, persisted attribution and attachments after restart, scoped JSON export, provider failure, and archived read-only access |
| Packaged ARM64 macOS app | Passed. Verified review-only automatic authentication, the same search, attachment, Cairn and inference workflow, restart persistence, provider failure, archive browsing, and normal/crash child cleanup |
| Canvas quality | Production and library builds passed. The local macOS signature verified. TypeScript, translation completeness, changed-file ESLint, and 46 focused tests passed |
| Engine quality | 37 focused tests passed. Full macOS `make check` passed formatting, lint and type checking. Pytest reported 974 passed, 46 skipped and the five Phase 03 baseline failures |

Browser and desktop smoke locators were scoped to the actual project list and
board links after the first runs exposed matching names in the preserved
sidebar and evidence sections. The final runs passed with clean child-service
shutdown. The synthetic graph captures show recorded ledger data. Independent
native Cairn acceptance still requires separate evidence. Binary document
types, native skill activation and hosted verification remain outside the
verified local milestone.

## Reproduce on Apple Silicon

Use sibling `engine` and `canvas` checkouts from the paired drafts.
Use ARM64 Node 24.22.1, npm 11.12.1, and ARM64 `uv`. Run from the parent:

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

For the real-model tests, launch cloud-disabled loopback Ollama in a separate
terminal and install the model if needed.

```sh
OLLAMA_NO_CLOUD=1 OLLAMA_HOST=127.0.0.1:11484 ollama serve
# In another terminal
OLLAMA_HOST=127.0.0.1:11484 ollama pull gemma3:1b
```

From `canvas`:

```sh
ARGUS_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
  ARGUS_REVIEW_OLLAMA_MODEL=gemma3:1b ARGUS_REVIEW_OLLAMA_PORT=11484 \
  ARGUS_SCREENSHOTS_DIR=/tmp/argus-phase04-browser \
  node tests/e2e/argus-review/smoke.mjs

ARGUS_DESKTOP_TEST_MODEL_PORT=11484 \
  ARGUS_SCREENSHOTS_DIR=/tmp/argus-phase04-desktop \
  node tests/e2e/argus-review/desktop-smoke.mjs
```

The smoke tests use isolated SQLite state, synthetic Engine records and a local
Cairn ledger initialized with synthetic observations. Provider failure is
exercised by changing the service configuration to a held test-only port.
Use the [combined service startup](../../ARGUS_NATIVE_REVIEW.md#browser-development-and-combined-service)
for manual browser testing. The package is ad-hoc signed for local development.
