<a name="readme-top"></a>

## Where to develop

Start new work on [Canvas `develop`](https://github.com/firasghr/argus-canvas/tree/develop). Fetch origin, run `git switch -c topic/short-description origin/develop` from a clean checkout, then target `develop` explicitly in the PR. Link the scope and record both tested SHAs. Keep `main` as the stable default. Existing stacks and checkpoint branches remain for review and reproduction.

- [Engine develop](https://github.com/firasghr/argus-agentic-security/tree/develop) starts from [#78](https://github.com/firasghr/argus-agentic-security/pull/78) at [`e742d3622f55d2a274e36895c21f46d8c163c25e`](https://github.com/firasghr/argus-agentic-security/commit/e742d3622f55d2a274e36895c21f46d8c163c25e), tree `9c0e8674cf698bfb1250e76b0c683fa0c1fa0017`.
- [Canvas develop](https://github.com/firasghr/argus-canvas/tree/develop) starts from [#14](https://github.com/firasghr/argus-canvas/pull/14) at [`f0497568120faac781986cc9f32a675bd152dab5`](https://github.com/firasghr/argus-canvas/commit/f0497568120faac781986cc9f32a675bd152dab5), tree `46951092c38a603ff12bd73a58c2e5b859b0b816`.

These are historical local engineering references. M2 native remains **NO-GO at 0/4**. M3, combined integration, hosted verification and distribution are pending. See [Mission 08](docs/maintenance/MISSION_08.md) for the open gates and recovery records.

# ARGUS Canvas

ARGUS Canvas is the local review workspace for [ARGUS Engine](https://github.com/firasghr/argus-agentic-security). It organizes project notes, conversations, recorded evidence, and reports in the browser or an Apple Silicon macOS app. Engine owns authorization, runtime policy, persistence, and audit. Canvas displays the resulting records and supervises the review-only desktop service.

The frozen reference is [Canvas PR #14](https://github.com/firasghr/argus-canvas/pull/14) at `f0497568120faac781986cc9f32a675bd152dab5`, paired with [Engine PR #78](https://github.com/firasghr/argus-agentic-security/pull/78) at `e742d3622f55d2a274e36895c21f46d8c163c25e`. Engine is a private repository and requires access. This pair has local engineering evidence. Public distribution, independent native acceptance, and the separate Strix admission gates remain open.

## Quickstart

Use sibling `canvas` and `engine` checkouts at the paired revisions, Node 24.22.1, npm 11.12.1, and uv. The desktop build requires Apple Silicon and ARM64 Node and uv.

```sh
npm ci --ignore-scripts
npm run build:argus
```

Serve the resulting `dist-argus` with the authenticated Engine review listener. For the local macOS app use `npm run build:argus:desktop`, then open `dist-argus-desktop/mac-arm64/ARGUS.app`. See the [product and installation guide](docs/ARGUS_PROJECT_GUIDE.md) for credentials, data directories, configuration, and recovery.

## Documentation

| Topic | Source |
| --- | --- |
| Install, configure, and troubleshoot ARGUS | [ARGUS project guide](docs/ARGUS_PROJECT_GUIDE.md) |
| Architecture, development, and evidence | [ARGUS project guide](docs/ARGUS_PROJECT_GUIDE.md#repository-and-trust-boundaries) · [Verification index](docs/verification/argus-native-review/README.md) |
| Contribution and GitHub hygiene | [Contributing](CONTRIBUTING.md) · [Maintenance proposal](docs/ARGUS_PROJECT_GUIDE.md#maintenance-and-future-planning) |
| Historical upstream documentation | [Prior Canvas README at the frozen revision](https://github.com/firasghr/argus-canvas/blob/f0497568120faac781986cc9f32a675bd152dab5/README.md) · [Upstream documentation index](docs/README.md) |

## Attribution

ARGUS Canvas reuses [OpenHands Agent Canvas](https://github.com/OpenHands/OpenHands) and retains its [MIT license](LICENSE). The standalone OpenHands product, its execution integrations, and its distribution artifacts have their own documentation and review scope. The separate [ARGUS visual reference index](docs/verification/argus-native-review/M4_NATIVE_UI.md) records ARTEX references and Strix presentation attribution.

<a name="option-3-with-multiple-docker-sandboxes"></a>

## Historical OpenHands multi-sandbox setup

The Windows and WSL2 guide points here for the inherited OpenHands configuration. Use the [preserved upstream instructions at the frozen revision](https://github.com/firasghr/argus-canvas/blob/f0497568120faac781986cc9f32a675bd152dab5/README.md#option-3-with-multiple-docker-sandboxes) when developing that separate profile.
