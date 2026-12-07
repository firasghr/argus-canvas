# M4 Phase 05 models, reports and data

The paired drafts start at Engine `44c5a8ba861735b586f6198aeca213d3318c9140`
and Canvas `866a5071ac49c612c568c294e95cedfbe336438b`. The draft PRs pin the
exact candidate commits.

## Results and application captures

| Check | Result |
| --- | --- |
| Production Chrome | Passed. Selected an installed Ollama model, saved a project budget, ran real inference, received a budget rejection on the next attempt, replayed a scoped report, and exported HTML. Created and pruned private snapshots with confirmation, then opened a recovery copy |
| Packaged ARM64 macOS | Passed from a separately copied, signature-verified bundle. Verified the same model, budget, report, retention and restore workflow using the managed review service. Existing model-disabled, provider-failure, recovery and child-cleanup flows passed |
| Recovered workspaces | Both opened the new SQLite database, retained the budget, attributed model response and report decision, and excluded a note written to the original after the snapshot |
| Canvas | Production desktop build, local signature verification, TypeScript, translation coverage, changed-file ESLint and 46 focused tests passed |
| Engine | 54 focused tests passed. Full `make check` passed formatting, lint and types. Pytest reported 977 passes, 46 skips and the five Phase 04 baseline macOS failures |

The captured Chrome case reserved 160 output tokens. Ollama reported 224 input
and 89 output tokens. The linked synthetic Engine run used one operation unit.
Provider charges remained unknown. The report and captured records are synthetic.

- [macOS model selection](phase05-desktop-model.png)
- [Chrome project budget and accounting](phase05-browser-accounting.png)
- [Chrome reconstructed report](phase05-browser-report.png)
- [macOS private recovery](phase05-desktop-recovery.png)

Independent native acceptance, hosted verification and distribution signing
remain open. Recovery keeps the live database intact and publishes a separate
private copy. External Cairn and model configuration remain separate from the
SQLite snapshot.

## Startup and reproduction

Use sibling `engine` and `canvas` checkouts at the paired revisions. On
Apple Silicon, use ARM64 Node 24.22.1, npm 11.12.1 and ARM64 `uv`.

```sh
cd engine
uv venv --python 3.13 .venv
uv pip sync --python .venv/bin/python requirements.lock
cd ../canvas
npm ci --ignore-scripts
npm run build:argus:desktop
codesign --verify --deep --strict dist-argus-desktop/mac-arm64/ARGUS.app
open dist-argus-desktop/mac-arm64/ARGUS.app
```

For browser startup, follow the [combined service commands](../../ARGUS_NATIVE_REVIEW.md#browser-development-and-combined-service).
Start the loopback model instance in a separate terminal for real inference.

```sh
OLLAMA_NO_CLOUD=1 OLLAMA_HOST=127.0.0.1:11484 ollama serve
# From another terminal, install the model if needed
OLLAMA_HOST=127.0.0.1:11484 ollama pull gemma3:1b
```

Run the production smoke tests from `canvas`:

```sh
ARGUS_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
  ARGUS_REVIEW_OLLAMA_MODEL=gemma3:1b ARGUS_REVIEW_OLLAMA_PORT=11484 \
  ARGUS_SCREENSHOTS_DIR=/tmp/argus-phase05-browser \
  node tests/e2e/argus-review/smoke.mjs

ARGUS_DESKTOP_TEST_MODEL_PORT=11484 \
  ARGUS_SCREENSHOTS_DIR=/tmp/argus-phase05-desktop \
  node tests/e2e/argus-review/desktop-smoke.mjs
```

Both suites use isolated private databases and controlled review data. The
production desktop test can take an external app bundle through
`ARGUS_DESKTOP_APP`. The local package uses ad-hoc signing.

## Open a recovered workspace

In Application Settings, create a private backup, choose **Restore as review
copy**, and confirm. Use the returned relative directory beneath the original
database directory. Review the copy in a separate desktop launch:

```sh
ARGUS_DESKTOP_DATA_DIR=/absolute/path/to/recovered/folder \
  "$PWD/dist-argus-desktop/mac-arm64/ARGUS.app/Contents/MacOS/ARGUS"
```

Alternatively, start a standalone browser review server with a fresh review
credential and a separate port. From `engine`:

```sh
export ARGUS_REVIEW_TOKEN="$(.venv/bin/python -c 'import secrets; print(secrets.token_hex(32))')"
PYTHONPATH=src .venv/bin/python -m argus.review_server \
  --database /absolute/path/to/recovered/folder/argus.sqlite3 \
  --dist "$PWD/../canvas/dist-argus" --port 8767
```

Open `http://127.0.0.1:8767` and enter that review credential. The snapshot
contains SQLite data. Apply any needed model or Cairn settings separately.
