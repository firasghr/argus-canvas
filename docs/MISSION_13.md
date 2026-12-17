# Mission 13 · Integrated desktop alpha

**GO for supervised local review on tested Linux x86-64.** macOS, hosted checks and distribution remain unqualified. The desktop can review records and discuss selected text. It cannot submit control jobs. **M2 native stays NO-GO at 0/4.**

## Paired revisions

| Repository | Preserved Mission 12 parent | Reproduce with |
|---|---|---|
| Engine | [#82](https://github.com/firasghr/argus-agentic-security/pull/82) · `dee16f7bd00198875ae0cafe60b5f604cae5efe1` | [0a2b5af15ae0578b8539691f7a1210c7b393bbe0](https://github.com/firasghr/argus-agentic-security/commit/0a2b5af15ae0578b8539691f7a1210c7b393bbe0) |
| Canvas | [#18](https://github.com/firasghr/argus-canvas/pull/18) · `94cee19e335baf420747e66e63490990ef7aa874` | [3d7f75426f12730be3a06133d438f740343893f9](https://github.com/firasghr/argus-canvas/commit/3d7f75426f12730be3a06133d438f740343893f9) |

Tests ran on the working changes committed here. Engine code ends at [eea8d1b](https://github.com/firasghr/argus-agentic-security/commit/eea8d1ba7ac9a90ae64c44c60f6afafe5ae60136). Its next two commits isolate dependency proposals. Canvas includes [the lock update](https://github.com/firasghr/argus-canvas/commit/66cec71926650d2285dc564e9f4a981f26e90b93). Later commits add captures and documentation only.

## First launch

Use a new folder, Node 24, npm 11, uv and a graphical session. Linux needs Electron libraries and a functioning Chromium sandbox. Use native ARM64 tools on Apple Silicon.

```sh
git clone -b integration/mission-13 https://github.com/firasghr/argus-agentic-security.git engine
git clone -b integration/mission-13 https://github.com/firasghr/argus-canvas.git canvas
git -C engine switch --detach 0a2b5af15ae0578b8539691f7a1210c7b393bbe0
cd canvas
git switch --detach 3d7f75426f12730be3a06133d438f740343893f9
npm run setup:argus
npm run start:argus
```

Setup creates missing environments, checks Engine imports, installs the pinned Electron binary and builds Canvas. It reuses existing environments. For an older checkout, sync the Engine lock with `uv pip sync requirements.lock` in Engine and run `npm ci --ignore-scripts --no-audit --no-fund` in Canvas first. Set `ARGUS_ENGINE_DIR` to the absolute checkout if it is not named `../engine`. Use `npm run check:argus` for diagnostics, `npm run dev:argus` to rebuild and launch, and `npm run start:argus` for subsequent launches.

Development uses the private ARGUS Development app-data directory. For a disposable workspace export `ARGUS_DESKTOP_DATA_DIR="$(mktemp -d)"` before launch and keep the path for restart. The desktop supplies its own review credential. Never put a control token in Canvas. Start with a project, save its goal, open Chat and attach synthetic text. Without a provider choose **Switch to notes**. For local inference, start Ollama, install a local text model, then use **Settings → AI models → Refresh AI models**, select the tag and save. Default port is 11434. An optional private mode-0600 desktop.json in the data directory can set `{"ollamaPort":19513}`. Restart local review after changing the port. Only eligible loopback inventory entries can be selected.

## What changed and what ran

Debian 13 x86-64, Python 3.13.5, Node 24.22.3, npm 11.19.1, Electron 45.5.0, Xvfb 1440×960, Tini subreaper and Chromium sandbox enabled. Clean npm install used the existing checksum-verified Electron distribution. Setup was exercised with installed dependencies. A fresh source launch and SIGTERM released the owned Engine. Missing Engine and missing display produced specific diagnostics. No Mac was available.

| Area | Observed behavior |
|---|---|
| Projects and chat | Name and summary filtering for active and archived lists, result count, reset, empty search recovery and direct note mode. Created a project and session, edited its goal, tested filter/reset, archive/restore, attachment selection, notes and saved conversation recovery. |
| Evidence, workspaces and reports | Reviewed overview, activity, findings, assets, knowledge, evidence, reports, settings, backup and troubleshooting workflows. Record tabs now synchronize the URL and sidebar while retaining return context. Records offer retry. Reports show loading and prevent export while a decision is saving. HTML export and integrity text passed. Local SHA-256 comparison rejected malformed and mismatched values and accepted a case-normalized match. Digest equality cannot establish provenance. |
| Graph | Fixed an SVG marker reference that used the source identifier instead of the graph identifier. Node selection now recenters, highlights neighbors and offers direct relationship navigation. Traversal, arrow references, zoom, pan and fit passed on recorded synthetic receipts. |
| Engine and provider | Malformed inventory no longer appears as an empty installation. The authenticated settings response gives the loopback port and reads selection revision after network I/O. Refresh updates model, profile, capability and component queries. A concurrent change and stale revision rejection were tested. |
| Boundaries and recovery | Review API 401 without authentication, 200 in the managed renderer and no jobs endpoint. Project isolation, invalid private state, missing ledger, Engine death and retry, abrupt desktop loss, backup recovery and normal shutdown passed. No credential bridge or new execution permission. |

### Real model and limitations

The desktop used genuine CPU inference with Ollama 0.11.10 and `qwen2.5:0.5b` manifest `a8b0c51577010a279d933d14c2a8ab4b268079d44c5c8830c0a93900f1827c67`. The Linux archive matched its GitHub release SHA-256 and the model blobs matched the registry manifest. No remote provider or credentials were used.

The first broad question missed the ticket ID in the synthetic handoff. A direct extraction prompt naming handoff.txt returned **ALPHA-731** with 241 input and 20 output tokens. It also added explanatory prose despite the code-only request. The corrected prompt reproduced the ID. A second request streamed visible output before Stop. Relaunch restored one complete and one cancelled turn, with one incomplete usage count. A deliberately disconnected loopback socket then exercised offline status and saving a note. Treat answers as unverified and check the cited source. The separate desktop smoke uses a deterministic HTTP provider, seeded graph and evidence. These do not qualify native components.

[Model settings](mission-13/local-model.png) · [Live answer](mission-13/local-answer.png) · [Restart](mission-13/local-recovery.png) · [Offline](mission-13/offline.png) · [Project filter](mission-13/desktop-project-filter.png) · [Digest comparison](mission-13/desktop-artex-evidence-full.png) · [Graph](mission-13/desktop-artex-graph-full.png) · [Report](mission-13/desktop-artex-report-full.png)

### Reproduce validation

Run from Canvas after setup. Use a Linux subreaper such as `tini -s --` before the Node test command in minimal containers. The last model test requires an installed tag and a running local Ollama. It asserts the specific answer and may fail on model variability.

```sh
export ARGUS_ENGINE_DIR="$(cd ../engine && pwd -P)"
export ARGUS_SCREENSHOTS_DIR="$(mktemp -d)"
npm run typecheck
node_modules/.bin/vitest run --maxWorkers=1 __tests__/scripts/argus-dependency-compatibility.test.ts electron/lib
ARGUS_DESKTOP_DEV=1 node tests/e2e/argus-review/desktop-smoke.mjs
ARGUS_DESKTOP_LIVE_MODEL=qwen2.5:0.5b ARGUS_OLLAMA_PORT=19513 node tests/e2e/argus-review/desktop-model.mjs
cd "$ARGUS_ENGINE_DIR"
PYTEST_ADDOPTS="-q tests/test_managed_review.py tests/test_local_service.py $(echo tests/test_review*.py)" make check
```

38 Engine tests passed with one Starlette test-client deprecation warning. Ruff, mypy and uv package consistency passed. 40 Canvas tests, production build, type check, touched TypeScript ESLint, JS syntax, Prettier, desktop smoke and the direct-question model test passed. Vite still warns about future native config loading.

## Dependency decisions

Production npm audit was clean. Full lock audit before and after had 17 package entries, one high and 16 moderate, 27 distinct advisory URLs. Four semver 6.3.1 copies moved to 6.3.2 and one 7.8.2 to 7.8.6. GHSA-rfgr-cjwv-66j6 still applies to app-builder-lib's 7.7.4 under ~7.7.3. Latest electron-builder 26.18.0 retains this constraint. tar 7.5.24 has 22 records requiring 8.0.2 or later. Packaging and node-gyp still request 7.x. glob, minimatch and postcss-selector-parser remain constrained by the [Mission 11 parents](MISSION_11.md). No major override or forced resolution. Run `npm audit --package-lock-only --ignore-scripts` with and without `--omit=dev`.

Two separate metadata candidates include exact index versions and published replacement wheel checksums. Isolated CPython 3.14.3 wheel-only installs and uv pip check passed for [Cairn, 24 packages](https://github.com/firasghr/argus-agentic-security/commit/174bea216c5fba07cd5bc1f5e7ded927059694cb) and [Hermes, 66 packages](https://github.com/firasghr/argus-agentic-security/commit/0a2b5af15ae0578b8539691f7a1210c7b393bbe0). PyPI showed no active entries for the six proposed versions. Cairn HEAD still matched 8e7e0ea6. All 14 prior records remain open on the enforced lock. Hermes HEAD 6fc64e6f237f91fac6fa41f2d45e1d9a1ea0f21e still pairs browser-harness 0.1.13 with Pillow 13.0.0. The 0.1.16 experiment addresses metadata only. No candidate was loaded into a native runtime. Review upstream lock revisions, verify identities and repeat independent qualification before adoption.

## Owner verification

- Inspect [Engine startup annotations](https://github.com/firasghr/argus-agentic-security/actions/runs/49952990232) and repository Actions policy. The prior PR had a BuildFailed placeholder with zero jobs. Canvas is a fork with zero registered workflows despite tracked CI files. Review fork workflow permissions before enabling reviewed checks. The integration received HTTP 403 on Actions permissions and Engine check-run detail. No billing or YAML cause is established. Verify both PR heads before integration. Canvas Issues are disabled, blocking inherited issue linkage.
- On an Apple Silicon Mac run the source flow above, then `npm run build:argus:desktop`. Copy the resulting dist-argus-desktop/mac-arm64/ARGUS.app outside the checkout, run `codesign --verify --deep --strict` on it, open it and run desktop-smoke.mjs with ARGUS_DESKTOP_APP pointing to the copy and ARGUS_DESKTOP_DEV unset. Check Dock identity, window controls, restart, quit and orphan cleanup. Packaging, signing and distribution remain unverified here.
- Both cumulative PRs require review. Signed admission, security controls, upstream pins and independent gates remain intact. No new M3, combined native or release acceptance is claimed.
