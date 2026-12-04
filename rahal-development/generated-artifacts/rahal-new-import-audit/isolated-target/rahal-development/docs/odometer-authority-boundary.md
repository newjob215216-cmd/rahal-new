# Odometer authority boundary

This is an additive response/command boundary, not physical odometer verification,
Health V2, wear logic or a D07 closure. No schema migration, historical event,
stored sync receipt, calculation input, fingerprint or Health snapshot is changed.

## Semantics

`odometerAuthority` accompanies existing values; it does not replace or convert
them. Its `semantic` distinguishes:

| Semantic | Meaning |
| --- | --- |
| `authoritative_current_mileage` | `motorcycles.current_mileage` / existing `currentMileage`, the **application's existing calculation authority**, never verified physical odometer truth. |
| `reported_mileage` | Owner/legacy reading claim; component installation/removal fact; service, fuel, expense or legacy part anchor. |
| `observed_mileage` | A mileage event whose recorded source is `DOCUMENTED`: a claimed documented observation, not document authentication. Other labels do not imply observation quality. |
| `correction_proposal` | Existing previous/corrected mileage proposal, always PENDING; not an accepted correction. |
| `ride_distance` | Session/trip distance, not an odometer reading. Some existing finalization commands increment the application current value. |

`authority` is `application_current_value` only for motorcycle current-value
projections with a present finite nonnegative value, otherwise `not_established`.
An incomplete old payload does not acquire an invented value or authority.
`verification` is always `unverified`.
Provenance exposes subject kind and allowlisted existing source/provenance labels,
including legacy strong labels **without endorsing them**. Lineage is
`not_established`: the current column alone cannot prove which historical writer
produced it. Neither owner entry, default zero, GPS, AI, OCR, a document, a workshop
label nor component mileage establishes physical accuracy.

The only scope identifier added is the already-visible motorcycle ID. Attribution
is `not_projected`: no actor, owner, epoch, evidence IDs or private source text is
added or reconstructed. This does not change legacy outer response fields.

## Exact existing writers retained

1. Garage `POST /motorcycles`: first insertion initializes the supplied finite
   nonnegative `currentMileage`, default zero. Its initial event is an owner report.
   Retry does not overwrite an existing motorcycle. Initial service does not add
   mileage.
2. `POST /sync/mutate`, motorcycle creation: initializes the absent motorcycle
   from validated initial mileage, default zero, and records the initial event.
   Existing motorcycles reject changed `currentMileage`; equal-value legacy input
   is ignored. This is not a mileage update endpoint.
3. `POST /account/migrate`: absent motorcycle insertion initializes legacy
   `mileage`, default zero, and records a LEGACY event. Reimport or mapping to an
   existing motorcycle does not overwrite mileage. Imported rides do not increment
   it separately.
4. Garage `POST /motorcycles/:id/rides`: the successful first ride insertion may
   increment current mileage by positive distance according to
   `shouldApplyRideMileage`. Operation/client-request retries do not increment.
5. Legacy ride sync: first finalized insert or non-finalized → finalized
   transition increments by positive distance once under its established
   transaction/idempotency rules. Finalization uses the existing
   `isFinalizedRide`: non-null `endedAt` is final; otherwise any status outside the
   existing active-status set is final, including omitted status's legacy
   `synced` default. Subsequent finalized updates do not adjust mileage.
6. `/ride/state` SAVE: from STOPPING, successfully inserts the official ride and
   adds positive **session** distance atomically. Replayed SAVE does not add again;
   client `ride.distanceKm` does not replace the session distance.

Outside owner APIs, the existing simulator-registration script initializes a
new motorcycle to zero, and the database column has its existing zero default.
No new writer is introduced, and no deployment-side SQL or external worker is
certified. The old foundation migration copied then-current mileage into a
LEGACY event; it did not recalculate the column.

## Nonwriters retained

- Mileage reports/observations and PENDING correction proposals, including exact
  proposal replay after a later ride. No approve/reject/commit decision endpoint.
- Component staging, activation, replacement and removal. Installation/removal
  mileage remains nullable, reported, and bounded by the motorcycle current value.
  Unknown anchors are not filled with zero/current. Lifecycle changes do not
  write the motorcycle odometer.
- Legacy parts, maintenance/service completion (including initial service and
  OCR commit), history notes/corrections, fuel and expenses. Their distinct
  historical anchors do not become current mileage.
- Ride START/PAUSE/RESUME/STOP/DISCARD/UNDO, saved-ride deletion/restoration and
  generic ride deletion: no increment or subtraction. RESTORE does not save a
  discarded ride; subsequent SAVE still follows the existing rules.
- Profile edits, ownership transfer, photo writes, soft deletion/restoration and
  read-time projections preserve the retained column. Purge/clear/account erasure
  remove records; they are not mileage correction or recalculation operations.
- AI suggestions, evidence references and provenance labels are never writers.

## Write authorization

Authenticated owner flows and existing motorcycle/evidence ownership checks remain.
Explicit `odometerAuthority`, camel/snake mileage authority, authoritative value,
provenance and verification metadata are rejected with
`403 ODOMETER_AUTHORITY_FORBIDDEN`, not silently stripped. Correction `status` is
also server-owned and rejected, even on an otherwise idempotent retry.
The guard inspects only defined command envelopes (`data`, `component`,
`initialService`, `ride`), not arbitrary notes, OCR, parameters, route points or
device metadata. Migration explicitly checks its known item collections.

Covered write paths: bike create/profile/delete/restore/permanent-delete,
mileage event/correction, generic garage child create/update/delete,
component lifecycle, stateful ride, sync mutation,
local-history migration, manual history/correction, maintenance completion and
receipt proposal/cancel/commit. The guards run before replay/field stripping.
Sync checks forbidden metadata before operation claim or hash mismatch, including
previously stored receipts that may have acknowledged an ignored field.

Existing configuration 403, evidence 403, owner-maintenance verification
validation and immutable maintenance 409 precedence are retained. Generic
maintenance PATCH and sync first enforce the existing append-only predicates.
No admin/AI/partner exception is introduced.

### Legacy mobile migration compatibility

The production `buildStagedMigration` client constructs explicit commands for all
four collections accepted by `/account/migrate`, rather than forwarding cached
presentation rows. In particular, a maintenance schedule's `isVerified` boolean
(both true and false), source display fields, response authority and evidence
presentation metadata are not migration commands. The server guard is unchanged:
submitting forbidden metadata directly still returns 403, including on replay.

The allowlists retain the endpoint's motorcycle identity/profile/mileage fields,
ride data and validation inputs, all schedule intervals/anchors/reminders, and
record links/dates/mileage/provider/parts/oil/cost/notes fields. Legacy
`workshop`/`parts` aliases remain supported. Local attachments still require
staging; private `imageUri`/`receiptUri` aliases become `imageUrl`/`receiptUrl`.
The persisted snapshot is never mutated. Optional nonempty `parts`/`documents`
collections, which this endpoint does not import, produce an explicit client
error instead of allowing silent snapshot retirement.

The normal mobile history outbox also serializes commands rather than sending
cached schedule, record or ride rows. Schedule sync retains all writable business
fields (including `sourceId` and reminder thresholds); record sync retains service
fields and normalizes local provider/parts aliases. Only the established
`owner_recorded` verification label may be emitted for a record. Motorcycle sync
already used an explicit command. Photo/receipt staging and durable operation IDs,
expected revisions and clear epochs retain their existing behavior.

Persisted schedule operations with either display boolean now drain and
acknowledge successfully. Lost acknowledgements retry the same serialized command
and receipt. Compatible existing receipts replay without a second mutation.
A pre-normalization receipt whose hash includes now-omitted presentation fields
still conflicts: the client does not rewrite receipts, rotate the operation ID
to force another write, or falsely acknowledge a mismatched request. The existing
visible HTTP 409 blocked-outbox behavior remains. This is not a receipt migration
or a new conflict-resolution workflow.

## Read boundary, privacy and compatibility

Garage motorcycle and component responses (including replacement and replay),
mileage event/correction responses, mileage-bearing generic child responses,
ride-state responses and non-deleted sync payloads add the projection after
authorization/redaction. Stored receipts/payloads remain unprojected; old receipts
gain fields only in their HTTP response. Sync tombstones remain unchanged.
The new OpenAPI model is optional on existing response types, with generated
clients/validators. Existing numeric/string mileage representation is unchanged.
The distinct component detail contract includes optional `odometerAuthority` and
`evidenceLinks`; generated parsing preserves their values, including redacted
empty links after transfer, rather than silently stripping the response fields.

Ownership transfer retains current mileage and mechanical facts but does not
confer former-owner evidence authorization. New projections do not recover
redacted attribution. Existing ownership epoch checks, private evidence cleanup,
garage tombstone retention, permanent purge and account erasure remain intact;
this foundation creates no new retained copy. Existing public Passport/sale,
history timeline, administrative and calculation response contracts outside the
listed projections remain legacy surfaces, not newly attested sources.

Health V9 still loads the same motorcycle column and maintenance/history inputs,
using unchanged version, fingerprint, ownership epoch and snapshot logic.
Neither projection nor proposal/observation becomes a Health input. A new
integration check preserves saved snapshot bytes across observation/proposal
writes; existing Health V9 and OCR/public-presentation regressions also run.

## Remaining D07 blockers and legacy concerns

D07 remains OPEN. Physical/domain authority policy, independently authenticated
observation eligibility, correction decision log/approval, anomaly and conflict
adjudication, rollover/cluster replacement, generation/epoch-specific anchors,
historical as-of authority selection, deletion/replay-unavailable interpretation,
empirical calibration, expert/privacy review and cross-path simulations remain.
There is no new trusted verifier or accepted-correction workflow.

Legacy limitations are intentionally not repaired here: default-zero is not
verified zero; initial/import values and documented source labels are owner
claims; finalization fallback can treat missing/unknown statuses as finalized;
distinct ride IDs can represent overlapping physical travel; distance precision
differs between the current column, rides and one-decimal events. Existing
component/service bound checks are not empirical plausibility thresholds.
Mileage event/proposal rows do not have an ownership epoch; the projection does
not invent one. Existing owner-scoped stored receipt retention/replay and raw
legacy response fields remain subject to the pre-existing transfer/deletion
policy, not a new historical authority guarantee.

## Validation

Focused tests cover every semantic, privacy-safe projection, input aliases and
opaque-text compatibility. PostgreSQL tests cover all owner initialization paths,
reports/observations, stale proposal replay, garage/legacy/stateful ride increments,
component bounds, metadata rejection/precedence, old receipt non-rewrite,
transfer/evidence ownership and purge. Relevant garage, component, maintenance,
ownership/privacy, ride, OCR, Health V9 and legacy integration suites are run,
along with API typecheck, generated-library typecheck and generated verification.
The parent agent performs backend/mobile builds and mobile package-local checks.

Recorded implementation checks: **23 test files / 299 tests passed** in the
combined focused/relevant regression run; backend `typecheck`, generated-library
`tsc --build`, `verify:generated` and `git diff --check` passed. All five files in
the parent's `/tmp/odometer-boundary-health-before.sha256` baseline matched:
Health engine and its tests, Health intelligence routes, mobile Health context
and mobile Phase 9 helpers. No Health source file or schema/migration was changed.

Migration compatibility follow-up: **6 backend test files / 117 tests passed**,
including actual production snapshot capture/builder → PostgreSQL HTTP migration
for both schedule boolean values, linked records, imported rides, byte-stable
row replay and direct forbidden-input denials for every collection. The
history-sync package's **14 tests** passed (six builder regressions), as did
mobile history (**5**), maintenance (**13**) and photo/history transport (**5**)
tests, plus history-sync/backend/mobile package-local typechecks. The photo
script could not locate its undeclared `tsx` executable; the same test file
passed using `pnpm dlx tsx --test lib/historySync.test.ts` from the mobile package.
Health baseline hashes and `git diff --check` still pass. Builds remain the
parent agent's responsibility.

Outbox/detail-contract follow-up: **11 backend files / 185 tests passed**,
including component detail parsed-value assertions before/after transfer.
Mobile production sender/journal tests (**11**) use the actual authority guards
and request hash, covering both schedule booleans, durable persisted payloads,
lost acknowledgements, compatible receipts, explicit 403 denials and mismatched
legacy receipt preservation. Mobile history (**5**), maintenance (**13**), Phase
17 (**24**) and history-sync (**14**) tests passed. Backend/mobile/history-sync
typechecks, generated verification, Health baseline hashes and diff whitespace
checks passed. No application builds or workflows were run in this follow-up.