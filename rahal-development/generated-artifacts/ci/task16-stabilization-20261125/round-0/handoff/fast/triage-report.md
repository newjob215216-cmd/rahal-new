# Test failure triage

## Identity

### source
- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `e36ae373a86c7c9bacd32a7eb0aba2ad1199db46`
- tree: `737ac34a2e15ed6ac393aa8fda6d1c9cead3c19e`

### run
- workflow: `RAHAL Development CI`
- run_id: `45511066125`
- attempt: `1`
- job: `fast`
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

### fast-00

- Fingerprint: `rahal-triage-v1:c873f83c0c5b1c4bb8d7c08cfab80eedd12865d3ffe2f7ab11a64371cc83ade7`
- Classification / confidence: Production Defect / PROVISIONAL
- Original machine classification: Dependency Failure
- Job / step: fast / NOT_RECORDED
- Execution status: RECORDED
- Exact command (credentials redacted): `pnpm run typecheck`
- Exit / duration seconds: 2 / 80.354
- Observed failure signature:

```text
artifacts/api-server typecheck: src/diagnostics/postgresIdentity.test.ts(10,8): error TS7016: Could not find a declaration file for module '../../scripts/runPostgresIdentity.mjs'. '/home/runner/work/rahal/rahal/artifacts/api-server/scripts/runPostgresIdentity.mjs' implicitly has an 'any' type.
artifacts/api-server typecheck: src/diagnostics/postgresIdentity.test.ts(11,64): error TS7016: Could not find a declaration file for module '../../build.mjs'. '/home/runner/work/rahal/rahal/artifacts/api-server/build.mjs' implicitly has an 'any' type.
artifacts/api-server typecheck: src/diagnostics/postgresIdentityConfiguration.test.ts(5,55): error TS7016: Could not find a declaration file for module '../../scripts/runPostgresIdentity.mjs'. '/home/runner/work/rahal/rahal/artifacts/api-server/scripts/runPostgresIdentity.mjs' implicitly has an 'any' type.
artifacts/api-server typecheck: src/lib/sourceEvidenceManifest.ts(205,64): error TS7030: Not all code paths return a value.
artifacts/api-server typecheck: src/test/b1-permanent-delete.integration.test.ts(4,16): error TS7016: Could not find a declaration file for module 'pg'. '/home/runner/work/rahal/rahal/node_modules/.pnpm/pg@8.22.0/node_modules/pg/esm/index.mjs' implicitly has an 'any' type.
artifacts/api-server typecheck: src/test/health-local-lab/boundary/bootstrap.ts(2,36): error TS7016: Could not find a declaration file for module 'pg'. '/home/runner/work/rahal/rahal/node_modules/.pnpm/pg@8.22.0/node_modules/pg/esm/index.mjs' implicitly has an 'any' type.
artifacts/api-server typecheck: src/test/health-local-lab/boundary/bootstrap.ts(20,19): error TS2571: Object is of type 'unknown'.
artifacts/api-server typecheck: src/test/health-local-lab/boundary/bootstrap.ts(23,16): error TS2571: Object is of type 'unknown'.
```
- Confirmed facts: ["Original receipt records exit code 2."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["The suggested category is a hypothesis pending source/raw-evidence review."]
- Missing evidence: ["step not recorded."]
- Relevant source locations: ["src/diagnostics/postgresIdentity.test.ts(10,8)", "src/diagnostics/postgresIdentity.test.ts(11,64)", "src/diagnostics/postgresIdentityConfiguration.test.ts(5,55)", "src/lib/sourceEvidenceManifest.ts(205,64)", "src/test/b1-permanent-delete.integration.test.ts(4,16)", "src/test/health-local-lab/boundary/bootstrap.ts(2,36)", "src/test/health-local-lab/boundary/bootstrap.ts(20,19)", "src/test/health-local-lab/boundary/bootstrap.ts(23,16)"]
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "NOT_RECORDED", "log": "fast-00.log", "log_sha256": "3d2d96b3a060232a8acd66c598a0740ad8f6352ed87d6e06133887a2034a26fa", "receipt": "fast-00.json"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

## Passed commands (not triaged)
[
  {
    "receipt": "fast-01.json",
    "command": [
      "pnpm",
      "--filter",
      "expo-location",
      "run",
      "lint"
    ]
  },
  {
    "receipt": "fast-02.json",
    "command": [
      "pnpm",
      "run",
      "verify:architecture"
    ]
  },
  {
    "receipt": "fast-03.json",
    "command": [
      "python3",
      "scripts/ci/sync_skills.py",
      "--check"
    ]
  },
  {
    "receipt": "fast-04.json",
    "command": [
      "node",
      "scripts/ci/validate.mjs"
    ]
  },
  {
    "receipt": "fast-05.json",
    "command": [
      "python3",
      "-B",
      "-m",
      "unittest",
      "discover",
      "-s",
      "scripts/tests",
      "-p",
      "test_rahal_source_manifest.py"
    ]
  },
  {
    "receipt": "fast-06.json",
    "command": [
      "python3",
      "-B",
      "-m",
      "unittest",
      "discover",
      "-s",
      "scripts/ci",
      "-p",
      "test_*.py"
    ]
  },
  {
    "receipt": "install-00.json",
    "command": [
      "pnpm",
      "install",
      "--frozen-lockfile",
      "--ignore-scripts"
    ]
  }
]

## Duplicate symptoms
{}

## Environment and limits
Allowlisted identity only; no private environment dump.
Configured runner/service versions are not independently measured runtime identities.

Repeated fingerprint means repeated symptom, not a shared proven cause. No authority to fix, retry or close a gate.
