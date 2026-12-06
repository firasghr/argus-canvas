# Unified ARGUS project workspace

This Canvas checkpoint builds on `bffc984ae010f082bbfbf62799cc106f9e862b79` and keeps Engine at `d11d3ae357f52ad393bc2d30af611434d8869c14`.

The OpenHands root continues to own the application shell. One review frame now provides the project selector, breadcrumbs, scroll container and section navigation. The desktop rail keeps its 240 CSS pixel default and original collapse behavior. Collapsed desktop navigation uses the same destinations as icons. Narrow screens retain a single scrollable shortcut row and the native drawer. Direct conversations and project-scoped records retain the project context and use the same toolbar. Settings keeps the ARGUS rail and its existing categories.

| Surface | Reuse and presentation |
| --- | --- |
| Overview and Findings | Preserve the refined layouts, reading panel, catalog controls and HTML export |
| Chat | Native OpenHands session list, message presentation, composer and evidence panel inside the shared frame |
| Operations | Shared compact table and search toolbar for linked runs. Recorded task details and diagnostics remain available in context |
| Assets | Shared table and category badges, with the existing create/edit dialogs and archive behavior |
| Intelligence | Existing Cairn graph and coverage sit together. Knowledge edits, observations and comparisons open in contextual panels |
| Evidence | Recorded source labels lead each row. Full record IDs and SHA-256 digests are available in expandable details |
| Reports | Scoped report browser and the existing Strix-derived severity summary and detail fields in the shared reading area |
| Settings | Original Canvas controls for model, component, capability, audit, diagnostics and storage categories |

No review API or Engine execution behavior changed. The visuals use synthetic records. The recorded Cairn graph was loaded through the existing project-scoped review contract.

## Reproduce the capture

Use the [Apple Silicon build instructions](M4_ARTEX.md#reproduce-on-apple-silicon). In Canvas, install Playwright's pinned video helper and run the packaged workspace test.

```sh
npx playwright install ffmpeg
ARGUS_RICH_VISUAL_FIXTURE=1 ARGUS_SCREENSHOTS_DIR=/tmp/argus-unified-workspace \
  node tests/e2e/argus-review/workspace-navigation.mjs
```

The harness sets the packaged Electron renderer to a 1600 × 1000 logical viewport, verifies the active section and shared geometry after each transition, then repeats the sweep in OpenHands Neutral. The recording is one continuous Light+ pass through the eight sections and into a linked report.

[Light and dark screenshots and continuous recording](../../../.pr/argus-unified-workspace.html)

Phase 06 remains paused for visual approval.

## Verification results

- The production build and Apple Silicon bundle passed. The installed copy passed strict ad hoc signature verification and the packaged app produced the final captures.
- The native navigation test verified all eight sections in both appearances. It checked constant sidebar and toolbar bounds, one exposed project navigation, the selected project and active section, note persistence through the native composer, the scoped Cairn graph, a linked report, and the Settings categories.
- The previous packaged Overview and Findings checkpoint also passed, including the 390 × 844 layout, keyboard reading panel, filtering, project switching and HTML export.
- The production Chromium smoke passed with real local Ollama, including model selection, recording state, streaming, usage, cancellation, restart, isolation and provider failure.
- TypeScript and 78 focused tests passed. Changed-file ESLint reported zero errors and eight existing style warnings.

The local packager used an already installed ARM64 copy of the pinned Python 3.13.12 runtime after the runtime download stalled. No packaging source or runtime version changed.
