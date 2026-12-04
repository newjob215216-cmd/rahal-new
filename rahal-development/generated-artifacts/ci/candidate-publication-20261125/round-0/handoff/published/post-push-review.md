# RAHAL Post-Push Review

**Overall: BLOCKED**

- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`
- tree: `4a9d35b17a47ec077d67924e7cd82dd7e3a40e39`
- run_id: `45697699126`
- attempt: `1`
- workflow: `RAHAL Development CI`
- dependency_sha256: `c84bc59c5f26021ebdcecce9519ffb3dea75447baa45c6d54970596d12fc2c32`
- [GitHub Actions run and jobs](https://github.com/newjob215216-cmd/rahal/actions/runs/45697699126/attempts/1)

Native qualification: **Runtime Failure / BLOCKED / NOT RUN**. U2 OPEN; U3/U4 inactive.


## Fast: PASS
- GitHub job result: `success`
- [Worker job 139499313223](https://github.com/newjob215216-cmd/rahal/actions/runs/45697699126/job/139499313223)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/45697699126/artifacts/15060383587)
- source_manifest_sha256: `0ee2b0dbc7a937c5446a1f4fac13ff9d065cec2dc9d997d69ffb16329dbebdb1`
- source_files_sha256: `662ec0a66c86c10dd67855c92092cd30370cdb16c20818ba5f928edf7bec4fc3`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `fast-00.json` | PASS | 0 | 81.877 | Not a test command |
| `fast-01.json` | PASS | 0 | 16.053 | Not a test command |
| `fast-02.json` | PASS | 0 | 2.334 | Not a test command |
| `fast-03.json` | PASS | 0 | 3.136 | Not a test command |
| `fast-04.json` | PASS | 0 | 0.032 | Not a test command |
| `fast-05.json` | PASS | 0 | 0.115 | Not a test command |
| `fast-06.json` | PASS | 0 | 0.315 | total: 16, passed: 16, failed: 0, skipped: 0, todo: 0 |
| `fast-07.json` | PASS | 0 | 0.315 | total: 66, passed: 66, failed: 0, skipped: 0, todo: 0 |
| `fast-08.json` | PASS | 0 | 1.27 | total: 38, passed: 38, failed: 0, skipped: 0, todo: 0 |
| `fast-09.json` | PASS | 0 | 0.365 | total: 23, passed: 23, failed: 0, skipped: 0, todo: 0, cancelled: 0 |
| `fast-10.json` | PASS | 0 | 0.366 | total: 5, passed: 5, failed: 0, skipped: 0, todo: 0, cancelled: 0 |
| `fast-11.json` | PASS | 0 | 1.026 | total: 61, passed: 61, failed: 0, skipped: 0, todo: 0, cancelled: 0 |
| `fast-12.json` | PASS | 0 | 0.519 | total: 19, passed: 19, failed: 0, skipped: 0, todo: 0, cancelled: 0 |
| `install-00.json` | PASS | 0 | 14.024 | Not a test command |

## Component: BLOCKED
- GitHub job result: `failure`
- [Worker job 139499313684](https://github.com/newjob215216-cmd/rahal/actions/runs/45697699126/job/139499313684)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/45697699126/artifacts/15062385245)
- source_manifest_sha256: `8a4cd07d2c369947b71b661047a335500cf2b2ac5cb1fcbf7b594581dfff29e2`
- source_files_sha256: `662ec0a66c86c10dd67855c92092cd30370cdb16c20818ba5f928edf7bec4fc3`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `component-00.json` | PASS | 0 | 2.939 | total: 54, passed: 54, failed: 0, skipped: 0, todo: 0 |
| `install-00.json` | PASS | 0 | 13.868 | Not a test command |

- **component-blocked-0**: Runtime Failure / BLOCKED; NOT RUN; `rahal-triage-v1:802820c873b5486a80fa3017fc10285c14cc0d4de6714d348adb672068a0baa7`
  - Signature: SQLite/native component coverage requires the approved 26.13.0 image, native build inputs and complete current qualification wiring; never substituted by Node 22 tests.
  - Original classification: Runtime Failure
  - Raw reference: component-blocked-0.json

## Integration: PASS
- GitHub job result: `success`
- [Worker job 139499313558](https://github.com/newjob215216-cmd/rahal/actions/runs/45697699126/job/139499313558)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/45697699126/artifacts/15060249002)
- source_manifest_sha256: `e66bb6a088286e8965dfac929451f7dbc411f956634729dd038b914a8487f7a7`
- source_files_sha256: `662ec0a66c86c10dd67855c92092cd30370cdb16c20818ba5f928edf7bec4fc3`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `install-00.json` | PASS | 0 | 12.912 | Not a test command |
| `integration-00.json` | PASS | 0 | 6.776 | total: 50, passed: 50, failed: 0, skipped: 0, todo: 0 |
| `integration-01.json` | PASS | 0 | 89.009 | total: 167, passed: 167, failed: 0, skipped: 0, todo: 0 |
| `integration-02.json` | PASS | 0 | 8.872 | total: 13, passed: 13, failed: 0, skipped: 0, todo: 0 |
| `integration-03.json` | PASS | 0 | 11.185 | total: 27, passed: 27, failed: 0, skipped: 0, todo: 0 |
| `integration-04.json` | PASS | 0 | 8.18 | total: 19, passed: 19, failed: 0, skipped: 0, todo: 0 |
| `integration-05.json` | PASS | 0 | 10.333 | total: 43, passed: 43, failed: 0, skipped: 0, todo: 0 |
| `integration-06.json` | PASS | 0 | 7.519 | total: 7, passed: 7, failed: 0, skipped: 0, todo: 0 |
| `integration-07.json` | PASS | 0 | 8.693 | total: 31, passed: 31, failed: 0, skipped: 0, todo: 0 |
| `integration-08.json` | PASS | 0 | 7.712 | total: 4, passed: 4, failed: 0, skipped: 0, todo: 0 |

## Next step
Review the original evidence and missing prerequisites before any new execution. Classifications are provisional; this report grants no repair, rerun or qualification authority.
