# Test failure triage

## Identity

### source
- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `9eaf34b04853aa0b810fd19f18ab9bd8af6b35d4`
- tree: `4b8c826fb396dcb9f421ffd328515860cb2bcbb8`

### run
- workflow: `RAHAL Integration CI`
- run_id: `45293353067`
- attempt: `1`
- job: `integration`
- step: `Existing suites with localhost-only disposable PostgreSQL`

### toolchain
- node: `v22.23.5`
- pnpm: `10.26.1`
- python: `3.12.3`
- platform: `linux`
- role: `ORDINARY_CI_TOOLING_NOT_QUALIFICATION`

### investigation
- head: `9eaf34b04853aa0b810fd19f18ab9bd8af6b35d4`
- tree: `4b8c826fb396dcb9f421ffd328515860cb2bcbb8`
- index: `d6f6017f9ca225c2018b174045eb3ca32adf380f11c6ad5ea6e8e103c70ae388`
- status: `CLEAN`

## Findings

Reviewed against original receipts, logs and saved job metadata. CONFIRMED is limited to the specifically stated mechanism/sequence; other underlying causes remain unproven. Original machine packets are retained separately.

### integration-01

- Fingerprint: `rahal-triage-v1:a0255514272c91da221d5f4333f99220d768e3e9e96b2d5031e3105a404de86f`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Unknown / Insufficient Evidence
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Execution status: RECORDED
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:integration`
- Exit / duration seconds: 1 / 32.345
- Observed failure signature:

```text
 FAIL  src/test/phase10.integration.test.ts > Phase 10 real PostgreSQL Motorcycle Passport A–X
AssertionError: expected 500 to be 200 // Object.is equality
 FAIL  src/test/phase11.integration.test.ts > Phase 11 real PostgreSQL Sale Page security contract
AssertionError: expected 500 to be 200 // Object.is equality
 FAIL  src/test/phase12.integration.test.ts > Phase 12 real PostgreSQL Workshop Network security contract
AssertionError: expected 500 to be 200 // Object.is equality
 FAIL  src/test/phase13.integration.test.ts > Phase 13 real PostgreSQL map security contract
AssertionError: expected 500 to be 200 // Object.is equality
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["Application behavior, fixture/auth setup, configuration and disposable-runner environment remain possibilities; none is proven by assertion results alone."]
- Missing evidence: ["Unredacted original server exception/cause is unavailable; private values were not reconstructed."]
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "run-45293353067-artifact-14874419377.zip", "log": "integration-01.log", "log_sha256": "2dd14f977df31ccc40865665c75f0a893310ce7d0417b04ff7bdaf702a15bf75", "original_artifact_archive": "run-45293353067-artifact-14874419377.zip", "original_jobs_metadata": "run-45293353067-jobs.json", "receipt": "integration-01.json", "run_url": "https://github.com/newjob215216-cmd/rahal/actions/runs/45293353067"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-02

- Fingerprint: `rahal-triage-v1:bf74bcf5e8d329c69c83d7df350eeae5319afca829bdc20b6d8748de834e0ea5`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Unknown / Insufficient Evidence
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Execution status: RECORDED
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:integration:phase14`
- Exit / duration seconds: 1 / 5.1
- Observed failure signature:

```text
 FAIL  src/test/phase14.integration.test.ts > Phase 14 real PostgreSQL billing foundation
AssertionError: expected 500 to be 200 // Object.is equality
::error file=/home/runner/work/rahal/rahal/artifacts/api-server/src/test/phase14.integration.test.ts,title=src/test/phase14.integration.test.ts > Phase 14 real PostgreSQL billing foundation,line=64,column=31::AssertionError: expected 500 to be 200 // Object.is equality%0A%0A- Expected%0A+ Received%0A%0A- 200%0A+ 500%0A%0A ❯ src/test/phase14.integration.test.ts:64:31%0A%0A
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["Application behavior, fixture/auth setup, configuration and disposable-runner environment remain possibilities; none is proven by assertion results alone."]
- Missing evidence: ["Unredacted original server exception/cause is unavailable; private values were not reconstructed."]
- Relevant source locations: ["src/test/phase14.integration.test.ts:64:31"]
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "run-45293353067-artifact-14874419377.zip", "log": "integration-02.log", "log_sha256": "4dcbfb8adabf613ad86d3045445d89744c5f5bba43f5128e050898a687468d69", "original_artifact_archive": "run-45293353067-artifact-14874419377.zip", "original_jobs_metadata": "run-45293353067-jobs.json", "receipt": "integration-02.json", "run_url": "https://github.com/newjob215216-cmd/rahal/actions/runs/45293353067"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-03

- Fingerprint: `rahal-triage-v1:7e39587b754f93b9c884bff92a601d519b32b820817b645291132fd92ba8e413`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Unknown / Insufficient Evidence
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Execution status: RECORDED
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:phase15`
- Exit / duration seconds: 1 / 4.904
- Observed failure signature:

```text
 FAIL  src/test/phase15.integration.test.ts > Phase 15 real PostgreSQL AI credits and secure media
AssertionError: expected 500 to be 200 // Object.is equality
::error file=/home/runner/work/rahal/rahal/artifacts/api-server/src/test/phase15.integration.test.ts,title=src/test/phase15.integration.test.ts > Phase 15 real PostgreSQL AI credits and secure media,line=30,column=109::AssertionError: expected 500 to be 200 // Object.is equality%0A%0A- Expected%0A+ Received%0A%0A- 200%0A+ 500%0A%0A ❯ src/test/phase15.integration.test.ts:30:109%0A%0A
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["Application behavior, fixture/auth setup, configuration and disposable-runner environment remain possibilities; none is proven by assertion results alone."]
- Missing evidence: ["Unredacted original server exception/cause is unavailable; private values were not reconstructed."]
- Relevant source locations: ["src/test/phase15.integration.test.ts:30:109"]
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "run-45293353067-artifact-14874419377.zip", "log": "integration-03.log", "log_sha256": "eb2665f9e705dc07a824f9bf70dba2aa827fb434848b0bfded60d8d6061a3376", "original_artifact_archive": "run-45293353067-artifact-14874419377.zip", "original_jobs_metadata": "run-45293353067-jobs.json", "receipt": "integration-03.json", "run_url": "https://github.com/newjob215216-cmd/rahal/actions/runs/45293353067"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-04

- Fingerprint: `rahal-triage-v1:c72e9d9383541e30e9c03c15163ffd5fd896afd2f4895e7ee1ad1094e9d38b57`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Unknown / Insufficient Evidence
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Execution status: RECORDED
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:phase16`
- Exit / duration seconds: 1 / 5.05
- Observed failure signature:

```text
 FAIL  src/test/phase16.integration.test.ts > Phase 16 API production hardening > separates originless native auth from browser origin enforcement
AssertionError: expected 500 to be 200 // Object.is equality
 FAIL  src/test/phase16.integration.test.ts > Phase 16 API production hardening > keeps roadmap boundaries authenticated and reports deferred Plus codes honestly
AssertionError: expected 500 to be 401 // Object.is equality
 FAIL  src/test/phase16.integration.test.ts > Phase 16 API production hardening > returns credentialed CORS headers for published-origin preflights
AssertionError: expected 403 to be 204 // Object.is equality
 FAIL  src/test/phase16.integration.test.ts > Phase 16 API production hardening > shares an atomic family limit across two API clients
AssertionError: expected [ 400, 503 ] to include 500
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["Application behavior, fixture/auth setup, configuration and disposable-runner environment remain possibilities; none is proven by assertion results alone."]
- Missing evidence: ["Unredacted original server exception/cause is unavailable; private values were not reconstructed."]
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "run-45293353067-artifact-14874419377.zip", "log": "integration-04.log", "log_sha256": "646f66c9d10da7e5760952f937797bc5dd6c90ec40bebdc16f3c081b8b35aa1e", "original_artifact_archive": "run-45293353067-artifact-14874419377.zip", "original_jobs_metadata": "run-45293353067-jobs.json", "receipt": "integration-04.json", "run_url": "https://github.com/newjob215216-cmd/rahal/actions/runs/45293353067"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-05

- Fingerprint: `rahal-triage-v1:44c495f5a6aeecd5dc9654ce071fb7c7f715c7a845299dd8ef99c4dedf0d57bc`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Unknown / Insufficient Evidence
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Execution status: RECORDED
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:phase17`
- Exit / duration seconds: 1 / 6.215
- Observed failure signature:

```text
 FAIL  src/test/phase17.integration.test.ts > Phase 17 PostgreSQL sync ride contract > replays a stable operationId and rejects a mismatched replay
AssertionError: {"error":"Internal server error","code":"INTERNAL_ERROR"}: expected { status: 500, body: { …(2) } } to match object { status: 200 }
 FAIL  src/test/phase17.integration.test.ts > Phase 17 PostgreSQL sync ride contract > creates one finalized ride and applies mileage once for concurrent clientRequestId retries
AssertionError: {"error":"Internal server error","code":"INTERNAL_ERROR"}: expected { status: 500, body: { …(2) } } to match object { status: 200 }
 FAIL  src/test/phase17.integration.test.ts > Phase 17 PostgreSQL sync ride contract > rejects invalid and out-of-order route points before writing a ride
AssertionError: {"error":"Internal server error","code":"INTERNAL_ERROR"}: expected { status: 500, body: { …(2) } } to match object { status: 200 }
 FAIL  src/test/phase17.integration.test.ts > Phase 17 PostgreSQL sync ride contract > does not allow one account to mutate another account's motorcycle
AssertionError: {"error":"Internal server error","code":"INTERNAL_ERROR"}: expected { status: 500, body: { …(2) } } to match object { status: 200 }
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["Application behavior, fixture/auth setup, configuration and disposable-runner environment remain possibilities; none is proven by assertion results alone."]
- Missing evidence: ["Unredacted original server exception/cause is unavailable; private values were not reconstructed."]
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "run-45293353067-artifact-14874419377.zip", "log": "integration-05.log", "log_sha256": "074b93d0053f64e3967aa7fb724bef2f044719f437a2e55146d5e620b8b90bd8", "original_artifact_archive": "run-45293353067-artifact-14874419377.zip", "original_jobs_metadata": "run-45293353067-jobs.json", "receipt": "integration-05.json", "run_url": "https://github.com/newjob215216-cmd/rahal/actions/runs/45293353067"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-06

- Fingerprint: `rahal-triage-v1:b1b724f9cabbc1e29b70cd0bd0cd3386cd6dd0c43a4f2a6c7204a7a4a8f1a98c`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Unknown / Insufficient Evidence
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Execution status: RECORDED
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:phase18`
- Exit / duration seconds: 1 / 5.041
- Observed failure signature:

```text
 FAIL  src/test/phase18.integration.test.ts > Phase 18 PostgreSQL admin contract > verifies admin identity through the same database authority
AssertionError: expected { status: 500, body: { …(2) } } to match object { status: 401, …(1) }
 FAIL  src/test/phase18.integration.test.ts > Phase 18 PostgreSQL admin contract > uses uniform unauthenticated and non-admin responses
AssertionError: expected { status: 500, body: { …(2) } } to match object { status: 401, …(1) }
 FAIL  src/test/phase18.integration.test.ts > Phase 18 PostgreSQL admin contract > serves provisioned admins and real database metrics
AssertionError: expected 500 to be 200 // Object.is equality
 FAIL  src/test/phase18.integration.test.ts > Phase 18 PostgreSQL admin contract > rejects malformed queries and emits bounded audit rows
AssertionError: expected { status: 500, body: { …(2) } } to match object { status: 400, …(1) }
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["Application behavior, fixture/auth setup, configuration and disposable-runner environment remain possibilities; none is proven by assertion results alone."]
- Missing evidence: ["Unredacted original server exception/cause is unavailable; private values were not reconstructed."]
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "run-45293353067-artifact-14874419377.zip", "log": "integration-06.log", "log_sha256": "3e49a3eb484e8d8e108e2f1dc1fc9123485d8418f6fba18eaf4b573383f7bf5d", "original_artifact_archive": "run-45293353067-artifact-14874419377.zip", "original_jobs_metadata": "run-45293353067-jobs.json", "receipt": "integration-06.json", "run_url": "https://github.com/newjob215216-cmd/rahal/actions/runs/45293353067"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-07

- Fingerprint: `rahal-triage-v1:d9bfa2b49f4a2ca36682dbd0d510e9007e9137391c214dfe8218620c7177db4e`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Unknown / Insufficient Evidence
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Execution status: RECORDED
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:knowledge`
- Exit / duration seconds: 1 / 5.35
- Observed failure signature:

```text
 FAIL  src/test/motorcycleKnowledge.integration.test.ts > RAHAL motorcycle knowledge library foundation
AssertionError: {"error":"Internal server error","code":"INTERNAL_ERROR"}: expected 500 to be 201 // Object.is equality
::error file=/home/runner/work/rahal/rahal/artifacts/api-server/src/test/motorcycleKnowledge.integration.test.ts,title=src/test/motorcycleKnowledge.integration.test.ts > RAHAL motorcycle knowledge library foundation,line=44,column=58::AssertionError: {"error":"Internal server error","code":"INTERNAL_ERROR"}: expected 500 to be 201 // Object.is equality%0A%0A- Expected%0A+ Received%0A%0A- 201%0A+ 500%0A%0A ❯ src/test/motorcycleKnowledge.integration.test.ts:44:58%0A%0A
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["Application behavior, fixture/auth setup, configuration and disposable-runner environment remain possibilities; none is proven by assertion results alone."]
- Missing evidence: ["Unredacted original server exception/cause is unavailable; private values were not reconstructed."]
- Relevant source locations: ["src/test/motorcycleKnowledge.integration.test.ts:44:58"]
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "run-45293353067-artifact-14874419377.zip", "log": "integration-07.log", "log_sha256": "05896993e957ddf045641cac147f3c76324ece99a8fefb801fee51344ca4ae87", "original_artifact_archive": "run-45293353067-artifact-14874419377.zip", "original_jobs_metadata": "run-45293353067-jobs.json", "receipt": "integration-07.json", "run_url": "https://github.com/newjob215216-cmd/rahal/actions/runs/45293353067"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-08

- Fingerprint: `rahal-triage-v1:4f15ab90a24836cbfbfe51384754d66079a530d525fe4192396185ddcfedcc7f`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Unknown / Insufficient Evidence
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Execution status: RECORDED
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:integration:curated-catalog`
- Exit / duration seconds: 1 / 4.848
- Observed failure signature:

```text
 FAIL  src/test/curatedCatalog.integration.test.ts > curated catalog migration safety > seeds bounded years, the expanded manufacturers, and filters endpoint models by manufacturer/year
AssertionError: expected 500 to be 200 // Object.is equality
 FAIL  src/test/curatedCatalog.integration.test.ts > curated catalog migration safety > persists authenticated missing-bike requests without creating catalog rows
AssertionError: expected 500 to be 201 // Object.is equality
 FAIL  src/test/curatedCatalog.integration.test.ts > curated catalog migration safety > registers 2005 and 2024 catalog motorcycles with immediate Garage visibility
AssertionError: expected 500 to be 201 // Object.is equality
::error file=/home/runner/work/rahal/rahal/artifacts/api-server/src/test/curatedCatalog.integration.test.ts,title=src/test/curatedCatalog.integration.test.ts > curated catalog migration safety > seeds bounded years%2C the expanded manufacturers%2C and filters endpoint models by manufacturer/year,line=85,column=29::AssertionError: expected 500 to be 200 // Object.is equality%0A%0A- Expected%0A+ Received%0A%0A- 200%0A+ 500%0A%0A ❯ src/test/curatedCatalog.integration.test.ts:85:29%0A%0A
::error file=/home/runner/work/rahal/rahal/artifacts/api-server/src/test/curatedCatalog.integration.test.ts,title=src/test/curatedCatalog.integration.test.ts > curated catalog migration safety > persists authenticated missing-bike requests without creating catalog rows,line=131,column=26::AssertionError: expected 500 to be 201 // Object.is equality%0A%0A- Expected%0A+ Received%0A%0A- 201%0A+ 500%0A%0A ❯ src/test/curatedCatalog.integration.test.ts:131:26%0A%0A
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["Application behavior, fixture/auth setup, configuration and disposable-runner environment remain possibilities; none is proven by assertion results alone."]
- Missing evidence: ["Unredacted original server exception/cause is unavailable; private values were not reconstructed."]
- Relevant source locations: ["src/test/curatedCatalog.integration.test.ts:85:29", "src/test/curatedCatalog.integration.test.ts:131:26"]
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "run-45293353067-artifact-14874419377.zip", "log": "integration-08.log", "log_sha256": "9603ba8d816d4b2168b849a989e8e5753273afdf70d452eb936c781ea9c64dfd", "original_artifact_archive": "run-45293353067-artifact-14874419377.zip", "original_jobs_metadata": "run-45293353067-jobs.json", "receipt": "integration-08.json", "run_url": "https://github.com/newjob215216-cmd/rahal/actions/runs/45293353067"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

## Passed commands (not triaged)
[
  {
    "receipt": "install-00.json",
    "command": [
      "pnpm",
      "install",
      "--frozen-lockfile",
      "--ignore-scripts"
    ]
  },
  {
    "receipt": "integration-00.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "run",
      "test"
    ]
  }
]

## Duplicate symptoms
{}

## Environment and limits
Allowlisted identity only; no private environment dump.
Configured runner/service versions are not independently measured runtime identities.

Repeated fingerprint means repeated symptom, not a shared proven cause. No authority to fix, retry or close a gate.

## Review boundary
No rerun or source repair was performed. Native coverage remains BLOCKED / NOT RUN, not qualified. A repeated symptom is not proof of a shared cause or a race. Further executable diagnostics or repairs require separate Owner authorization.
