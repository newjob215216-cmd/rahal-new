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
    "receipt": "integration-01.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "run",
      "test:integration"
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
