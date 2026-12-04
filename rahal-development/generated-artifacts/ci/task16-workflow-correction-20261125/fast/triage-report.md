# Test failure triage

## Identity

### source
- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `b4ede99290c0a30f80857e175eedcc9a9f6fa871`
- tree: `498dbc69ffe3dabbd5c35e97d818936bc1b5ac42`

### run
- workflow: `RAHAL Development CI`
- run_id: `45628924359`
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

- Fingerprint: `rahal-triage-v1:991fdfd0c755ad2439a8ea3c00ac4f1bf0a61f556ff2c485e76c950774552856`
- Classification / confidence: Dependency Failure / PROVISIONAL
- Original machine classification: Dependency Failure
- Job / step: fast / NOT_RECORDED
- Execution status: RECORDED
- Exact command (credentials redacted): `pnpm run typecheck`
- Exit / duration seconds: 2 / 53.075
- Observed failure signature:

```text
artifacts/api-server typecheck: src/test/health-local-lab/boundary/r2-population.test.ts(16,41): error TS2339: Property 'code' does not exist on type 'Error'.
artifacts/api-server typecheck: src/test/health-local-lab/contracts.test.ts(181,36): error TS2307: Cannot find module '../../routes/healthIntelligence?owner-local-independent' or its corresponding type declarations.
artifacts/api-server typecheck: src/test/health-local-lab/contracts.test.ts(228,23): error TS2339: Property 'processID' does not exist on type 'PoolClient'.
artifacts/api-server typecheck: src/test/health-local-lab/durable-one-shot/offline-noninterference.test.ts(3,38): error TS6059: File '/home/runner/work/rahal/rahal/artifacts/rahal/lib/rideOutbox.ts' is not under 'rootDir' '/home/runner/work/rahal/rahal/artifacts/api-server/src'. 'rootDir' is expected to contain all source files.
artifacts/api-server typecheck: src/test/health-local-lab/fixture.ts(23,30): error TS2339: Property 'processID' does not exist on type 'PoolClient'.
artifacts/api-server typecheck: src/test/health-local-lab/r1-installed/checker.ts(1,53): error TS5097: An import path can only end with a '.ts' extension when 'allowImportingTsExtensions' is enabled.
artifacts/api-server typecheck: src/test/healthCacheHydration.test.ts(3,59): error TS6059: File '/home/runner/work/rahal/rahal/artifacts/rahal/lib/healthPhase9.ts' is not under 'rootDir' '/home/runner/work/rahal/rahal/artifacts/api-server/src'. 'rootDir' is expected to contain all source files.
artifacts/api-server typecheck: src/test/healthProtectedOutput.test.ts(555,45): error TS2339: Property 'ownership_started_at' does not exist on type '{ ownership_epoch: string; }'.
```
- Confirmed facts: ["Original receipt records exit code 2."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["The suggested category is a hypothesis pending source/raw-evidence review."]
- Missing evidence: ["step not recorded."]
- Relevant source locations: ["src/test/health-local-lab/boundary/r2-population.test.ts(16,41)", "src/test/health-local-lab/contracts.test.ts(181,36)", "src/test/health-local-lab/contracts.test.ts(228,23)", "src/test/health-local-lab/durable-one-shot/offline-noninterference.test.ts(3,38)", "src/test/health-local-lab/fixture.ts(23,30)", "src/test/health-local-lab/r1-installed/checker.ts(1,53)", "src/test/healthCacheHydration.test.ts(3,59)", "src/test/healthProtectedOutput.test.ts(555,45)"]
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "NOT_RECORDED", "log": "fast-00.log", "log_sha256": "4069d90edeabbcc9f31cba8686ce0fb81e3fc6e8f9ead57e5044a74290c0d764", "receipt": "fast-00.json"}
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
    "receipt": "fast-07.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "run",
      "test:phase13"
    ]
  },
  {
    "receipt": "fast-08.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/rahal",
      "run",
      "test:gps"
    ]
  },
  {
    "receipt": "fast-09.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/rahal",
      "run",
      "test:history"
    ]
  },
  {
    "receipt": "fast-10.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/rahal",
      "run",
      "test:health"
    ]
  },
  {
    "receipt": "fast-11.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/rahal",
      "run",
      "test:passport"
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
