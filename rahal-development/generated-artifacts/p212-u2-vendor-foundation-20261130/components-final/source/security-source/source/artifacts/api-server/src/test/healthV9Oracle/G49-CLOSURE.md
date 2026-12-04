# G49 bounded local-operation harness — execution receipt

## Disposition

Bounded G49 verification PASS for the owner-approved three-operation inventory
and the eight fixed pristine-fixture cases below. This is not complete calculation
path qualification, concurrency qualification, production qualification or overall
Health closure. Task-level recovery remains open; no other gate is adjudicated.

The old CLOSURE.md is retained historical evidence, not a fresh disposition of
already-closed Health policies. No historical receipt is an acceptance credential
in the new harness.

## Approved inventory and accepted candidate

- Inventory: `.local/health-runtime-evidence/g49/G49-health-operation-scope-v1.json`
- ID/version: `G49-health-operation-scope-v1`, version `1`.
- SHA-256: `4e0910d71c9e4bb1bcae486ae1e1f24c43285defa5f8c3650bc490287ec08d67`.
- Candidate: `docs/health-v9-final-temporal-implementation/b/`.
- Retained integrity reference:
  `.local/health-runtime-evidence/g11-short-socket-full-campaign/before.json`.
- Reference SHA-256:
  `c4ec04748cf0c4a2ab996ce2b4ee7e8e0d6882a2f1ae18534f393bec3b301204`.
- All 350 candidate entries and the retained fixture/configuration/DB-adapter
  dependencies are checked before execution and again before acceptance.
- Inventory bytes, canonical encoding, version, ID, operation membership and
  approval-document hash are checked. The parsed inventory and plan are copied
  into recursively frozen session state. Read-only filesystem mode is not the
  session's authority mechanism.

## Fixed mappings and provenance

| Approved operation | Fixed cases |
|---|---|
| health.current | current:get, current:categories, current:explanation, current:head, current:head-categories, current:head-explanation |
| health.recalculate | recalculate:post |
| health.history | history:get |

The child executes actual HTTP against the accepted candidate and disposable
PostgreSQL. Candidate owned phases are observed by a call-through observer; it does
not replace SQL or return fabricated candidate results. HEAD observation retains
the original Response and captures its actual status/empty body.

The parent does not accept supplied functions, dispatch, admission, observations,
expected results, comparison verdicts or receipt authority in declarations.
Expected numerical answers come from independently authored empty-evidence input
to the existing reference calculator, never from candidate capture or response.
The reference import graph cannot reach SUT tooling; the child cannot import a
local reference module.

This bounded fixture compares pristine numerical/category outputs, exact result
metadata, applicable response projections, attention-category membership, actual
phase correspondence, subject identity, history cardinality and persisted root/
category counts. It is not an exhaustive warning/factor/projection-field oracle
or a complete numerical input-path inventory. HEAD qualifies transport, execution
and persistence observations, not a nonexistent numerical response body.

Parent-owned clean runner termination precedes successful receipt issuance.
Acceptance authenticates private receipt objects, checks generation and mapping,
revalidates inventory/candidate/oracle identity, verifies retained evidence bytes,
and binds the environment identity. Exported JSON is diagnostic evidence only.
Stage accounting explicitly distinguishes admitted/executed/observed/compared/
terminally-accounted/receipted operations from declared and approved operations.

## Verification groups

| Group | Result | Executed evidence |
|---|---|---|
| A — Inventory integrity | PASS | Exact canonical inventory; rejected wrong hash, version, ID, bytes, missing data/file, candidate reference and candidate bytes |
| B — Correspondence | PASS | Missing/duplicate/undeclared/wrong mappings rejected; six current variants retained under one operation; unadmitted cases denied |
| C — Provenance | PASS | Authority-bearing payload fields/accessors rejected; independent expected import isolation; substituted subject/output/execution-boundary controls rejected |
| D — Receipt authority | PASS | Forged, serialized historical, foreign, stale, modified-case/non-passing and negative-control objects denied; authentic acceptance exercised first |
| E — Accounting | PASS | Missing/duplicate terminal records and all nonpassing classifications denied; real child nonzero exit after all eight observations prevents ordinary receipts |
| F — Applicability | PASS | Actual accepted candidate verified; wrong candidate/oracle/inventory/environment/evidence/session/run/generation binding requests rejected |
| G — Regression | PASS within stated scope | Existing qualification/isolation/safeguard tests unchanged and passing; protected candidate/production files unchanged |

Most negative controls exercise trusted admission, comparison or acceptance
validators directly. They are not advertised as production guard mutations.
The runner-termination control is a real child execution fault: it emits actual
observations, then deliberately fails. The parent requires the specific failure,
successful comparisons and zero ordinary case credentials before returning a
separate NEGATIVE_CONTROL_DETECTION object.

## Exact final commands and counts

Working directory: `artifacts/api-server`.

```sh
pnpm exec tsc -p src/test/healthV9Oracle/tsconfig.json
NODE_ENV=test G49_LOCAL_DATABASE_URL=postgresql://postgres@127.0.0.1:55444/postgres \
  pnpm exec vitest run --no-cache \
  src/test/healthV9Oracle/currentOperationHarness.test.ts \
  src/test/healthV9Oracle/qualification.test.ts \
  src/test/healthV9Oracle/isolation.test.ts \
  src/test/healthV9Oracle/safeguards.test.ts \
  --reporter=default --reporter=json \
  --outputFile=/home/runner/workspace/.local/health-runtime-evidence/g49/bounded-run-3/runner.json
```

The URL above addresses only the newly initialized, loopback-bound private test
cluster, not an application database. The fixture creates/drops its own
`phase1_test_*` database. Private-cluster startup/shutdown logs are retained.

- Final compiler: exit 0.
- Final parent runner: **4 files, 72 tests passed, exit 0**.
- G49 file: 42 tests; unchanged qualification: 8; isolation: 17; safeguards: 5.
- Positive child: 1 test passed, exit 0; eight fixed cases, three operations.
- Deliberate negative child: 1 test failed, exit 1; correctly detected by the
  passing parent test. It is not counted as a passing child qualification.
- No summing earlier runs or child assertions into the 72-test parent count.

Compiler scope excludes the new native driver and its Vite configuration because
their retained native fixture requires its separate alias/pg declaration graph.
The existing oracle modules and new parent/reference/test modules are checked.
The driver/configuration are exercised by the native child, not claimed as
statically typechecked or as a full API/mobile build.

## Retained evidence and failures

All paths below start with `.local/health-runtime-evidence/g49/`.

- `bounded-run-1/`: exit 1, 68 passed/1 failed. Random-port fixture startup did
  not satisfy the retained adapter's fixed port contract; no Health operation
  passed admission. Failure evidence was preserved.
- `bounded-run-2/`: intermediate exit 0, 69 passed. Not the final source revision.
- `typecheck-1.log`: unscoped native fixture import produced pg declaration and
  workspace-alias diagnostics. No protected code was edited to suppress them.
- `bounded-run-3/`: final parent runner, compiler, command, exit and cleanup.
- `runs/665c31f3-9987-4ed3-bbed-ddae525a5e9e/`: deliberate nonzero child control.
- `runs/c0d8f13b-7a09-4f8d-9bad-02839976549d/`: final positive child observations,
  terminal, runner and receipt diagnostics.
- Final oracle identity:
  `7f41e728fa1040e507ee40fe11228a45fb0a7622e4d3acee1ce0d31ed694e6d8`.
- Final evidence identity:
  `8d6e26be52f6c182e59700b8b7ff5ae4bf9305d5104692f7082d1f1164240b1a`.
- Final receipt generation: 2. The test subsequently invalidates it and proves
  stale-generation rejection. It is historical evidence, not a reusable credential.

## Changed files and limits

All code/configuration changes are confined to this oracle directory:

- Added currentOperationHarness.ts, currentOperationHarness.test.ts,
  currentOperationExpected.ts, currentOperationDriver.test.ts,
  currentOperationDriver.config.ts.
- Updated importAudit.ts with narrowly named tooling permissions and reference
  isolation rules; updated tsconfig.json with the disclosed native-driver exclusion.
- Added this report.

Final exact SHA-256 values and protected-file reconciliation are retained in
`.local/health-runtime-evidence/g49/final-integrity.json`.

No production Health, candidate, frozen calculator, canonical identity,
authorization, temporal implementation, schema/migration, or G11 file changed.
No G11 campaign, G22, G23, population, catalog/12K, provider/production
qualification, Main application, commit or deployment was performed. Reusing
an existing fixture/adapter is not rerunning the gate that previously used it.

No explicit numbered-gate ordering dependency is established among G49, G22
and G23. This receipt does not adjudicate either of the latter gates.
