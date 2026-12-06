# ARGUS native review presentation

The comparison starts at Canvas `4c997258358abb5a1329c2d197e1f0151c46ffd4`
with Engine `d11d3ae357f52ad393bc2d30af611434d8869c14`. Native Canvas
presentation is based on OpenHands `2c4f474509b1d9c7ce89f3420dcd33bbf3269396`.
The reusable Strix viewer is present in the already reviewed Strix revision
`6b7ae2ebe4d47037a927aade23265ff4e4f27e84` under
`strix/interface/viewer/frontend/src/components/`.

## Source mapping

The supplied references are ARTEX, revision `8f2fd634be17e58995043159813642654e3c22c5`.
Their actual sources are under `web/src/app/(main)/` in that repository, which
has its own Next.js layout, services, and permissions. The ARTEX pages serve
as comparative references. The implementation uses actual OpenHands and
Strix presentation with the existing ARGUS review data.

| Screen | ARTEX origin | Reuse in Canvas |
| --- | --- | --- |
| Application and settings navigation | `_components/sidebar/app-sidebar.tsx`, `system/*/page.tsx` | Original Canvas sidebar, settings layout, theme selector, and OpenHands segmented controls |
| Projects, conversation, composer, sessions | `chat/page.tsx`, `function/tasks/detail/_tabs/sessions-tab.tsx` | Original Canvas project board, shared session list, chat, composer, and message components |
| Findings and evidence | `function/findings/_components/findings-table.tsx`, `function/traffic/page.tsx` | Strix `IssueSeveritySummary` with Canvas Settings table styles and existing scoped receipt links |
| Operations and reports | `function/tasks/page.tsx`, `function/tasks/detail/_tabs/report-tab.tsx` | Strix `RunDetails` field and card organization, Strix severity summary, and Canvas row and status components |
| Assets | `function/assets/page.tsx` | Canvas table and original edit dialog primitives |
| Cairn and coverage | `function/tasks/detail/_tabs/graph-tab.tsx`, `function/tasks/detail/_tabs/coverage-graph-tab.tsx` | Existing scoped Cairn SVG and selection, Strix graph node styling and coverage outcome presentation adapted to recorded ARGUS semantics |
| Models, budgets, component status, storage | `system/llm/page.tsx`, `system/agents/page.tsx` | Canvas settings list, model selector, profile and disclosure styling, and original confirmation dialogs |
| Approval history and diagnostics | `system/intercept/approvals/page.tsx`, `system/logs/page.tsx` | Canvas Settings table presentation for redacted recorded rows |

The screenshots include live execution, traffic capture, retests, editable
agent configurations, and approval controls that have no equivalent in the
review-only ARGUS contract. The public Strix viewer contains a separate live
agent graph and report sections tied to its own runtime and raw records. The
review surfaces use the corresponding passive sections and existing scoped
ARGUS fields. Browser-only Canvas theme tokens replace viewer-only colors.

The imported Strix extracts are the severity summary, `Field` in `RunDetails`,
and the layout and status vocabulary of a `CoverageRenderer` row. The visual
graph borrows the viewer's dot field, compact controls and rounded node
presentation while retaining the SVG, recorded relationship layout and
accessible selector. Apache-2.0 attribution ships in `strix-LICENSE.txt`.
[Pinned Strix viewer source](https://github.com/usestrix/strix/tree/6b7ae2ebe4d47037a927aade23265ff4e4f27e84/strix/interface/viewer/frontend/src/components)

OpenHands maintains the shell, Forms, row surfaces, modal focus handling,
settings and themes. The source for the shared table styling is
`src/utils/settings-list-classes.ts`. Studio-specific auth, tool execution,
backend settings, live agent transcripts and workflow controls from the
reference pages are outside the reviewed presentation contracts.
[Pinned OpenHands Canvas source](https://github.com/OpenHands/OpenHands/tree/2c4f474509b1d9c7ce89f3420dcd33bbf3269396/src)

### Remaining visual differences

- The sidebar and conversational surfaces belong to OpenHands. Project and
  Settings navigation keep their scope as part of that shell.
- The findings table displays recorded IDs, severity, verification, receipts,
  and report links. The current review projection omits vulnerability titles,
  raw finding text, and raw request or response payloads.
- Cairn shows the recorded facts and intents. ARTEX's live graph, minimap and
  additional node types have no direct implementation for the existing Cairn
  review schema.
- The approval and diagnostics tables show scoped, redacted history. The
  reference's action controls and live event streams remain unavailable.
- Models and usage reflect installed Ollama models and measured local counts.
  The review retains the existing accounting and private restore contracts.

## Reproduce the comparison

Build the baseline checkout and this branch using the same Engine checkout and
the [existing Apple Silicon build instructions](M4_ARTEX.md#reproduce-on-apple-silicon).
Run this branch's production smoke harness against each package. Set
`ARGUS_DESKTOP_APP` to the absolute path to the package being captured. Set
`ARGUS_SCREENSHOTS_DIR` separately for each run. Use an existing loopback
Ollama instance with `gemma3:1b` installed for the model workflow.

```sh
cd canvas
ARGUS_RICH_VISUAL_FIXTURE=1 ARGUS_DESKTOP_TEST_MODEL_PORT=11484 \
  ARGUS_SCREENSHOTS_DIR=/tmp/argus-ui-desktop \
  node tests/e2e/argus-review/desktop-smoke.mjs

ARGUS_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
  ARGUS_RICH_VISUAL_FIXTURE=1 ARGUS_REVIEW_OLLAMA_MODEL=gemma3:1b \
  ARGUS_REVIEW_OLLAMA_PORT=11484 ARGUS_SCREENSHOTS_DIR=/tmp/argus-ui-browser \
  node tests/e2e/argus-review/smoke.mjs
```

For an isolated visual handoff, add `ARGUS_KEEP_SYNTHETIC_DESKTOP_STATE=1`
to the desktop command. A successful run prints the private test directory.
ARGUS can open that directory with `open -n -a /absolute/path/ARGUS.app
--env ARGUS_DESKTOP_DATA_DIR=/absolute/path/to/test-directory`.

## Verification

| Check | Result |
| --- | --- |
| Source reuse | OpenHands shell, project board, chat, composer, settings and dialogs remain the application surfaces. The Strix extracts and license are bundled with production Canvas |
| Production browser | Chrome passed real Ollama discussion with streaming, usage, stop, restart, project isolation and provider failure. Product navigation, evidence and reports, keyboard focus and the 390-pixel Findings layout were exercised |
| Original macOS package | Exact original Canvas build passed with the same synthetic fixture and comparison captures |
| Corrected macOS package | ARM64 build passed strict ad-hoc signature verification. Production Electron smoke passed scoped review, graph controls, reports, budgets, model-disabled startup, retry, restoration, restart and clean shutdown |
| Appearance and resizing | The macOS app rendered Light+ and OpenHands Neutral. The capture run resized the real window to 850 by 730. The existing theme picker was also exercised through keyboard selection in an isolated native session |
| Focused Canvas regressions | 56 passed across the Project, Projects, Application Settings, command menu and managed review policy suites. Type checking and changed-file ESLint passed |

[Full-window screenshot pairs and reference links](native-ui/screenshots.md)

The owner review build is also launchable as an isolated copy outside the
repository. The before-and-after captures are available for approval before
Phase 06 starts.
