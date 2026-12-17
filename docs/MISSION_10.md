# Mission 10 · Native readiness and compatibility

13 December 2026 · Local engineering evidence · No release or independent acceptance decision

**21 native cases passed, zero skipped** in the final selections. These used real pinned gateways and isolated local processes, synthetic sentinel data and a deterministic loopback model provider. They do not establish model quality, general agent authority or production readiness.

## Tested revisions

| Repository | Verified develop base | Code and test tree before reporting |
|---|---|---|
| Engine | [`16e1fa8b0d8452e095135f1a575f71ce70cea6c7`](https://github.com/firasghr/argus-agentic-security/commit/16e1fa8b0d8452e095135f1a575f71ce70cea6c7) | [`c85810a7866a4c353b12becaffb5692e5f366a72`](https://github.com/firasghr/argus-agentic-security/commit/c85810a7866a4c353b12becaffb5692e5f366a72) |
| Canvas | [`88b643f684b1be18d9c47815c6f8565eef0f63b9`](https://github.com/firasghr/argus-canvas/commit/88b643f684b1be18d9c47815c6f8565eef0f63b9) | [`c5eca93887216a1c53ff555f7e5ecd802c9fc86c`](https://github.com/firasghr/argus-canvas/commit/c5eca93887216a1c53ff555f7e5ecd802c9fc86c) |

Tests ran locally during development. The commits above record the resulting changes. The first Cairn run was on the base, then repeated at the Engine test commit. Engine production code and locks are identical throughout. The Canvas smoke run used the updated lock and the develop smoke harness. Mission 09 [Engine #79](https://github.com/firasghr/argus-agentic-security/pull/79) and [Canvas #15](https://github.com/firasghr/argus-canvas/pull/15) informed this review and were not merged. [Mission 06 historical evidence](https://github.com/firasghr/argus-agentic-security/blob/16e1fa8b0d8452e095135f1a575f71ce70cea6c7/docs/technical-completion/MISSION_06_FINAL_ENGINEERING_ACCEPTANCE.md).

## Compatibility decisions

| Component | Decision | Current evidence and boundary |
|---|---|---|
| Hermes | GO for restricted local fixture | 12/12, 159 structural checks. Genuine gateway handshake, session creation, completion, reconnect, durable history, cancellation, timeout, crash, denial, expiry and process cleanup. All 13 recorded process observations including reconnect ended with zero remaining observed processes. Browser tools disabled. |
| Cairn | GO for isolated read-only review | 8/8 twice, counted once. Project and graph creation through controlled seed, blocked writes, separate identities, persistence after restart, credential rotation, lease expiry, separate network namespace, no default route or TCP listener and S4/S5 review without execution. Read-only gateway access does not prevent upstream lease housekeeping. |
| Combined | GO for inert integration only | 1/1, 14 structural checks. Genuine Hermes session and Cairn observation, unique receipt, one budget unit, replay after reopen, no new run outside scope, pending-only handoff. No Strix execution or vulnerability claim. |
| Canvas | GO for tested browser path | Clean install, production ARGUS build, typecheck and Chromium smoke passed with the real local Engine. 51 targeted Vitest cases passed across override coverage, Electron review policy and Markdown rendering. Packaged macOS desktop untested. |
| Strix | NO-GO at 0/4 | Inventory review only. No guest launch, build, approval or native acceptance attempt. |
| Distribution | NO-GO | Outstanding dependency, provenance, independent review, hosted quality, signing and platform requirements. |

[Redacted native evidence and exact installed versions](https://github.com/firasghr/argus-agentic-security/blob/validation/mission-10/docs/MISSION_10_NATIVE.json) · [Canvas audit snapshots](https://github.com/firasghr/argus-canvas/blob/validation/mission-10/docs/MISSION_10_AUDIT.json)

## Defect and control checks

The initial Hermes completion test failed twice because the observer saw a completed run before observing its descendants. The initial selection also failed cancellation and timeout observation and was stopped during the crash case. This kernel exposes parent identities in proc stat but lacks the optional task children file. The original observer silently returned only the root. The test-only fallback reconstructs lineage from parent IDs, checks process start ticks and excludes unrelated, vanished and reused PIDs. A regression covers these cases. No deadline, proof requirement or runtime permission changed.

This container's PID 1 did not reap orphaned Bubblewrap processes. Defunct entries appeared during the initial attempts. Final native runs used Debian Tini 0.19.0 in subreaper mode. No live native service is required after the tests. The process-count assertions apply to the observed final test trees.

The combined run recorded cumulative 20 input and 20 output tokens, 40 total, explicitly provider-unverified. Repeated session totals must not be summed. Malformed RPC frames and invalid usage were checked with deterministic peers and synthetic inputs, separate from the native count. The focused observer, protocol, storage, Cairn restore and launcher selection passed 86 cases. It includes interrupted-session recovery, inconsistent graph restores and corrupt database rejection. These are local consistency checks. Independent source ownership, first association, coordinated Store/ledger/journal recovery policy, operator identity and runtime provenance still require review. Ruff passed on the changed tests and mypy passed on 229 files.

## Dependency and integrity review

Debian 13, Linux 6.18.64 x86-64, unprivileged user, Bubblewrap 0.12.0, uv 0.13.9. Reused the locked Engine CPython 3.13.5 environment. All 32 packages passed uv pip check. Engine lock SHA-256 `e048c155ada90048979b845f418861dc114bcb619beef29fa4c0e7ac11a2ded4`.

- [Hermes d33d4fd9e7b57e16316ca953523bba596e4f6d5e](https://github.com/NousResearch/hermes-agent/commit/d33d4fd9e7b57e16316ca953523bba596e4f6d5e) uses separate CPython 3.14.3. Upstream lock SHA-256 `e6d08c634c3f9a252a896135a9c30324776fa343ce68432e88d22f2968f257e2`. Hash-required frozen sync installed 66 packages and a dry run proposed no changes. The upstream Pillow 13.0.0 override conflicts with browser-harness metadata requiring 12.3.0. This is the one pip check conflict. Retain the reviewed lock and disabled browser path.
- [Cairn 0.2.1 at 8e7e0ea67552383851dfcabfba0c4e9c8d007878](https://github.com/oritera/Cairn/commit/8e7e0ea67552383851dfcabfba0c4e9c8d007878) used system CPython 3.13.5 in its own environment. Verified Git lock blob `7bafb4dbc5674e21e6074a340a7890ece3f3a5db`, SHA-256 `90c5a3cc9405e27e47bc9ae5e5681ab86c63e2a23afb7768fcf1b7aa1dc80ffb`, offline frozen check and dependency consistency for editable Cairn plus 24 index packages.
- GitHub reviewed advisory queries by exact package version and PyPI release metadata returned no matches on the 32 Engine or 66 Hermes index versions. Feeds can differ. The Mission 06 FastAPI advisory URL returned 404 via the advisory API, so retain the previous mitigation and review rather than inferring clearance.
- Cairn returned 14 distinct GHSA IDs across five pins after combining feeds. PyPI also identified [GHSA-jp82-jpqv-5vv3](https://github.com/advisories/GHSA-jp82-jpqv-5vv3), confirmed by direct GitHub lookup. The JSON lists IDs by package. Published first fixes across these records reach Starlette 1.3.1 (installed 1.0.0), urllib3 2.8.0 (2.6.3), AnyIO 4.14.2 (4.13.0), certifi 2026.10.18 (2026.2.25) and idna 3.15 (3.11). These are review targets, not a validated replacement lock. The private socket workload excluded external TLS, dispatcher and outbound HTTP. Release remains blocked. Changing the upstream lock locally would invalidate its enforced identity. Require a reviewed upstream revision and repeated qualification.
- Canvas on Node 24.22.3 and npm 11.19.1 updated the DOMPurify override to 3.5.1 and typed-rest-client qs override to 6.17.2. npm also refreshed affected compatible lock entries including cross-spawn, brace-expansion, browserslist, fast-uri, fflate, Moment, undici, minimatch and Zod. New tests verify override coverage and integrity fields. Lock SHA-256 changed from `a838bf7b5441e0dc4c1c195af64b8de1957a3867aebd6851c47b051128914e3f` to `873aee9ab6d809da1987361d7086e29c134ff1a2dd7397edf7d8be2f689e8feb`.
- npm audit production entries fell from 8 to 0. Full graph entries fell from 29 (1 critical, 7 high, 21 moderate) to 16 (1 high, 15 moderate). The remaining high is tar 7.5.22, with reported range through 8.0.1. A scratch 7.5.24 resolution remained affected. Review packaging parents before changing major versions. Remaining moderate chains involve glob, minimatch and postcss-selector-parser. Production-only audit does not certify shipped bundles or the development toolchain.
- npm ls --all still reports the TypeScript native alias 7.0.2 outside an ESLint peer range and an optional musl binding 1.32.0 versus Vite's nested 1.33.0 request. Both relevant pins predate this change. Lock-only listing reproduced the alias issue on both revisions. This host uses glibc. No compiler preview or platform override was introduced. The fork's issue tracker is disabled and human review is outstanding.

## M2 inventory

[Mission 02 inventory](https://github.com/firasghr/argus-agentic-security/blob/16e1fa8b0d8452e095135f1a575f71ce70cea6c7/docs/technical-completion/MISSION_02_M2_NATIVE_SAFETY.md) and tracked lab descriptors reviewed. Strix 1.7.0 reference `6b7ae2ebe4d47037a927aade23265ff4e4f27e84`. No current match returned for the PyPI release or GitHub exact-version query. This does not cover the historical source-built wheel, Go sidecar, guest packages, kernel, QEMU or image.

| Status | Observation |
|---|---|
| Present | Linux x86-64, reviewed code references, pending sandbox descriptor with build authorization false. Historical OCI 1.3.1, Candidate 4 wheel and Candidate 5 records remain historical. |
| Missing locally | No /dev/kvm or qemu-system-x86_64 on PATH. No qualifying Candidate 6 sealed disk, approved lock, exact kernel/initramfs bundle, measured image, wheelhouse, installed inventory, authenticated reviewer key or signed decision supplied. |
| Expiry | No qualifying signed decision available to check. Expiry is indeterminate. |
| Incompatible | Older candidate measurements cannot identify the current guest. Require the reviewed broker revision, exact artifact provenance, independent signature and all four existing gates on an eligible host. |

No new hosted run was manually requested. Hosted exact-head verification and release controls remain separate from this report.

## Reproduction on a qualifying isolated Linux host

Use clean detached upstream checkouts at the exact hashes above, reviewed locks, separate private directories, the approved synthetic fixture and a passing Bubblewrap isolation preflight. Run from Engine with the locked .venv. Set H and C to absolute upstream paths. Keep the provider local. Use a short fresh scratch path and leave Strix disabled.

```bash
set -eu
umask 077
D=$(mktemp -d)
bwrap --unshare-all --ro-bind /usr /usr --ro-bind /bin /bin --ro-bind /lib /lib --ro-bind /lib64 /lib64 /bin/true
test "$(git -C "$H" rev-parse HEAD)" = d33d4fd9e7b57e16316ca953523bba596e4f6d5e
test "$(git -C "$C" rev-parse HEAD)" = 8e7e0ea67552383851dfcabfba0c4e9c8d007878
test "$(git -C "$C" hash-object cairn/uv.lock)" = 7bafb4dbc5674e21e6074a340a7890ece3f3a5db
uv venv --python 3.14.3 "$D/hv"
uv export --directory "$H" --frozen --no-dev --no-emit-project --format requirements-txt > "$D/hreq"
uv pip sync --require-hashes --python "$D/hv/bin/python" "$D/hreq"
(cd "$C/cairn" && uv sync --frozen --no-dev --python /usr/bin/python3.13 && uv pip check)
export PYTHONPATH=src:. PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 PYTHONDONTWRITEBYTECODE=1
export ARGUS_HERMES_SOURCE="$H" ARGUS_HERMES_PYTHON="$D/hv/bin/python"
export ARGUS_CAIRN_SOURCE="$C" ARGUS_REQUIRE_CAIRN_S2=1 ARGUS_REQUIRE_NATIVE=1
native_test() { tini -s -- .venv/bin/python -m pytest -vv --tb=short "$@"; }
ARGUS_NATIVE_EVIDENCE_DIR="$D/hproof" native_test -m native tests/test_hermes_native*.py --junitxml="$D/h.xml"
native_test -m cairn_native tests/test_cairn_s2_native.py tests/test_cairn_s5_native_end_to_end.py --basetemp="$D/ct"
ARGUS_NATIVE_EVIDENCE_DIR="$D/mproof" ARGUS_REQUIRE_MISSION_NATIVE=1 native_test tests/test_mission_native_end_to_end.py --basetemp="$D/mt" --junitxml="$D/m.xml"
for suite in h m; do
  .venv/bin/python scripts/validate_native_evidence.py --evidence "$D/${suite}proof" --junit "$D/$suite.xml"
done
.venv/bin/python -m pytest -q tests/test_native_observer.py tests/test_hermes_protocol.py tests/test_hermes_storage.py tests/test_cairn_recovery.py tests/test_cairn_native_launch.py
```

From Canvas with ENGINE pointing to the tested Engine checkout, in a fresh shell with no native or model variables set, use the following. Full audit is expected to return a nonzero exit while development advisories remain.

```bash
npm ci --ignore-scripts --no-audit --no-fund
npm run build:argus
npm run typecheck
node_modules/.bin/vitest run --maxWorkers=1 __tests__/scripts/argus-dependency-compatibility.test.ts electron/lib/argus-review-policy.test.mjs __tests__/components/features/markdown/markdown-renderer.test.tsx
ARGUS_ENGINE_DIR="$ENGINE" ARGUS_BROWSER=/usr/bin/chromium ARGUS_DISCUSSION_OUTCOMES_TEST=1 node tests/e2e/argus-review/smoke.mjs
npm audit --package-lock-only --ignore-scripts --omit=dev
npm audit --package-lock-only --ignore-scripts
```
