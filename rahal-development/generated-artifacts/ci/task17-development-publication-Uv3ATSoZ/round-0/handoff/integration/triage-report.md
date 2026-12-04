# Test failure triage

## Identity

### source
- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `f2e92e38a4bea9300f36c29e0831b256c403b888`
- tree: `004b2e9b365291daf7ec90821b90275dc68a5793`

### run
- workflow: `RAHAL Development CI`
- run_id: `45393103308`
- attempt: `1`
- job: `integration`
- step: `NOT_RECORDED`

### toolchain
- node: `v22.23.5`
- pnpm: `10.26.1`
- python: `3.12.3`
- platform: `linux`
- role: `ORDINARY_CI_TOOLING_NOT_QUALIFICATION`

### investigation
- head: `NOT_RECORDED`
- tree: `NOT_RECORDED`
- index: `NOT_RECORDED`
- status: `NOT_RECORDED`

## Findings

Deterministic suggestions are not completed root-cause review.

### integration-01

- Fingerprint: `rahal-triage-v1:3c0ce43b2dfc6661bb1886d69e250ba786da392f8d85577a5056d327f14024e5`
- Classification / confidence: Unknown / Insufficient Evidence / UNKNOWN
- Original machine classification: Unknown / Insufficient Evidence
- Job / step: integration / NOT_RECORDED
- Execution status: RECORDED
- Exact command (credentials redacted): `pnpm --filter @workspace/api-server run test:integration`
- Exit / duration seconds: 1 / 48.149
- Observed failure signature:

```text
 FAIL  src/test/phase12.integration.test.ts > Phase 12 real PostgreSQL Workshop Network security contract > deletes a workshop admin and QR creator without deleting workshop evidence
AssertionError: expected 409 to be 204 // Object.is equality
 FAIL  src/test/phase8.integration.test.ts > Phase 8 real PostgreSQL complete motorcycle history A-AJ > AA-AD preserves account deletion rules, tombstones, sync convergence, and audit records
AssertionError: expected { status: 409, body: { …(2) } } to match object { status: 409, …(1) }
 FAIL  src/test/phase9.integration.test.ts > Phase 9 real PostgreSQL motorcycle health intelligence A–AN > AB–AC: duplicate and concurrent recalculation converge to one immutable snapshot
AssertionError: expected false to be true // Object.is equality
 FAIL  src/test/phase9.integration.test.ts > Phase 9 real PostgreSQL motorcycle health intelligence A–AN > keeps request view context off history and returns 429 with Retry-After without blocking normal GET
AssertionError: expected false to be true // Object.is equality
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: []
- Missing evidence: ["step not recorded."]
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "NOT_RECORDED", "log": "integration-01.log", "log_sha256": "6b353e06d4390c433ecc2780ec4bdfa8eb0ab6006b286082de57a01692793f03", "receipt": "integration-01.json"}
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
  },
  {
    "receipt": "integration-02.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "run",
      "test:integration:phase14"
    ]
  },
  {
    "receipt": "integration-03.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "run",
      "test:phase15"
    ]
  },
  {
    "receipt": "integration-04.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "run",
      "test:phase16"
    ]
  },
  {
    "receipt": "integration-05.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "run",
      "test:phase17"
    ]
  },
  {
    "receipt": "integration-06.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "run",
      "test:phase18"
    ]
  },
  {
    "receipt": "integration-07.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "run",
      "test:knowledge"
    ]
  },
  {
    "receipt": "integration-08.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "run",
      "test:integration:curated-catalog"
    ]
  }
]

## Duplicate symptoms
{}

## Environment and limits
Allowlisted identity only; no private environment dump.
Configured runner/service versions are not independently measured runtime identities.

Repeated fingerprint means repeated symptom, not a shared proven cause. No authority to fix, retry or close a gate.
