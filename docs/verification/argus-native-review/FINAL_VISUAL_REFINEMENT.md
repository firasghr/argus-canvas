# Final visual refinement checkpoint

Canvas draft PR #13 continues from `428cc1062956ae76cbc1c363bf789295be87a9e2`.
The refinement applies to the Overview and Findings workspace frame. The Engine
is still `d11d3ae357f52ad393bc2d30af611434d8869c14`. The conversation layout, composer,
review contracts and other review screens retain their existing implementation.

## Screen decisions

| Area | Rendered change |
| --- | --- |
| Project frame | 240 CSS pixel desktop rail, resizable from 232 to 248 pixels with a separate preference, and a 52-pixel toolbar. The native rail keeps its collapse interaction. The selector uses the existing project list and route. A scrollable tab row and selector serve narrow screens |
| Overview | One flat metric strip, with the objective, findings distribution, recent recorded project activity and native sessions in the reading column. Coverage and component status sit in the secondary column. The detailed operator workspace stays below this summary |
| Findings | One summary strip and an aligned filter bar above the table. Recorded labels lead each row. Verification, counts and references come from the review catalog. Technical identifiers are available in the reading panel, including when the source lacks a display label |
| Reading panel | A selected row opens a stationary column beside the list on desktop and a bottom panel at narrow widths. Escape closes it and returns keyboard focus. Focus, review statuses, and severity use the active theme |

The Findings API exposes a recorded run label and scoped metadata. Rows use that
label when present and display **Unlabeled finding** otherwise. Evidence and
report navigation use their existing project-scoped destinations. The desktop
visual fixture deliberately contains synthetic unverified examples.

## Styling sources

The pinned ARTEX styles distinguish background, sidebar, and elevated surfaces.
The table and sheet source specify compact rows, restrained separators and a
separate reading surface. Strix supplies the persistent rail and viewer reading
flow. Its viewer stylesheet confirms the typography, dark surface hierarchy and
restrained separation. ARGUS maps those presentation choices to the active Canvas
theme and retains OpenHands `SidebarNavLink`, `BrandButton`, `SegmentedToggle`,
form control classes and the native project board.

- [ARTEX global roles and Light/Dark tokens](https://github.com/BaaRai/ARTEX/blob/8f2fd634be17e58995043159813642654e3c22c5/web/src/app/globals.css) · [ARTEX sidebar](https://github.com/BaaRai/ARTEX/blob/8f2fd634be17e58995043159813642654e3c22c5/web/src/components/ui/sidebar.tsx)
- [ARTEX table](https://github.com/BaaRai/ARTEX/blob/8f2fd634be17e58995043159813642654e3c22c5/web/src/components/ui/table.tsx) · [ARTEX sheet](https://github.com/BaaRai/ARTEX/blob/8f2fd634be17e58995043159813642654e3c22c5/web/src/components/ui/sheet.tsx)
- [Strix viewer stylesheet](https://github.com/usestrix/strix/blob/6b7ae2ebe4d47037a927aade23265ff4e4f27e84/strix/interface/viewer/frontend/src/index.css) · [Strix viewer](https://github.com/usestrix/strix/blob/6b7ae2ebe4d47037a927aade23265ff4e4f27e84/strix/interface/viewer/frontend/src/App.tsx)
- [Scoped Canvas workspace styles](../../../src/components/features/review/review-workspace.module.css) · [Findings screen](../../../src/components/features/review/review-findings-screen.tsx)

## Captures

The screenshots came from a real, isolated Apple Silicon app with an ad hoc
signature. The desktop captures use the supplied reference's 1600 × 1000 CSS
viewport. Playwright sets those logical viewport dimensions because the local
Mac display clips the native content area. Narrow captures use 390 × 844.

| Surface | Light+ | OpenHands Neutral | Narrow |
| --- | --- | --- | --- |
| Overview | [Overview](visual-refinement/workspace.png) | [Overview](visual-refinement/workspace-dark.png) | [Overview](visual-refinement/workspace-responsive.png) |
| Findings | [Findings](visual-refinement/findings.png) | [Findings](visual-refinement/findings-dark.png) | [Findings](visual-refinement/findings-responsive.png) |
| Reading panel | [Panel](visual-refinement/finding-details.png) | [Panel](visual-refinement/finding-details-dark.png) | [Panel](visual-refinement/finding-details-responsive.png) |

[Side-by-side gallery](../../../.pr/argus-visual-refinement.html) · [Owner reference](https://github.com/BaaRai/ARTEX/blob/8f2fd634be17e58995043159813642654e3c22c5/screenshots/findings.png)

## Reproduce

Build the app with the existing [paired checkout commands](M4_ARTEX.md#reproduce-on-apple-silicon).
With the working directory at `canvas`, run the isolated packaged checkpoint.

```sh
ARGUS_RICH_VISUAL_FIXTURE=1 ARGUS_SCREENSHOTS_DIR=/tmp/argus-refined-shots \
  node tests/e2e/argus-review/workspace-checkpoint.mjs
```

## Verification

- Production bundle and Apple Silicon package built. A copy outside the checkout passed strict ad hoc signature verification and ran on the Mac.
- The native checkpoint passed with the same 1600 × 1000 desktop layout as the reference and a 390 × 844 narrow viewport. It covered project switching and isolation, severity filtering, search, keyboard panel focus and Escape, HTML export and navigation to the recorded report.
- TypeScript and all 78 focused tests passed. Changed-file ESLint reported no errors and five existing warnings.
- On the two captured appearances, severity label contrast on the base chip surfaces ranged from 5.53:1 to 6.26:1 in Light+ and 7.37:1 to 8.53:1 in OpenHands Neutral.
- The unchanged real-Ollama Chromium suite passed on baseline `428cc1062956ae76cbc1c363bf789295be87a9e2`. The candidate's unchanged suite timed out on the pointer interaction for the existing **Model disabled** option. The candidate also exercised the browser Findings and Overview routes in a model-disabled run that later timed out selecting the seeded audit project in Settings.
- The complete production Chromium smoke passed on the candidate with Ollama `gemma3:1b` in a separate harness copy. That run selected **Model disabled** by filling the existing combobox and pressing Arrow Down and Enter. All subsequent checks used the original steps, including the review workspace, responsive Findings, restart, isolation, streaming and provider failure.

Phase 06 stays paused for owner approval of these captures.
