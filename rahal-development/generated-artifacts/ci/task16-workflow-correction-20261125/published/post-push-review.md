# RAHAL Post-Push Review

**Overall: FAIL**

- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `b4ede99290c0a30f80857e175eedcc9a9f6fa871`
- tree: `498dbc69ffe3dabbd5c35e97d818936bc1b5ac42`
- run_id: `45628924359`
- attempt: `1`
- workflow: `RAHAL Development CI`
- dependency_sha256: `c84bc59c5f26021ebdcecce9519ffb3dea75447baa45c6d54970596d12fc2c32`
- [GitHub Actions run and jobs](https://github.com/newjob215216-cmd/rahal/actions/runs/45628924359/attempts/1)

Native qualification: **Runtime Failure / BLOCKED / NOT RUN**. U2 OPEN; U3/U4 inactive.


## Fast: FAIL
- GitHub job result: `failure`
- [Worker job 139256539048](https://github.com/newjob215216-cmd/rahal/actions/runs/45628924359/job/139256539048)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/45628924359/artifacts/15029147815)
- source_manifest_sha256: `4c504ffa34ed379677fbf19f3472800761302d79a11461a3b582f9beea2104f2`
- source_files_sha256: `44c5329d49b671f1cdbfda9d262c3cf65a72bd348d9a02e141e22cc3932d98b9`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `fast-00.json` | FAIL | 2 | 53.075 | Not a test command |
| `fast-01.json` | PASS | 0 | 2.893 | Not a test command |
| `fast-02.json` | PASS | 0 | 3.081 | Not a test command |
| `fast-03.json` | PASS | 0 | 0.032 | Not a test command |
| `fast-04.json` | PASS | 0 | 0.064 | Not a test command |
| `fast-05.json` | PASS | 0 | 0.115 | total: 16, passed: 16, failed: 0, skipped: 0, todo: 0 |
| `fast-06.json` | PASS | 0 | 0.365 | total: 65, passed: 65, failed: 0, skipped: 0, todo: 0 |
| `fast-07.json` | PASS | 0 | 1.279 | total: 38, passed: 38, failed: 0, skipped: 0, todo: 0 |
| `fast-08.json` | PASS | 0 | 0.368 | total: 23, passed: 23, failed: 0, skipped: 0, todo: 0, cancelled: 0 |
| `fast-09.json` | PASS | 0 | 0.366 | total: 5, passed: 5, failed: 0, skipped: 0, todo: 0, cancelled: 0 |
| `fast-10.json` | PASS | 0 | 0.929 | total: 61, passed: 61, failed: 0, skipped: 0, todo: 0, cancelled: 0 |
| `fast-11.json` | PASS | 0 | 0.467 | total: 19, passed: 19, failed: 0, skipped: 0, todo: 0, cancelled: 0 |
| `install-00.json` | PASS | 0 | 29.183 | Not a test command |

- **fast-00**: Dependency Failure / PROVISIONAL; RECORDED; `rahal-triage-v1:991fdfd0c755ad2439a8ea3c00ac4f1bf0a61f556ff2c485e76c950774552856`
  - Signature: artifacts/api-server typecheck: src/test/health-local-lab/boundary/r2-population.test.ts(16,41): error TS2339: Property &#x27;code&#x27; does not exist on type &#x27;Error&#x27;.<br>artifacts/api-server typecheck: src/test/health-local-lab/contracts.test.ts(181,36): error TS2307: Cannot find module &#x27;../../routes/healthIntelligence?owner-local-independent&#x27; or its corresponding type declarations.<br>artifacts/api-server typecheck: src/test/health-local-lab/contracts.test.ts(228,23): error TS2339: Property &#x27;processID&#x27; does not exist on type &#x27;PoolClient&#x27;.<br>artifacts/api-server typecheck: src/test/health-local-lab/durable-one-shot/offline-noninterference.test.ts(3,38): error TS6059: File &#x27;/home/runner/work/rahal/rahal/artifacts/rahal/lib/rideOutbox.ts&#x27; is not under &#x27;rootDir&#x27; &#x27;/home/runner/work/rahal/rahal/artifacts/api-server/src&#x27;. &#x27;rootDir&#x27; is expected to contain all source files.<br>artifacts/api-server typecheck: src/test/health-local-lab/fixture.ts(23,30): error TS2339: Property &#x27;processID&#x27; does not exist on type &#x27;PoolClient&#x27;.<br>artifacts/api-server typecheck: src/test/health-local-lab/r1-installed/checker.ts(1,53): error TS5097: An import path can only end with a &#x27;.ts&#x27; extension when &#x27;allowImportingTsExtensions&#x27; is enabled.<br>artifacts/api-server typecheck: src/test/healthCacheHydration.test.ts(3,59): error TS6059: File &#x27;/home/runner/work/rahal/rahal/artifacts/rahal/lib/healthPhase9.ts&#x27; is not under &#x27;rootDir&#x27; &#x27;/home/runner/work/rahal/rahal/artifacts/api-server/src&#x27;. &#x27;rootDir&#x27; is expected to contain all source files.<br>artifacts/api-server typecheck: src/test/healthProtectedOutput.test.ts(555,45): error TS2339
  - Original classification: Dependency Failure
  - Raw reference: fast-00.log

## Component: BLOCKED
- GitHub job result: `failure`
- [Worker job 139256539773](https://github.com/newjob215216-cmd/rahal/actions/runs/45628924359/job/139256539773)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/45628924359/artifacts/15029737759)
- source_manifest_sha256: `9b3b22939c05b46ce99662b5cec5b65f6ce5849b6c5dbb024f1c52fcb067f67f`
- source_files_sha256: `44c5329d49b671f1cdbfda9d262c3cf65a72bd348d9a02e141e22cc3932d98b9`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `component-00.json` | PASS | 0 | 2.381 | total: 54, passed: 54, failed: 0, skipped: 0, todo: 0 |
| `install-00.json` | PASS | 0 | 27.652 | Not a test command |

- **component-blocked-0**: Runtime Failure / BLOCKED; NOT RUN; `rahal-triage-v1:802820c873b5486a80fa3017fc10285c14cc0d4de6714d348adb672068a0baa7`
  - Signature: SQLite/native component coverage requires the approved 26.13.0 image, native build inputs and complete current qualification wiring; never substituted by Node 22 tests.
  - Original classification: Runtime Failure
  - Raw reference: component-blocked-0.json

## Integration: FAIL
- GitHub job result: `failure`
- [Worker job 139256540009](https://github.com/newjob215216-cmd/rahal/actions/runs/45628924359/job/139256540009)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/45628924359/artifacts/15029787297)
- source_manifest_sha256: `90a5fef4a41d11c217c5f2a93cd273c8e01c84d4a6279040fbace45ebb8aa3b9`
- source_files_sha256: `44c5329d49b671f1cdbfda9d262c3cf65a72bd348d9a02e141e22cc3932d98b9`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `install-00.json` | PASS | 0 | 31.299 | Not a test command |
| `integration-00.json` | PASS | 0 | 4.452 | total: 50, passed: 50, failed: 0, skipped: 0, todo: 0 |
| `integration-01.json` | FAIL | 1 | 62.143 | total: 167, passed: 165, failed: 2, skipped: 0, todo: 0 |
| `integration-02.json` | PASS | 0 | 6.053 | total: 13, passed: 13, failed: 0, skipped: 0, todo: 0 |
| `integration-03.json` | PASS | 0 | 7.712 | total: 27, passed: 27, failed: 0, skipped: 0, todo: 0 |
| `integration-04.json` | PASS | 0 | 5.507 | total: 19, passed: 19, failed: 0, skipped: 0, todo: 0 |
| `integration-05.json` | PASS | 0 | 6.871 | total: 43, passed: 43, failed: 0, skipped: 0, todo: 0 |
| `integration-06.json` | PASS | 0 | 5.31 | total: 7, passed: 7, failed: 0, skipped: 0, todo: 0 |
| `integration-07.json` | PASS | 0 | 6.0 | total: 31, passed: 31, failed: 0, skipped: 0, todo: 0 |
| `integration-08.json` | PASS | 0 | 5.011 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |

- **integration-01**: Unknown / Insufficient Evidence / UNKNOWN; RECORDED; `rahal-triage-v1:517579e0716466247537c1588998f82be3d137fc25c53ecb44079e098719a790`
  - Signature:  FAIL  src/test/phase9.integration.test.ts &gt; Phase 9 real PostgreSQL motorcycle health intelligence A–AN &gt; AB–AC: duplicate and concurrent recalculation converge to one immutable snapshot<br>AssertionError: expected false to be true // Object.is equality<br> FAIL  src/test/phase9.integration.test.ts &gt; Phase 9 real PostgreSQL motorcycle health intelligence A–AN &gt; keeps request view context off history and returns 429 with Retry-After without blocking normal GET<br>AssertionError: expected false to be true // Object.is equality<br>::error file=/home/runner/work/rahal/rahal/artifacts/api-server/src/test/phase9.integration.test.ts,title=src/test/phase9.integration.test.ts &gt; Phase 9 real PostgreSQL motorcycle health intelligence A–AN &gt; AB–AC%3A duplicate and concurrent recalculation converge to one immutable snapshot,line=354,column=68::AssertionError: expected false to be true // Object.is equality%0A%0A- Expected%0A+ Received%0A%0A- true%0A+ false%0A%0A ❯ src/test/phase9.integration.test.ts:354:68%0A%0A<br>::error file=/home/runner/work/rahal/rahal/artifacts/api-server/src/test/phase9.integration.test.ts,title=src/test/phase9.integration.test.ts &gt; Phase 9 real PostgreSQL motorcycle health intelligence A–AN &gt; keeps request view context off history and returns 429 with Retry-After without blocking normal GET,line=555,column=69::AssertionError: expected false to be true // Object.is equality%0A%0A- Expected%0A+ Received%0A%0A- true%0A+ false%0A%0A ❯ src/test/phase9.integration.test.ts:555:69%0A%0A
  - Original classification: Unknown / Insufficient Evidence
  - Raw reference: integration-01.log

## Next step
Review the original evidence and missing prerequisites before any new execution. Classifications are provisional; this report grants no repair, rerun or qualification authority.
