# RAHAL Post-Push Review

**Overall: BLOCKED**

- repository: `newjob215216-cmd/rahal`
- branch: `chore/dev-workspace-auth-hardening`
- commit: `965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5`
- tree: `efeff615638cac32668da2efbbe711ac50005cb7`
- run_id: `46184308694`
- attempt: `1`
- workflow: `RAHAL Development CI`
- dependency_sha256: `c84bc59c5f26021ebdcecce9519ffb3dea75447baa45c6d54970596d12fc2c32`
- [GitHub Actions run and jobs](https://github.com/newjob215216-cmd/rahal/actions/runs/46184308694/attempts/1)

Native qualification: **Runtime Failure / BLOCKED / NOT RUN**. U2 OPEN; U3/U4 inactive.


## Fast: PASS
- GitHub job result: `success`
- [Worker job 141100651494](https://github.com/newjob215216-cmd/rahal/actions/runs/46184308694/job/141100651494)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/46184308694/artifacts/15279046699)
- source_manifest_sha256: `2def00c36eacf3db402db5fbf04a14c85331c21468c08c9cb9943cbf31f24e61`
- source_files_sha256: `4c311b6e21473d99e3584fa871119e8f0ca66fa049e15956d0940014979b3a08`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `fast-00.json` | PASS | 0 | 106.845 | Not a test command |
| `fast-01.json` | PASS | 0 | 23.975 | Not a test command |
| `fast-02.json` | PASS | 0 | 3.348 | Not a test command |
| `fast-03.json` | PASS | 0 | 4.393 | Not a test command |
| `fast-04.json` | PASS | 0 | 0.064 | Not a test command |
| `fast-05.json` | PASS | 0 | 0.117 | Not a test command |
| `fast-06.json` | PASS | 0 | 0.215 | total: 16, passed: 16, failed: 0, skipped: 0, todo: 0 |
| `fast-07.json` | PASS | 0 | 0.415 | total: 66, passed: 66, failed: 0, skipped: 0, todo: 0 |
| `install-00.json` | PASS | 0 | 16.175 | Not a test command |

## Component: BLOCKED
- GitHub job result: `failure`
- [Worker job 141100651789](https://github.com/newjob215216-cmd/rahal/actions/runs/46184308694/job/141100651789)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/46184308694/artifacts/15279275956)
- source_manifest_sha256: `42d62598f79211cd01f53f8bb8fc4ab07a8f59b1bea563e0fb9c2ad0c1fbf943`
- source_files_sha256: `4c311b6e21473d99e3584fa871119e8f0ca66fa049e15956d0940014979b3a08`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `install-00.json` | PASS | 0 | 17.036 | Not a test command |

- **component-blocked-0**: Runtime Failure / BLOCKED; NOT RUN; `rahal-triage-v1:802820c873b5486a80fa3017fc10285c14cc0d4de6714d348adb672068a0baa7`
  - Signature: SQLite/native component coverage requires the approved 26.13.0 image, native build inputs and complete current qualification wiring; never substituted by Node 22 tests.
  - Original classification: Runtime Failure
  - Raw reference: component-blocked-0.json

## Integration: NOT APPLICABLE
- GitHub job result: `success`
- [Worker job 141100651722](https://github.com/newjob215216-cmd/rahal/actions/runs/46184308694/job/141100651722)
- [Original raw evidence](https://github.com/newjob215216-cmd/rahal/actions/runs/46184308694/artifacts/15279291644)
- source_manifest_sha256: `ac74b198bfbc1e92d8f63b44cc7caf99904e1913c3c45ca2c7d1c5e384ee6e3d`
- source_files_sha256: `4c311b6e21473d99e3584fa871119e8f0ca66fa049e15956d0940014979b3a08`
- toolchain: `{&#x27;node&#x27;: &#x27;v22.23.5&#x27;, &#x27;pnpm&#x27;: &#x27;10.26.1&#x27;, &#x27;python&#x27;: &#x27;3.12.3&#x27;, &#x27;platform&#x27;: &#x27;linux&#x27;, &#x27;role&#x27;: &#x27;ORDINARY_CI_TOOLING_NOT_QUALIFICATION&#x27;}`

| Receipt | Status | Exit | Seconds | Test counts |
|---|---|---:|---:|---|
| `install-00.json` | PASS | 0 | 7.655 | Not a test command |

## Next step
Review the original evidence and missing prerequisites before any new execution. Classifications are provisional; this report grants no repair, rerun or qualification authority.
