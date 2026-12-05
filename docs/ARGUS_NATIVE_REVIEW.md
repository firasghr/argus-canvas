# ARGUS on OpenHands Canvas

The Canvas review build uses the OpenHands `entry.client.tsx`, React Router
tree, application shell, theme and query providers. It starts from Canvas
`2c4f474509b1d9c7ce89f3420dcd33bbf3269396` and the Engine review contract at
`9f7d23cdcbb6d88b7abc5d5b94dc9c5de8f04fc9`. Earlier Canvas prototype branches are
reference material. OpenHands attribution and licenses remain in the fork.

## Start locally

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

## Compatibility

| OpenHands surface | ARGUS support | Adapter or limit |
| --- | --- | --- |
| Application shell, desktop and mobile sidebar, theme, keyboard command menu | Retained | Original shell and controls with ARGUS branding and project/session title search |
| Projects list, modal, project board and scoped sidebar | Adapted | Existing review projects and name-only creation through SQLite. Review sessions appear in the board and sidebar |
| Project knowledge | Adapted | Objectives, explicit evidence associations, operator journal, report drafts, and a project history export inside the existing project page |
| Conversation route, messages and composer | Adapted | Saved notes and model discussions use the original message bubbles and composer, with a stop control for streaming replies |
| Workspace drawer and mobile panel route | Adapted | Session evidence status and a link to the independent recorded-run library |
| Recorded-run library | Adapted | Read-only metadata for stored evidence and activity, plus derived report counts |
| Application settings | Adapted | Browser theme and language, saved selection, disconnect, local model status and provider-reported tokens |
| Project editing, removal, coordination, memory and attachments | Unavailable | The reviewed service supports project and session creation, listing, detail, and note append |
| Live conversations, agent commands, runtime tools, Cloud and backend selection, automations and extensions | Unavailable | The review build serves a restricted route set and talks only to the same-origin review API |
| Desktop packaging, imported snapshot history, hosted models, and automatic project-to-run links | Unavailable | The verified delivery is the loopback web app and local Ollama |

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
