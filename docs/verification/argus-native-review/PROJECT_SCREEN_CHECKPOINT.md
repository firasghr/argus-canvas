# Project workspace and Findings checkpoint

This checkpoint follows owner review of Canvas `c3a6f89a23a4ac8bb750030e9236f67872c889fe`.
The review is scoped to the project overview and Findings. Other project views
keep their existing navigation and presentation. Conversation routes keep the
original OpenHands sidebar, history, message stream and composer.

| Reference | Applied to the checkpoint |
| --- | --- |
| Strix viewer `App.tsx` at `6b7ae2ebe4d47037a927aade23265ff4e4f27e84` | The complete workspace frame uses the rail, bordered top toolbar, independent reading area, narrow-layout tabs and overview summary structure. The project rail uses OpenHands `SidebarNavLink` |
| Strix `FindingsList` and `VulnerabilityDetail` in the same viewer | A row opens a reading view with evidence on one side and recorded metadata on the other. Review keeps the evidence and report links on the list |
| ARTEX Findings at `8f2fd634be17e58995043159813642654e3c22c5` | A page heading, six full-width summary tiles, compact filter toolbar, dense list, inline disclosure and page footer follow the supplied reference arrangement |
| ARTEX task detail and overview at the same revision | The project page has a persistent task-level header, overview metrics, reading column, and supporting intelligence and status panels |

The Findings table uses scoped receipts, assets, recorded verification, and
report references from Engine. Recorded identifiers remain visible where the
API supplies metadata without a finding title. The project actions and drafting
forms remain available through the original components. Existing Engine APIs,
credentials, and operator permissions are unchanged.

[Strix viewer source](https://github.com/usestrix/strix/blob/6b7ae2ebe4d47037a927aade23265ff4e4f27e84/strix/interface/viewer/frontend/src/App.tsx)
· [ARTEX Findings source](https://github.com/BaaRai/ARTEX/blob/8f2fd634be17e58995043159813642654e3c22c5/web/src/app/%28main%29/function/findings/page.tsx)
· [ARTEX project overview reference source](https://github.com/BaaRai/ARTEX/blob/8f2fd634be17e58995043159813642654e3c22c5/web/src/app/%28main%29/function/tasks/detail/_tabs/overview-tab.tsx)

## Full-window captures

The packaged app used the OpenHands Light+ theme and eight synthetic records.
The comparison pairs the supplied Findings reference with the running application.
ARGUS displays project-scoped results, recorded verification, evidence references
and reports. ARTEX's cross-task grouping, task metadata and execution actions
account for the visible differences in the toolbar and table.

[Owner Findings reference](https://github.com/BaaRai/ARTEX/blob/8f2fd634be17e58995043159813642654e3c22c5/screenshots/findings.png)
· [ARGUS Findings](project-screen-checkpoint/findings.png)
· [Project workspace](project-screen-checkpoint/workspace.png)
· [Expanded finding](project-screen-checkpoint/finding-details.png)

## Reproduce the checkpoint

Use the existing [Apple Silicon build instructions](M4_ARTEX.md#reproduce-on-apple-silicon).
Run the focused visual checkpoint against the ad hoc signed local package.

```sh
cd canvas
ARGUS_RICH_VISUAL_FIXTURE=1 ARGUS_SCREENSHOTS_DIR=/tmp/argus-screen-checkpoint \
  node tests/e2e/argus-review/workspace-checkpoint.mjs
```

## Verification

| Check | Result |
| --- | --- |
| Production build and macOS package | Apple Silicon bundle built and passed `codesign --verify --deep --strict` |
| Packaged application checkpoint | Project and Findings opened on isolated synthetic data. Severity filtering, search, keyboard disclosure, HTML export and opening the linked report passed |
| Production Chromium smoke | Passed with real local Ollama `gemma3:1b`, project and session flows, review records and reports, responsive Findings at 390 pixels, streaming, usage, cancellation, restart, project isolation and provider failure |
| Focused Canvas suites | 44 tests passed across projects, project routes and command menu |
| Canvas TypeScript and changed-file ESLint | TypeScript passed. ESLint reported two existing off-token warnings and zero errors |

Engine remains at `d11d3ae357f52ad393bc2d30af611434d8869c14`.
Phase 06 remains paused while the owner reviews these screens.
