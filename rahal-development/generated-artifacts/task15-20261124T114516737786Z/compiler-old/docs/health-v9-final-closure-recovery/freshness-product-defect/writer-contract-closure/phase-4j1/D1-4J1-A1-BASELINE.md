READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# A1 baseline: source guarantees versus product acceptance

This is Phase 4J.1 adjudication of the released-probe design only. A1/B1/C2+C3 are fixed; no alternative-protocol survey or D4 design is performed. Source was re-read at HEAD `bf5cd5bb3b7f3b870425b28bd87140b306300fea`. API citations below are relative to `artifacts/api-server/src/`; schema citations are repository-relative. Source statements are not evidence of deployed binaries, constraints, isolation or native outcomes.

## Exact original decision points

For k=(ownerId, actual operationId text), h=the route's original request hash, original claim C is INSERT ON CONFLICT DO NOTHING. A returned insertion row is a provisional new claim, not a committed command. A conflict is followed by a separate response SELECT R. Matching h at R chooses historical replay; mismatching h chooses the route's error. Fresh claim, domain writes and saved response commit together at K. Delivery D occurs after K and owns no transaction authority.

`routes/sync.ts:69–102` implements C and R separately, including legacy operation_hash compatibility. It treats a missing row after conflict as mismatch. `routes/ride.ts:140–149` has analogous raw arbitration and missing-row handling. `routes/garage.ts:300–310,875–885` instead dereferences an absent receipt, allowing a generic error. Those distinctions remain part of the baseline; this adjudication does not fix them.

`lib/db/src/schema/rahal.ts:262–271` declares I's users FK and unique (ownerId, operationId) index. Under effective uniqueness, atomic transaction and ordinary PostgreSQL arbitration assumptions, only the new claimant runs the suffix while the receipt identity remains retained. Source does not prove a forever-global once-only guarantee after receipt/account destruction.

## Five route-specific baselines

| Callback | Mandatory earlier checks and original historical decision | Original fresh boundary and delivered outcome |
|---|---|---|
| Sync mutate | Configuration-entity truth middleware first (`sync.ts:15–18`); identity/envelope exceptions (`135–147`); immutable-service/evidence/odometer/measurement/Health-authority precedence (`155–180`); C/R, then maintenance/document replay-only evidence checks (`181–189`) | New I precedes O and clearEpoch equality (`191–196`); entity/Y/response are atomic (`510–517`); 200 with configuration/evidence wrapper (`518–529`) |
| Sync clear | Identity/op validity then original full-body hash and C/R (`533–542`); no caller clearEpoch equality gate on replay or fresh clear | I precedes O (`543–545`); source selection, privacy/tombstones, Y and single epoch increment remain (`546–578`); 200 or route-specific 409/503 (`579`) |
| Raw ride | Identity, odometer/authority envelope and command-specific recordedAt evaluation (`ride.ts:114–138`) precede C/R (`140–149`) | No original O. New I precedes discovery/P and existing-session lock (`151–164`); state/mileage/response suffix atomic (`469–477`); 200 annotations and specific 404/410/409/400 mappings (`479–487`) |
| Motorcycle create | Identity, initialService evidence, odometer, identity/mileage/image/ID validity (`garage.ts:286–296`); optional `motorcycle-create:` C/R (`300–310`) | New I then O/capacity/configuration/identity/create/initial service (`313–424`); replay 200, actual created 201, non-created 200 (`426–427`). No opId means no I path |
| Actual legacy ride create | Identity/resource and committed owned/access preflight (`garage.ts:45–65,856–860`); normalization, authority, startedAt/clientRequestId/payload/op validity (`861–873`); optional `ride-create:` C/R (`875–885`) | Actual I then O/target/access/tombstone/createRideOnce (`888–914`), mileage only on successful insertion, Y/response atomic (`915–925`); replay/domain duplicate 200, inserted 201, marker stripped and row annotated (`927–929`). No opId retains domain dedup without I |

The legacy preflight can reconcile classifications and commit; it does not retain O into the actual callback. Current target/access checks before that preflight's return remain earlier than replay. Do not invent a universally ownership-free legacy route.

Hashes remain the canonicalJson/SHA256 implementation in `lib/syncPrimitives.ts:5–12`: raw sync/state body; create `{kind:"motorcycle-create",body}`; legacy `{kind:"ride-create",motorcycleId:value.motorcycleId,body:req.body}`. Owner/op uniqueness spans raw and all prefixed texts; prefix is not a separate namespace.

## A1 REQUIRED

1. Preserve the original C→R historical matching/mismatch decision after each route's mandatory earlier checks, including replay-specific checks.
2. Distinguish a committed matching response from a new insertion/empty provisional row. Never publish a probe placeholder as a completed command.
3. Keep unchanged unique key/hash arbitration and final domain/response atomicity; no second suffix on a matching result, no fresh suffix on a mismatch.
4. Preserve existing deletion/redaction observations at their actual statements, rather than promising payload equivalence at every time.
5. Do not add a current-motorcycle-ownership gate to historical replay. Keep existing legacy and maintenance-specific gates; neither may be transplanted to raw replay.
6. No new delivery-time authority: a response already observed/sent is not retroactively revoked.
7. Preserve route-specific response and error mappings; logical terminal labels are not new HTTP enums.

Deletion takes O, can be denied by retained ownership, and only then deletes I/O/U atomically (`account.ts:511–523,578–593`). Ride purge redacts matching response shapes across owners before deleting the ride (`ride.ts:580–602`). Transfer changes ownership epoch and private component/session information without generally deleting all historical raw receipts (`ownership.ts:466–528`). These are limited current behaviors, not blanket privacy or old-account-restoration guarantees.

## A1 NOT PROVEN

* First network arrival is not a fair-scheduling entitlement to win I.
* A successful uninterrupted provisional insertion does exclude another committed same-key winner until that transaction terminates. **That actual reservation interval is real**, even though arbitrary first-arrival priority is not established.
* No source guarantee preserves that reservation after a deliberately confirmed rollback. Existing source has no released-probe continuation; absence of that guarantee is not product approval to introduce one.
* Existing-hit raw replay bypasses O; source does not separately guarantee that a newly introduced later receipt observation must outrank every future O failure.
* Different response statement times need not yield identical payloads during redaction/deletion.
* Source contains no account-generation identity in I. It does not establish old account continuity through deletion/recreation.

## Conditional protocol being adjudicated

Original prechecks → original C/R in probe → matching committed hit stays terminal replay; mismatch/error stays terminal failure. Only confirmed **new** I, with no domain effects, may trigger planned full rollback. After proven termination: BEGIN final transaction → O → unchanged final C/R → route's replay checks or unchanged fresh suffix → response and domain commit → original delivery.

The installed Drizzle wrapper commits on normal return and awaits ROLLBACK on thrown error (`node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/node-postgres/session.js:180–194`). Planned abort must be distinguished from all ordinary failures and ambiguous outcomes. Nothing here is implemented. No commit error, rollback failure or UNKNOWN may open the continuation branch.

**Adjudication premise:** the core replay/idempotency invariants can remain intact, but loss of actual provisional priority and changed late error precedence are real behavioral deltas. They cannot be called accepted merely because first-arrival priority is unproven.
