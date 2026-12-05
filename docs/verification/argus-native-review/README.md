# ARGUS Native Review Verification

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
