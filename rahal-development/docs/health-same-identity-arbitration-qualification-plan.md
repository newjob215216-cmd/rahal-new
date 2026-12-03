# Fail-fast same-identity arbitration — qualification plan

## Decision and scope

**Recommendation B: Owner coordination requires a narrower supporting mechanism.**

The existing owner row is sufficient to exclude concurrent same-owner Health creators **after successful acquisition**. It is not sufficient to make all subsequent dependency acquisition, reconciliation, lookup and persistence fail-fast.

**Final gate status: BLOCKED.** This plan is complete; transaction-wide qualification is not. No production changes or tests are authorized by the plan. No allocator redesign is proposed: opaque random UUIDs, current uniqueness definitions and ON CONFLICT remain unchanged.

Source paths below are relative to artifacts/api-server/src unless otherwise stated. No concurrency scenarios or new runtime qualification were executed for this report.

## 1. Existing exclusion and proposed boundary

Current production has one insertion implementation: `routes/healthIntelligence.ts:173–207`. It calls `lockGarageOwner` before access checking, snapshot lookup, snapshot insertion and category insertion. The helper currently initializes the row with UPSERT and then takes a blocking row lock (`lib/garageAccess.ts:178–181`).

The proposed Health-specific acquisition must not call that initializing helper:

```sql
BEGIN ISOLATION LEVEL READ COMMITTED;
LOCK TABLE public.sync_owner_state IN ROW SHARE MODE NOWAIT;
SELECT owner_id
FROM public.sync_owner_state
WHERE owner_id = $1
FOR UPDATE NOWAIT;
```

This is proposed SQL, not executed SQL. Pinning READ COMMITTED is a proposal, not a claim about the deployed default. Final qualification must verify the actual transaction isolation and driver behavior.

* Existing unlocked row: exclusion succeeds.
* Row/relation conflict: confirmed NOWAIT failure, normally SQLSTATE 55P03.
* Missing or not-yet-visible coordination row: fail immediately; no INSERT, UPSERT, polling or retry.
* Missing coordinator maps to LOCK_UNAVAILABLE with reason COORDINATOR_MISSING; it must not be misreported as a PostgreSQL contention error.
* Connection failure is INFRASTRUCTURE_FAILURE, not presumed contention.

Required source/catalog relation preclaims may precede O in the approved deterministic acquisition order. They must all be NOWAIT. Do not add O-first ordering to some paths and catalog-first ordering to others without qualifying the complete sequence.

### Supporting protection

Before reconciliation, protect the complete previously identified scope:

1. The five catalog tables using compatible SHARE NOWAIT locks in fixed order.
2. All required relation modes for scoped reads, reconciliation and output DML, acquired NOWAIT rather than relying on implicit blocking acquisition or later upgrades.
3. Existing owner coordinator, user parent, all owner motorcycle rows and billing rows, and all target ownership/maintenance/history rows with NOWAIT.
4. Target owner, active/not-deleted state and ownership epoch, validated under protection.

Do not filter protection to only visible Health history or the first N records. The loaded result can remain limited; the protected set must cover possible entrants, corrections, tombstones and non-key updates.

No global output-exclusion lock is proposed. Compatible output relation modes do not serialize unrelated INSERTs. Native FK insertion/reparent protection and complete existing child-row protection require the previously specified deployment checks.

## 2. Two equivalent same-owner requests

Let H1 and H2 have equal owner, motorcycle, calculation version, fingerprint, admitted canonical material and epoch.

1. Both can capture/compute a candidate outside the protected transaction and allocate unrelated candidate UUIDs.
2. Each begins its own pinned transaction and acquires the required nonblocking protection.
3. At most one holds O at a time.
4. If H2 attempts O while H1 holds it, H2 fails LOCK_UNAVAILABLE and rolls back immediately. It never reaches reconciliation, output lookup, INSERT or conflict arbitration.
5. H1 obtains all remaining protection, revalidates authorization, admission and complete canonical equality, then reaches lookup/persistence.

The loser at O performs **no application-table writes**. SELECT FOR UPDATE can have PostgreSQL physical tuple/WAL effects; “no writes” here means no committed domain-data mutation, not no physical I/O.

Preallocated UUIDs are harmless abandoned candidates. They are neither reservations nor identity claims.

“Exactly one may proceed” means during overlapping ownership of the exclusion lock. If H1 commits before H2 tries O, H2 can subsequently acquire O and reuse the committed result. This is correct sequential reuse, not a requirement to reject every duplicate request forever. Earlier dependency failures can also make both requests fail; the guarantee is at most one concurrent holder, not guaranteed success.

The current inFlight promise map (`healthIntelligence.ts:216–222`) can coalesce same-process callers before they become separate attempts. Such callers share one transaction rather than form a winner/loser pair. Do not silently remove coalescing or claim it provides cross-process exclusion.

## 3. Cross-owner and motorcycle scope

| Case | Required behavior |
|---|---|
| Same owner, same motorcycle | Shared O; concurrent contender fails before insertion |
| Same owner, different motorcycle | Shared O; intentional owner-level serialization because billing and access reconciliation are owner-wide |
| Multiple motorcycles under one owner | Protect all owner bikes before reconciliation; never claim this is per-bike-only exclusion |
| Different owners, different motorcycles | Different O/U/local rows; compatible catalog SHARE and output relation modes. Neither Health attempt should fail merely because the other is running |
| Different owners, same motorcycle | Not independent work. Validate the current owner/epoch; reject unauthorized work rather than promise concurrent persistence |
| Deleted/inactive target | Reject under protected authorization/lifecycle checks; an old candidate does not grant access |

A target discovered to belong to another owner must not be treated as an authorized current target merely because the caller acquired its own O. Transfer makes “different owner” and “unrelated owner” different concepts.

Global indexes still use internal database synchronization. They are not a reason to install global output serialization; the accepted UUID adjudication remains closed. Unrelated work may share infrastructure latency, but must not contend on an intentionally introduced exclusive global Health gate.

## 4. Remaining operations and hidden waits

Every failure transitions the whole attempt to rollback. No operation below may be scheduled after that decision. Use sequential transaction control, not detached promises or Promise.all that continues submitting SQL after failure.

| Operation | Wait/cycle risk | Qualification and placement |
|---|---|---|
| Snapshot lookup | Implicit relation conflict; MVCC absence does not reserve a key | Preclaim relation mode. Keep authoritative lookup after exclusion and revalidation |
| Snapshot INSERT / semantic index | ON CONFLICT can wait if a competitor actually reaches insertion | Prove all current production creators are excluded before insertion. Do not move INSERT before exclusion |
| Category INSERT | Membership/FK checks; abnormal PK conflicts | Winner-only insertion and same-transaction parent. Retain accepted UUID allocation; no new collision-driven gate |
| FK enforcement | Parent row/relation wait | Already hold relevant parent protection and relation closure before DML; do not defer acquisition until insertion |
| Triggers | Any additional trigger may read/write further dependencies | Committed Health mutation triggers act on UPDATE/DELETE, not ordinary insertion. Qualify deployed native/additional/deferred triggers; do not assume arbitrary work is absent |
| Access reconciliation | Updates owner bike classifications; can wait on rows or relation upgrade | Protect full billing/bike scope first. Existing helper writes at garageAccess.ts:82–94. Moving it outside protection creates a race and changes commit semantics |
| Delete/purge interaction | Output deletion and motorcycle/catalog locks can extend a cycle | Protect target M and full dependency scope NOWAIT. Retention purge is M-first, not O-first |
| Final canonical reload/comparison | Reads need relation protection; pure comparison has no database wait | Same tx throughout. Preserve approved asOf/time-scope semantics; do not silently recompute with a new numerical timestamp or introduce retry |
| COMMIT | Storage/WAL/replication waits; possible deferred work | No COMMIT NOWAIT. Keep locks through commit; releasing exclusion first reopens the race. Qualify deferred work separately and preserve UNKNOWN acknowledgment semantics |

Owner-only NOWAIT is demonstrably insufficient: after acquiring O, current resolveAccessibleMotorcycle can call reconciliation UPDATE on a motorcycle held by another transaction. Those UPDATEs do not inherit NOWAIT. This violates the no-wait requirement even without demonstrating a closed deadlock cycle.

Moving only expensive pure calculation before exclusion is safe as a candidate-generation optimization, provided protected revalidation can invalidate it. Moving authoritative lookup, reconciliation or persistence outside exclusion is not a safe workaround.

## 5. Deletion, purge and transfer matrix

Sources: garage.ts:166–184 (retention purge), garage.ts:802–803 (explicit output cleanup), account.ts:511–516 (account deletion owner lock), ownership.ts:415–468 (transfer locks and new epoch).

| Case | Waiting/failure and authority result |
|---|---|
| A. H holds O; same-owner deletion starts | Coordinated deletion may wait on O. H must acquire any remaining dependencies NOWAIT, not wait back on the deleter. Commit/rollback releases O. Authorization remains valid at the protected linearization point; no claim that a response stays current forever after release |
| B. Deletion already holds a dependency | H fails acquisition immediately and rolls back. A deleter temporarily waiting for an earlier H lock must be released by that rollback; no reciprocal H wait is allowed |
| C. Winner disappears before loser lookup | An O-acquisition loser has **no lookup**. A defensive-conflict path must not return a vanished result. Under qualified O/M protection, current supported deletion paths should be excluded; absence indicates failed assumptions and yields a typed failure |
| D. Same-epoch winner deletion | Epoch equality alone does not protect existence. M/deletion protection is required. A disappeared winner is never replaced by latest-row fallback |
| E. A→B transfer | Existing transfer coordinates both owners and locks M. If transfer owns required protection, H fails; if H owns it, transfer can wait. Recheck current owner and exact epoch under protection. Wrong-owner/epoch candidate is INVALIDATED_BY_AUTHORIZATION_CHANGE |
| F. Account deletion | U/O/M protection must cover deletion's user and dependency effects. H fails on prior conflicting ownership; if deletion waits behind H, H must not wait back. A missing/deleted account denies authorization |
| A→B→A | Owner ID returning to A does not restore the old epoch. The old candidate is invalidated even if current owner and numerical Health happen to match |

With the complete proposed closure, no Health-created reciprocal lock wait should make an unrelated writer a victim. With owner-only protection, that property is not established. A source plan is not an executed proof of every runtime trigger or deletion path.

## 6. Same-identity conflict path

For cooperating same-owner production creators, the normal path after successful exclusion is:

* Earlier creator committed: protected lookup finds its result.
* Earlier creator rolled back: lookup is empty; current holder may insert.
* Earlier creator still holds O: this attempt could not have reached lookup.

Thus normal overlapping creators should not arbitrate at the semantic INSERT. ON CONFLICT remains defensive database protection, not the nonblocking mechanism.

Current code is `healthIntelligence.ts:194–206`: targeted DO NOTHING, intermediate winner lookup, category insertion only when `inserted`, and final epoch-scoped persisted lookup. The intermediate lookup omits epoch; final persisted lookup includes it. Do not promote an intermediate candidate into an authorized response.

**Proposed defensive outcome:** if INSERT unexpectedly returns no row after protected absence was established, abort the attempt with ADMISSION_UNAVAILABLE, reason SAME_IDENTITY_EXCLUSION_UNPROVEN. Do not automatically look up a winner, retry, or select latest. This changes defensive-path handling only if later authorized; ON CONFLICT itself remains unchanged.

This removes a subsequent lookup, **not any wait the INSERT already incurred**. Safety must be proved before INSERT, not inferred from the eventual no-row result.

Under explicitly qualified READ COMMITTED, a lookup issued after an earlier creator committed can see that creator. Under stronger isolation, do not assume the same visibility; serialization failures or older snapshots change reasoning. The actual isolation must be verified in future qualification, not inferred from PostgreSQL's usual default.

Committed snapshot/category creation is atomic in the current transaction. Existing production readers do not constitute competing creators. Unknown external or mixed-version creators are deployment qualification assumptions, not newly invented writers or an excuse to redesign UUIDs.

## 7. Internal outcomes

No HTTP mapping, automatic retry or fallback is selected.

| Outcome | Meaning |
|---|---|
| VALID_FOR_PERSISTENCE | All required protection held; complete admission, equality, time-scope, access and epoch checks pass. Not a declaration that COMMIT succeeded |
| LOCK_UNAVAILABLE | Required exclusion/dependency could not be acquired immediately; includes separately identified missing coordinator. Roll back; no output |
| INVALIDATED_BY_HEALTH_INPUT_CHANGE | Protected admitted material differs from candidate; discard candidate without automatic recalculation |
| INVALIDATED_BY_AUTHORIZATION_CHANGE | Owner, epoch, access, account or lifecycle eligibility no longer permits the candidate |
| ADMISSION_UNAVAILABLE | Canonical/provenance/runtime prerequisites cannot be proved; also unexpected no-row defensive conflict after protected absence |
| DEADLOCK | Confirmed 40P01; a qualification failure of the no-wait design, not successful yielding |
| TIMEOUT | Confirmed deadline/cancellation condition; not evidence that Health created no wait edge |
| INFRASTRUCTURE_FAILURE | Connection/driver/rollback/commit acknowledgment failure; preserve stage and known/unknown transaction outcome |

On commit acknowledgment loss: commitState UNKNOWN, no definite success or definite non-persistence. On failed rollback acknowledgment, do not claim locks already released; confirm cleanup independently or dispose the connection appropriately. SQLSTATE 55P03 alone is not enough to distinguish NOWAIT from lock_timeout; record statement/mode.

## 8. Future controlled-session qualification — DO NOT RUN NOW

Use independent H1/H2/writer/observer connections; trace backend PIDs and attempt IDs. Deterministic controller barriers establish ordering. Observe pg_locks, pg_blocking_pids(), SQLSTATE, SQL execution milestones and committed rows. Keep the blocker held until H has failed or incorrectly blocked. Polling absence alone does not prove no transient wait; pair observations with statement ordering and the static exclusion argument. No sleep-only proof.

| # | Scenario / required assertion |
|---|---|
| 1 | Same-owner equivalent: H1 holds O; H2 fails before any output SELECT/INSERT or reconciliation DML |
| 2 | Same-owner different motorcycle: same owner-level exclusion; no hidden per-bike bypass |
| 3 | Unrelated owners: hold both at post-exclusion barriers concurrently; both can progress without a global Health gate |
| 4 | Coordinator missing: no initialization SQL; LOCK_UNAVAILABLE with missing-state reason; no output writes |
| 5 | O already held: immediate failure while holder remains paused |
| 6 | Winner commits: a separately started later attempt sees and reuses it under qualified isolation; the failed contender is not retried |
| 7 | Winner rolls back: no partial snapshot/categories; a later independently initiated attempt may insert |
| 8 | Winner deletion: exercise both coordinated deletion and retention purge; deletion excluded or H fails. Deliberately broken protection must never produce fallback |
| 9 | Account deletion: both acquisition orders; user/account removal prevents stale authorized return |
| 10 | A→B: old candidate cannot persist/reuse under B's epoch |
| 11 | A→B→A: exact epoch comparison rejects the original A candidate |
| 12 | Semantic-index conflict: distinguish normal production schedule (must not reach contested INSERT) from deliberate bypass injection (detect broken participation). Merely returning no row is not a pass if INSERT waited |
| 13 | Category conflict: ordinary contenders never both insert for one snapshot. Deliberately injected duplicate membership/constraint failure rolls back the whole output transaction; do not reopen allocator policy |
| 14 | FK/trigger interaction: preheld parent, insertion/reparent-in/out, child update and relevant native/custom/deferred trigger paths. No unqualified acquisition |
| 15 | Commit acknowledgment failure: observer determines actual DB outcome separately; caller remains UNKNOWN with no retry |
| 16 | Equivalent across processes: bypass in-memory coalescing; exclusion still holds. Separately verify same-process callers share one attempt where current coalescing applies |
| 17 | Existing writer holds dependency first: H's later acquisition fails; writer is never selected as victim because H waited |
| 18 | Existing writer holds O: Health fails before helpers with initialization/reconciliation/persistence side effects |

Every applicable scenario asserts: no stale output; no failed-attempt committed reconciliation; no automatic retry/fallback; no partial output; no unauthorized/cross-epoch result; no writer victim caused by an H wait edge. Record qualifying database/schema/trigger/isolation versions. Do not manufacture deployment proof from a disposable test result.

## 9. Design comparison

| Property | A. Current blocking O | B. O NOWAIT only | C. O NOWAIT + existing defensive conflict handling | D. Proposed scoped supporting closure |
|---|---|---|---|---|
| Same-owner creator exclusion | Yes while O held | Yes | Yes | Yes |
| Unrelated owners | No owner-global gate | Same | Same | Compatible catalog/relation locks; disjoint local rows |
| Hidden waits | Initialization, dependencies, DML | Dependencies/DML remain | INSERT can wait despite DO NOTHING | Must prove absence of normal conflicting acquisitions across complete closure |
| Writer safety | Deadlock victim not controlled | Not established | Not established by conflict handling | Conditional on full closure; future qualification required |
| Stale-write safety | Earlier calculation is not fully source-revalidated | No improvement by O alone | Conflict lookup is not freshness proof | Complete protected canonical comparison required |
| Deletion safety | Owner-coordinated paths only; M-first purge needs attention | Same | Same | O/U/M and dependency protection plus epoch/access checks |
| Scope | Existing code | Health-specific acquisition | Route defensive handling | Proposed four Health files; no demonstrated need to change all writers |
| Isolation dependence | Must establish actual isolation | Still necessary | Critical for winner visibility | Propose explicit READ COMMITTED; verify it |

The supporting design is not a new global arbiter. It combines existing native parent/child protections with fail-fast acquisition and restricts the defensive failure path.

## 10. Remaining gate

Static source establishes O as the normal same-identity exclusion point. It also disproves owner-only NOWAIT as a complete no-wait solution.

Before implementation authorization, qualify the exact supporting relation/row/trigger closure, all deletion/transfer interactions, and actual isolation/commit behavior against the proposed sequence. The future controlled-session plan is supplied, not run. Do not label the transaction-wide property proved merely because the same-identity creator argument is proved.

Keep the provisional scope: healthIntelligence.ts, maintenance.ts, new healthFreshness.ts and healthCanonicalAdmission.ts. No schema, UUID, ON CONFLICT, frozen V9, Option B or timestamp-policy changes are authorized.

**BLOCKED**