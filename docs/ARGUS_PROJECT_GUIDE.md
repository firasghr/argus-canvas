# ARGUS Canvas project guide

## Install the paired local product

Use the [frozen reference pair](../README.md) and Node 24.22.1 with npm 11.12.1. Run `npm ci --ignore-scripts` and `npm run build:argus` in Canvas. The production review build is `dist-argus`. Use the Engine's committed lock to install its environment.

- **Browser.** Start the combined Engine CLI with the absolute `dist-argus` path as `--review-dist` and a distinct `ARGUS_REVIEW_TOKEN`. The default review origin is `http://127.0.0.1:8766`. Use the review token in the Canvas connection screen. [Paired browser procedure](ARGUS_NATIVE_REVIEW.md#browser-development-and-combined-service)
- **Desktop.** On Apple Silicon use ARM64 Node and ARM64 uv. From Canvas run `npm run build:argus:desktop`. It finds the sibling Engine checkout or uses an explicit `ARGUS_ENGINE_DIR`. If the default uv is Intel, use `ARGUS_DESKTOP_UV` with the absolute native binary path. The local development bundle uses an ad hoc signature. [Desktop installation and configuration](ARGUS_NATIVE_REVIEW.md#macos-desktop-app)

The package build may download pinned Electron and Python artifacts. It needs disk space for both a staged and an existing bundle. The app is model-disabled on a clean install. Notes and saved evidence remain available. Optional local discussion is configured by the operator. Use the existing configuration reference for local provider and recorded Cairn ledger settings. [Configuration reference](ARGUS_NATIVE_REVIEW.md#desktop-model-and-cairn-configuration)

## Repository and trust boundaries

Canvas owns the React workspace and Electron presentation and supervision. Engine owns the one local database writer, authorization, budgets, and evidence provenance. The desktop manager gives its review-only child a temporary token over a private pipe and injects it only into the scoped review requests. Use the review listener only on loopback. A saved receipt, graph fact, proposed action, or operator note confers no execution authority.

The default desktop data path is `~/Library/Application Support/ARGUS`. The directory must be owned by the user with mode `0700`, and the SQLite file uses mode `0600`. `ARGUS_DESKTOP_DATA_DIR` selects a different private absolute path. Stop the current owner before moving or restoring a database. Start with the Engine backup procedure when you need a private copy. [Canonical Engine architecture](https://github.com/firasghr/argus-agentic-security/blob/e742d3622f55d2a274e36895c21f46d8c163c25e/docs/ARCHITECTURE.md) · [Desktop data ownership](ARGUS_NATIVE_REVIEW.md#macos-desktop-app)

## Troubleshooting

| Situation | What to check |
| --- | --- |
| No Canvas build at the configured path | Run `npm run build:argus` and confirm that the review service points to `dist-argus` in the frozen checkout. |
| Desktop app cannot start local review | Check private directory ownership, available disk space, and competing SQLite owners. Use **ARGUS → Restart Local Review** after correcting configuration. |
| Browser cannot connect | Use the review origin and review token. A reload can require token re-entry. |
| Model or recorded graph is unavailable | Confirm the optional local configuration and the original capability boundaries. A disconnected source cannot establish new verified evidence. |
| Package build reports the wrong architecture | Use Apple Silicon ARM64 build tools and the pinned Node/npm environment. Check `ARGUS_DESKTOP_UV` if both Intel and ARM uv are installed. |

## Development and verification

Use the pinned lock and the owning [contribution workflow](../CONTRIBUTING.md). Existing checks include formatting/type checks and the committed browser and packaged desktop smoke drivers. The frozen production Canvas passed the local browser workflow and its five deterministic submission outcomes. The fresh bundled app also passed the local packaged smoke on Apple Silicon. The separate native Strix gate remains NO-GO at 0/4. No local product evidence grants independent native or distribution acceptance. [Canvas verification](verification/argus-native-review/README.md) · [Paired engineering evidence](https://github.com/firasghr/argus-agentic-security/blob/e742d3622f55d2a274e36895c21f46d8c163c25e/docs/technical-completion/MISSION_06_FINAL_ENGINEERING_ACCEPTANCE.md)

## Maintenance and future planning

Keep upstream issue forms, release workflows, attribution, and preserved evidence paths. Use the ARGUS templates for reporting product work. The paired consolidation matrix is maintained in the Engine repository and requires repository access. Review it before changing PR or branch dispositions. [Engine cleanup candidate](https://github.com/firasghr/argus-agentic-security/tree/docs/repository-consolidation/docs/maintenance) · [Canvas historical evidence and research](verification/argus-native-review/README.md)

Future M5–M10 work requires independent scope and milestone decisions. Canvas continues to consume reviewed Engine contracts. The inherited OpenHands documentation remains at its [existing index](README.md). The archived product evidence and upstream notices keep their original paths.
