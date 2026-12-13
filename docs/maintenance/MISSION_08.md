# Mission 08 · Canvas development baseline

13 December 2026 · Repository maintenance

Start new work on [Canvas `develop`](https://github.com/firasghr/argus-canvas/tree/develop). Fetch origin, run `git switch -c topic/short-description origin/develop` from a clean checkout, then target `develop` explicitly in the PR. Link the scope and record both tested SHAs. Keep `main` as the stable default. Existing stacks and checkpoint branches remain for review and reproduction.

- [Engine develop](https://github.com/firasghr/argus-agentic-security/tree/develop) starts from [#78](https://github.com/firasghr/argus-agentic-security/pull/78) at [`e742d3622f55d2a274e36895c21f46d8c163c25e`](https://github.com/firasghr/argus-agentic-security/commit/e742d3622f55d2a274e36895c21f46d8c163c25e), tree `9c0e8674cf698bfb1250e76b0c683fa0c1fa0017`.
- [Canvas develop](https://github.com/firasghr/argus-canvas/tree/develop) starts from [#14](https://github.com/firasghr/argus-canvas/pull/14) at [`f0497568120faac781986cc9f32a675bd152dab5`](https://github.com/firasghr/argus-canvas/commit/f0497568120faac781986cc9f32a675bd152dab5), tree `46951092c38a603ff12bd73a58c2e5b859b0b816`.

The pair identifies the inherited local compatibility point. Reproduce historical evidence at the pinned commits. Pin both current heads again for future tests. No production readiness decision follows from ancestry. The [publication record](https://github.com/firasghr/argus-canvas/blob/docs/repository-consolidation/docs/maintenance/BASELINE_RECEIPT.md) gives both published commit and tree IDs. The only development changes are README.md and this report.

[Mission 07](https://github.com/firasghr/argus-canvas/blob/686235d8c01d0106fa4863f36b08ef0da42429c6/docs/maintenance/MISSION_07.md) remains the closure record. The [PR matrix](https://github.com/firasghr/argus-agentic-security/blob/ed7a9cefacbeffdfd34339029fc9451152856e43/docs/maintenance/PR_MATRIX.md) and [divergent path lists](https://github.com/firasghr/argus-agentic-security/blob/ed7a9cefacbeffdfd34339029fc9451152856e43/docs/maintenance/DIVERGENT_CHANGES.md) preserve the earlier comparisons. RC1 [#31](https://github.com/firasghr/argus-agentic-security/pull/31) at `84ac22ac62ba3bbe78370789fd3d2efc7a6177a4` has the same tree as the private lab merge `d8bc90d00108edead259dfe7e58f0657389f9d6b`. Neither supplies current acceptance. Engine M4 `b2fc2529fef3ec6ee76a7c8acd85d483430ae30e` and Canvas #14 remain local historical checkpoints. Engine [ARTEX #72](https://github.com/firasghr/argus-agentic-security/pull/72) stays separate.

## Published development pair

## argus-agentic-security

[develop](https://github.com/firasghr/argus-agentic-security/tree/develop) · [published commit](https://github.com/firasghr/argus-agentic-security/commit/16e1fa8b0d8452e095135f1a575f71ce70cea6c7) `16e1fa8b0d8452e095135f1a575f71ce70cea6c7` · tree `0c9103dc1a24902c52c62b4e48eb51e054a78e0d`

[Direct parent](https://github.com/firasghr/argus-agentic-security/commit/e742d3622f55d2a274e36895c21f46d8c163c25e) `e742d3622f55d2a274e36895c21f46d8c163c25e` · tree `9c0e8674cf698bfb1250e76b0c683fa0c1fa0017`

[Complete delta](https://github.com/firasghr/argus-agentic-security/compare/e742d3622f55d2a274e36895c21f46d8c163c25e...16e1fa8b0d8452e095135f1a575f71ce70cea6c7) · README.md updated and docs/maintenance/MISSION_08.md added. All 323 other existing Git entries match recursively by path, mode, object type and object ID.

## argus-canvas

[develop](https://github.com/firasghr/argus-canvas/tree/develop) · [published commit](https://github.com/firasghr/argus-canvas/commit/88b643f684b1be18d9c47815c6f8565eef0f63b9) `88b643f684b1be18d9c47815c6f8565eef0f63b9` · tree `99205b0007b952cfdd930ecead91331ea84a4607`

[Direct parent](https://github.com/firasghr/argus-canvas/commit/f0497568120faac781986cc9f32a675bd152dab5) `f0497568120faac781986cc9f32a675bd152dab5` · tree `46951092c38a603ff12bd73a58c2e5b859b0b816`

[Complete delta](https://github.com/firasghr/argus-canvas/compare/f0497568120faac781986cc9f32a675bd152dab5...88b643f684b1be18d9c47815c6f8565eef0f63b9) · README.md updated and docs/maintenance/MISSION_08.md added. All 3,319 other existing Git entries match recursively by path, mode, object type and object ID.

## Acceptance boundary

**M2 native stays NO-GO at 0/4.** Candidate 6 requires the exact sealed inputs, authenticated independent signature, qualified host and four actual cases. Engine issues [#4](https://github.com/firasghr/argus-agentic-security/issues/4), [#27](https://github.com/firasghr/argus-agentic-security/issues/27), [#39](https://github.com/firasghr/argus-agentic-security/issues/39) and [#51](https://github.com/firasghr/argus-agentic-security/issues/51) remain open.

M3 requires source ownership and first association, restore policy across Store, ledger and journal, authenticated operator identity and independent runtime provenance. Restricted Hermes and combined integration still need independent review. Strix handoff stays pending only. Hosted exact-head Linux Python 3.12–3.14, other platform and Canvas fork checks remain outstanding. Distribution depends on asset and dependency rights, notices, signing, notarization, delivery and supported platforms. See the [Mission 06 blocker register](https://github.com/firasghr/argus-agentic-security/blob/e742d3622f55d2a274e36895c21f46d8c163c25e/docs/technical-completion/MISSION_06_FINAL_ENGINEERING_ACCEPTANCE.md#consolidated-blocker-register).

## Open reviews

All 4 stay open. Later retirement needs explicit approval and a fresh dependency check. No divergent code was integrated. Outside counts commits reachable from the head but absent from the checkpoint. Missing counts PR delta paths absent from the checkpoint over all paths touched since the PR merge base. Overlapping stacks share history. See the [paired report](https://github.com/firasghr/argus-agentic-security/blob/develop/docs/maintenance/MISSION_08.md).

PR | Exact head | Outside | Missing | Disposition
---|---|---:|---:|---
[#1](https://github.com/firasghr/argus-canvas/pull/1) | [`5440ab2ab252d262443f0eaa0464a07db693fa4e`](https://github.com/firasghr/argus-canvas/commit/5440ab2ab252d262443f0eaa0464a07db693fa4e) | 11 | 7/7 | Distinct prototype · Original session archive, import, history UI and tests remain outside native Canvas. Keep as the base of #2. Later retirement requires prototype review and preserved import semantics.
[#2](https://github.com/firasghr/argus-canvas/pull/2) | [`5a5fd29060a16ece87f0ab5f396327440e3e873d`](https://github.com/firasghr/argus-canvas/commit/5a5fd29060a16ece87f0ab5f396327440e3e873d) | 15 | 7/7 | Superseded implementation · The earlier local review client, project UI and tests use a separate code path. Later retirement requires owner review of notes and client parity.
[#13](https://github.com/firasghr/argus-canvas/pull/13) | [`6efa91ca5572a5af2a82bc4a8bf83052ade8a53a`](https://github.com/firasghr/argus-canvas/commit/6efa91ca5572a5af2a82bc4a8bf83052ade8a53a) | 0 | 0/152 | Later retirement · Preserve the native visual correction SHA and connect its UI evidence to #14 before owner review.
[#14](https://github.com/firasghr/argus-canvas/pull/14) | [`f0497568120faac781986cc9f32a675bd152dab5`](https://github.com/firasghr/argus-canvas/commit/f0497568120faac781986cc9f32a675bd152dab5) | 0 | 0/304 | Engineering checkpoint · Preserve frozen M4 browser and desktop evidence and the Engine pairing. Keep hosted fork verification separate.

## Branch register

All 18 existing branches at intake plus the new authoritative [develop](https://github.com/firasghr/argus-canvas/tree/develop). The maintenance row pins the pre-publication revision. The other existing tips are retained. H and B identify live PR heads and bases. A nonzero outside count requires separate history preservation. Legacy names such as `dev/argus-baseline` and `argus-ui` do not designate new work.

Branch | Exact intake tip | Outside | Open PRs | Class
---|---|---:|---|---
[`argus-ui`](https://github.com/firasghr/argus-canvas/tree/argus-ui) | `5e985cb7f9baa188765660570247ab682a94e65f` | 9 | B1 | Divergent implementation
[`argus-ui-initial`](https://github.com/firasghr/argus-canvas/tree/argus-ui-initial) | `8c463d4887f0c2c141c9591efd63bd0f946b0e25` | 4 | — | Divergent implementation
[`argus-ui-local-review`](https://github.com/firasghr/argus-canvas/tree/argus-ui-local-review) | `5a5fd29060a16ece87f0ab5f396327440e3e873d` | 15 | H2 | Divergent implementation
[`argus-ui-project-history`](https://github.com/firasghr/argus-canvas/tree/argus-ui-project-history) | `5440ab2ab252d262443f0eaa0464a07db693fa4e` | 11 | B2, H1 | Divergent implementation
[`docs/repository-consolidation`](https://github.com/firasghr/argus-canvas/tree/docs/repository-consolidation) | `686235d8c01d0106fa4863f36b08ef0da42429c6` | 2 | — | Historical evidence · maintenance
[`feat/argus-macos-desktop`](https://github.com/firasghr/argus-canvas/tree/feat/argus-macos-desktop) | `1846875d57e7fd79856a763d118369be906bbe98` | 0 | — | Safe archival candidate
[`feat/argus-native-evidence-discussion`](https://github.com/firasghr/argus-canvas/tree/feat/argus-native-evidence-discussion) | `b1da1212dde6a279433928b5706f369193015969` | 0 | — | Safe archival candidate
[`feat/argus-openhands-native`](https://github.com/firasghr/argus-canvas/tree/feat/argus-openhands-native) | `04a936ab8272251adf017fde5678d51db3952dfb` | 0 | — | Safe archival candidate
[`feat/argus-project-knowledge-workspace`](https://github.com/firasghr/argus-canvas/tree/feat/argus-project-knowledge-workspace) | `baf9b01063e4af47d3eb6de975a1fa3272eba7e2` | 0 | — | Safe archival candidate
[`feat/argus-unified-local-lifecycle`](https://github.com/firasghr/argus-canvas/tree/feat/argus-unified-local-lifecycle) | `218d7f47304ca81e9d10ace7e44836a468108e9b` | 0 | — | Safe archival candidate
[`feat/m4-artex-product-integration`](https://github.com/firasghr/argus-canvas/tree/feat/m4-artex-product-integration) | `4c997258358abb5a1329c2d197e1f0151c46ffd4` | 0 | B13 | Active review
[`feat/m4-final-acceptance`](https://github.com/firasghr/argus-canvas/tree/feat/m4-final-acceptance) | `f0497568120faac781986cc9f32a675bd152dab5` | 0 | H14 | Active review
[`feat/m4-native-ui-correction`](https://github.com/firasghr/argus-canvas/tree/feat/m4-native-ui-correction) | `6efa91ca5572a5af2a82bc4a8bf83052ade8a53a` | 0 | H13 | Active review
[`feat/m4-phase-02-consolidation`](https://github.com/firasghr/argus-canvas/tree/feat/m4-phase-02-consolidation) | `7534b38768af6e8f2cb66d94ef52a4107ebf48ad` | 0 | — | Safe archival candidate
[`feat/m4-phase-03-operator-workspace`](https://github.com/firasghr/argus-canvas/tree/feat/m4-phase-03-operator-workspace) | `35923b78795f61825900d50412ac18cbe4eab836` | 0 | — | Safe archival candidate
[`feat/m4-phase-04-persistent-intelligence`](https://github.com/firasghr/argus-canvas/tree/feat/m4-phase-04-persistent-intelligence) | `866a5071ac49c612c568c294e95cedfbe336438b` | 0 | — | Safe archival candidate
[`feat/m4-phase-05-models-reports-data`](https://github.com/firasghr/argus-canvas/tree/feat/m4-phase-05-models-reports-data) | `6dfea91159c9bb3016f795ab33f0793f30ebb507` | 0 | — | Safe archival candidate
[`main`](https://github.com/firasghr/argus-canvas/tree/main) | `2c4f474509b1d9c7ce89f3420dcd33bbf3269396` | 0 | B14 | Stable main

## Deferred cleanup

Rechecked all 9 [earlier proposals](https://github.com/firasghr/argus-canvas/blob/686235d8c01d0106fa4863f36b08ef0da42429c6/docs/maintenance/BRANCH_PROPOSALS.md). Every tip below is an exact ancestor with no open head or base dependency and zero literal workflow references. Searched both repositories at all 93 intake tips for literal and URL-encoded branch names in documentation, .github files and common configuration and script formats. The maintenance inventories name every candidate. Additional references are listed below.

Safe archival means eligible for a preservation review only. No deletion proposed. Recover each tip by its full SHA from the retained checkpoint ancestry. Preserve the named branch when URLs matter. Before changing any ref, recheck external consumers, dynamic workflow inputs, queued work and links, verify recovery independently and obtain approval. No new tags, releases or workflow dispatches. Push filters exclude develop. Dynamic references and external consumers cannot be ruled out from repository text.

Retired head | Additional references | Next action
---|---|---
`feat/argus-macos-desktop` | Inventory only | Archive review
`feat/argus-native-evidence-discussion` | Inventory only | Archive review
`feat/argus-openhands-native` | Inventory only | Archive review
`feat/argus-project-knowledge-workspace` | Inventory only | Archive review
`feat/argus-unified-local-lifecycle` | Inventory only | Archive review
`feat/m4-phase-02-consolidation` | Inventory only | Archive review
`feat/m4-phase-03-operator-workspace` | Inventory only | Archive review
`feat/m4-phase-04-persistent-intelligence` | Inventory only | Archive review
`feat/m4-phase-05-models-reports-data` | Inventory only | Archive review

## Hosted verification limitation

GitHub recorded automatic push events for [Engine develop](https://github.com/firasghr/argus-agentic-security/actions/runs/49148284984) and [the initial maintenance publication](https://github.com/firasghr/argus-agentic-security/actions/runs/49148310617). Both returned `startup_failure` with path `BuildFailed` and zero jobs despite the main-only quality push filter. The cause remains unverified. Canvas returned no develop runs. Treat subsequent documentation pushes as subject to the same Engine limitation. No retries or workflow changes. This leaves hosted acceptance outstanding under [Engine #39](https://github.com/firasghr/argus-agentic-security/issues/39) and does not affect the Git object comparison.
