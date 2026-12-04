# Test failure triage

## Identity

### source
- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `6de302dafe3882e29c2c60bd48b659d00cd3b58e`
- tree: `c3da1f1a884eb9b406a1b15b226ebc801d5063f6`

### run
- workflow: `RAHAL Fast CI`
- run_id: `45271860050`
- attempt: `1`
- job: `fast`
- step: `Types, existing lint, architecture and mapped pure checks`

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

### fast-00

- Fingerprint: `rahal-triage-v1:5b877cbb0c4ded518fef61d6f47efb80f74a28f9456d866c6da691b32d253cfd`
- Classification / confidence: Production Defect / PROVISIONAL
- Original machine classification: Dependency Failure
- Job / step: fast / Types, existing lint, architecture and mapped pure checks
- Exact command (credentials redacted): `pnpm run typecheck`
- Exit / duration seconds: 2 / 48.432
- Observed failure signature:

```text
artifacts/rahal typecheck: lib/rawEvidence/persistence/inspectionFocused.node.ts(255,9): error TS2769: No overload matches this call.
artifacts/rahal typecheck: lib/rawEvidence/persistence/inspectionFocused.node.ts(265,121): error TS2339: Property 'kill' does not exist on type 'never'.
artifacts/rahal typecheck: lib/rawEvidence/persistence/inspectionFocused.node.ts(266,13): error TS2339: Property 'stdout' does not exist on type 'never'.
artifacts/rahal typecheck: lib/rawEvidence/persistence/inspectionFocused.node.ts(267,13): error TS2339: Property 'stderr' does not exist on type 'never'.
artifacts/rahal typecheck: lib/rawEvidence/persistence/inspectionFocused.node.ts(268,14): error TS2339: Property 'stdio' does not exist on type 'never'.
artifacts/rahal typecheck: lib/rawEvidence/persistence/inspectionFocused.node.ts(273,43): error TS2339: Property 'kill' does not exist on type 'never'.
artifacts/rahal typecheck: lib/rawEvidence/persistence/inspectionFocused.node.ts(274,40): error TS2339: Property 'kill' does not exist on type 'never'.
artifacts/rahal typecheck: lib/rawEvidence/persistence/inspectionFocused.node.ts(275,13): error TS2339: Property 'once' does not exist on type 'never'.
```
- Confirmed facts: ["Original receipt records exit code 2."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["The suggested category is a hypothesis pending source/raw-evidence review."]
- Missing evidence: []
- Relevant source locations: ["lib/rawEvidence/persistence/inspectionFocused.node.ts(255,9)", "lib/rawEvidence/persistence/inspectionFocused.node.ts(265,121)", "lib/rawEvidence/persistence/inspectionFocused.node.ts(266,13)", "lib/rawEvidence/persistence/inspectionFocused.node.ts(267,13)", "lib/rawEvidence/persistence/inspectionFocused.node.ts(268,14)", "lib/rawEvidence/persistence/inspectionFocused.node.ts(273,43)", "lib/rawEvidence/persistence/inspectionFocused.node.ts(274,40)", "lib/rawEvidence/persistence/inspectionFocused.node.ts(275,13)"]
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14865412597; generated-artifacts/github-synchronization/1795469944711310747/run-45271860050-artifact-14865412597.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271860050-original-logs.zip", "log": "fast-00.log", "log_sha256": "fb40d0eabfee2c8c8b93d604b9fd4184a0b472622616a5659eca1f38c7c6bdaf", "receipt": "fast-00.json"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### fast-01

- Fingerprint: `rahal-triage-v1:b6051d08e31a4f6b5ea34491e08941563c56c8e3652494140083823d1123391c`
- Classification / confidence: Dependency Failure / PROVISIONAL
- Original machine classification: Dependency Failure
- Job / step: fast / Types, existing lint, architecture and mapped pure checks
- Exact command (credentials redacted): `pnpm --filter expo-location run lint`
- Exit / duration seconds: 254 / 1.374
- Observed failure signature:

```text
 ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL  Command "eslint" not found
```
- Confirmed facts: ["Original receipt records exit code 254."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["The suggested category is a hypothesis pending source/raw-evidence review."]
- Missing evidence: []
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14865412597; generated-artifacts/github-synchronization/1795469944711310747/run-45271860050-artifact-14865412597.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271860050-original-logs.zip", "log": "fast-01.log", "log_sha256": "1dced55b3f216c444caec3a95b3319a51671f1e2160c4ed26afed57d672af819", "receipt": "fast-01.json"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### fast-02

- Fingerprint: `rahal-triage-v1:2224467997449e76a3260c0592271d05565d7bc0e0f5d897975b6024f2004031`
- Classification / confidence: Production Defect / PROVISIONAL
- Original machine classification: Dependency Failure
- Job / step: fast / Types, existing lint, architecture and mapped pure checks
- Exact command (credentials redacted): `pnpm run verify:architecture`
- Exit / duration seconds: 1 / 2.987
- Observed failure signature:

```text
api-client-react - 🛑 OpenAPI spec validation failed:
zod - 🛑 OpenAPI spec validation failed:
```
- Confirmed facts: ["Original receipt records exit code 1."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: ["The suggested category is a hypothesis pending source/raw-evidence review."]
- Missing evidence: []
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14865412597; generated-artifacts/github-synchronization/1795469944711310747/run-45271860050-artifact-14865412597.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271860050-original-logs.zip", "log": "fast-02.log", "log_sha256": "b58402c7188224c7f49487874de7409536ad117372b1372eedbcd3741364b609", "receipt": "fast-02.json"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

### source-verification

- Fingerprint: `rahal-triage-v1:19b290f8edabde61d1da2f1f3ff8d29790594dc7991faf19bcc73ac2320f31da`
- Classification / confidence: Evidence Failure / PROVISIONAL
- Original machine classification: None
- Job / step: fast / Run ./.github/actions/rahal-evidence
- Exact command (credentials redacted): `python3 -B scripts/rahal_source_manifest.py verify --manifest <evidence>/source-manifest.json`
- Exit / duration seconds: NOT_RECORDED / NOT_RECORDED
- Observed failure signature:

```text
Source manifest verification failed or was unavailable; consult original verification log.
```
- Confirmed facts: ["Original summary records source_manifest_verified=false."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: []
- Missing evidence: ["Exact exit/duration not present in legacy verification summary."]
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14865412597; generated-artifacts/github-synchronization/1795469944711310747/run-45271860050-artifact-14865412597.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271860050-original-logs.zip", "log": "source-manifest-verification.log", "summary": "failure-summary.json"}
- Smallest next diagnostic: Inspect source-manifest-verification.log and generated-output cleanup sequence.
- Owner authorization: Required before execution or fixes.

## Passed commands (not triaged)
[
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
