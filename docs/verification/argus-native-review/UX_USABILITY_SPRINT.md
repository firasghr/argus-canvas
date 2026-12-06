# ARGUS usability sprint

This Canvas candidate builds on PR #13 at `37e81a552b627328b2f2a859b60d91e215fd9e38` and Engine PR #70 at `d11d3ae357f52ad393bc2d30af611434d8869c14`. The unified workspace, original OpenHands composer and message stream, and existing Strix presentation components carry the usability changes. Engine APIs, database migrations and service authority remain at the pinned Engine revision.

## Journey checklist

| Surface | Before the sprint | What to verify |
| --- | --- | --- |
| Connect and first use | The start page offered little guidance on the order of operations. | Start with an empty local data directory. Create a project from the launcher, start a chat, and follow the link to AI model settings. Saving a note works when local AI is off. |
| Projects and archive | Edit held several unrelated actions, and project status was easy to miss. | Open a project from the list or selector. The project menu opens the project, edits its name and summary, links to the existing goal editor, archives or restores the project, and exports its saved history. Confirm archive and restore from their respective project lists. |
| Conversation list and chat | The composer silently switched from notes to questions when evidence was selected. | Start a chat from the sidebar. Choose **Add a note** or **Ask ARGUS**. The model, supported source selection, remaining allowance and unavailable-model guidance appear beside the composer. Find saved text from **Conversation actions** or copy the saved transcript. |
| Workspace and navigation | Related records could lead back to an unfiltered view. | Visit all eight sections. Open evidence and a report from a selected finding. Return to the same search and finding. Use the toolbar arrows or Command+[ and Command+] on macOS. List searches, filters, paging and scroll position are kept when returning within the current app history. |
| Findings, Evidence and Reports | Recorded IDs could compete with labels and errors often gave little direction. | Inspect a finding's reading panel and its evidence and report links. Open technical details to inspect identifiers and digests. Check filter reset, export confirmation and report load retry. Existing recorded provenance and verification labels remain visible. |
| Assets | The retirement checkbox did not explain the outcome. | Open an asset by its name. Cancel an edit with Escape and resume it without losing the draft. Save a change and confirm retirement. The retired asset and its historical references remain inspectable. |
| Activity and Knowledge | Internal terminology made recorded operations and evidence harder to understand. | Inspect the existing recorded activity list, knowledge graph, evidence coverage, attachments and before-and-after review. Check that synthetic data, unknown values and recorded verification stay distinguished. |
| Settings | Categories and model language used implementation terms. | Navigate General, Appearance, AI models, Usage and limits, System status, Integrations, Approval history, Troubleshooting and Backup and storage. The AI settings link from a conversation returns to it through the workspace Back button. |
| Persistence and recovery | Opening another section could replace the remembered conversation for that same project. | Save a note, visit another section, and reopen the app. Verify the last chat, saved note and project goal. Restart the local review service and check the same records again. |
| Keyboard and responsive use | Dialog dismissal could discard a draft; navigation return points varied. | Check focus restoration after closing the finding panel and conversation search, Escape and cancel on edited forms, the shared toolbar at 1,600×1,000, and conversation controls at 390×844. |

The project summary uses the existing project metadata field. The project goal uses the existing versioned knowledge record. Each saves independently through its existing endpoint. The unified shell and its navigation remain available when moving between project sections.

## Verification

- The packaged Apple Silicon workspace walkthrough passed across all eight sections in light and dark. It exercised linked evidence and report returns, filter and reading-panel restoration, Command+[ and Command+], keyboard dismissal, asset editing and retirement, project switching, conversation search, unavailable-model guidance, archive and restore, saved history, and the narrow chat viewport.
- A fresh packaged app passed creation of its first project and conversation and showed the link to AI setup. Resizing the actual macOS window to content widths of 1,120 and 960 pixels kept the first-use action visible.
- The packaged ARM64 smoke passed review authentication, local AI budgets, report export, private backup recovery, model-disabled operation, service retry and process cleanup.
- The production Chromium smoke passed with real Ollama `gemma3:1b`. It covered streaming, usage, stopping a response, restarting, project isolation, provider failure, backup recovery, and separate review and Engine listeners with one SQLite owner.
- Nine focused Canvas Vitest files passed with 76 tests. Canvas type checking, the production web and desktop builds, and strict deep macOS signature verification passed. The local application uses an ad-hoc development signature.
- The baseline fresh-install audit was performed in the packaged app and covered the launcher, active and archived Projects, Settings, recorded runs, and all eight project sections. The tests above exercise the main user journeys. They do not exhaust every input permutation or perform assistive-technology certification.

The [walkthrough video](usability-sprint/ARGUS-UX-walkthrough.mp4) and selected screenshots accompany this checklist. The full local gallery is under `ui-review/final-ux-sprint/` beside the repositories. The recording combines two continuous captures from the packaged app using synthetic review projects. The walkthrough script captures each section in both appearances.

## Deferred contracts

- Conversations support opening, searching saved messages, copying and adding notes or attributed discussion. Renaming, archiving, restoring and deleting a conversation require separate Engine review. Rename and archive/restore need project-scoped, revision-checked mutations with conflict responses, a listing contract for archived conversations, and updates to saved selection that preserve transcript and source/report associations. Permanent deletion requires a separately reviewed retention policy and an explicit account of immutable references.
- Projects support archive and restore. Permanent project deletion requires a separate Engine policy for evidence, approvals, assessments, exports, backups and retention. Canvas exposes archive and restore only.
- Search inside a conversation covers that conversation’s saved messages. The existing Knowledge search covers persisted project knowledge. History scroll positions are specific to the current browser or desktop window.
- Native execution acceptance and Phase 06 remain outside this change.

## Reproduce locally

Run from Canvas on the Mac with its pinned Node/npm and the pinned sibling Engine checkout. Use the supported macOS development packaging workflow. The local verification run used the cached pinned ARM64 Python 3.13.12 when the runtime download was slow.

```sh
npm ci
ARGUS_ENGINE_DIR=../engine npm run build:argus:desktop
open dist-argus-desktop/mac-arm64/ARGUS.app

ARGUS_ENGINE_DIR=../engine ARGUS_SCREENSHOTS_DIR=/tmp/argus-ux-captures \
  node tests/e2e/argus-review/workspace-navigation.mjs
ARGUS_ENGINE_DIR=../engine node tests/e2e/argus-review/desktop-smoke.mjs
```

To exercise actual model discussions, run Ollama on a private loopback listener with the already-installed `gemma3:1b` model. Set `ARGUS_DESKTOP_TEST_MODEL_PORT` for the desktop smoke or `ARGUS_REVIEW_OLLAMA_PORT` and `ARGUS_REVIEW_OLLAMA_MODEL` for the production browser smoke.

```sh
ARGUS_ENGINE_DIR=../engine \
ARGUS_BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
ARGUS_RICH_VISUAL_FIXTURE=1 ARGUS_REVIEW_OLLAMA_PORT=11484 \
ARGUS_REVIEW_OLLAMA_MODEL=gemma3:1b \
  node tests/e2e/argus-review/smoke.mjs
```
