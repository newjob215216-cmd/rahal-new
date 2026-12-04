# RAW L4 execution report — no adjudication

## 1. Execution result

Exactly one L4 scenario executed. Process exit code: **1**. Vitest result: **L4 failed; 0 passed; 14 skipped** (15 registered tests, one executed). No rerun or repair.

Failure message: **EXACT_MISMATCH: epoch.start: Original immutable fields differ**.

Throw boundary: replayPresentationComparison.ts:18, invoked from replayPresentation.integration.test.ts:170. The emitted raw proof contains one EXACT_MISMATCH, six AMBIGUOUS motorcycle_ownerships entries (Expected one candidate, found 0), and thirteen unmatched records/observations. These are raw runner/oracle outputs, not a product or correspondence adjudication.

## 2. Exact failed field

| Field | Control reference | Query compared value | Raw equality |
|---|---|---|---|
| epoch.start | 2026-10-04T04:44:32.490Z | 2026-10-04T04:44:34.217Z | false |

## 3. Generated IDs observed

| Recorded field | Control | Query |
|---|---|---|
| Secondary public motorcycle ID | RAHAL-MC-D9FA903156E75512313A066F14A1DD4A | RAHAL-MC-311D88FB01D583DD9313B31373B65CC6 |
| Secondary ownership UUID | e2b66a00-a9f3-4249-9efb-bfe6f96e6788 | 9fd486e1-6ef0-4011-a8f5-3929b4d744f9 |
| Primary Health snapshot UUID | 4d6d2d7b-681c-43a6-91b7-56d54380a0dc | 1f6543eb-affa-4dce-9b5d-ab3072e63267 |

Primary public identity is the same captured string in both legs: RAHAL-MC-916672AF3520DE72835E9C349253F380. Primary ownership UUID: f2132138-6bc8-4cf4-a95e-547be0390a6e.

All ten physical category UUID pairs differ; values copied from the emitted raw proof and native rows, without rewriting IDs:

| Category | Control UUID | Query UUID |
|---|---|---|
| brakes | 8ca04107-429e-4239-8bf7-86d31046f869 | a62959fa-c6a0-4cd2-8d79-21b5d315a389 |
| chain_final_drive | 78f19a4b-961c-4ecb-97a0-846a5fedd28c | ea3c2a8f-3106-42b9-acee-35c7d184a230 |
| electrical_battery | d37caf7b-5dda-4ee6-9071-3ed0368d3a2a | 60946930-a387-4d08-9955-116e04634364 |
| engine_drivetrain | 7a4930e0-1502-4cce-be0a-5889185c3c16 | ceeb3b62-9042-4403-bda7-726e9b27c7f5 |
| evidence_coverage | c01e8e2d-eeb6-46af-9bb4-1a048348de22 | d019ebcf-522a-4607-8d68-34fe117c4237 |
| fluids | 9c8d56c1-8800-4f7c-9370-37b49d120dae | 0ca565b5-c1f1-41cc-8d9a-b2060a9c405a |
| maintenance | 68248193-9702-4140-ac4d-cb7345dd68a5 | 7dad79e4-af6b-4636-bd23-fa142f6e698c |
| service_history | 089ef2c3-13ce-47c1-a614-1798fa0da8b5 | bbf7f105-2fc4-425d-8504-db2823cec4ce |
| suspension | 8a99bed0-4d26-4a9d-926b-350d0490250d | e1b99003-8185-4392-9a9b-5be0b0da6fd2 |
| tires | af52533f-b22c-4be3-a723-dc71bc0550aa | d9d0d601-a10e-408d-88cd-e3a2f5ad1bc5 |

## 4. Requests, responses and state observations

Presentation query: locale=ar, formattingLocale=tr, timezone=Europe/Istanbul, displayUnit=mi, displayCurrency=TRY. Both initial schedule applications use that query; each secondary replay is tested undecorated then decorated. The fresh locked mutation is undecorated in control and decorated in query. Registrations and Health/history GETs are undecorated.

Secondary registrations both returned 201. Their captured response/row public IDs differ as listed above. Secondary created_at equals its own started_at in each leg and differs between legs by the exact values in section 2. Native creation/update metadata and schedule entity.createdAt values also differ. These are listed as raw values in RAW-RESULT.json; no significance is assigned to them here.

The raw field-difference listing contains 43 entries across initial/locked/final stages, including repeated observations. Paths include motorcycle public ID/created_at/updated_at, ownership id/started_at/created_at/updated_at, maintenance schedule created_at, receipt response.entity.createdAt/created_at, and sync payload createdAt/updatedAt/rahalMotorcycleId plus row created_at. Snapshot/category physical differences are retained separately. The listing uses literal supplied row keys or existing emitted proof pairs only; it is not a new correspondence rule.

Captured primary/locked/final Health and history response objects have no cross-leg decoded-value differences. No claim of raw HTTP byte equivalence or identity admission is made.

## 5. Health/history outputs

| Stage | Health | History | Snapshot rows | Category rows |
|---|---|---|---|---|
| Original bike baseline, each leg | 200 | 200 | 1 | 10 |
| Secondary after expiry and through replay/rejection, each leg | 423 | 423 | 0 | 0 |
| Original bike final, each leg | 200 | 200 | 1 | 10 |

Exact locked response for both endpoints: error="This motorcycle is locked by current garage entitlements", code="GARAGE_MOTORCYCLE_LOCKED".

Original-bike result: overallScore=null, overallStatus=INSUFFICIENT_EVIDENCE, confidence=0, evidenceCoverage=0, version=9.0.0. Exact stored calculated_at: 2026-10-04T04:45:32.205Z. Exact fingerprint in both legs: 80185402b099ec6cf1f7b8dcdc1e8bc53d80b48407f6f7d88d784c9cf01197b1. History contains one original-bike snapshot in baseline/final.

## 6. Persisted-record counts

Counts below are captured view counts, not whole-database totals. Motorcycle-specific tables follow the selected motorcycle; sync tables are owner-wide. Both legs have the same counts.

| Capture table | Locked secondary | Final original bike |
|---|---|---|
| motorcycles | 1 | 1 |
| motorcycle_ownerships | 1 | 1 |
| maintenance_schedules | 1 | 1 |
| maintenance_records | 0 | 0 |
| rides | 0 | 0 |
| motorcycle_documents | 0 | 0 |
| private_upload_claims | 0 | 0 |
| motorcycle_history_events | 0 | 0 |
| health_snapshots | 0 | 1 |
| categories | 0 | 10 |
| sync_operations | 2 | 2 |
| sync_changes | 4 | 4 |
| sync_entities | 4 | 4 |
| sync_owner_state | 2 | 2 |
| audit | 0 | 0 |

Billing subscription, mileage-event and component/profile tables are not in these manifest captures. No counts for them are invented.

## 7. Receipts, replay and rejection

Each leg recorded two schedule operations: rp-L4-bike-schedule-upsert-0 and rp-L4-bike-subscription-schedule-upsert-0.

Secondary schedule initial application and both replays each returned 200, revision 1. Three captured receipt observations per leg have exactly equal persisted receipt objects and decoded response values. Secondary command hash, unchanged across these observations and legs: 2b44f9eb2d0e5f3fb83a5cf73ebe6a9acf96ba503f2f0aa082031c627d5ae200.

Both after-replay-absent and after-replay-Q manifests equal their before-replay manifest within each leg. Fresh operation rp-L4-bike-subscription-pending returns 423/GARAGE_MOTORCYCLE_LOCKED; after-rejection equals before-rejection within each leg. No receipt-count or cursor/state change is recorded by these comparisons.

## 8. Isolation and exact paths

Disposable checkout: /tmp/rahal-l4-execution.ptCTa6/checkout

Private PostgreSQL data: /tmp/rahal-l4-execution.ptCTa6/pgdata

Fresh harness/runner output: /tmp/rahal-l4-execution.ptCTa6/fresh-evidence

Existing-source dependencies were copied, not reinstalled. DB workspace resolution was verified inside the disposable checkout. Existing migrations were applied only to its private fixture database. The private PostgreSQL cluster is stopped.

Persistent workspace evidence directory: artifacts/api-server/test-results/replay-presentation/l4-execution-only

Key files: raw/L4.json; raw/runner.json; raw/summary.json; raw/environment.json; raw/run-status.json; runner.log; runner.exit; COMMAND.txt; RAW-ORACLE-PROOF.json; RAW-RESULT.json; INTEGRITY.json; before-hashes.json; isolation.json; original-git-status-after.txt; disposable-git-status.txt; disposable-source-diff.txt; private-postgres logs.

## 9. Preservation and workspace status

All 1857 pre-existing tracked files match their before hashes. All 38 checked L3 evidence paths are unchanged. Original global summary hash is unchanged: 92935fb2cb6911e7d8c64e2029f97eda6ecf92beb3966a3169d59f73ca4f8a7a. Original global result remains **11 PASS / 4 FAIL**. The new isolated summary contains L4 only and does not replace it.

Original workspace status at capture: only the new l4-execution-only output directory is untracked. No tracked source/test/schema/migration/configuration changes. Disposable checkout source diff excluding test-results is empty; its raw git status includes evidence-path relocation to a fresh output directory and generated outputs. Those changes are confined to the disposable checkout. Copied old evidence was moved aside there; original preserved evidence was never an execution target.

No R2/L2/L3 execution or reopening, no Health V2 work, no oracle repair, normalization, rerun, Main Version or GitHub operation. **Stopped after raw result extraction; no failure adjudication.**
