# ARGUS on OpenHands Canvas

The Canvas review build uses the OpenHands `entry.client.tsx`, React Router
tree, application shell, theme and query providers. It starts from Canvas
`2c4f474509b1d9c7ce89f3420dcd33bbf3269396` and the Engine review contract at
`9f7d23cdcbb6d88b7abc5d5b94dc9c5de8f04fc9`. Earlier Canvas prototype branches are
reference material. OpenHands attribution and licenses remain in the fork.

## macOS desktop app

The Apple Silicon package uses the original Electron Builder workflow, native
Canvas window layout, and loading screen with the ARGUS review profile. It
bundles the production Canvas, CPython 3.13.12, and the Engine runtime package
closure constrained by `engine/requirements.lock`. Node and `uv` are build
requirements. The installed local development app starts without a shell,
system Python, or manually entered review token.

Use sibling `canvas` and `engine` checkouts from the paired desktop branches.
Run the following on Apple Silicon with ARM64 Node **24.22.1**, npm **11.12.1**,
and ARM64 `uv` with CPython `3.13.12` in its managed inventory. Set
`ARGUS_DESKTOP_UV` to its absolute path if your default `uv` is Intel.

```sh
cd canvas
npm ci --ignore-scripts
npm run build:argus:desktop
open dist-argus-desktop/mac-arm64/ARGUS.app
```

The first build downloads pinned Electron and the portable Python as needed.
The `.app` uses a local ad-hoc signature. Developer ID signing, notarization,
an installer, and Intel builds are outside this package.
Rebuilds stage and verify the replacement bundle before changing the launch
path. Keep enough free space to hold the previous and staged bundles together.
[Phase 02 candidate verification](verification/argus-native-review/M4_PHASE_02.md)
and [Phase 03 operator workspace verification](verification/argus-native-review/M4_PHASE_03.md).
See [ARTEX-inspired workspace verification](verification/argus-native-review/M4_ARTEX.md)
for the current paired candidate, startup commands, and production captures.

The desktop data directory is `~/Library/Application Support/ARGUS`. It must be
owned by the current user with mode `0700`; the SQLite database is
`argus.sqlite3` with mode `0600`. `ARGUS_DESKTOP_DATA_DIR` can select another
private absolute directory, such as one dedicated to acceptance tests. To
bring existing web review data into the app, stop its owner and use the Engine
backup command to create a private copy there. Start only one owner for a
given database. Closing the window or quitting ARGUS drains and stops its
review child. **ARGUS → Restart Local Review** starts a fresh child after a
configuration change or service failure.

Desktop runs the authenticated review service on an OS-selected loopback port.
Each child receives a fresh credential over a private pipe. Electron adds it
only to review API requests made by the Canvas window. The window cannot read
the credential. Its preload exposes the desktop marker and fullscreen state.
The control listener and inherited agent, terminal, automation, and MARS
bridges are outside this desktop profile. Projects and saved data persist in
SQLite. Chromium theme and language choices in the desktop window are
session-local because each launch uses a private in-memory Chromium partition.

### Desktop model and Cairn configuration

Application Settings reports **Model disabled** on a clean install. For a
local model, first start the cloud-disabled Ollama daemon described below.
Create a mode-`0600` file named `desktop.json` in the data directory with:

```json
{"model":"gemma3:1b","ollamaPort":11484}
```

Use **ARGUS → Restart Local Review** to apply the configuration. Settings can
then show whether the configured model is installed and reachable. The package
does not install or supervise Ollama.

If you already have an authorized Cairn ledger, add `cairnLedger` with its
absolute path and `cairnWorkspaceRoots` with an array of approved absolute
workspace roots. The app projects existing facts and provenance through the
same completed-run and scope checks used by Engine. The ledger must already be
initialized by an authorized Engine workflow. Desktop opens it read-only and
holds no Cairn socket or access token.

## Browser development and combined service

From the integration workspace, select Node **24.22.1** and npm **11.12.1**.
Install ARM-native Node, `uv`, and Python on Apple Silicon.

```sh
cd canvas
node --version
npm --version
npm ci --ignore-scripts
npm run build:argus

cd ../engine
uv venv --python 3.13 .venv
uv pip sync --python .venv/bin/python requirements.lock
export ARGUS_DATABASE="$PWD/.argus/argus.sqlite3"
mkdir -p "$PWD/.argus/workspace"
export ARGUS_API_TOKEN="$(.venv/bin/python -c 'import secrets; print(secrets.token_hex(32))')"
export ARGUS_REVIEW_TOKEN="$(.venv/bin/python -c 'import secrets; print(secrets.token_hex(32))')"
printf '%s\n' "$ARGUS_REVIEW_TOKEN"
PYTHONPATH=src .venv/bin/python -m argus.cli serve \
  --database "$ARGUS_DATABASE" --workspace-root "$PWD/.argus/workspace" \
  --port 8765 --review-dist "$PWD/../canvas/dist-argus" --review-port 8766
```

Set `ARGUS_DATABASE` to your existing SQLite file to retain earlier review
projects and sessions. Stop any process that already owns the file before
starting the combined command. At `http://127.0.0.1:8766`, enter the review
credential printed above. Only trusted local Engine clients use the control
credential at `http://127.0.0.1:8765`. The review credential lives in the page's
memory. A reload or new tab requires it again. Opening `/` after signing in
restores the last selection from SQLite. Application Settings includes **Clear
last selection** and **Disconnect**.

## Enable evidence discussion

In a separate terminal, start a local-only Ollama daemon.

```sh
OLLAMA_NO_CLOUD=1 OLLAMA_HOST=127.0.0.1:11484 ollama serve
```

Run these commands before starting the combined Engine command above.

```sh
OLLAMA_HOST=127.0.0.1:11484 ollama pull gemma3:1b
export ARGUS_REVIEW_OLLAMA_MODEL=gemma3:1b
export ARGUS_REVIEW_OLLAMA_PORT=11484
```

Open a review session. Choose **Discuss evidence**, explicitly select a linked
project run with evidence, then ask about the receipt or a defensive remediation. The
existing conversation composer streams the reply and offers **Stop**. Completed
replies and provider-reported token counts are saved with the question. Failed,
stopped, and interrupted questions are preserved with their status. Use
**Resume discussion** for the most recent discussed run or **Write a note** for
an operator note. Review notes are excluded from model context.

## Use the project knowledge workspace

Open the existing Projects page and select a project. Under **Project knowledge**:

1. Save a project objective and create or open a review session on the existing board.
2. Select **Link from recorded runs**. Choose an Engine run, optionally choose an
   existing conversation from the project, then select **Link record**.
3. Open the evidence reference to inspect the recorded receipt and provenance.
   The fixture verification label applies only to the exact public synthetic
   sentinel. When the optional Cairn ledger is configured, its recorded
   observations show the graph receipt and fact digests as unverified.
4. Append a project note or defensive remediation summary in the journal. Pick
   **Related evidence** to cite an existing project reference. Enter an
   operator-authored **Report draft** and save it.
5. Select **Export project history** to download a JSON snapshot with the
   project documents, journal, sessions, discussion transcripts, and Engine
   evidence references.

Application Settings shows model availability and recorded token totals.
Uncounted and partial turns appear separately from the provider-reported totals.
The project workspace supports one local authenticated operator. Associations
are explicit, and drafts and notes are retained in the authoritative SQLite file.

**Search project knowledge** finds saved objectives, reports, journal entries,
remediation, attachments and conversation text in the selected project. Search
results distinguish operator notes, imported text and model-generated
suggestions. **Local text attachments** accepts small UTF-8 plain-text files
and renders their contents as text, including Markdown and JSON.

In a conversation select **Choose project context** and check up to four
saved excerpts. Ask using the original composer. Expand **Context provided
for this response** to see the numbered source references and exact excerpts
that were supplied. A source edited after selection must be selected again.
The project export includes attachments and attribution. Application Settings
shows **Approved review capabilities** as an inspection-only list.

The [Phase 04 verification report](verification/argus-native-review/M4_PHASE_04.md)
contains the pinned local startup commands and browser and desktop evidence.

## Use the operator workspace

Open **Settings → Application → System status** for the current local checks.
The view shows the service mode and time of the last check. **Refresh status**
rechecks availability. A current database, gateway, ledger, or model inventory
probe describes that interface. Native acceptance has its own evidence gates.

Open a project and expand **Operator workspace**. **Authorized assets** accepts
an asset name, an inert asset reference, and an operator-entered authorization
reference. **Operational history** shows project events and recorded activity
from the explicitly linked runs. Choose **Inspect a linked run** to see task
states, mission relationships, diagnostics, and read-only authorization history.
The original project edit dialog supports rename, description, archive and
restore. The **Archived projects** filter keeps saved conversations and exports
reachable. Archived workspaces are read-only until restored.

## Models, reports and private data

In **Settings → Application**, select an installed **Local discussion model**
or disable inference and save. The original Settings controls show the active
model and recorded usage. Configure the loopback Ollama port in the service
environment or the private desktop configuration. The model selector uses
the inventory from that daemon.

In a project, use **Project discussion budget** for daily UTC attempt and
output-token allowances. Started attempts retain their allocation after
failure or cancellation. A linked Engine record's **Report metadata** tab
shows recorded integrity, provenance, findings, remediation and review notes.
Export HTML for a readable report or JSON for the complete scoped project
history. Review decisions carry no execution authority.

**Private backups and recovery** keeps consistent copies beside the active
database. Set the retention count and confirm removal of older snapshots.
Restore creates a separate private database. See the [Phase 05 verification
report](verification/argus-native-review/M4_PHASE_05.md) for launching the
recovered copy and reproducing acceptance.

## Compatibility

| OpenHands surface | ARGUS support | Adapter or limit |
| --- | --- | --- |
| Application shell, desktop and mobile sidebar, theme, keyboard command menu | Retained | Original shell and controls with ARGUS branding and project/session title search |
| Projects list, modal, project board and scoped sidebar | Adapted | Review projects, project editing and archival through SQLite. Review sessions appear in the board and sidebar |
| Project knowledge | Adapted | Objectives, explicit evidence associations, operator journal, report drafts, and a project history export inside the existing project page |
| Operator workspace | Adapted | Operator-recorded asset metadata and read-only history, diagnostics, task relationships and approval records for explicitly linked runs |
| Conversation route, messages and composer | Adapted | Saved notes and model discussions use the original message bubbles and composer, with a stop control for streaming replies |
| Workspace drawer and mobile panel route | Adapted | Session evidence status and a link to the independent recorded-run library |
| Recorded-run library | Adapted | Read-only metadata for stored evidence and activity, plus derived report counts |
| Application settings | Adapted | System health, service mode, browser theme and language, saved selection, disconnect, model status and provider-reported tokens |
| Permanent project removal, coordination, memory and attachments | Unavailable | Archived projects retain the saved review data |
| Live conversations, agent commands, runtime tools, Cloud and backend selection, automations and extensions | Unavailable | The review build serves a restricted route set and talks only to the same-origin review API |
| Apple Silicon desktop app | Adapted | Bundled review-only profile, automatic local review authentication, and native window and loading states |
| Imported snapshot history, hosted models, and automatic project-to-run links | Unavailable | Project exports and explicit record links remain available |

## Data and lifecycle

Canvas normalizes review records into the existing Projects views. It resolves
conversation URLs through the session catalog and reads or writes history
using both the owning project and session IDs. SQLite is authoritative for
records and selection. Selection writes in a tab follow navigation order.
The settings theme and language are browser preferences. The review token,
transcripts and run metadata do not go in browser persistent storage.

The combined Engine process holds one exclusive lock and runs startup recovery
once before handling requests on the two credential-scoped listeners. It drains
both listeners on Ctrl+C or SIGTERM before releasing the lock. Standalone
review and control processes still compete for that same lock. Rebuild Canvas
while the service is stopped so the HTML and its CSP hashes stay in sync.

The record library shows run metadata, evidence provenance and digests, audit
categories, and report counts. The evidence response contains `kind`, `source`,
`sha256`, `synthetic`, and `collected_at`. Synthetic evidence is visibly labeled.
Finding validation labels reflect the stored record. Session drawers never list
the global run catalog or infer associations from project names. Sessions show
only explicitly linked runs. A discussion can use any explicitly selected run
already linked to its review project.

Live agent messaging, approvals, terminals, automation, VCS, tool execution and
provider credentials have no review API endpoints. Review mode uses the local
review token on same-origin requests. Application authentication and asset
serving use the Engine's loopback listener, Host and Origin checks, and content
security policy. The existing review migration and lock semantics are retained.

## Browser verification

The smoke test starts one combined Engine process with the production review
build and separate ephemeral loopback ports.
It seeds a private SQLite file with an older review session and a synthetic
fixture receipt, plus a synthetic Cairn provenance receipt in the existing
ledger format. It creates links, objectives, notes, remediation and a report
draft through the visible UI and downloads the project export. It
restarts the service against the same file, rotates the review credential,
and checks restoration, both credential boundaries, session evidence isolation,
theme, mobile navigation, CSP violations, and browser network calls.

```sh
cd canvas
ARGUS_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
  ARGUS_SCREENSHOTS_DIR=/tmp/argus-review-screenshots \
  node tests/e2e/argus-review/smoke.mjs
```

On other platforms, set `ARGUS_BROWSER` to a Chromium executable or omit it to
use Playwright's installed Chromium. The smoke test uses the sibling `engine`
checkout by default. Set `ARGUS_ENGINE_DIR` to use a different checkout.

Set `ARGUS_REVIEW_OLLAMA_MODEL=gemma3:1b` and `ARGUS_REVIEW_OLLAMA_PORT=11484`
on the smoke command to include real model streaming, stop, restart, project
isolation, and provider failure. The test uses only its synthetic receipt and
defensive questions. Optional screenshot capture masks generated answer text.

See [verification evidence](verification/argus-native-review/README.md) for
the screenshot comparisons and observed test results.

## Packaged desktop verification

Run from `canvas` after packaging. The test opens the actual `.app` with an
isolated data directory. `ARGUS_DESKTOP_APP` can point to a relocated package.

```sh
ARGUS_SCREENSHOTS_DIR=/tmp/argus-desktop-screens \
  node tests/e2e/argus-review/desktop-smoke.mjs
```

With a local `gemma3:1b` daemon already reachable, set
`ARGUS_DESKTOP_TEST_MODEL_PORT=11484` to check the configured model state as
well as the default model-disabled operation.
