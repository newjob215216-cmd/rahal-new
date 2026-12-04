> **Synthetic offline fixture, not a hosted run. All run, job, artifact and SHA identities below are invented for testing.**

# RAHAL Post-Push Review

**Overall: FAIL**

- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`
- tree: `bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb`
- run_id: `234`
- attempt: `1`
- workflow: `RAHAL Development CI`
- dependency_sha256: `cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc`
- [GitHub Actions run and jobs](https://github.com/newjob215216-cmd/rahal/actions/runs/234/attempts/1)

Native qualification: **Runtime Failure / BLOCKED / NOT RUN**. U2 OPEN; U3/U4 inactive.


## Fast: FAIL
- GitHub job result: `failure`
- [Worker job 901](https://github.com/newjob215216-cmd/rahal/actions/runs/234/job/901)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/234/artifacts/101)
- source_manifest_sha256: `86e272d6975eb4c23b356ad9e68e3754cfcb46425f6266402fc032546b5168de`
- source_files_sha256: `1063cfd217b93dd4b222ddfa3b14cb99b38ce4963a71b357c28c8133ca571536`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.0&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `fast-00.json` | PASS | 0 | 0.125 | Not a test command |
| `fast-01.json` | PASS | 0 | 0.125 | Not a test command |
| `fast-02.json` | PASS | 0 | 0.125 | Not a test command |
| `fast-03.json` | PASS | 0 | 0.125 | Not a test command |
| `fast-04.json` | PASS | 0 | 0.125 | Not a test command |
| `fast-05.json` | FAIL | 1 | 0.125 | total: 4, passed: 3, failed: 1, skipped: 0, todo: 0 |
| `fast-06.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `fast-07.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `fast-08.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `fast-09.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `fast-10.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `fast-11.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `install-00.json` | PASS | 0 | 0.125 | Not a test command |

- **fast-05**: Unknown / Insufficient Evidence / UNKNOWN; RECORDED; `rahal-triage-v1:92503848f4119c91c3e8822c8dc80314107faec4b9f5dea58e3aaf3d7211c395`
  - Signature: AssertionError: expected stable fixture
  - Original classification: None
  - Raw reference: fast-05.log

## Component: BLOCKED
- GitHub job result: `failure`
- [Worker job 902](https://github.com/newjob215216-cmd/rahal/actions/runs/234/job/902)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/234/artifacts/102)
- source_manifest_sha256: `86e272d6975eb4c23b356ad9e68e3754cfcb46425f6266402fc032546b5168de`
- source_files_sha256: `1063cfd217b93dd4b222ddfa3b14cb99b38ce4963a71b357c28c8133ca571536`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.0&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `component-00.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `install-00.json` | PASS | 0 | 0.125 | Not a test command |

- **component-blocked-0**: Runtime Failure / BLOCKED; NOT RUN; `rahal-triage-v1:d4cd1d4a69161d2a946e0778b41bbf2f0ff50ff9af9345aab4aa6f6e1290e6c3`
  - Signature: Approved U2 runtime absent
  - Original classification: Runtime Failure
  - Raw reference: component-blocked-0.json

## Integration: PASS
- GitHub job result: `success`
- [Worker job 903](https://github.com/newjob215216-cmd/rahal/actions/runs/234/job/903)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/234/artifacts/103)
- source_manifest_sha256: `86e272d6975eb4c23b356ad9e68e3754cfcb46425f6266402fc032546b5168de`
- source_files_sha256: `1063cfd217b93dd4b222ddfa3b14cb99b38ce4963a71b357c28c8133ca571536`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.0&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `install-00.json` | PASS | 0 | 0.125 | Not a test command |
| `integration-00.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `integration-01.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `integration-02.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `integration-03.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `integration-04.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `integration-05.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `integration-06.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `integration-07.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |
| `integration-08.json` | PASS | 0 | 0.125 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |

## Next step
Review the original evidence and missing prerequisites before any new execution. Classifications are provisional; this report grants no repair, rerun or qualification authority.
