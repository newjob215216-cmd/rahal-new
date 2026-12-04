# Measurement & adjudication boundary

Response-only foundation; not physical verification, an approval workflow, a
Health V2 implementation, or closure of D07/D08/D09. Health V9, current-mileage
writers, stored values, source labels, provenance, uncertainty, epochs, receipts,
operation IDs, retention and deletion remain unchanged. No database schema or
migration is added.

## Exact semantics

`measurementAdjudication.states` contains eight **coexisting boolean semantics**,
not ordered levels. False means this projection has not established that
description from the supported record shape, not proof that the physical event
never happened.

| State | Exact emitted meaning |
| --- | --- |
| `reported` | The existing record conveys reported content/facts. True for supported subjects except a standalone document. It does not reclassify stored provenance as OWNER_REPORTED or attribute content to today's owner. |
| `observed` | A mileage event explicitly labeled DOCUMENTED is a claimed observation. A ride with a present `distanceKm` is a recorded distance observation. Neither authenticates the instrument, GPS, rider, or physical mechanical condition. Other service/component/history facts remain reports, not invented inspections. |
| `documented` | An existing DOCUMENTED source or DOCUMENT_PROVIDED provenance claims documentary support; alternatively the subject is an existing document/receipt proposal, or an authorized maintenance response includes a nonempty receiptUrl. A generic evidence ID alone says nothing about its type and does not qualify. This flag does not certify authenticity, availability, contents, or independent verification. |
| `measured` | **Always false for the currently supported records.** No inspected record/workflow independently establishes physical measurement. No eligibility test, calibration threshold, method, precision, measurement time, or instrument is invented. Numeric mileage/distance, component anchors, OCR, AI and strong legacy/commercial labels cannot establish it. |
| `conflicted` | A stored mileage correction proposal contains finite, present, numerically different previousMileage and correctedMileage. This is an explicit proposed-value disagreement, not two authenticated measurements or a scientific anomaly classification. Missing/null/empty/equal values do not create a conflict. |
| `correction_proposed` | The subject is an existing mileage correction proposal. It never becomes an accepted odometer correction. |
| `adjudication_pending` | That mileage proposal has its existing PENDING status. It expresses unresolved proposed correction, not a new adjudication queue or authorized approver. OCR confirmation and accepted manual-history amendments are different existing workflows, not mileage adjudication. |
| `adjudication_not_established` | Always true: this foundation has no authorized physical measurement/adjudication decision. It deliberately coexists with PENDING. |

`measurementAuthority` and `resolution` are always `not_established`.
`conflictBasis` is `proposal_value_disagreement` only for the above pair,
otherwise `not_established`. `verifier` and `adjudicatedAt` are null; recordedAt,
createdAt and confirmation time are never fabricated as verification timestamps.

The projection copies **no values, free source text, uncertainty objects, actors,
owners, epochs or evidence identifiers**. Those original fields remain exactly
as the existing authorized response exposes them. Opaque source/notes are never
parsed as instructions or promoted to authority. Missing ownership epochs stay
absent; no current-owner substitution, historical lookup or recovery of redacted
attribution occurs.

## Inspected paths and boundaries (12 topics)

1. **Mileage events:** owner/legacy labels and one-decimal readings are claims;
   reports do not write current_mileage.
2. **Mileage proposals:** actual previous/corrected pairs and schema-constrained
   PENDING status; no approve/reject/commit mechanism exists.
3. **Evidence references:** existing same-owner/bike authorization; a reference
   alone does not authenticate a document. No new reference is exposed.
4. **Maintenance observations:** completion mileage and work remain service
   anchors; VERIFIED_OCR and legacy verification enums are unchanged, unendorsed.
5. **Component observations:** installation/removal anchors and lifecycle facts
   remain nullable reports; bounds against application mileage are not empirical
   measurement thresholds. No replacement-derived odometer change.
6. **Ride distance:** observation of stored session/trip distance, not odometer
   truth. Existing garage/legacy/stateful finalization increments are unchanged.
7. **History corrections:** existing owner-authorized NOTE/DAMAGE/INCIDENT
   amendment, revision, supersession and tombstone logic is retained. It is not
   a pending mileage proposal or physical adjudication.
8. **Ownership epochs:** mileage events/proposals have no epoch column; no epoch
   is inferred. Component/detail redaction remains before projection.
9. **Conflicts:** real differing proposal pairs remain unresolved. Multiple
   competing PENDING proposals coexist. Readings at different times are not
   automatically contradictory, and are not compared to pick a winner.
   Existing MILEAGE_CONFLICT, stale revision, immutable-maintenance and request
   hash 409s retain their meanings, not new measurement decisions.
10. **Deletion/redaction:** no retained copy, lookup, evidence-ID reconstruction
    or actor attribution. A retained documentary *claim* can survive loss of
    its evidence; it is not a claim that deleted evidence still exists.
11. **Sync/replay/mobile:** project HTTP responses, not stored receipts or sync
    changes. Delete/tombstone payloads remain legacy. Production mobile migration
    and durable outbox already construct allowlisted business commands, so they
    omit response fields without weakening server rejection.
12. **Health V9:** unchanged calculator, motorcycle current column,
    maintenance/history inputs, version/fingerprint, ownership-epoch and saved
    snapshots. The new projection and mileage proposals are not calculation
    inputs. Existing history correction effects in V9 remain exactly as before.

## Authorized responses and contracts

Projection is composed with existing configuration/odometer/evidence response
helpers: garage motorcycle/component reads and mutations, component replacement
and detail, mileage events/proposals, mileage-bearing generic resources,
documents, maintenance completion/history, OCR proposals/commit, ride-state
responses, and non-delete sync mutation/pull payloads. History list/detail/manual
mutation responses add it **after** the existing DTO or receipt is produced.
No public Passport/sale/AI output is newly attested.

OpenAPI declares the optional additive object on each relevant existing model,
including the separate component detail DTO and nested ride/maintenance/OCR
records. Generic garage create/replay/update and sync mutation now describe their
existing response envelopes; sync payloads retain arbitrary legacy properties
while explicitly typing the new metadata. Generated client and Zod validators
preserve parsed values, not merely successful parsing.

## Commands and permissions

Existing authentication, ownership, evidence access, configuration and lifecycle
permissions remain. Explicit server-owned measurement/adjudication authority,
resolved-conflict state, verifier/approver identity, decision timestamp and the
projection itself (camel/snake aliases) yield
`403 MEASUREMENT_ADJUDICATION_FORBIDDEN`. False and null are still explicit
attempts. Existing verifier/verification aliases keep their previous evidence or
odometer 403 codes.

The shared command boundary inspects only known `data`, `component`,
`initialService` and `ride` envelopes; migration checks its four known item
collections. It does not recursively inspect notes, opaque source, OCR,
parameters, route points or device metadata. Checks precede parsing/field
stripping and receipt replay/hash comparison on existing meaningful command
paths. Configuration 403, evidence 403, odometer 403 and immutable-maintenance
409 precedence is retained; no role/commercial exception is introduced.

## Compatibility limitations

- No historic row/receipt/operation ID rewrite. Old receipts gain the optional
  projection only in their authorized HTTP response.
- Persisted mobile schedules with either isVerified boolean, presentation
  metadata, linked records, lost acknowledgements and compatible receipts are
  tested using the actual builders/journal/sender. Server input guards remain
  strict when those fields are submitted directly.
- A pre-normalization receipt whose request hash includes now-omitted display
  fields still returns 409. The client neither rotates that operation ID nor
  falsifies acknowledgement or rewrites the receipt. The outbox remains visibly
  blocked; this is not automatic conflict resolution.
- Existing mileage/currentMileage response columns can be numeric strings even
  where older OpenAPI declarations say number. This pre-existing mismatch is
  not repaired by coercing values or changing authority. Mileage/current-value
  metadata tests parse the declared additive field; component/history, generic
  resource, ride, sync, OCR and maintenance tests parse actual full responses.
- Existing legacy outer fields, owner-scoped receipt retention, default-zero
  readings, strong source labels, lost evidence availability and missing
  measurement/epoch metadata remain limitations. No physical truth, global
  conflict detection or historical as-of winner is asserted.

## Files

Implementation:

- `artifacts/api-server/src/lib/measurementAdjudication.ts`
- `artifacts/api-server/src/lib/{odometerAuthority,evidenceAuthority}.ts`
- `artifacts/api-server/src/routes/{history,sync}.ts`

Contracts:

- `lib/api-spec/openapi.yaml`
- Regenerated `lib/api-client-react/src/generated/{api,api.schemas}.ts`
- Regenerated `lib/api-zod/src/generated/api.ts` and `types/`: measurement
  adjudication/states/authority/conflict/resolution, garage/sync response models,
  sync payload/entity models and affected existing motorcycle, component/detail,
  mileage, history, maintenance, receipt, resource and ride models/index.

Tests:

- `artifacts/api-server/src/lib/measurementAdjudication.test.ts`
- Additive-output assertions in existing configuration/evidence/odometer unit tests
- `artifacts/api-server/src/test/{odometer-authority,component-response-contract,ocr-assurance-presentation}.integration.test.ts`
- `artifacts/rahal/lib/historySync.test.ts`
- `lib/history-sync/src/index.test.ts`
- This document.

No production mobile serializer change was needed: the real command allowlists
already omit these fields.

## Checks performed

Focused/relevant backend run: **20 files, 237 tests passed**, including real
disposable PostgreSQL fixtures (not production data), all eight state semantics,
all twelve topics above, actual competing rows, unchanged current-mileage
writers and saved V9 snapshots, explicit denials/precedence, privacy/purge,
actual mobile migration with both booleans and linked records, receipt replay
and parsed-value contracts.

Exact combined command:

```sh
LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/measurementAdjudication.test.ts src/lib/odometerAuthority.test.ts src/lib/evidenceAuthority.test.ts src/lib/configurationTruth.test.ts src/lib/privateHistory.test.ts src/lib/clientHistorySync.integration.test.ts src/lib/healthEngine.test.ts src/test/odometer-authority.integration.test.ts src/test/component-response-contract.integration.test.ts src/test/component-lifecycle.integration.test.ts src/test/component-override-policy.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts src/test/phase1-garage-foundation.integration.test.ts src/test/phase7.integration.test.ts src/test/phase8.integration.test.ts src/test/phase9.integration.test.ts src/test/phase17.integration.test.ts src/routes/rideState.integration.test.ts src/routes/aiReceipt.test.ts src/test/ocr-assurance-presentation.integration.test.ts
```

Also passed:

```sh
pnpm --filter @workspace/api-spec run codegen
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/rahal run typecheck
pnpm --filter @workspace/history-sync run typecheck
pnpm run verify:generated
pnpm --filter @workspace/history-sync test
(cd artifacts/rahal && pnpm dlx tsx --test lib/historySync.test.ts)
pnpm --filter @workspace/rahal run test:history
pnpm --filter @workspace/rahal run test:maintenance
sha256sum -c /tmp/measurement-boundary-health-before.sha256
git diff --check
```

History-sync package: **14 tests**; mobile production journal/sender: **11 tests**;
mobile history: **5 tests**; mobile maintenance: **13 tests**. Mobile typecheck
uses its package-local TypeScript **6.0.3**, not the root compiler. Generated
verification includes library `tsc --build`.

After adding explicit linked-evidence/transfer/tombstone/purge assertions and
additional forbidden-field aliases, the focused measurement unit plus odometer
PostgreSQL suites were rerun: **2 files, 25 tests passed**. Backend/mobile
typechecks, generated verification, all five Health hashes and diff whitespace
checks were rerun successfully.

All five baseline Health hashes match: engine, engine tests, health-intelligence
routes, mobile HealthContext and Phase 9 helpers. No Health source/test edits,
Health V2/scoring/wear formulas, schema migration, physical verifier, approval
endpoint or automatic conflict resolution.

Backend build, mobile preview/export, workflow restart and API startup/health
check belong to the owning agent's separate validation step; not claimed here.

## Remaining dependencies — no gate closure

Based on the existing boundary documents and actual closure criteria, not new
definitions:

- **D07 remains OPEN:** approved physical/domain authority model; authorized,
  auditable correction decision and historical as-of interpretation;
  generation/epoch-safe component/service anchors; transfer/deletion and
  replay-unavailable policy aligned with D03/D09; external empirical/service
  data, expert anomaly calibration, and concurrency/retry/multi-year simulation.
  See [D07 §17](health-v2-d07-odometer-authority-closure-audit.md).
- **D08 remains OPEN:** D01/D02 ontology/profile/anchor calibration; D03–D05
  verifier, attribution and sparse/conflict eligibility; D06/D07 operating
  context and mileage representation; D09/D10 pinned privacy-safe manifests
  and version compatibility; independent mechanical/statistical review,
  causal-deduplicated deterministic simulation and held-out field validation.
  No production aggregation model is authorized.
  See [D08 §§49–50](health-v2-d08-aggregation-policy-closure-audit.md).
- **D09 remains OPEN:** approved minimized per-input manifest/replay/erasure
  contract; pinning or explicit unavailability of input/version/authority;
  same-/cross-epoch authorization; deletion across DB/object/worker/client/
  operational copies; privacy/security and legal review, provider verification
  and adversarial replay/corruption/missing-input simulation. D03 and D10 remain
  separate dependencies. See [D09 §16](health-v2-d09-manifest-privacy-replay-closure-audit.md).

Related established behavior:
[Configuration Truth](component-lifecycle.md#configuration-truth-boundary-foundation),
[Evidence authority](evidence-authority-boundary.md),
[Odometer authority](odometer-authority-boundary.md) and
[architecture audit](health-v2-architecture-audit.md).

## Final build and runtime verification

The owning agent also completed the backend build and mobile preview build/export
(`EXPO_PUBLIC_APP_ENV=preview pnpm --filter @workspace/rahal run build`). The
existing React Native DevTools missing-`libglib-2.0.so.0` warning was nonfatal;
the export completed successfully. No deployment was performed.

The rebuilt RAHAL API workflow started cleanly, and `/api/healthz` returned
`{"status":"ok"}`. All five Health baseline hashes still match, `git diff --check`
passes, no database/schema files changed, and no temporary integration-test
databases remain.