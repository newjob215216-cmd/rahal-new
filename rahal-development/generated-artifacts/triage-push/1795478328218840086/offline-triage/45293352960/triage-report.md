# Test failure triage

## Identity

### source
- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `9eaf34b04853aa0b810fd19f18ab9bd8af6b35d4`
- tree: `4b8c826fb396dcb9f421ffd328515860cb2bcbb8`

### run
- workflow: `RAHAL Component CI`
- run_id: `45293352960`
- attempt: `1`
- job: `component`
- step: `Explicit changed-component selection`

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

Deterministic suggestions are not completed root-cause review.

### component-blocked-0

- Fingerprint: `rahal-triage-v1:eaca7f14d4b9c1cb0088d328f8a8a9d5538ac14a73844bc564eb24c72afa5d12`
- Classification / confidence: Runtime Failure / BLOCKED
- Original machine classification: Runtime Failure
- Job / step: component / Explicit changed-component selection
- Execution status: NOT RUN
- Exact command (credentials redacted): `NOT RUN; no command executed`
- Exit / duration seconds: NOT RUN / NOT RUN
- Observed blocker:

```text
SQLite/native component coverage requires the approved 26.13.0 image, native build inputs and complete current qualification wiring; never substituted by Node 22 tests.
```
- Confirmed facts: ["Original receipt records BLOCKED_NOT_RUN."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: []
- Missing evidence: []
- Relevant source locations: []
- Reproducibility: NOT APPLICABLE; command did not run.
- Original evidence references: {"artifact": "run-45293352960-artifact-14874229341.zip", "log": null, "log_sha256": null, "receipt": "component-blocked-0.json"}
- Smallest next diagnostic: Verify the runtime, environment, build or qualification prerequisite stated by the original blocker before execution: SQLite/native component coverage requires the approved 26.13.0 image, native build inputs and complete current qualification wiring; never substituted by Node 22 tests.
- Owner authorization: Required before any execution, fix or Git operation beyond the current directive.

## Passed commands (not triaged)
[
  {
    "receipt": "component-00.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "exec",
      "vitest",
      "run",
      "--no-cache",
      "src/lib/storage/r2Adapter.test.ts",
      "src/lib/storage/replitScannerWrite.test.ts",
      "src/lib/storage/r2ScannerTransport.test.ts"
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
