# Source-evidence mapping

All production paths below are read-only evidence. API paths are relative to `artifacts/api-server/src/`.

| ID | Source | Qualification consequence |
|---|---|---|
| 15 | `routes/sync.ts:139–219,539–546` | Normal envelope parsing, authority checks, receipt decision, clear-epoch conflict, motorcycle-ID type guard, then arbitrary-history rejection. History rejection is HTTP 409 with `HISTORY_EVENT_SYNC_REJECTED`; no history-shaped successful write is accepted. |
| 16 | `routes/sync.ts:69–102,139–200,525–546`; `lib/syncPrimitives.ts:5–13` | Canonical recursive raw-body hashing; owner/operation receipt key; historical result before current epoch validation; conditional legacy operation-hash insertion; route-specific authority and error precedence; response-only decorators after callback result. |
| 17 | `routes/sync.ts:568–575` | Owned, live bikes selected by SQL `<> 'SUBSCRIPTION_ONLY'`, which excludes NULL. Live owner-scoped entities are independently selected, excluding locked-bike identities and string payload motorcycle references. A NULL-access motorcycle can be absent from bike selection while its Y row is selected. |
| 18 | `routes/sync.ts:578–601`; `lib/syncPrimitives.ts:39–55`; `lib/db/src/schema/rahal.ts:274–300` | First loop publishes the motorcycle snapshot; second loop revisits an entity from the earlier selection. Later persisted Y can retain the first payload while the second change carries the earlier entity payload. Revisions, cursor captures, created times, application time, and publication time are represented separately. |
| 19 | `routes/sync.ts:580–606`; retained `contracts37/privacy.cjs` | Selected passport revocation uses coalesce; only ACTIVE sale/transfer rows change; selected evidence links are removed. Privacy SQL clock is distinct from the application deletion/owner-state clock. Count is bikes plus selected entities, without deduplication. |
| 20 | `routes/sync.ts:549–620` | Clear replay returns the stored response; clear hash mismatch wording differs from mutate. No current-owner motorcycle gate or epoch receipt namespace is added. |
| 21 | `routes/ride.ts:19,115–172,194–277,475–500`; `lib/rideState.ts:24–30` | No-row DELETE_SAVED resolves a live owner-scoped motorcycle, optionally retains a compatible SAVED/DISCARDED session, conditionally publishes a ride tombstone, and returns a seven-day acknowledgement without inserting an official Ride row. Recorded time accepts the source's string-to-Date parsing; the request-time upper bound and unlimited delete replay age are distinct from server-time trash expiry. |

## Termination is not inferred

`lib/db/src/transactionDisposition.ts:132–187` distinguishes acknowledged rollback, unproven termination, and commit unknown. The failure contract permits an empty committed-effect list only for the explicit EXPECTED `ROLLBACK_CONFIRMED` condition. Unknown termination is represented as unknown effects, not an invented empty result. This is a synthetic conditional contract, not proof that a database rolled back.

## Response evidence

`lib/configurationTruth.ts:10–35`, `lib/odometerAuthority.ts:17–53`, `lib/measurementAdjudication.ts:12–47`, and `lib/evidenceAuthority.ts:13–62` distinguish response metadata from stored receipt/domain data. The fixture keeps response annotations outside receipt response literals. It does not promote legacy labels into verified authority.

## Retained-helper mismatch corrected locally

The retained Phase 40 authority helper omits six fields present in the current source's server-only eligibility set: `eligibilityRequirements`, `eligibility_requirements`, `sufficientEvidenceApproved`, `sufficient_evidence_approved`, `healthAuthorityStatus`, and `health_authority_status`. The Phase 44 adapter adds these fields and twelve ID-specific executable cells. It also keeps eligibility-based parsing bypass separate from the eventual odometer/measurement/eligibility denial precedence.

Retained files and prior adjudications were not rewritten. Passing retained regression commands is evidence of regression compatibility, not proof that every retained helper independently models every current-source field.
