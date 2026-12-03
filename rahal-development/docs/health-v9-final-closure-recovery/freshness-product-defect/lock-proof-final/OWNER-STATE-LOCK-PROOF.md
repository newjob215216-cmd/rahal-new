# Owner-state initialization proof

Source-level analysis only. No database calls or runtime lock observations.

## Actual initialization

`artifacts/api-server/src/lib/garageAccess.ts:178–182`, `lockGarageOwner(tx,t,userId)`:
1. INSERT `sync_owner_state(owner_id,clear_epoch)` with clear_epoch=0 and ON CONFLICT DO NOTHING.
2. SELECT owner_id WHERE owner_id=userId FOR UPDATE.

The caller owns the transaction; neither statement releases its locks between calls. `routes/ownership.ts:27–37` duplicates initialization in `lockOwner`, and `lockOwners` sorts distinct owners. `routes/sync.ts:191–194,543–545` insert/return or plain-select the state before a separate FOR UPDATE. Garage, maintenance, billing, history, OCR and account routes call the shared helper. It is not solely a Health bootstrap function.

Declared constraints: `lib/db/migrations/0001_sync_foundation.sql:27–31` and `lib/db/src/schema/rahal.ts:302–306`: owner_id text PRIMARY KEY, FK owner_id→rahal_users.id; clear_epoch integer NOT NULL DEFAULT 0; updated_at timestamptz NOT NULL DEFAULT now(). No deferrability is declared in that DDL. Runtime enabled/validated constraint state is not inspected.

INSERT requires a ROW EXCLUSIVE relation lock and uniqueness checking; a new row's FK requires a compatible parent key lock (normally FOR KEY SHARE). A conflicting uncommitted insertion can cause transaction/speculative-insertion waiting. DO NOTHING does not mean “does not lock.” The following FOR UPDATE takes a stronger tuple lock and ROW SHARE relation lock; it is not the same protection as successful unique checking. A plain SELECT in the sync fallback is not a row-lock substitute.

## Actual versus candidate prefix

Active Health `routes/healthIntelligence.ts:184–193` calls initialization before its access/epoch checks; it does not explicitly acquire the user/root FOR UPDATE prefix first. Review-only `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthProtection.ts` acquires target root, catalog/relation locks, then user FOR UPDATE, then initializes owner state. The latter introduces the specific opposite dependency under review.

Possible schedule for missing state:

```text
Health holds user FOR UPDATE
Writer inserts owner state, reserves unique owner key
Writer's FK check waits for Health's user tuple
Health attempts same owner-state INSERT, waits for writer's unique outcome
```

This uses ordinary FK/unique semantics and an actual insert-first writer helper. It is a source-level possible cycle, not an executed reproduction. Either participant can be the victim. A later SELECT NOWAIT is never reached soon enough to prevent the cycle. A positive timeout does not determine the victim.

## Narrow owner-state-specific candidate

Evaluate the following Health-only preparation; do not change shared writers:

1. No held motorcycle/catalog/output row locks at entry.
2. Acquire the owner user row FOR KEY SHARE NOWAIT, after confirming it exists.
3. Acquire `sync_owner_state` in SHARE ROW EXCLUSIVE NOWAIT.
4. Perform the existing INSERT ON CONFLICT DO NOTHING.
5. SELECT owner state FOR UPDATE NOWAIT.
6. Retain these locks for the chosen phase, or finish a separately acknowledged bootstrap and reacquire/revalidate state in the later protected phase.

Reason: the owned user key lock is compatible with Health's own FK check and excludes parent key deletion/update; the owner-state relation gate conflicts with another transaction's insertion/update/deletion ROW EXCLUSIVE before Health enters unique checking. Existing DML causes NOWAIT rejection, not an inserted-row wait. Existing read-only tuple lockers are handled by the explicit NOWAIT SELECT. Already-held compatible locks by the same transaction do not deadlock against itself.

This removes the demonstrated user↔owner-unique cycle **under the declared standard constraint behavior**. Merely moving initialization to a separate transaction without these protections would not suffice: a user-first writer could still oppose its INSERT/FK.

Costs/limits: relation-wide owner-state contention, including unrelated owners; it is not a universal coordinator, but it is not per-owner isolation either. It is a proposed targeted alternative, not an activated guarantee. Integration with subsequent catalog/output/source acquisition must not introduce a new wait while these locks are held. Trigger/constraint alterations and capability of old issuers remain part of the complete-graph gate.
