# RAHAL Post-Push Review

**Overall: FAIL**

- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `e36ae373a86c7c9bacd32a7eb0aba2ad1199db46`
- tree: `737ac34a2e15ed6ac393aa8fda6d1c9cead3c19e`
- run_id: `45511066125`
- attempt: `1`
- workflow: `RAHAL Development CI`
- dependency_sha256: `130a041bace2f12a1ff31ff5eb5376cd24157e3bbf0a2d5ac2558813d0c423b6`
- [GitHub Actions run and jobs](https://github.com/newjob215216-cmd/rahal/actions/runs/45511066125/attempts/1)

Native qualification: **Runtime Failure / BLOCKED / NOT RUN**. U2 OPEN; U3/U4 inactive.


## Fast: FAIL
- GitHub job result: `failure`
- [Worker job 138858593287](https://github.com/newjob215216-cmd/rahal/actions/runs/45511066125/job/138858593287)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/45511066125/artifacts/14974853934)
- source_manifest_sha256: `106f46e7a0441bc9068ee705db6237e20401e74f7d2eec122b2a61526deebfe1`
- source_files_sha256: `3c218809b4f7463124b71c3fb3c1e33e2812efd7c80b30a52a3f810b2494b5b5`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `fast-00.json` | FAIL | 2 | 80.354 | Not a test command |
| `fast-01.json` | PASS | 0 | 4.752 | Not a test command |
| `fast-02.json` | PASS | 0 | 5.298 | Not a test command |
| `fast-03.json` | PASS | 0 | 0.065 | Not a test command |
| `fast-04.json` | PASS | 0 | 0.116 | Not a test command |
| `fast-05.json` | PASS | 0 | 0.165 | total: 16, passed: 16, failed: 0, skipped: 0, todo: 0 |
| `fast-06.json` | PASS | 0 | 0.567 | total: 65, passed: 65, failed: 0, skipped: 0, todo: 0 |
| `install-00.json` | PASS | 0 | 30.451 | Not a test command |

- **fast-00**: Production Defect / PROVISIONAL; RECORDED; `rahal-triage-v1:c873f83c0c5b1c4bb8d7c08cfab80eedd12865d3ffe2f7ab11a64371cc83ade7`
  - Signature: artifacts/api-server typecheck: src/diagnostics/postgresIdentity.test.ts(10,8): error TS7016: Could not find a declaration file for module &#x27;../../scripts/runPostgresIdentity.mjs&#x27;. &#x27;/home/runner/work/rahal/rahal/artifacts/api-server/scripts/runPostgresIdentity.mjs&#x27; implicitly has an &#x27;any&#x27; type.<br>artifacts/api-server typecheck: src/diagnostics/postgresIdentity.test.ts(11,64): error TS7016: Could not find a declaration file for module &#x27;../../build.mjs&#x27;. &#x27;/home/runner/work/rahal/rahal/artifacts/api-server/build.mjs&#x27; implicitly has an &#x27;any&#x27; type.<br>artifacts/api-server typecheck: src/diagnostics/postgresIdentityConfiguration.test.ts(5,55): error TS7016: Could not find a declaration file for module &#x27;../../scripts/runPostgresIdentity.mjs&#x27;. &#x27;/home/runner/work/rahal/rahal/artifacts/api-server/scripts/runPostgresIdentity.mjs&#x27; implicitly has an &#x27;any&#x27; type.<br>artifacts/api-server typecheck: src/lib/sourceEvidenceManifest.ts(205,64): error TS7030: Not all code paths return a value.<br>artifacts/api-server typecheck: src/test/b1-permanent-delete.integration.test.ts(4,16): error TS7016: Could not find a declaration file for module &#x27;pg&#x27;. &#x27;/home/runner/work/rahal/rahal/node_modules/.pnpm/pg&#64;8.22.0/node_modules/pg/esm/index.mjs&#x27; implicitly has an &#x27;any&#x27; type.<br>artifacts/api-server typecheck: src/test/health-local-lab/boundary/bootstrap.ts(2,36): error TS7016: Could not find a declaration file for module &#x27;pg&#x27;. &#x27;/home/runner/work/rahal/rahal/node_modules/.pnpm/pg&#64;8.22.0/node_modules/pg/esm/index.mjs&#x27; implicitly has an &#x27;any&#x27; type.<br>artifacts/api-server typecheck: src/test/health-local-lab/boundary/bootstr
  - Original classification: Dependency Failure
  - Raw reference: fast-00.log

## Component: NOT APPLICABLE
- GitHub job result: `success`
- [Worker job 138858592937](https://github.com/newjob215216-cmd/rahal/actions/runs/45511066125/job/138858592937)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/45511066125/artifacts/14973914959)
- source_manifest_sha256: `c8272c9574fd631b77403bbfae28b64e425cf510290344d978b8a3bde20ad2a2`
- source_files_sha256: `3c218809b4f7463124b71c3fb3c1e33e2812efd7c80b30a52a3f810b2494b5b5`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `install-00.json` | PASS | 0 | 28.201 | Not a test command |

## Integration: FAIL
- GitHub job result: `failure`
- [Worker job 138858593458](https://github.com/newjob215216-cmd/rahal/actions/runs/45511066125/job/138858593458)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/45511066125/artifacts/14976225753)
- source_manifest_sha256: `f1314b67553f3967d64429005e6ffd7b3dd9072c996c728ec7821372040a6a84`
- source_files_sha256: `3c218809b4f7463124b71c3fb3c1e33e2812efd7c80b30a52a3f810b2494b5b5`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `install-00.json` | PASS | 0 | 19.136 | Not a test command |
| `integration-00.json` | PASS | 0 | 4.648 | total: 50, passed: 50, failed: 0, skipped: 0, todo: 0 |
| `integration-01.json` | FAIL | 1 | 56.989 | total: 167, passed: 165, failed: 2, skipped: 0, todo: 0 |
| `integration-02.json` | PASS | 0 | 5.796 | total: 13, passed: 13, failed: 0, skipped: 0, todo: 0 |
| `integration-03.json` | PASS | 0 | 7.303 | total: 27, passed: 27, failed: 0, skipped: 0, todo: 0 |
| `integration-04.json` | PASS | 0 | 5.403 | total: 19, passed: 19, failed: 0, skipped: 0, todo: 0 |
| `integration-05.json` | PASS | 0 | 6.753 | total: 43, passed: 43, failed: 0, skipped: 0, todo: 0 |
| `integration-06.json` | PASS | 0 | 5.149 | total: 7, passed: 7, failed: 0, skipped: 0, todo: 0 |
| `integration-07.json` | PASS | 0 | 5.711 | total: 31, passed: 31, failed: 0, skipped: 0, todo: 0 |
| `integration-08.json` | PASS | 0 | 5.145 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |

- **integration-01**: Unknown / Insufficient Evidence / UNKNOWN; RECORDED; `rahal-triage-v1:517579e0716466247537c1588998f82be3d137fc25c53ecb44079e098719a790`
  - Signature:  FAIL  src/test/phase9.integration.test.ts &gt; Phase 9 real PostgreSQL motorcycle health intelligence A–AN &gt; AB–AC: duplicate and concurrent recalculation converge to one immutable snapshot<br>AssertionError: expected false to be true // Object.is equality<br> FAIL  src/test/phase9.integration.test.ts &gt; Phase 9 real PostgreSQL motorcycle health intelligence A–AN &gt; keeps request view context off history and returns 429 with Retry-After without blocking normal GET<br>AssertionError: expected false to be true // Object.is equality<br>::error file=/home/runner/work/rahal/rahal/artifacts/api-server/src/test/phase9.integration.test.ts,title=src/test/phase9.integration.test.ts &gt; Phase 9 real PostgreSQL motorcycle health intelligence A–AN &gt; AB–AC%3A duplicate and concurrent recalculation converge to one immutable snapshot,line=354,column=68::AssertionError: expected false to be true // Object.is equality%0A%0A- Expected%0A+ Received%0A%0A- true%0A+ false%0A%0A ❯ src/test/phase9.integration.test.ts:354:68%0A%0A<br>::error file=/home/runner/work/rahal/rahal/artifacts/api-server/src/test/phase9.integration.test.ts,title=src/test/phase9.integration.test.ts &gt; Phase 9 real PostgreSQL motorcycle health intelligence A–AN &gt; keeps request view context off history and returns 429 with Retry-After without blocking normal GET,line=555,column=69::AssertionError: expected false to be true // Object.is equality%0A%0A- Expected%0A+ Received%0A%0A- true%0A+ false%0A%0A ❯ src/test/phase9.integration.test.ts:555:69%0A%0A
  - Original classification: Unknown / Insufficient Evidence
  - Raw reference: integration-01.log

## Next step
Review the original evidence and missing prerequisites before any new execution. Classifications are provisional; this report grants no repair, rerun or qualification authority.
