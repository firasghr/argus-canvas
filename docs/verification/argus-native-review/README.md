# ARGUS Native Review Verification

## Apple Silicon desktop package

The ad-hoc signed ARM64 `ARGUS.app` passed strict code-signature verification
and launched through macOS Launch Services. The native window used the existing
Canvas review shell, and quitting exited both the app and its bundled review
process. The packaged Playwright smoke used a fresh private SQLite directory and
verified automatic credentials, workspace restoration after restart, note and
objective persistence, and a real project export. The test stopped the review
process, used the recovery screen to reconnect, then killed the parent app to
verify that Engine exited and the next launch could acquire the database lock.
Settings showed both the default disabled model and a real reachable local
`gemma3:1b` when configured. Screenshots contain synthetic test data.

- [Native macOS window](desktop-native-window.png)
- [Restored review conversation](desktop-review.png)
- [Review service recovery](desktop-recovery.png)
- [Model disabled](desktop-model-disabled.png)
- [Local model reachable](desktop-model-available.png)

The production Chromium smoke passed in the existing combined browser lifecycle
both with the model disabled and with real local Ollama. The model run exercised
streaming, recorded usage, cancellation, restart, project isolation and provider
failure. Canvas production build, ARM64 packaging, typecheck, translation
coverage, changed-file lint and formatting, and two new desktop request-policy
tests passed. Engine Ruff, mypy, and 27 focused tests passed. Full Engine testing
on this Mac produced 967 passes, 46 skips and the same five failures documented
on the browser milestone baseline: one GPG Ed25519 failure and four Linux mount
tests that depend on `/proc/self/mountinfo`.

[Build and startup instructions](../../ARGUS_NATIVE_REVIEW.md).

## Project knowledge workspace

In production Chrome on Apple Silicon macOS, the smoke linked a synthetic
Engine run to a project and conversation, saved an objective, added an operator
note and evidence-cited remediation, and saved a report draft. It opened the
linked record and checked that the verified synthetic fixture and the unverified
Cairn fact digests had distinct labels. Its Cairn ledger held a seeded synthetic
receipt. The workflow used the existing ledger reader with no live Cairn socket.

After Engine restart, the browser reopened the project, checked its persisted
links and draft, and downloaded and parsed its version-2 JSON export. The export
contained the scoped notes, model transcripts, and evidence digests. A different
project could not read the linked record through its project route. Both the
real `gemma3:1b` run and the model-disabled run passed. Application Settings
showed recorded provider counts and correctly reported the unavailable model
after the smoke deliberately stopped using a reachable provider.

- [Project knowledge and report draft](knowledge-workspace.png)
- [Synthetic fixture and Cairn provenance](knowledge-provenance.png)
- [Application Settings with recorded tokens](knowledge-model-settings.png)

The production Canvas build, typecheck, translation coverage, formatting and
66 focused tests passed. Changed-file ESLint had no errors and one inherited
warning in the original project coordinator form. Engine's 39 focused tests
passed, including migration of earlier discussion links, project isolation,
revision conflicts, verified fixture attribution, and the exported snapshot.
Engine Ruff and mypy passed. The full Engine suite recorded 965 passes,
46 skips and the five macOS failures from Engine PR #62.

## Local evidence discussion

The production smoke ran on Apple Silicon macOS with Chrome, one Engine owner,
and `gemma3:1b` on a cloud-disabled Ollama daemon. In the existing Canvas
composer, the test selected a synthetic receipt, observed streamed text before
the terminal event, and verified provider-reported token counts. It stopped a
second response and restored the captured question and first answer after
restarting Engine. It then resumed the discussion with a real follow-up. A
cross-project transcript request returned 404. Restarting Engine with an
unavailable provider yielded a visible failure and kept the previous answers.

[Canvas discussion and provider counts](discussion-usage.png). Generated text is
masked in the screenshot to keep transcripts out of the repository.

Production Canvas build, TypeScript, translation coverage, and 66 focused
tests passed. Changed-file ESLint reported two inherited color warnings and no
errors. Engine Ruff and mypy passed. Full `make check` reached pytest and
reported 963 passed, 46 skipped and the same five macOS failures observed on
Engine PR #61. The focused discussion tests cover credential and project
boundaries, filtered model context, storage/restart, cancellation, malformed
provider streams, and unknown usage.

## Unified lifecycle

The production smoke test ran in Chrome on Apple Silicon macOS against one
Engine process, two authenticated loopback ports and a real temporary SQLite
database. It restored a saved note and selection after SIGTERM and restart,
rejected the wrong key on both listeners, rejected a competing database owner,
and observed zero unexpected browser errors, CSP violations or requests to the control
port. The desktop and mobile session drawer showed an empty session evidence
state. The unrelated synthetic receipt was visible in `/records` with its digest
and recorded provenance. The session drawer made no record-library request.

- [Earlier workspace drawer with the recorded-run catalog](argus-evidence.png)
- [Current session evidence drawer](unified-session-evidence.png)
- [Current synthetic evidence in the global record library](unified-recorded-evidence.png)

Canvas production build, TypeScript, translation coverage, changed-file ESLint
and Prettier, and all 65 focused tests passed. Engine Ruff and mypy passed.
Eleven focused Engine tests passed. The full Engine suite had 960 passes,
46 skips and 5 failures. All five failed again on the exact PR #60 baseline
`0f267f2d50ead15a01c301baca69d158b810b904` on the same Mac: one GPG Ed25519
key generation failure and four Linux `/proc/self/mountinfo` dependencies.

Engine's earlier GitHub run ended in `startup_failure` with path `BuildFailed`,
zero jobs and no downloadable log. Canvas has Actions enabled at the repository
level and GitHub lists zero workflows. The inherited validator requires a local
issue with `ready-for-dev`, and Canvas is a fork with Issues disabled. GitHub
Actions and the linked-issue gate remain pending. The validator and workflow
configuration were preserved.

[Engine startup failure](https://github.com/firasghr/argus-agentic-security/actions/runs/47468379385)

## Original OpenHands and native review baseline

The screenshots and results below record the baseline at Canvas PR #3 and
Engine PR #60. The historical drawer screenshots show the earlier placement of
the recorded-run catalog.

Captured on Apple Silicon macOS in Chrome, using the Paper theme at 1440 × 1000
for desktop and 390 × 844 for mobile. The original screenshots came from the
pinned Canvas revision `2c4f474509b1d9c7ce89f3420dcd33bbf3269396` running with
OpenHands Agent Server `1.66.0` and Automation `1.38.0`. The ARGUS screenshots
came from the production Canvas build served by the Engine review CLI.

| View | Original OpenHands | Integrated ARGUS |
| --- | --- | --- |
| Conversation home | [Original](openhands-home.png) | [ARGUS](argus-home.png) |
| Projects list | [Original](openhands-projects.png) | [ARGUS](argus-projects.png) |
| Project creation | [Original](openhands-project-create.png) | [ARGUS](argus-project-create.png) |
| Project workspace | [Original](openhands-project.png) | [ARGUS](argus-project.png) |
| Empty conversation | [Original](openhands-conversation.png) | [ARGUS](argus-conversation-empty.png) |
| Settings | [Original](openhands-settings.png) | [ARGUS](argus-settings.png) |
| Mobile project drawer | [Original](openhands-mobile.png) | [ARGUS](argus-mobile.png) |

The original conversation was an idle coordinator and had no model responses.
The review conversation uses the same chat layout and shows the operator note
in the original user message bubble. The record drawer displays metadata from
the test database's labeled synthetic fixture receipt.

- [Saved operator note](argus-conversation.png)
- [Stored evidence](argus-evidence.png)
- [Recorded activity](argus-activity.png)
- [Report metadata in the workspace drawer](argus-record-panel.png)

## Results

| Check | Result |
| --- | --- |
| Pinned Canvas install | `npm ci --ignore-scripts` passed with Node 24.22.1 and npm 11.12.1 |
| Original browser baseline | The OpenHands verification CLI passed stack health checks and opened the original home, Projects, conversation, Settings and mobile drawer |
| ARGUS production build | `npm run build:argus` passed. The deployable directory had no prerender server bundle, inherited key probe or Google Fonts URL in browser assets |
| ARGUS end-to-end | Chromium passed using real SQLite storage and the authenticated review service. It covered both session entry points, notes, refresh, restart, key rotation, selection, isolation, settings, desktop collapse, mobile workspace, records and network checks |
| Canvas quality checks | TypeScript and translation coverage passed. Changed TypeScript files passed ESLint and Prettier. The focused suite passed 76 tests, with another 23 conversation workspace tests and two upstream route-map tests passing independently |
| Engine review regressions | All nine review API, history and selection tests passed. Ruff format/lint and mypy passed |
| Database ownership | A second CLI owner was rejected while review served the file. The review service reopened the same file after a stop |
| Full Engine suite | 956 passed, 46 skipped, 5 failed. All five failures reproduced on the original Engine revision on this Mac in Linux-specific Strix tests |
| Full Canvas suite | An earlier run was stopped after checkout changes during verification and timing failures under host load. The focused tests were rerun against the updated Canvas source |

The upstream OpenHands verification feature map is used as a baseline and has
no ARGUS feature section. The ARGUS smoke test provides separate browser coverage.

[Startup and compatibility guide](../../ARGUS_NATIVE_REVIEW.md)
