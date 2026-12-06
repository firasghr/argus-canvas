# M4 phase 02 Canvas consolidation

The candidate includes the full OpenHands-based Canvas stack from PR #3
through #7. The original OpenHands ancestor is
`2c4f474509b1d9c7ce89f3420dcd33bbf3269396` and the inherited application tree was
verified at `1846875d57e7fd79856a763d118369be906bbe98`. The earlier custom Canvas
branches from PRs #1 and #2 remain independent. Phase 02 stages and verifies a
replacement desktop bundle before publishing it to the launch path. It also
keeps review queries out of standard Canvas command-menu rendering and checks
that the existing library build ships its local fonts and font notices. The
paired Engine includes the locked owner plan, backup publication fix, and
passive Cairn ledger fix.

| Review surface | Owning contract |
| --- | --- |
| Projects, sessions, history, knowledge, report drafts and export | Original Canvas routes and widgets with the Engine review API. SQLite owns durable state |
| Browser | Combined Engine owner and two credential-scoped localhost listeners. The review token is entered through the connection form and kept in memory |
| Desktop | Bundled production Canvas and one authenticated review-only child. The original native Electron window and browser shell retain the same application routes |
| Model | Optional local Ollama for selected-record discussion. Availability and provider-reported usage appear in Settings |
| Native components | Canvas shows reviewed stored projections. Independent native runtime acceptance is governed by the unchanged Engine gates |

[Startup and compatibility guide](../../ARGUS_NATIVE_REVIEW.md) ·
[Prior milestone measurements and screenshots](README.md)

## Candidate evidence

| Check | Result |
| --- | --- |
| Production ARGUS build | `npm run build:argus:desktop` built the production web distribution and a strictly verified, ad-hoc signed Apple Silicon application |
| Standard Canvas and library builds | Both `npm run build` and `npm run build:lib` passed on the final source. Upstream Vite/Rolldown build warnings remain |
| Running packaged app | Passed outside the source tree. Automatic review authentication, reconnect and project persistence, export, service retry, parent-crash cleanup, disabled model and real reachable local model were exercised |
| Failed package signing | The attempt failed inside the staged sign operation. The already published app retained its signature and its ASAR matched the pre-attempt launch copy |
| Production Chrome, model disabled | Passed with the combined service, an isolated SQLite database, dedicated review and control credentials, persisted review work and project isolation |
| Production Chrome, real `gemma3:1b` | Passed the same workflow, including selected-record discussion, streaming, usage, cancellation, restart and provider failure |
| Regression comparison | The original OpenHands checkout passed the server-rendered command menu and library tests. The pre-fix stack reproduced a missing query client in standard SSR and a stale expected external font URL. Both affected suites passed after the fixes, 41 tests total |
| Static quality | Full lint completed with zero errors and 129 warnings. Final source typecheck and translation coverage passed. The modified command-menu file passed ESLint |
| Full Canvas Vitest | 11,563 passed, 16 failed, 3 skipped, and 7 todo. An additional suite had no registered Vitest tests. Its two desktop policy assertions passed after switching the test registration from Node's runner to Vitest |
| Inherited host failures | All 15 Docker shell assertion failures reproduced on the pinned OpenHands checkout. Thirteen report shell startup stderr, and two encounter the system Bash 3.2 empty-array behavior. The restart fixture timed out in the full run and passed in isolation on the candidate. The original checkout also had an isolated restart fixture failure on a different case. The independent fixture was left as supplied |
| Installed Canvas dependency policy | The same upstream npm lock and OpenHands license are present. Project package advisories remain subject to release review |

[Restored conversation](m4-phase02-desktop-review.png) ·
[Service recovery](m4-phase02-desktop-recovery.png)

Tested application source is `26ea7deda686863c8d9f98a72d2c4ac0b9fa87f3`.
The paired Engine branch and its full Linux software verification are recorded
in [Engine draft #66](https://github.com/firasghr/argus-agentic-security/pull/66).

## Reproduce the review checks

Use the exact revisions listed in the paired draft PRs. On ARM64 macOS with
ARM64 Node 24.22.1, npm 11.12.1, and ARM64 uv, run these from `canvas` after
setting up `engine/.venv` from its committed lock.

```sh
npm ci --ignore-scripts
npm run build:argus:desktop
open dist-argus-desktop/mac-arm64/ARGUS.app
ARGUS_DESKTOP_APP="$PWD/dist-argus-desktop/mac-arm64/ARGUS.app" \
  node tests/e2e/argus-review/desktop-smoke.mjs
ARGUS_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
  node tests/e2e/argus-review/smoke.mjs
```

For real model evidence, start the separate loopback-only, cloud-disabled
Ollama instance in the product guide. Set `ARGUS_REVIEW_OLLAMA_MODEL=gemma3:1b`
and `ARGUS_REVIEW_OLLAMA_PORT=11484` for the browser smoke. Set
`ARGUS_DESKTOP_TEST_MODEL_PORT=11484` for the desktop smoke. Both tests use
isolated synthetic state.
