READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Lifecycle and privacy adjudication

All schedules below are conditional design schedules under fixed A1/C2+C3, not executed database tests. Citations are relative to `artifacts/api-server/src/` unless stated otherwise.

## Privacy observation: first reject the invalid schedule

The brief asks about: receipt exists → probe reads it → probe rolls back → redaction commits → final observes it.

**That is not a legal matching-hit path in this design.** A matching committed probe result terminates through original replay-specific checks and wrapper; it does not deliberately roll back and proceed to final O. Mismatch/absent-conflict error also does not continue. Adding such a path would move an established historical observation and fail T1/T8. If replay termination is ambiguous, it remains UNKNOWN; it cannot be used as permission to reread/fresh-execute.

A valid late schedule is: probe newly inserts an uncommitted empty row with no prior matching response → complete rollback → peer commits k,h,response → redaction transaction modifies that response and commits → final O/C conflict→R observes the modified committed response. The earlier probe did **not** contain a historical response that can be cached as fallback.

Reverse: redaction starts but rolls back before R; R sees the original committed image under the assumed ordinary READ COMMITTED model. An in-progress uncommitted redaction can also leave the earlier committed image visible to an ordinary SELECT. The exact native timing/isolation must be qualified later. Do not turn those facts into guaranteed latest-at-delivery redaction.

## Actual bounded source behavior

`ride.ts:580–597` strips location fields from sync_changes and searches receipts across owner IDs by response shape (`officialRide.id`, `row.id`, `entity.id`, or top-level `id`), updates recognized responses using the route's private-location stripping helper, then deletes eligible saved ride (`599–602`). That is not a universal rewrite of every possible private payload/receipt shape. No claim here expands it.

Original conflict INSERT and subsequent R are separate statements (`sync.ts:78–101`, `ride.ts:142–149`); garage's analogous R can dereference a missing row (`garage.ts:303–310,878–885`). Concurrent deletion can therefore affect claim/read interpretation. The released design preserves those same operations, but moves the **late** R later. It introduces no new privacy guarantee.

If redaction commits after R, the application may already hold the older image and deliver it afterwards. Source does not revoke emitted bytes or add a delivery-time gate. If matching initial R sees a redacted response, replay returns that observed value through original wrappers; no reread is promised. Approval of clause 5 accepts later timing only, not stronger or weaker redaction rules.

## Account destruction/recreation

Model account A with authenticated principal id a. U and O identities are not generation-qualified in I (`lib/db/src/schema/rahal.ts:262–270`). `lockGarageOwner` inserts O if missing, then locks it (`lib/garageAccess.ts:178–182`); it is not clean account creation.

### Schedule L1: new probe → rollback → deletion commits → clean recreation commits → final

1. Original request passes its original route checks and obtains **new** uncommitted I(a,k,h).
2. Confirmed deliberate rollback removes probe I/FK effects, no domain work.
3. Deletion must be eligible: `account.ts:516–523` takes O and denies if **any retained ownership row** exists for a, not merely a CURRENT row. Hence a normal motorcycle owner or former owner with retained history may block this entire schedule. Do not infer that transfer alone permits account deletion.
4. Eligible deletion removes I, sync projections, O and U in its transaction (`account.ts:578–593`). No old response survives by cache/fallback authority.
5. Clean external C2/C3 creation requires an actual new-U insertion and its commit. Current account source uses insert/upsert plus O initialization (`account.ts:95–117`); an update branch is not proof of a new-account boundary. This report assumes the fixed C2/C3 product contract, not that D1 implements account lifecycle changes.
6. Final begins after recreation. It may initialize/lock the new O and claim the unchanged text. Old I is gone; a new-account peer may instead have committed a new same-key receipt. Final C/R decides new/hit/mismatch.
7. With the explicit clause 4 exception, an already-running original request may attempt ordinary **fresh** work against the clean account. It must pass every original fresh target, access, epoch, state, identity and domain check; it gets no restoration entitlement. If owner does not accept this, D1 remains unapproved. No additional generation-rejection gate is smuggled into the proposal.

Old clearEpoch zero can numerically equal new O's initial zero. Equality is not proof of account continuity. Original sync fresh epoch check remains; raw/create/legacy routes do not acquire a new caller-generation comparison. Missing deleted targets often cause domain failure; new independent state could permit a fresh decision. A legacy request's earlier successful preflight does not create target/epoch authority in the recreated account.

### Schedule L2: new probe → rollback → deletion starts but rolls back → original A continues

The parent, old receipts and state remain as committed before deletion, except independent committed changes. Final O may wait until rollback; after a proven outcome it runs ordinary final C/R/suffix. Rolled-back deletion did not create a clean-account boundary or reset committed epoch. Probe row itself remains rolled back; the original does not regain its abandoned reservation. No automatic retry follows actual O failure or unknown termination.

### Schedule L3: new probe → rollback → transfer A→B → transfer B→A → final

Two genuine transfers need valid credentials and commits. `ownership.ts:428–464` locks both owners in sorted order, locks target and current ownership before final transfer receipt; `466–469` retires one ownership epoch and creates another. `512–528` changes owner/revision and records ownership sync.

Returning to ownerId A is not return to A's original ownership epoch. `ownership.ts:474–510` deletes in-progress journals/audits and private evidence links, redacts private component lifecycle/serial/override details and reassigns components to the new epoch. These changes do not automatically reverse on B→A.

No general purge/rekey of every old raw I appears in this transfer suffix. If final sees a retained matching historical receipt, it preserves route replay behavior, not current ownership authority. If it newly claims, ordinary fresh state/target rules apply. Sync clearEpoch is a separate owner sync value passed into ownership sync (`526–528`), **not** the new ownership row ID; no claim is made that transfer increments it or that A→B→A restores an epoch token.

## Information that may legitimately survive

| Information | L1 deletion + clean recreation | L2 deletion rollback | L3 A→B→A commits |
|---|---|---|---|
| Receipt | Old a receipts deleted; only independently new receipts can decide final. No key-generation inference | Previously committed receipts survive; new probe did not commit | Retained owner-scoped historical receipts may survive; no general old-receipt erasure guarantee |
| Ownership | No old ownership restoration; retained ownership actually blocks deletion schedule | Committed ownership unchanged by rolled-back deletion | Final CURRENT row is a new epoch; historic epochs may remain |
| Epoch | New O starts clean; numerical equality is not continuity | Previously committed epoch remains unless independent change | New ownership IDs; clearEpoch is distinct and must be read as source dictates |
| Motorcycle state | No restore by original writer; only legitimate independently present new state or ordinary fresh creation | Committed state remains; final suffix rereads necessary state | Mechanical state may transfer, owner/revision change; private journals may be erased |
| History | Old private account data cannot be resurrected; externally retained facts are not proof of old authority | Rolled-back deletion does not destroy committed history | Retained mechanical/ownership facts can survive with transfer privacy cleanup |
| Private response | No old cached receipt fallback | Original committed image subject to other committed redaction | Whatever retained historical receipt R actually observes; no promise transfer universally redacts every response |
| Health authority | Never revived by same id, cached response or D1 claim | No new authority derived from rollback | Owner/epoch equality or historical replay grants no Health authority |

Deletion eligibility and permitted retained facts remain source/product constrained. No history mutation, Health change or privacy-rule redesign is implemented or proposed here.

## Terminal obligations across all lifecycle cases

Definitively rolled-back planned probe may enter final; unknown probe may not. Final unknown commit stays UNKNOWN even after generic HTTP error or later account changes. An owner failure does not authorize bootstrap, rerun preflight, lookup repair or fresh retry. The exact exception covers schedule changes, not resurrection or automatic continuation.
