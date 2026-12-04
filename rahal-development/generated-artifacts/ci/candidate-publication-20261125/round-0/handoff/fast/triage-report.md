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

## Passed commands (not triaged)
[
  {
    "receipt": "fast-00.json",
    "command": [
      "pnpm",
      "run",
      "typecheck"
    ]
  },
  {
    "receipt": "fast-01.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "run",
      "typecheck:historical-health"
    ]
  },
  {
    "receipt": "fast-02.json",
    "command": [
      "pnpm",
      "--filter",
      "expo-location",
      "run",
      "lint"
    ]
  },
  {
    "receipt": "fast-03.json",
    "command": [
      "pnpm",
      "run",
      "verify:architecture"
    ]
  },
  {
    "receipt": "fast-04.json",
    "command": [
      "python3",
      "scripts/ci/sync_skills.py",
      "--check"
    ]
  },
  {
    "receipt": "fast-05.json",
    "command": [
      "node",
      "scripts/ci/validate.mjs"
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
      "scripts/tests",
      "-p",
      "test_rahal_source_manifest.py"
    ]
  },
  {
    "receipt": "fast-07.json",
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
    "receipt": "fast-08.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/api-server",
      "run",
      "test:phase13"
    ]
  },
  {
    "receipt": "fast-09.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/rahal",
      "run",
      "test:gps"
    ]
  },
  {
    "receipt": "fast-10.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/rahal",
      "run",
      "test:history"
    ]
  },
  {
    "receipt": "fast-11.json",
    "command": [
      "pnpm",
      "--filter",
      "@workspace/rahal",
      "run",
      "test:health"
    ]
  },
  {
    "receipt": "fast-12.json",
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
