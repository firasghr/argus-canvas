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
