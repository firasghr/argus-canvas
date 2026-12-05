# ARTEX-inspired ARGUS operator workspace verification

The paired drafts target Engine `54f0a6eac6a12eaf44c5b2d7fbae42949de36587`
and Canvas `6dfea91159c9bb3016f795ab33f0793f30ebb507`. The draft PRs pin
the actual candidate revisions.

## Reproduce on Apple Silicon

Use sibling `engine` and `canvas` checkouts from the paired drafts. Use ARM64
Node 24.22.1, npm 11.12.1 and ARM64 `uv`.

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

For manual browser review follow the [combined service instructions](../../ARGUS_NATIVE_REVIEW.md#browser-development-and-combined-service).
To reproduce real local inference, run cloud-disabled loopback Ollama in a
separate terminal and install the model if needed.

```sh
OLLAMA_NO_CLOUD=1 OLLAMA_HOST=127.0.0.1:11484 ollama serve
# From another terminal
OLLAMA_HOST=127.0.0.1:11484 ollama pull gemma3:1b
```

Run both production suites from `canvas`:

```sh
ARGUS_BROWSER='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
  ARGUS_REVIEW_OLLAMA_MODEL=gemma3:1b ARGUS_REVIEW_OLLAMA_PORT=11484 \
  ARGUS_SCREENSHOTS_DIR=/tmp/argus-product-browser \
  node tests/e2e/argus-review/smoke.mjs

ARGUS_DESKTOP_TEST_MODEL_PORT=11484 \
  ARGUS_SCREENSHOTS_DIR=/tmp/argus-product-desktop \
  node tests/e2e/argus-review/desktop-smoke.mjs
```

Both suites use synthetic review data, a controlled read-only Cairn ledger,
and the installed local model. The desktop suite supports a separate bundle
path via `ARGUS_DESKTOP_APP`. The development app uses ad-hoc signing.
