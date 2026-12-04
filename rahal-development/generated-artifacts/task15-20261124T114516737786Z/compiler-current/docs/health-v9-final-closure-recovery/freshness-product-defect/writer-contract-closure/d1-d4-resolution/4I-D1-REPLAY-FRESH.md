# D1 — replay/fresh resolution

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

Decision: **D1-C — MORE DESIGN REQUIRED**. Candidate names A/B/C below are not decision codes. A1/B1/C2+C3 remain fixed. No semantic exception is represented as accepted merely because this report identifies it.

All source citations are relative to `artifacts/api-server/src/`.

## Events and candidate comparison

Current claim arbitration and receipt SELECT are different events (`routes/sync.ts:69–102`). A successful fresh claim becomes durable only with domain effects and response at commit. A replay decision observes the committed response in the subsequent statement, after original route checks. Initial applied/empty status is not a completed receipt. No delivery-time authority is inferred.

| Family | Replay point / fresh linearization | R1/R2 | Atomicity, duplicate risk and A1 |
|---|---|---|---|
| D1-A: ordinary committed observation→O→atomic I | Early SELECT decides visible replay; final claim arbitrates fresh execution, commit publishes effects | Cuts fresh inversion only in complete migration | Final atomic claim prevents double execution; plain read bypasses original arbitration during deletion/redaction and misses pending I. Not exact A1; no accepted exception |
| D1-B: old claim probe, terminal existing replay; rollback new probe→new O/I transaction | Existing-hit response SELECT remains original point; probe insertion has no durable authority; final claim/commit governs fresh result | Cuts fresh inversion only if all probe I/FK locks end before O | No domain work in probe. Release permits another winner; O failure can precede late mismatch/replay. No duplicate if final claim is mandatory, but original reservation continuity is lost |
| D1-C: savepoint equivalent | Existing-hit read as above; all newly obtained probe locks must be released before O; final claim/commit authoritative | Conditional same cut; retaining pre-savepoint I defeats it | Not inherently equivalent: statement snapshot, pre-savepoint locks and transaction failure handling need exact definition. Same release interval as B, not a fix |
| D1-D: existing route-specific pattern | Transfer confirmation has early I read, sorted O and later reread/claim (`ownership.ts:415–464`) | Does not prove raw-route compatibility | Discovery and current credential/epoch gates belong to transfer. Transplanting them changes raw A1; no additional complete alternative established |

For B/C a planned post-probe fresh boundary is not automatically a retry: it can occur only after confirmed rollback with no domain effect. A failed/unknown transaction cannot fall through to it. Calling it “not a retry” does not resolve changed winner opportunity or observation order.

## Five route contracts

Common final suffix, if a compatible split is established: acquire O without retained probe I; atomically claim the unchanged key/hash; on existing result apply that route's original replay behavior; on new claim run domain action, save response and commit in one transaction. No committed placeholder, second-read-only authority or new receipt epoch.

| Callback / source | Authentication and checks before receipt | Replay | Fresh O and domain suffix |
|---|---|---|---|
| Sync mutate, sync.ts:135–198,515 | Trusted identity, envelope exceptions; immutable/evidence/odometer/measurement/Health-authority denials in existing order | Original claim/read, then replay-only evidence checks for relevant entities | O then clearEpoch equality, original domain/Y writes, I response, commit |
| Sync clear, sync.ts:533–579 | Identity/op validation; whole-body hash | Existing historical response | O, source bike/entity selection including NULL semantics; tombstones/privacy/Y and one epoch increment, response, commit. No new caller-epoch check |
| Ride state, ride.ts:114–168,438–476 | Identity, authority/envelope/time validation; hash original body | Claim/read and original mismatch class | Proposed O is new; target P before existing S, state/R/mileage effects, response, commit |
| Motorcycle create, garage.ts:295–423 | Identity/input and optional receipt envelope | Original prefixed key/hash/response | O, capacity/catalog/identity/P/E/Y, response, commit. No-ID branch remains no-I |
| Actual legacy ride create, garage.ts:45–65,856–927 | Identity/payload plus separate completed access preflight | Actual transaction's claim/read, not preflight | O recheck, clientRequestId/R/mileage/Y, response, commit. Completed preflight owns no continuing lock |

Earlier authentication/prechecks are never moved behind the probe. Neither raw replay nor its old response establishes current motorcycle authority. Current-gated maintenance/history/component replay remains unchanged.

## Exact unresolved semantic delta

B/C permits: probe wins I, rollback releases it, a competing body commits, O becomes unavailable, original request fails O before learning the new mismatch/replay. Old continuous reservation would exclude that competing winner. A also adds an earlier visibility decision, notably returning an old row while DELETE is uncommitted where claim arbitration would wait.

Required bounded specification still missing: which changed winner/late-response/error outcomes are necessary and accepted, exact transaction/savepoint terminal handling, and preservation of each route's earlier checks during the second claim. Listing these effects is not owner acceptance. No global replay manager, pg_locks, pending status, placeholder commit or automatic UNKNOWN retry is proposed.
