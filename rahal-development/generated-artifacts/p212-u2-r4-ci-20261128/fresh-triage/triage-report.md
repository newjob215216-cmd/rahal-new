# Test failure triage

## Identity

### source
- repository: `NOT_RECORDED`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`
- tree: `4a9d35b17a47ec077d67924e7cd82dd7e3a40e39`

### run
- workflow: `NOT_RECORDED`
- run_id: `NOT_RECORDED`
- attempt: `NOT_RECORDED`
- job: `NOT_RECORDED`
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

### component-blocked-0

- Fingerprint: `rahal-triage-v1:f68efa6272ee9a385b6ea90c5cc5ef0c8be90a814d1498e864e9154f75149c43`
- Classification / confidence: Runtime Failure / BLOCKED
- Original machine classification: Runtime Failure
- Job / step: NOT_RECORDED / NOT_RECORDED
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
- Missing evidence: ["workflow not recorded.", "run_id not recorded.", "attempt not recorded.", "job not recorded.", "step not recorded.", "repository not recorded."]
- Relevant source locations: []
- Reproducibility: NOT APPLICABLE; command did not run.
- Original evidence references: {"artifact": "NOT_RECORDED", "log": null, "log_sha256": null, "receipt": "component-blocked-0.json"}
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
