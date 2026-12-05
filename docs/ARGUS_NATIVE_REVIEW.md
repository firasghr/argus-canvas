# ARGUS on OpenHands Canvas

The standalone review build uses the OpenHands `entry.client.tsx`, React Router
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
```

Point `ARGUS_DATABASE` at your existing SQLite file to retain earlier review
projects and sessions. Stop the Engine control service before starting review.
For a fresh database, create the first project through the review history CLI.

```sh
PYTHONPATH=src .venv/bin/python -m argus.review_history_cli \
  --database "$ARGUS_DATABASE" create-project "My review project"
```

Generate a separate review credential, copy it from your local terminal, and
start the review server. Enter the credential at `http://127.0.0.1:8766`.

```sh
export ARGUS_REVIEW_TOKEN="$(.venv/bin/python -c 'import secrets; print(secrets.token_hex(32))')"
printf '%s\n' "$ARGUS_REVIEW_TOKEN"
PYTHONPATH=src .venv/bin/python -m argus.review_server \
  --database "$ARGUS_DATABASE" --dist "$PWD/../canvas/dist-argus"
```

The credential lives in the page's memory. A reload or new tab requires the
review credential again. Opening `/` after signing in restores the last
selection from SQLite. A valid project or conversation link opens its own
record. Application Settings includes **Clear last selection** and **Disconnect**.

## Compatibility

| OpenHands surface | ARGUS support | Adapter or limit |
| --- | --- | --- |
| Application shell, desktop and mobile sidebar, theme, keyboard command menu | Retained | Original shell and controls with ARGUS branding and project/session title search |
| Projects list, modal, project board and scoped sidebar | Adapted | Existing review projects and name-only creation through SQLite. Review sessions appear in the board and sidebar |
| Conversation route, messages and composer | Adapted | Review-session IDs, saved chronological operator notes, plain-text note saving, original message bubbles and composer field, resize grip and send affordance |
| Workspace drawer and mobile panel route | Adapted | Read-only recorded-run catalog with stored evidence, recorded activity, and derived report metadata |
| Application settings | Adapted | Browser theme and language preferences, disconnect, clear saved selection. Shared Canvas strings use existing translations. Added review copy is English |
| Project editing, removal, coordination, memory and attachments | Unavailable | The reviewed service supports project and session creation, listing, detail, and note append |
| Live conversations, agent commands, runtime tools, Cloud and backend selection, automations and extensions | Unavailable | The review build serves a restricted route set and talks only to the same-origin review API |
| Desktop packaging, imported snapshot history, report export, and review-project-to-run links | Unavailable | The verified delivery is the loopback web app. Engine run project labels and review project UUIDs have separate identities |

## Data and lifecycle

Canvas normalizes review records into the existing Projects views. It resolves
conversation URLs through the session catalog and reads or writes history
using both the owning project and session IDs. SQLite is authoritative for
records and selection. Selection writes in a tab follow navigation order.
The settings theme and language are browser preferences. The review token,
transcripts and run metadata do not go in browser persistent storage.

The Engine review server owns one `Store` under the same exclusive lock as the
control CLI and backup. Stop the owner before switching services. Concurrent
control and review are still unsupported. Combining them would require one
lock owner, one startup recovery pass and separate credential-scoped listeners.
The review API exposes metadata for already recorded runs and publishes their
stored provenance and recorded state. Synthetic evidence is visibly labeled.
Report counts are derived at read time. Finding validation labels reflect the
stored record, and the browser performs no evidence verification.

Live agent messaging, approvals, terminals, automation, VCS, tool execution and
provider credentials have no review API endpoints. Review mode uses the local
review token on same-origin requests. Application authentication and asset
serving use the Engine's loopback listener, Host and Origin checks, and content
security policy. The existing review migration and lock semantics are retained.

## Browser verification

The smoke test starts the production review build on an ephemeral loopback port.
It seeds a private SQLite file with an older review session and a synthetic
fixture receipt, then creates additional records through the visible UI. It
restarts the service against the same file, rotates the review credential,
and checks restoration, isolation, theme, mobile navigation and network calls.

```sh
cd canvas
ARGUS_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
  ARGUS_SCREENSHOTS_DIR=/tmp/argus-review-screenshots \
  node tests/e2e/argus-review/smoke.mjs
```

On other platforms, set `ARGUS_BROWSER` to a Chromium executable or omit it to
use Playwright's installed Chromium. The smoke test uses the sibling `engine`
checkout by default. Set `ARGUS_ENGINE_DIR` to use a different checkout.

See [verification evidence](verification/argus-native-review/README.md) for
the screenshot comparisons and observed test results.
