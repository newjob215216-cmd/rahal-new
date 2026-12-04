# Test failure triage

## Identity

### source
- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`
- tree: `4a9d35b17a47ec077d67924e7cd82dd7e3a40e39`

### run
- workflow: `RAHAL Development CI`
- run_id: `45697699126`
- attempt: `1`
- job: `component`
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

- Fingerprint: `rahal-triage-v1:802820c873b5486a80fa3017fc10285c14cc0d4de6714d348adb672068a0baa7`
- Classification / confidence: Runtime Failure / BLOCKED
- Original machine classification: Runtime Failure
- Job / step: component / NOT_RECORDED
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
- Missing evidence: ["step not recorded."]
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
