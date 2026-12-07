# ARTEX-inspired ARGUS operator workspace verification

The paired drafts target Engine `54f0a6eac6a12eaf44c5b2d7fbae42949de36587`
and Canvas `6dfea91159c9bb3016f795ab33f0793f30ebb507`. The draft PRs pin
the actual candidate revisions.
[Paired Engine requirement matrix and verification](https://github.com/firasghr/argus-agentic-security/pull/70)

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

## Local acceptance

| Check | Result |
| --- | --- |
| Production browser | Passed with installed Chrome, the combined Engine lifecycle, separate review/control authentication, and one SQLite owner |
| Apple Silicon package | Built and verified with `codesign --verify --deep --strict`. The production Electron smoke passed on macOS 26.3.1, including model-disabled use, retry, private auth, preserved state and no orphaned review process |
| Model and recovery | Real `gemma3:1b` streaming, provider-reported usage, budgets, stop, failure, restart and project isolation passed. The recovered database retained the saved comparison, model profile and budget |
| Product review | Findings filters, scoped asset and receipt links, originating report, dated evidence comparison, run and session inspectors, Cairn graph controls and approval and diagnostics audit passed |
| Accessibility and layout | Browser keyboard focus reached the graph selector. At 390 CSS pixels the selector was visible and the document fit the viewport |
| Frontend route and policy tests | 46 passed across Project, Projects, command menu and desktop review policy |
| Canvas quality | `npm run lint` passed with the same 129 style warnings as the Phase 05 head. The command includes type checking and Prettier |
| Docker launcher failure reconciliation | The two unchanged launcher suites recorded 15 failures and 17 passes in the candidate's focused rerun. The exact Phase 05 head reproduced all 15 failures plus one disk-pressure failure. Failure output included login-shell startup errors and launcher exit status 127 |

Run Engine quality and focused checks from the Engine checkout:

```sh
make format lint typecheck
test_root=$(mktemp -d /tmp/argus-q.XXXXXX)
PYTHONPATH=src:. PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 \
  .venv/bin/python -m pytest --basetemp "$test_root"
PYTHONPATH=src:. PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 \
  .venv/bin/python -m pytest -q tests/test_review_product.py \
  tests/test_report_quality_benchmark.py tests/test_cairn_ledger.py
```

Run Canvas quality from its own checkout:

```sh
npm run lint
npm test -- --maxWorkers=2
```

## Production screenshots

The screenshots show controlled synthetic records in the existing OpenHands
shell and ARGUS review surfaces.

- [Chrome findings library](artex-browser-findings.png)
- [Chrome Cairn graph with recorded digest change](artex-browser-graph.png)
- [Packaged ARGUS project navigation and findings](artex-desktop-workspace.png)
- [Packaged ARGUS before-and-after comparison](artex-desktop-coverage.png)
- [Packaged ARGUS approval audit](artex-desktop-audit.png)

The local package is `dist-argus-desktop/mac-arm64/ARGUS.app`. Independent
native acceptance, distribution signing and notarization remain open.
