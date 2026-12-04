# 4F — Receipt linearization

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

Paths below are relative to artifacts/api-server/src unless qualified. This report distinguishes committed visibility from current authorization. It does not define receipt “ownership” as possession of a current motorcycle: I references U, not O/P/E.

Visibility schedules use ordinary PostgreSQL READ COMMITTED statement snapshots and immediate declared constraints. These writer callbacks do not specify a different isolation level; separate read-only Health/evidence projections do specify repeatable read. No connection was made to attest deployed defaults. Under stronger isolation, additional serialization failures must be included rather than assuming a second read sees a later commit. The design is not approved under either an unexamined isolation override or the stated default model.

## Current protocol and limits

`routes/sync.ts:69–102` performs INSERT ON CONFLICT DO NOTHING, then, on conflict, a **separate ordinary SELECT** of hash/response. The unique-index arbitration and the response read are different events. The current implementation does not lock a completed response until HTTP delivery. There is no single source-established atomic “replay plus authorization” event.

Initial status is already applied and response is `{}` before domain execution. Only transaction commit makes the finished response visible to other transactions. A plain absence read cannot detect pending insertion. No status polling or pg_locks inference is admissible.

Current equivalents: `ride.ts:140–156`, `garage.ts:299–313,874–888`. Maintenance is different: O/access/W/QR/P/state/mileage/catalog precede I (`maintenance.ts:348–390`). Transfer has early nonlocking replay plus sorted-owner locked recheck (`ownership.ts:415–464`). A generalized fast path cannot replace these distinctions.

## Candidate definitions

* **R-A:** old prechecks; ordinary exact I SELECT; hit returns/mismatches; miss O then atomic I claim and original suffix.
* **R-B:** same, but visible-hit SELECT FOR UPDATE, terminal on hit. Missing row is not reserved.
* **R-C:** old prechecks; old atomic I claim in a probe transaction. Existing receipt uses the old hash/response protocol. Newly inserted probe is rolled back with no domain action; only then start O→atomic I claim→original suffix in one final transaction. No committed placeholder. This is the most faithful *existing-hit* option, not equivalent overall.
* **R-D:** ordinary probe then O then second read and atomic claim. Second read is insufficient alone; atomic claim remains mandatory. An early-hit version is R-A; requiring O even on hits changes stable replay.
* **R-E:** bounded savepoint form of R-C: claim after savepoint, return old replay on conflict; on insertion roll back to savepoint before O, then claim again. No retained probe I/FK locks may survive rollback. This avoids a second committed transaction but not the release/reclaim interval. It is proposed SQL choreography, not an existing helper or proven implementation.

## Candidate comparison

| Dimension | R-A | R-B | R-C | R-D | R-E |
|---|---|---|---|---|---|
| Replay observation point | First SELECT snapshot | Successful tuple acquisition/read | Original unique arbitration then ordinary response read | First hit or post-O read, depending variant | Same as C on existing hit |
| Pending insertion | Invisible, indistinguishable from absence | Also invisible | Unique claim waits outcome | First/second read can miss pending insertion | Same as C |
| Pending I deletion | May return old committed row | Waits; committed deletion can yield no row | Old claim waits outcome; then SELECT or new claim/FK | Early hit same A; otherwise O waits deleter | Same C until release/reclaim |
| Pending redaction | May return old response | Waits for updated row or rollback | Exactly original claim/read arbitration, not delivery-time freshness | First/second snapshot selection | Same C on hit |
| Stable replay touches O? | No | No | No | No if early-hit; yes if mandatory recheck | No |
| Concurrent duplicate miss | Serialized at O/atomic I | Same | Probe winner rolls back; final winner may differ | Atomic final claim needed | Same release/reclaim race |
| Same key/different body | Visible mismatch before O; late mismatch after O | Same plus tuple waiting | Old mismatch on hit; late final mismatch after O | Variant-dependent | Same C |
| U missing | Fresh O/I cannot satisfy FK | Same | Probe new I can fail U FK before O | O/FK failure may precede receipt result | Same C |
| O missing, U present | Hit legal without new O | Same | Same | Mandatory recheck initializes O | Same C |
| Wait resources | Miss O then I then domain P/etc | Hit I; miss O/I/domain | Probe I/UF; release; final O/I/domain | O/I/domain | Probe I/UF; rollback; O/I/domain |
| R1/R2 retained? | Fresh ordering cuts only if all five callbacks change | Terminal hit no I→O continuation | Cut only if probe locks actually released | Cut if no pre-O reservation retained | Savepoint release is essential |
| Old visible response after concurrent logical deletion? | Yes, at an earlier committed snapshot | Can return before later deletion commits, not after already-committed deletion at acquisition | Old protocol itself has claim/read gap; no promise of delivery-time authorization | Variant-dependent | Same C |
| Double fresh execution | Excluded only by final atomic I/domain/response transaction | Same | Same; probe performs zero domain actions | Second SELECT alone does NOT exclude | Same |
| Auth changes | None allowed | None allowed | No repeated provider/auth side effect as retry | None allowed | None allowed |

All five preserve keys/hashes only if they reuse exact route constructors. None changes A→B→A receipt identity; current route gates still decide whether the old response may be returned.

## Critical counterexamples

1. **Late receipt:** probe absent; original claimant commits; another transaction wins O. A/B/D now wait O before discovering available replay/mismatch. C/E can experience the same sequence after relinquishing a fresh probe. Keeping I during O instead restores R1/R2.
2. **Deleting receipt:** DELETE has not committed. A reads pre-delete committed receipt immediately. Current INSERT conflict resolution waits the deleting transaction. B/C can wait, but after committed deletion the parent can be gone. Neither has authority to recreate it.
3. **Response redaction:** the current claim followed by ordinary SELECT is not a guarantee of seeing the most recent response at return time. B is stronger and can block where current code would read a prior version; A may observe earlier than current claim/read. Neither strengthening nor weakening is automatically compatible.
4. **Claim/read gap:** a conflict can be established, then concurrent deletion can remove I before the subsequent SELECT. Sync treats missing prior as hash mismatch (`98–99`); several ORM callers dereference prior directly. Do not silently turn this into a fresh command or uniform 404.

## Route binding

Sync mutate keeps preclaim immutable/evidence/authority checks, replay-only evidence checks and fresh-only clearEpoch equality (`135–198`). Clear (`533–575`) has no caller-epoch equality: fresh clear increments once and replay does not. Ride keeps original-body hash, authority and recordedAt validation, P-before-existing-session and official mileage suffix. Motorcycle-create keeps optional I/no-I behavior and capacity/configuration/identity validation. Legacy ride keeps its separately committed access preflight and payload checks before the actual callback. Maintenance retains current access/state before replay. Photo, history, components and credentials are not given a new early replay shortcut.

**Disposition:** no fully equivalent candidate selected. R-C/E improve old-hit arbitration but require a product-level decision about the released-claim interval and late-replay/error precedence. This is a bounded unresolved contract, not a missing PostgreSQL connection or reason for BLOCKED.
