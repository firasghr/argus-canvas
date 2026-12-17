# Mission 11 · Cumulative engineering candidate

13 December 2026 · Local review candidate for `develop`

The paired changes preserve the Mission 09 cancellation and restart regressions and the Mission 10 native observer, dependency tests and evidence. The Engine runtime, authorization policy, signed admission, isolation, locks and workflows are unchanged. Canvas changes are confined to development tooling, dependency resolution, tests and documentation. No source PR was merged into its target.

## Revisions and scope

| Repository | Starting develop | Mission 09 | Mission 10 |
|---|---|---|---|
| Engine | `16e1fa8b0d8452e095135f1a575f71ce70cea6c7` | [#79](https://github.com/firasghr/argus-agentic-security/pull/79) `0e2b2d5a8c541a3e81bda6c626dff40f978059ab` | [#80](https://github.com/firasghr/argus-agentic-security/pull/80) `ddc873edaea5f71e6aeb69a9b0c768b8e695b623` |
| Canvas | `88b643f684b1be18d9c47815c6f8565eef0f63b9` | [#15](https://github.com/firasghr/argus-canvas/pull/15) `3686d0d59c70f4e0d5049dd4c1acb4ab653b0ec8` | [#16](https://github.com/firasghr/argus-canvas/pull/16) `883fa0fda68244c43a173a8bc2fd37aa13484571` |

Both source heads are ancestors of their integration commit. The integration trees matched the exact union of changed paths and blob IDs for each input pair, six Engine and seven Canvas paths. No conflict resolution was needed. [Mission 09](MISSION_09.md) and [Mission 10](MISSION_10.md) remain historical.

- [Engine integration and test revision](https://github.com/firasghr/argus-agentic-security/commit/a31c8b7d45a6179048561ad2a80af89b52eb5353) · `a31c8b7d45a6179048561ad2a80af89b52eb5353`
- [Canvas integration](https://github.com/firasghr/argus-canvas/commit/f3dd3c075ccd49149c30920cf2286530253881ab) · `f3dd3c075ccd49149c30920cf2286530253881ab`
- [Canvas stabilization](https://github.com/firasghr/argus-canvas/commit/fd4d6af7fe096c4dd2e88e71a07e5e7e3dade6fa) · `fd4d6af7fe096c4dd2e88e71a07e5e7e3dade6fa`. Tests ran during development against the recorded changes. The browser build used the updated lock. Type checking was repeated after selecting the compiler explicitly.

## Integrated verification

Debian 13, x86-64, unprivileged user, Bubblewrap 0.12.0, Tini 0.19.0 subreaper, uv 0.13.9, Engine CPython 3.13.5. Real isolated services used an inert sentinel and deterministic local provider. [Redacted Engine results](https://github.com/firasghr/argus-agentic-security/blob/integration/mission-11/docs/MISSION_11_EVIDENCE.json).

| Selection | Result | Interpretation |
|---|---|---|
| Engine make check | 1,052 passed, 21 opt-in skips, one Starlette test-client deprecation warning. Ruff checked 230 files and mypy checked 229. | Includes the Mission 09 API cancellation test, observer regression, malformed protocol handling, scope checks and SQLite restore cases. |
| Hermes lifecycle | 4 passed, 0 skipped, 37 validated structural checks | Gateway, reconnect, durable completion, cancellation, timeout, crash and owned-process cleanup. All observed trees ended with zero remaining processes. |
| Cairn | 8 passed, 0 skipped | Real read-only gateway, persistence, rotated token, restart, separate projects, blocked writes, lease behavior, isolated network and S4/S5 review. |
| Combined native | 1 passed, 0 skipped, 14 validated checks | Single budget unit, durable replay, unverified graph observation, no scope expansion, pending handoff and no Strix execution. |
| Canvas | Clean install, both dependency trees, ARGUS production and library builds, regular and staged type checks, nine focused tests and Chromium passed. | Node 24.22.3, npm 11.19.1, Chromium 156 on glibc. No musl or packaged desktop runtime claim. |

The first Chromium run timed out waiting for the mobile panel after back-navigation. An unchanged retry passed. [Browser test update](https://github.com/firasghr/argus-canvas/commit/bb65f8950d628b546b9f29ff4a3612eac394be2e) `bb65f8950d628b546b9f29ff4a3612eac394be2e` waits for the restored message and mobile controls before clicking. The revised full run passed, including credential rotation, project recovery, cancellation and three saved outcomes across restart with no repeated provider request. No deadline or assertion was relaxed. The precise cause of the initial timeout remains unconfirmed.

The default 21 skips are accounted for separately. Thirteen opt-ins were rerun. Eight unchanged Hermes restriction cases use [Mission 10 structural evidence](https://github.com/firasghr/argus-agentic-security/blob/ddc873edaea5f71e6aeb69a9b0c768b8e695b623/docs/MISSION_10_NATIVE.json) for tool restrictions, sandbox checks and approval negatives. These are historical passes. No new native evidence is inferred from simulated inputs alone.

## Cairn and Hermes dependency review

Cairn upstream HEAD matched [8e7e0ea67552383851dfcabfba0c4e9c8d007878](https://github.com/oritera/Cairn/commit/8e7e0ea67552383851dfcabfba0c4e9c8d007878). The upstream and local lock SHA-256 remained `90c5a3cc9405e27e47bc9ae5e5681ab86c63e2a23afb7768fcf1b7aa1dc80ffb`, enforced blob `7bafb4dbc5674e21e6074a340a7890ece3f3a5db`. All 14 GHSA records were re-read individually. None was withdrawn. Exact IDs, affected ranges and first fixes are in the Engine JSON.

| Package | Locked | Candidate covering reviewed records | Open records |
|---|---|---|---:|
| Starlette | 1.0.0 | 1.3.1 | 5 |
| urllib3 | 2.6.3 | 2.8.0 | 5 |
| AnyIO | 4.13.0 | 4.14.2 | 2 |
| certifi | 2026.2.25 | 2026.10.18 | 1 |
| idna | 3.11 | 3.15 | 1 |

A resolver dry run fixing all other index versions proposed exactly five replacements. PyPI showed no active matches for those candidate releases. This establishes metadata feasibility only. The reviewed upstream identity does not contain them. No alternate lock was loaded. All 14 remain open pending a reviewed revision, refreshed identity and native qualification. The private socket tests exclude external TLS and the dispatcher.

Hermes [d33d4fd9e7b57e16316ca953523bba596e4f6d5e](https://github.com/NousResearch/hermes-agent/commit/d33d4fd9e7b57e16316ca953523bba596e4f6d5e) retains browser-harness 0.1.13 requiring Pillow 12.3.0 while its upstream override requires 13.0.0. The CPython 3.14.3 frozen hash check accepted all 66 distributions. Package metadata still reports this one conflict. [browser-harness 0.1.16](https://pypi.org/project/browser-harness/0.1.16/) now explicitly requires Pillow 13.0.0. The isolated resolver dry run proposed just that one replacement. [Hermes HEAD inspected](https://github.com/NousResearch/hermes-agent/commit/590fc10d93aba482329c2ba1905e2b7f6f4b300c) still locks 0.1.13. Retain the enforced runtime and disabled browser tools until Hermes adopts a reviewed compatible lock. No Pillow downgrade.

## Canvas stabilization and advisory disposition

[Detailed npm snapshots](https://github.com/firasghr/argus-canvas/blob/integration/mission-11/docs/MISSION_11_AUDIT.json) compare fresh lock-only audits against the integrated input. Production remained at zero. Full audit remained at 16 affected package entries, one high and 15 moderate. Distinct GHSA IDs fell from 27 to 26. No new ID appeared.

- tar 7.5.22 → 7.5.24 removes [GHSA-ph3c-p786-j4rp](https://github.com/advisories/GHSA-ph3c-p786-j4rp). The latest 7.x still has 22 records. The reviewed set requires at least 8.0.2. app-builder-lib 26.18.0 still requests ^7.5.7 and node-gyp 12.4.0 requests ^7.5.4. Updating one parent alone cannot clear both. No major override applied.
- glob 7.2.3 remains under @electron/asar and rimraf. minimatch 9.0.9 and 10.2.6 remain under @electron/universal, Stryker and app-builder-lib. postcss-selector-parser 6.0.10 is exact-pinned by @tailwindcss/typography 0.5.20. The other 12 entries inherit these chains. The current published packaging and typography parents did not supply a compatible clean graph. npm's proposed major downgrades were not applied.
- Tailwind, its Node package and Vite plugin moved together from 4.3.3 to 4.3.5. This aligns Vite and Tailwind on Lightning CSS 1.33.0 including GNU and musl x64 lock entries. Both installed and lock-only npm ls checks now succeed.
- The TypeScript ESLint peer is optional and expects a 7.1 preview range. The stable TypeScript 7.0.2 CLI now uses the npm alias typescript-compiler outside that peer slot. The TypeScript 6 API wrapper is unchanged. On clean install bare tsc selected the wrapper's 6.0.3 binary. Use the repository scripts, which invoke the pinned 7.0.2 binary explicitly for both type checks and library declarations. Regression tests check the actual CLI version, CSS binding alignment and tar floor. No force or legacy peer resolution.
- Lock SHA-256 moved from `873aee9ab6d809da1987361d7086e29c134ff1a2dd7397edf7d8be2f689e8feb` to `e9f4509e1cfb8213e62ff90efe7e4751e5815b3a41ed565584a7d23260315cf3`.

## Decision

GO for restricted local engineering review only. **M2 native remains NO-GO at 0/4.** No guest, native Strix, signed-admission change or new authority. Preserve the sealed Candidate 6 inventory, authenticated independent decision, eligible host and four-case requirements. Cairn provenance, first association, coordinated restore and authenticated operator review remain independent gates. Hosted exact-head verification, independent acceptance, packaged desktop, licensing, signing and commercial release remain outstanding. Canvas Issues remains disabled. No human sign-off is claimed.

## Reproduction

Use the above commits, the existing reviewed installations and the [Mission 10 instructions](MISSION_10.md#reproduction-on-a-qualifying-isolated-linux-host). Keep the native variables unset during the default suite. Use a qualifying private test directory, GnuPG including gpgv, Tini and the original deadlines.

1. In Engine run `uv pip check` and `make check`. Verify the upstream revisions and frozen environments. Use Mission 10's native commands with only `tests/test_hermes_native.py` selected for Hermes, then both Cairn files and the combined file. Validate both JUnit and structural receipt sets using the existing script. The eight unchanged restriction tests are in `tests/test_hermes_native_acceptance.py`.
2. To reproduce the dependency experiment, copy the exact index pin maps from [Mission 10](https://github.com/firasghr/argus-agentic-security/blob/ddc873edaea5f71e6aeb69a9b0c768b8e695b623/docs/MISSION_10_NATIVE.json) into separate requirements files, replacing only the five Cairn versions or one Hermes version above. Use `uv pip install --dry-run --python "$ENV/bin/python" -r "$FILE"` against each respective environment. Do not install those alternatives into the pinned runtimes.
3. In Canvas with ENGINE set to the absolute Engine checkout, use the commands below. For before counts, repeat the two lock-only audits with the manifest and lock from the Canvas integration commit. Registry findings are time dependent. Full audit is expected to return nonzero.

```bash
npm ci --ignore-scripts --no-audit --no-fund
npm ls --all --package-lock-only
npm ls --all
npm run build:argus
npm run typecheck
npm run typecheck:staged
npm run build:lib
node_modules/.bin/vitest run --maxWorkers=1 __tests__/scripts/argus-dependency-compatibility.test.ts __tests__/scripts/lint-staged-portability.test.ts electron/lib/argus-review-policy.test.mjs
ARGUS_ENGINE_DIR="$ENGINE" ARGUS_BROWSER=/usr/bin/chromium ARGUS_DISCUSSION_OUTCOMES_TEST=1 node tests/e2e/argus-review/smoke.mjs
npm audit --ignore-scripts --package-lock-only --omit=dev
npm audit --ignore-scripts --package-lock-only
```
