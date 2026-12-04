# RAHAL Post-Push Review

**Overall: FAIL**

- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `f2e92e38a4bea9300f36c29e0831b256c403b888`
- tree: `004b2e9b365291daf7ec90821b90275dc68a5793`
- run_id: `45393103308`
- attempt: `1`
- workflow: `RAHAL Development CI`
- dependency_sha256: `130a041bace2f12a1ff31ff5eb5376cd24157e3bbf0a2d5ac2558813d0c423b6`
- [GitHub Actions run and jobs](https://github.com/newjob215216-cmd/rahal/actions/runs/45393103308/attempts/1)

Native qualification: **Runtime Failure / BLOCKED / NOT RUN**. U2 OPEN; U3/U4 inactive.


## Fast: FAIL
- GitHub job result: `failure`
- [Worker job 138441685770](https://github.com/newjob215216-cmd/rahal/actions/runs/45393103308/job/138441685770)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/45393103308/artifacts/14918828859)
- source_manifest_sha256: `b56331daa83f735da6acd23bd6682589f478f9e31b42579cbbce4d572729fe3c`
- source_files_sha256: `df49e7acdabe84fcd3e2cf40fdfed2717b2bad0de30344b49b9dfa14cf132528`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `fast-00.json` | FAIL | 2 | 82.393 | Not a test command |
| `fast-01.json` | PASS | 0 | 3.955 | Not a test command |
| `fast-02.json` | PASS | 0 | 5.309 | Not a test command |
| `fast-03.json` | PASS | 0 | 0.065 | Not a test command |
| `fast-04.json` | PASS | 0 | 0.115 | Not a test command |
| `fast-05.json` | PASS | 0 | 0.217 | total: 16, passed: 16, failed: 0, skipped: 0, todo: 0 |
| `fast-06.json` | PASS | 0 | 0.566 | total: 65, passed: 65, failed: 0, skipped: 0, todo: 0 |
| `fast-07.json` | PASS | 0 | 2.035 | total: 38, passed: 38, failed: 0, skipped: 0, todo: 0 |
| `fast-08.json` | PASS | 0 | 0.618 | total: 23, passed: 23, failed: 0, skipped: 0, todo: 0, cancelled: 0 |
| `fast-09.json` | PASS | 0 | 0.569 | total: 5, passed: 5, failed: 0, skipped: 0, todo: 0, cancelled: 0 |
| `fast-10.json` | PASS | 0 | 1.639 | total: 61, passed: 61, failed: 0, skipped: 0, todo: 0, cancelled: 0 |
| `fast-11.json` | PASS | 0 | 0.818 | total: 19, passed: 19, failed: 0, skipped: 0, todo: 0, cancelled: 0 |
| `install-00.json` | PASS | 0 | 30.416 | Not a test command |

- **fast-00**: Production Defect / PROVISIONAL; RECORDED; `rahal-triage-v1:c873f83c0c5b1c4bb8d7c08cfab80eedd12865d3ffe2f7ab11a64371cc83ade7`
  - Signature: artifacts/api-server typecheck: src/diagnostics/postgresIdentity.test.ts(10,8): error TS7016: Could not find a declaration file for module &#x27;../../scripts/runPostgresIdentity.mjs&#x27;. &#x27;/home/runner/work/rahal/rahal/artifacts/api-server/scripts/runPostgresIdentity.mjs&#x27; implicitly has an &#x27;any&#x27; type.<br>artifacts/api-server typecheck: src/diagnostics/postgresIdentity.test.ts(11,64): error TS7016: Could not find a declaration file for module &#x27;../../build.mjs&#x27;. &#x27;/home/runner/work/rahal/rahal/artifacts/api-server/build.mjs&#x27; implicitly has an &#x27;any&#x27; type.<br>artifacts/api-server typecheck: src/diagnostics/postgresIdentityConfiguration.test.ts(5,55): error TS7016: Could not find a declaration file for module &#x27;../../scripts/runPostgresIdentity.mjs&#x27;. &#x27;/home/runner/work/rahal/rahal/artifacts/api-server/scripts/runPostgresIdentity.mjs&#x27; implicitly has an &#x27;any&#x27; type.<br>artifacts/api-server typecheck: src/lib/sourceEvidenceManifest.ts(205,64): error TS7030: Not all code paths return a value.<br>artifacts/api-server typecheck: src/test/b1-permanent-delete.integration.test.ts(4,16): error TS7016: Could not find a declaration file for module &#x27;pg&#x27;. &#x27;/home/runner/work/rahal/rahal/node_modules/.pnpm/pg&#64;8.22.0/node_modules/pg/esm/index.mjs&#x27; implicitly has an &#x27;any&#x27; type.<br>artifacts/api-server typecheck: src/test/health-local-lab/boundary/bootstrap.ts(2,36): error TS7016: Could not find a declaration file for module &#x27;pg&#x27;. &#x27;/home/runner/work/rahal/rahal/node_modules/.pnpm/pg&#64;8.22.0/node_modules/pg/esm/index.mjs&#x27; implicitly has an &#x27;any&#x27; type.<br>artifacts/api-server typecheck: src/test/health-local-lab/boundary/bootstr
  - Original classification: Dependency Failure
  - Raw reference: fast-00.log

## Component: BLOCKED
- GitHub job result: `failure`
- [Worker job 138441686110](https://github.com/newjob215216-cmd/rahal/actions/runs/45393103308/job/138441686110)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/45393103308/artifacts/14919172994)
- source_manifest_sha256: `0a1a3bafcf47cb82f81589f5673ecbb95cdedb907298713f5f8e4d08cc1b9b39`
- source_files_sha256: `df49e7acdabe84fcd3e2cf40fdfed2717b2bad0de30344b49b9dfa14cf132528`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `component-00.json` | PASS | 0 | 3.43 | total: 54, passed: 54, failed: 0, skipped: 0, todo: 0 |
| `install-00.json` | PASS | 0 | 30.478 | Not a test command |

- **component-blocked-0**: Runtime Failure / BLOCKED; NOT RUN; `rahal-triage-v1:802820c873b5486a80fa3017fc10285c14cc0d4de6714d348adb672068a0baa7`
  - Signature: SQLite/native component coverage requires the approved 26.13.0 image, native build inputs and complete current qualification wiring; never substituted by Node 22 tests.
  - Original classification: Runtime Failure
  - Raw reference: component-blocked-0.json

## Integration: FAIL
- GitHub job result: `failure`
- [Worker job 138441685381](https://github.com/newjob215216-cmd/rahal/actions/runs/45393103308/job/138441685381)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/45393103308/artifacts/14919667560)
- source_manifest_sha256: `5b747261082302e85287d999f21c86cd47d6137b669677f6e114a7be6861c167`
- source_files_sha256: `df49e7acdabe84fcd3e2cf40fdfed2717b2bad0de30344b49b9dfa14cf132528`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `install-00.json` | PASS | 0 | 32.794 | Not a test command |
| `integration-00.json` | PASS | 0 | 4.396 | total: 50, passed: 50, failed: 0, skipped: 0, todo: 0 |
| `integration-01.json` | FAIL | 1 | 48.149 | total: 132, passed: 128, failed: 4, skipped: 0, todo: 0 |
| `integration-02.json` | PASS | 0 | 5.954 | total: 13, passed: 13, failed: 0, skipped: 0, todo: 0 |
| `integration-03.json` | PASS | 0 | 7.659 | total: 27, passed: 27, failed: 0, skipped: 0, todo: 0 |
| `integration-04.json` | PASS | 0 | 5.706 | total: 19, passed: 19, failed: 0, skipped: 0, todo: 0 |
| `integration-05.json` | PASS | 0 | 6.958 | total: 43, passed: 43, failed: 0, skipped: 0, todo: 0 |
| `integration-06.json` | PASS | 0 | 5.259 | total: 7, passed: 7, failed: 0, skipped: 0, todo: 0 |
| `integration-07.json` | PASS | 0 | 6.21 | total: 31, passed: 31, failed: 0, skipped: 0, todo: 0 |
| `integration-08.json` | PASS | 0 | 5.298 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |

- **integration-01**: Unknown / Insufficient Evidence / UNKNOWN; RECORDED; `rahal-triage-v1:3c0ce43b2dfc6661bb1886d69e250ba786da392f8d85577a5056d327f14024e5`
  - Signature:  FAIL  src/test/phase12.integration.test.ts &gt; Phase 12 real PostgreSQL Workshop Network security contract &gt; deletes a workshop admin and QR creator without deleting workshop evidence<br>AssertionError: expected 409 to be 204 // Object.is equality<br> FAIL  src/test/phase8.integration.test.ts &gt; Phase 8 real PostgreSQL complete motorcycle history A-AJ &gt; AA-AD preserves account deletion rules, tombstones, sync convergence, and audit records<br>AssertionError: expected { status: 409, body: { …(2) } } to match object { status: 409, …(1) }<br> FAIL  src/test/phase9.integration.test.ts &gt; Phase 9 real PostgreSQL motorcycle health intelligence A–AN &gt; AB–AC: duplicate and concurrent recalculation converge to one immutable snapshot<br>AssertionError: expected false to be true // Object.is equality<br> FAIL  src/test/phase9.integration.test.ts &gt; Phase 9 real PostgreSQL motorcycle health intelligence A–AN &gt; keeps request view context off history and returns 429 with Retry-After without blocking normal GET<br>AssertionError: expected false to be true // Object.is equality
  - Original classification: Unknown / Insufficient Evidence
  - Raw reference: integration-01.log

## Next step
Review the original evidence and missing prerequisites before any new execution. Classifications are provisional; this report grants no repair, rerun or qualification authority.
