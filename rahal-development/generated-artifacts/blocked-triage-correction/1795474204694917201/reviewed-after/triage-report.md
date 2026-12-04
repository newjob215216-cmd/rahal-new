# Test failure triage

## Identity

### source
- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `6de302dafe3882e29c2c60bd48b659d00cd3b58e`
- tree: `c3da1f1a884eb9b406a1b15b226ebc801d5063f6`

### run
- workflow: `RAHAL Component CI`
- run_id: `45271860015`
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
- head: `29fd80830dfa3cf6e50fc52b78a98f066a3c546e`
- tree: `b128e6f27d138bbd9022e1b9434837daa59af86b`
- index: `8643471f01fd2bee601a7ce9fc81e78775acf6a28a7b72620d4100f73aff1f64`
- status: `Authorized blocked-receipt tooling correction; see fresh source manifest and preservation evidence.`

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
- Confirmed facts: ["Original receipt records BLOCKED_NOT_RUN.", "Absent execution fields and command log are expected for this BLOCKED_NOT_RUN receipt."]
- Proven technical cause: NOT_ESTABLISHED
- Hypotheses: []
- Missing evidence: []
- Relevant source locations: []
- Reproducibility: NOT APPLICABLE; command did not run.
- Original evidence references: {"artifact": "GitHub artifact 14864877089; generated-artifacts/github-synchronization/1795469944711310747/run-45271860015-artifact-14864877089.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271860015-original-logs.zip", "log": null, "log_sha256": null, "receipt": "component-blocked-0.json"}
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

Read-only reconciliation with the preserved original Component receipt and historical review. No native command executed; no qualification or prerequisite availability inferred.
