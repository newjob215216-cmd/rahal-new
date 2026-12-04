# Health V9 — final temporal implementation plan

**POLICY ADJUDICATED — IMPLEMENTATION NOT YET AUTHORIZED**

Authority: `attached_assets/Pasted-POLICY-APPROVAL-TEMPORAL-RESOLUTION-Approve-the-propose_1791176378739.txt`.

This document plans future changes only. No candidate or production implementation, patch, migration, compile, test execution, SQL, workflow restart or qualification resumption is authorized or performed. It does not declare Health closure complete.

## 1. Approved contract

Every successful current Health evaluation represents one server-authoritative pinned instant T. The same T reaches maintenance evaluation and frozen Health calculation. Bucket equality alone does not establish freshness.

Same-instant reuse requires full canonical equivalence, context guards and current authorization. Different instants require independent calculation. Never relabel an older snapshot.

An independently calculated evaluation may be LIVE_ONLY when a complete immutable canonical snapshot already occupies its canonical storage key at another instant. Historical storage remains unchanged; history need not contain every successful evaluation.

Y0 authority does not carry over to Y*. Reauthorize in Y*. Return only after acknowledged successful protected transaction completion. An unknown COMMIT outcome is not success. Client delivery time does not extend server authority.

## 2. Exact API/history semantics

Proposed API representation for plan review:

- `resultKind`: required enum `"STORED" | "LIVE_ONLY"`.
- `calculatedAt`: the exact evaluation timestamp of the returned values.
- `calculationVersion`: the applicable calculation version; current evaluation remains `"9.0.0"`.

Retain existing Health payload fields and privacy rules. Do not expose snapshot IDs, fingerprint, lock key or internal source references.

`STORED` means the returned evaluation corresponds to a complete persisted snapshot: newly inserted by this operation or an eligible existing evaluation at exactly T. It does not claim verified physical condition or canonical eligibility of every historical row.

`LIVE_ONLY` means the returned values were calculated independently at T and passed the protected Y* checks and acknowledged completion, but this evaluation was not stored because another instant already occupies its eligible canonical key. It is not a stale fallback, preview bypass or successful response to a failed calculation.

Endpoint mapping:

| Endpoint | Success semantics |
|---|---|
| GET `/motorcycles/:id/health` | Existing current-result object plus required resultKind; calculatedAt is T. |
| POST `/motorcycles/:id/health/recalculate` | Same distinction and exact-time guarantee. Does not force a new historical row or bypass uniqueness/quota. |
| GET `/motorcycles/:id/health/categories` | Preserve the existing object/categories structure; include resultKind, calculatedAt and calculationVersion at the top level. |
| GET `/motorcycles/:id/health/explanation` | Preserve existing explanation fields; include the same evaluation metadata at the top level. |
| GET `/motorcycles/:id/health/history` | Preserve motorcycleId/snapshots structure. Each returned persisted item has resultKind STORED and its original timestamp/version. No synthesized LIVE_ONLY history entries. |

Errors retain established HTTP mappings. They contain no successful resultKind/evaluation payload. Normal GET/POST success status does not by itself indicate persistence.

History never rewrites T0 to T1, inserts a placeholder for a live evaluation, fills missing context with UNKNOWN or substitutes current facts for historical facts. Historical STORED status is a presentation property, not a legacy-to-canonical equivalence claim.

## 3. Minimal operation flow

1. Authenticate/admit the request and preserve existing explicit-recalculation quota policy.
2. Pin T once at the owned calculation coordinator, before any reuse/sharing decision. Do not add a client-authoritative asOf parameter.
3. Capture authorized, admitted inputs in Y0, using the previously confirmed path-specific timestamp policy.
4. Run the original frozen calculation independently at T outside the protected persistence phase.
5. Enter Y*: reauthorize, capture at the same evaluation T, compare complete canonical bytes plus separate context/epoch guards.
6. Resolve the canonical key under existing qualified protection/arbitration:
   - Absent: insert the snapshot and all categories atomically; produce STORED.
   - Present at T: validate eligible complete snapshot/category state; produce STORED.
   - Present at another instant: validate the eligible complete canonical winner, leave it unchanged and produce LIVE_ONLY from the independent calculation.
7. Await acknowledged successful COMMIT and apply approved expiry/output checks.
8. Serialize the selected evaluation only after successful completion.

LIVE_ONLY requires a genuinely eligible canonical winner. It is not an escape hatch for unknown storage, incomplete categories, failed admission, unproved lineage, lost authorization or mutation invalidation.

If a concurrent winner is found after a losing insert, inspect that winner once using the existing arbitration path. Select STORED or LIVE_ONLY by its exact instant and eligibility. This is winner resolution, not a retry of the failed calculation/transaction. A failed transaction does not receive a success fallback.

## 4. Identity, storage and concurrency

Keep Option B fingerprint members and the 900,000-ms UTC bucket unchanged. No exact timestamp is added to the persisted key. Keep frozen version 9.0.0, storage shape and canonical unique constraints unchanged.

Existing repository uniqueness and the corrected candidate's staged format-specific uniqueness are distinct states. This temporal plan changes neither and does not authorize applying the candidate's staged format migrations or activating a format.

Different instants use independent calculation operations. Remove cross-instant sharing of the entire current operation. Initially prefer no whole-operation coalescing rather than adding an unqualified caching mechanism.

Same-instant sequential requests may reuse an eligible stored snapshot. Same-instant concurrency can encounter normal bounded arbitration conflicts; it need not introduce duplicate rows. If the stored winner is at another instant, each successful request calculates its own live result. Do not treat T equality alone as proof of matching canonical material.

No new global mutex, reservation table, storage discriminator, automatic retry or failed-attempt snapshot fallback. Existing protection must still be qualified to yield safely to competing writers; do not promise every concurrent request succeeds.

## 5. Exact future change map

Candidate source paths are relative to the corrected review's b tree; no candidate file is edited now.

- `artifacts/api-server/src/lib/healthRuntime.ts`: own a per-operation T; keep calculation and stored/live delivery responsibilities distinct; do not adopt another request's instant.
- `artifacts/api-server/src/lib/healthPhaseActions.ts`: replace the two different-instant conflict branches with the approved LIVE_ONLY selection; preserve category integrity, full canonical/context guards, current authorization and immutable storage.
- `artifacts/api-server/src/routes/healthIntelligence.ts`: remove whole-operation cross-instant promise sharing; add separate computed-evaluation and stored-snapshot DTO mapping; propagate resultKind/time/version through current, recalculation, categories, explanation and history. Review rateReservations coupling without silently changing limits or quota units.
- Proposed focused DTO module `artifacts/api-server/src/lib/healthEvaluationDto.ts`: centralize bounded current/live serialization and required metadata; do not build a stored snapshot DTO and overwrite its values.
- `artifacts/api-server/src/lib/healthPhaseExecutor.ts`: review/qualify acknowledged terminal behavior for LIVE_ONLY; existing transaction execution may suffice. Source decoder/receipt corrections remain separately mandatory.
- `lib/api-spec/openapi.yaml`: define current evaluation versus stored history and the required enum/metadata explicitly. Do not rely on a generated type name to imply persistence.
- `lib/api-client-react/src/generated/api.schemas.ts` and applicable generated endpoint definitions: regenerate from the reviewed authoritative API contract, not by hand.
- `artifacts/rahal/context/HealthContext.tsx` and `artifacts/rahal/lib/healthPhase9.ts`: retain exact evaluation and persistence metadata, distinguish current cache from history, and never relabel cached values.

Confirmed timestamp-policy corrections also affect the candidate executor, source loader, live admission, canonical schema and encoder: restore known finite decoded-Date semantics on direct ownership/service paths while retaining exact JSON-source strings and derived outputs. Raw-direct identity is not permitted by this approval.

Unchanged by this temporal work: calculator, bucket formula, canonical fingerprint membership/encoding contract, snapshot/category storage shape, uniqueness, migrations and historical rows.

## 6. Implementation and review sequence

1. User reviews this plan, including resultKind spelling, endpoint mapping and client rollout.
2. Only after explicit implementation authorization: revise the accepted candidate, including the already-required source-boundary correction and new temporal branches.
3. Update API contract and generated clients; maintain atomic compatible server/client rollout.
4. Add focused tests, then execute them only under the separately authorized work phase.
5. Perform required native protection/arbitration/terminal qualification. Mock passing results do not qualify provider cancellation or competing-writer safety.
6. Present actual diffs and evidence before separate application/deployment approval. Do not infer authorization for staged migrations or production cutover.

## 7. Required future evidence

Core tests in candidate healthRuntime.integration.test.ts, healthPhaseExecutor.test.ts and healthAdmission.test.ts:

- Independent evidence-age witness: 51 at T0 versus 50 at T1 within one bucket; the stored T0 row remains unchanged while current T1 returns LIVE_ONLY/50.
- Same numerical outputs at different instants still represent their separate T values.
- Same-instant full-equivalence reuse; changed context/material/epoch denies reuse.
- Absent key inserts exactly one snapshot with complete categories.
- Different-instant winner resolves to LIVE_ONLY without extra snapshot/category rows.
- Same-instant winner resolves to eligible STORED.
- Concurrent different instants do not share one response promise or overwrite each other's T.
- Sequential repeated requests remain fresh when successful; bucket-edge identity remains unchanged.
- Y0 authorization cannot bypass Y* denial; failed mutation guard has no live-success escape.
- Unknown/lost COMMIT ACK yields no successful response.
- Known commit plus withheld output retains COMMITTED.
- Storage/category/lineage/decoder ineligibility causes failure, not LIVE_ONLY.
- No automatic retries, stale fallback, cross-instant coalescing or rate/quota drift.

Contract/client/history tests:

- Current, recalculation, categories and explanation expose accurate resultKind/time/version.
- History contains only persisted entries with original values and STORED marker.
- Explicit recalculation can return LIVE_ONLY without appending history.
- Historical/legacy values and fingerprints remain unchanged; no automatic bridge.
- Client cache preserves original calculatedAt and resultKind; offline cache is not a newly acknowledged live evaluation.
- Generated client round trips the enum and metadata; old cache entries lacking resultKind are not silently certified as new-contract results.
- Existing owner/account/cache cleanup guarantees remain intact.

Use existing mobile health-context and cache-reauthorization tests where applicable. Native qualification must cover real competing writers, uniqueness arbitration, terminal acknowledgement and disposal bounds.

## 8. Approval boundary

Temporal product policy is adjudicated. No further choice between bucket reuse, exact freshness, bucket-start evaluation or blanket instant-conflict denial is needed.

The final plan, API representation, client rollout and technical qualification still require review. Proposed field/module names are implementation-plan details, not already implemented or approved code. The user's next implementation authorization must be explicit.

**POLICY ADJUDICATED — IMPLEMENTATION NOT YET AUTHORIZED**