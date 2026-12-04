# 4E — replay choreography and error precedence

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Candidate D: precise but not fully equivalent

For the five changed receipt callbacks only:

1. Run exactly the route's original authentication, body normalization and **pre-receipt** validators. Legacy ride must finish its existing ownedMotorcycle preflight first.
2. At the old receipt position, ordinary SELECT I by exact owner/key, reading stored hash and response. No insert, tuple reservation, owner initialization or new authorization on this probe.
3. Visible hit: compare original route hash; use original mismatch behavior, replay-only validators and response wrapper; return/terminate without acquiring O.
4. Miss: not proof of no concurrent claimant. Acquire required O; **then** use the original atomic I INSERT/ON CONFLICT protocol. A conflicting completed receipt is checked again. No side-effect execution before this atomic claim.
5. New claim: execute original current authorization/clearEpoch/target/state/domain suffix, save I response and commit everything together. Failure rolls back fresh O/I/domain writes.

Maintenance, history, components, photo routes and credential commands keep their existing earlier access/target gates. Transfer confirmation already has a nonlocking early read but also sorted owners and a locked recheck (`ownership.ts:415–465`); it is not evidence that every other early-read transformation is equivalent.

I status='applied' is written **at initial claim**, with response `{}` (`sync.ts:80–89`, `ride.ts:142–144`). Status alone does not prove completion. Other transactions see only committed versions; the contract's application issuers save the response before committing. Do not replace visibility/atomicity with a status string or reject legitimate payloads merely because a response is empty-looking.

## Fifteen mandatory answers

| Question | Answer |
|---|---|
| 1. Recognize committed receipt? | Visible owner/key row under accepted current-read transaction semantics, with exact stored hash/response; rely on atomic issuer completion, not status alone |
| 2. Check without reserving? | Ordinary SELECT can; it establishes no exclusion of later DELETE/UPDATE/INSERT |
| 3. Replay require O? | Stable visible hits in these five actual callbacks do not require new O; legacy preflight already did. Maintenance does require earlier O/P/current checks |
| 4. Fresh execution require O? | Yes in candidate; no domain write before fresh atomic I claim |
| 5. Missing O? | Stable replay creates none; miss initializes only after probe, in the fresh transaction |
| 6. Brand-new U? | Separate bootstrap. Commands do not invent U; I/O parent FK failure remains possible |
| 7. Same ID/different body? | Visible hit uses old mismatch behavior before O. Pending/late row may only be discovered after O, changing which error occurs first |
| 8. Receipt exists, owner no longer exists? | If “owner” means O, replay may exist legally. If U is absent, a committed valid FK state cannot retain I; distinguish unsupported/inconsistent schema from ordinary state |
| 9. After transfer? | Preserve route's earlier checks. Raw sync/ride/current create replay historically can precede fresh target auth; legacy preflight and maintenance cannot be bypassed |
| 10. After account deletion? | Deletion removes I before O/U. A pre-delete snapshot probe can still see a committed old version during uncommitted deletion; candidate can return it while old unique-claim path would wait. **Not equivalent** |
| 11. Original claim rolled back? | Probe sees no committed row; later atomic claim arbitrates. Rollback does not leave success receipt; duplicate execution still forbidden |
| 12. Distinguish pending insert? | Ordinary SELECT cannot distinguish absent key from another tx's uncommitted INSERT. No pg_locks poll/status guess |
| 13. O acquisition fails? | On probe miss, O error may occur before a now-available replay/mismatch. No fallback successful replay is invented inside an aborted tx |
| 14. Exact payload before new authorization? | Only at each original allowed replay point; retain response wrappers, replay-only evidence guards and legacy preflight |
| 15. Same for all routes? | No; table below is binding |

## Route-specific sequence and response boundary

| Route | Required current sequence; D change limited to I position |
|---|---|
| Mutate `sync.ts:139–198,237–243` | Auth/envelope with authority exception → preclaim immutable/evidence/odometer checks → I hash/replay and replay-only evidence check → O → **fresh** clearEpoch equality → live target/immutable/evidence/domain checks. Never move epoch equality ahead of replay |
| Clear `sync.ts:533–575` | Auth/operationId → whole-body hash → I/replay → O → selection/tombstones/private cleanup/Y → I response → **one** epoch increment. No caller clearEpoch validation; retain `<> SUBSCRIPTION_ONLY` SQL NULL behavior |
| Ride `ride.ts:114–164,438–476` | Auth/authority/envelope/recordedAt → h(original body)/I replay → P before existing S → command state/R/P mileage → I response. No current O, no added entitlement/epoch gate |
| Motorcycle create `garage.ts:280–315,421–423` | Original body/authority/id validation → optional I/h wrapper replay → O/capacity/config/identity/P/E. Preserve no-operationId branch; response is stored row plus original created/replayed wrapper |
| Legacy ride `garage.ts:856–927` | Auth/route definition → **committed O/access preflight** → normalization/evidence/odometer/ride payload validation → optional I replay → new O/access → tombstone/clientRequestId checks → R/mileage/Y. Keep outer response/odometer decoration |
| Maintenance `maintenance.ts:348–418` | O/access/workshop/QR/P/stateToken/mileage/catalog before I; replay reads record and adds idempotent flag. **No D early shortcut** |

## Exact precedence comparison for all candidate families

“Current” is route-specific above, not a universal order. B-helper is either A mechanically or still unsafe I→O; B-new-gate has no approved semantics. C-O equals A for existing O; C-U is the new parent-first proposal. D is selected only for evaluation.

| Event / relative pair | A / B-helper / C-O | C-U exclusive | D stable hit / D miss |
|---|---|---|---|
| Unauthenticated | Preserve existing first auth gate | Must preserve | Preserve before probe |
| Malformed input | Original preclaim validation unchanged | Must remain before new U gate | Same |
| Preclaim authorization denial | Keep before O; legacy preflight remains separate | Keep before U | Keep before probe |
| Immutable denial | Sync preclaim/live branch distinctions retained | Cannot combine into new generic guard | Same; replay-only guard not replaced by fresh validator |
| Evidence denial | Same distinct early/live/replay precedence | Same requirement | Same hit-specific validator; miss original suffix |
| Stale clearEpoch | After replay for mutate; clear none | Same required | Stable replay before equality; new claim checks it |
| Existing replay | New O can fail/wait/initialize first | New U/O can fail/wait first | Stable hit no O; late hit after O |
| Same-ID mismatch | O error may precede old mismatch | U/O error may precede | Visible mismatch before O; late mismatch after O |
| Missing U | O FK may fail before old I FK | Parent gate absent-row handling unresolved | Stable valid I requires U; miss O FK may replace old I FK source |
| Missing O | Initialized even for replay | Existing-O-only undefined | Stable hit none; miss initializer |
| Lock conflict | New O wait before receipt result | New U wait and N1 inversion | Hit read may bypass old unique wait; miss waits O |
| FK failure | Moved before replay/mismatch | New parent path changes boundary | Miss can fail before late result |
| Unique conflict | O unique wait before I uniqueness | U index/lock then I/O | Read-hit avoids claim arbitration; miss O then I |
| Capacity/config rejection | Fresh suffix after I/O unchanged; replay now waits O | New U gate earlier | Stable replay preserved; fresh suffix unchanged |
| Transfer denial | Keep original target gates, sorted owners elsewhere | Parent-first not compatible by assumption | Historical raw hit versus fresh target gate retained |
| Stale ownership epoch | Existing route-specific current gate retained | No invented epoch key | Do not add fresh epoch gate to historically early replay |
| Storage/receipt deletion race | Owner-first waits a deleter before I | Same plus parent dependency | Probe may return pre-delete I while delete holds O and has deleted I uncommitted |

A changed lock/FK source can map to the same generic HTTP error yet still change which logical outcome is returned. No candidate is marked equivalent on that basis.

## Concrete incompatibilities

**D-delete:** empty account has an existing clear receipt. Deletion holds O and has deleted I but not committed. A duplicate clear's ordinary probe sees the old committed version and returns success. Current claim's unique arbitration waits the deleting transaction; after committed deletion it cannot simply return that old receipt and may fail new I's U FK. Auth has not changed. This is a semantic/availability difference, not merely unspecified latency.

**D-late:** probe misses pending original I. Original commits. Before duplicate acquires O, deletion or another owner operation obtains O. Current I-first duplicate can resolve committed replay while that owner lock is held; candidate must wait/fail at O. Same-body and mismatching-body cases both require adjudication.

**D-redaction:** saved-ride worker rewrites I.response (`ride.ts:586–597`). Ordinary probe's visible-version choice is not a proof of equivalence to original unique claim followed by response read. Returning private pre-redaction payload at a different point cannot be waved away.

## Narrow refinements evaluated, not implemented

* **D-lock:** select existing receipt FOR UPDATE before returning, terminal on hit; miss must retain no live I tuple before requesting O. Helps serialize with delete/redaction, but adds replay-to-replay locking and does not distinguish pending invisible insertion. No exact availability equivalence established.
* **D-probe-rollback:** isolated old-style atomic claim probe: on existing row perform old replay; on newly inserted probe row roll back before any O, then start fresh O→I transaction. This releases I before O and changes no durable domain state in the probe. It nevertheless adds a transaction gap, another claim opportunity, repeated validation/snapshot questions and possible late replay after O. No authorization for this split or automatic retry.
* Moving O back after I on a “rare miss” recreates R1/R2; locking a missing row is not a gap lock; a fresh receipt marked applied in a separately committed probe is forbidden partial success.

Thus D is a useful partial choreography, not complete compatibility. Required next adjudication is the receipt's replay linearization point relative to pending claim, account deletion and response redaction, plus the route-specific error contract. No keys, hashes, namespaces, epochs or privacy authority are changed.
