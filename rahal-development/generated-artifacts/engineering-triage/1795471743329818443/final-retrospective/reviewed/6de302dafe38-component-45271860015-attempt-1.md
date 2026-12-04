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
- head: `6de302dafe3882e29c2c60bd48b659d00cd3b58e`
- tree: `c3da1f1a884eb9b406a1b15b226ebc801d5063f6`
- index: `138463818b5853c7c35cd0d1495c1ef50f288237616cef7c1ad7ebe23d2fda28`
- status: `Authorized uncommitted tooling-only enhancement; fresh source manifest supplied separately.`

## Findings

Deterministic suggestions are not completed root-cause review.

### component-blocked-0

- Fingerprint: `rahal-triage-v1:eaca7f14d4b9c1cb0088d328f8a8a9d5538ac14a73844bc564eb24c72afa5d12`
- Classification / confidence: Runtime Failure / BLOCKED
- Original machine classification: Runtime Failure
- Job / step: component / Explicit changed-component selection
- Exact command (credentials redacted): `NOT RUN; no command recorded`
- Exit / duration seconds: NOT_RECORDED / NOT_RECORDED
- Observed failure signature:

```text
SQLite/native component coverage requires the approved 26.13.0 image, native build inputs and complete current qualification wiring; never substituted by Node 22 tests.
```
- Confirmed facts: ["Original receipt records BLOCKED_NOT_RUN."]
- Proven technical cause: The original receipt explicitly refused native coverage. No native execution occurred; this is not independent verification of the approved artifact availability.
- Hypotheses: []
- Missing evidence: ["exit_code not recorded; check was not run.", "duration_seconds not recorded; check was not run."]
- Relevant source locations: []
- Reproducibility: UNVERIFIED; no rerun performed
- Original evidence references: {"artifact": "GitHub artifact 14864877089; generated-artifacts/github-synchronization/1795469944711310747/run-45271860015-artifact-14864877089.zip; original GitHub logs generated-artifacts/github-synchronization/1795469944711310747/run-45271860015-original-logs.zip", "log": null, "log_sha256": null, "receipt": "component-blocked-0.json"}
- Smallest next diagnostic: Inspect the bound source and original log; distinguish source, fixture, environment and harness causes.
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

Read-only retrospective. Confirmed statements are limited to cited direct observations/immediate failure mechanisms. Unknown technical causes remain NOT ESTABLISHED. No rerun, code repair or qualification performed.
