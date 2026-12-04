# Test failure triage

## Identity

### source
- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `6de302dafe3882e29c2c60bd48b659d00cd3b58e`
- tree: `c3da1f1a884eb9b406a1b15b226ebc801d5063f6`

### run
- workflow: `RAHAL Integration CI`
- run_id: `45271859921`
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
- head: `6de302dafe3882e29c2c60bd48b659d00cd3b58e`
- tree: `c3da1f1a884eb9b406a1b15b226ebc801d5063f6`
- index: `138463818b5853c7c35cd0d1495c1ef50f288237616cef7c1ad7ebe23d2fda28`
- status: `Authorized uncommitted tooling-only enhancement; fresh source manifest supplied separately.`

## Findings

Deterministic suggestions are not completed root-cause review.

### integration-01

- Fingerprint: `rahal-triage-v1:a0255514272c91da221d5f4333f99220d768e3e9e96b2d5031e3105a404de86f`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Timing or Race Condition
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:integration`
- Exit / duration seconds: 1 / 31.314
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
- Hypotheses: ["Application, fixture/auth setup or environment configuration could contribute; none is established."]
- Missing evidence: ["Original server exception messages are redacted; no proven root cause or direct ordering trace."]
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14864652606; generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-artifact-14864652606.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-original-logs.zip", "log": "integration-01.log", "log_sha256": "a61478ad444bf13231efb7590deab2f9a2bb2447b8f3d9135d1b8fc588e630d0", "receipt": "integration-01.json"}
- Smallest next diagnostic: Inspect bound test harness/auth fixture and failing route/schema wiring read-only; seek separate authorization before any rerun.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-02

- Fingerprint: `rahal-triage-v1:bf74bcf5e8d329c69c83d7df350eeae5319afca829bdc20b6d8748de834e0ea5`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Timing or Race Condition
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:integration:phase14`
- Exit / duration seconds: 1 / 5.41
- Observed failure signature:

```text
 FAIL  src/test/phase14.integration.test.ts > Phase 14 real PostgreSQL billing foundation
AssertionError: expected 500 to be 200 // Object.is equality
::error file=/home/runner/work/rahal/rahal/artifacts/api-server/src/test/phase14.integration.test.ts,title=src/test/phase14.integration.test.ts > Phase 14 real PostgreSQL billing foundation,line=64,column=31::AssertionError: expected 500 to be 200 // Object.is equality%0A%0A- Expected%0A+ Received%0A%0A- 200%0A+ 500%0A%0A ❯ src/test/phase14.integration.test.ts:64:31%0A%0A
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["Application, fixture/auth setup or environment configuration could contribute; none is established."]
- Missing evidence: ["Original server exception messages are redacted; no proven root cause or direct ordering trace."]
- Relevant source locations: ["src/test/phase14.integration.test.ts:64:31"]
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14864652606; generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-artifact-14864652606.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-original-logs.zip", "log": "integration-02.log", "log_sha256": "63e7930de22afab109ec4d303e8c9452f4b25668947ca9b5fe9b22fe9d98a754", "receipt": "integration-02.json"}
- Smallest next diagnostic: Inspect bound test harness/auth fixture and failing route/schema wiring read-only; seek separate authorization before any rerun.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-03

- Fingerprint: `rahal-triage-v1:7e39587b754f93b9c884bff92a601d519b32b820817b645291132fd92ba8e413`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Timing or Race Condition
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:phase15`
- Exit / duration seconds: 1 / 5.044
- Observed failure signature:

```text
 FAIL  src/test/phase15.integration.test.ts > Phase 15 real PostgreSQL AI credits and secure media
AssertionError: expected 500 to be 200 // Object.is equality
::error file=/home/runner/work/rahal/rahal/artifacts/api-server/src/test/phase15.integration.test.ts,title=src/test/phase15.integration.test.ts > Phase 15 real PostgreSQL AI credits and secure media,line=30,column=109::AssertionError: expected 500 to be 200 // Object.is equality%0A%0A- Expected%0A+ Received%0A%0A- 200%0A+ 500%0A%0A ❯ src/test/phase15.integration.test.ts:30:109%0A%0A
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["Application, fixture/auth setup or environment configuration could contribute; none is established."]
- Missing evidence: ["Original server exception messages are redacted; no proven root cause or direct ordering trace."]
- Relevant source locations: ["src/test/phase15.integration.test.ts:30:109"]
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14864652606; generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-artifact-14864652606.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-original-logs.zip", "log": "integration-03.log", "log_sha256": "7747ffae1caf2493f4e3aa6a463422761893d456c7e0d0fd5e3028fe102a5b6e", "receipt": "integration-03.json"}
- Smallest next diagnostic: Inspect bound test harness/auth fixture and failing route/schema wiring read-only; seek separate authorization before any rerun.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-04

- Fingerprint: `rahal-triage-v1:c72e9d9383541e30e9c03c15163ffd5fd896afd2f4895e7ee1ad1094e9d38b57`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Timing or Race Condition
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:phase16`
- Exit / duration seconds: 1 / 5.512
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
- Hypotheses: ["Application, fixture/auth setup or environment configuration could contribute; none is established."]
- Missing evidence: ["Original server exception messages are redacted; no proven root cause or direct ordering trace."]
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14864652606; generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-artifact-14864652606.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-original-logs.zip", "log": "integration-04.log", "log_sha256": "e02dcfd4c42746eceeb7f6a776590fd26a858ce3453abbaaa877cf10f23189a4", "receipt": "integration-04.json"}
- Smallest next diagnostic: Inspect bound test harness/auth fixture and failing route/schema wiring read-only; seek separate authorization before any rerun.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-05

- Fingerprint: `rahal-triage-v1:44c495f5a6aeecd5dc9654ce071fb7c7f715c7a845299dd8ef99c4dedf0d57bc`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Timing or Race Condition
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:phase17`
- Exit / duration seconds: 1 / 6.72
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
- Hypotheses: ["Application, fixture/auth setup or environment configuration could contribute; none is established."]
- Missing evidence: ["Original server exception messages are redacted; no proven root cause or direct ordering trace."]
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14864652606; generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-artifact-14864652606.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-original-logs.zip", "log": "integration-05.log", "log_sha256": "9a78bf1351c06c3e9ddfe48d516271223d66828ff31def96a60297b961cb7900", "receipt": "integration-05.json"}
- Smallest next diagnostic: Inspect bound test harness/auth fixture and failing route/schema wiring read-only; seek separate authorization before any rerun.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-06

- Fingerprint: `rahal-triage-v1:b1b724f9cabbc1e29b70cd0bd0cd3386cd6dd0c43a4f2a6c7204a7a4a8f1a98c`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Timing or Race Condition
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:phase18`
- Exit / duration seconds: 1 / 5.202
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
- Hypotheses: ["Application, fixture/auth setup or environment configuration could contribute; none is established."]
- Missing evidence: ["Original server exception messages are redacted; no proven root cause or direct ordering trace."]
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14864652606; generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-artifact-14864652606.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-original-logs.zip", "log": "integration-06.log", "log_sha256": "438d9870cedefe88fa3347b296b0b045ffb3f76df88b4676273f349c6f5cb858", "receipt": "integration-06.json"}
- Smallest next diagnostic: Inspect bound test harness/auth fixture and failing route/schema wiring read-only; seek separate authorization before any rerun.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-07

- Fingerprint: `rahal-triage-v1:d9bfa2b49f4a2ca36682dbd0d510e9007e9137391c214dfe8218620c7177db4e`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Timing or Race Condition
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:knowledge`
- Exit / duration seconds: 1 / 5.461
- Observed failure signature:

```text
 FAIL  src/test/motorcycleKnowledge.integration.test.ts > RAHAL motorcycle knowledge library foundation
AssertionError: {"error":"Internal server error","code":"INTERNAL_ERROR"}: expected 500 to be 201 // Object.is equality
::error file=/home/runner/work/rahal/rahal/artifacts/api-server/src/test/motorcycleKnowledge.integration.test.ts,title=src/test/motorcycleKnowledge.integration.test.ts > RAHAL motorcycle knowledge library foundation,line=44,column=58::AssertionError: {"error":"Internal server error","code":"INTERNAL_ERROR"}: expected 500 to be 201 // Object.is equality%0A%0A- Expected%0A+ Received%0A%0A- 201%0A+ 500%0A%0A ❯ src/test/motorcycleKnowledge.integration.test.ts:44:58%0A%0A
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["Application, fixture/auth setup or environment configuration could contribute; none is established."]
- Missing evidence: ["Original server exception messages are redacted; no proven root cause or direct ordering trace."]
- Relevant source locations: ["src/test/motorcycleKnowledge.integration.test.ts:44:58"]
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14864652606; generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-artifact-14864652606.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-original-logs.zip", "log": "integration-07.log", "log_sha256": "e1b59083fc45fd2c42d3ff58e69d2f52c860f5e1910d56b8732b76fdb98a9559", "receipt": "integration-07.json"}
- Smallest next diagnostic: Inspect bound test harness/auth fixture and failing route/schema wiring read-only; seek separate authorization before any rerun.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### integration-08

- Fingerprint: `rahal-triage-v1:4f15ab90a24836cbfbfe51384754d66079a530d525fe4192396185ddcfedcc7f`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Timing or Race Condition
- Job / step: integration / Existing suites with localhost-only disposable PostgreSQL
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:integration:curated-catalog`
- Exit / duration seconds: 1 / 5.159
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
- Hypotheses: ["Application, fixture/auth setup or environment configuration could contribute; none is established."]
- Missing evidence: ["Original server exception messages are redacted; no proven root cause or direct ordering trace."]
- Relevant source locations: ["src/test/curatedCatalog.integration.test.ts:85:29", "src/test/curatedCatalog.integration.test.ts:131:26"]
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14864652606; generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-artifact-14864652606.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271859921-original-logs.zip", "log": "integration-08.log", "log_sha256": "5c39f9f16f6de45501360c61e502e8d18ce52bd96c3a3d8a1fa877d5bc5f2e96", "receipt": "integration-08.json"}
- Smallest next diagnostic: Inspect bound test harness/auth fixture and failing route/schema wiring read-only; seek separate authorization before any rerun.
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

Read-only retrospective. Confirmed statements are limited to cited direct observations/immediate failure mechanisms. Unknown technical causes remain NOT ESTABLISHED. No rerun, code repair or qualification performed.
