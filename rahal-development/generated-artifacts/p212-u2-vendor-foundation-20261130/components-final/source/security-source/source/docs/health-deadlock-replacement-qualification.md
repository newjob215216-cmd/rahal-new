# Health deadlock replacement — design qualification only

## Decision

**B. Design 4 is still insufficient; another design is required.**

**BLOCKED — no implementation authorization.**

Design 3 is rejected. This report evaluates a narrower Design 4:

1. Require an existing owner-coordination row; never initialize it in Health.
2. Acquire explicit relation protection and complete scoped source-row protection with NOWAIT.
3. Run existing access reconciliation only after protecting everything it can update.
4. Serialize same-motorcycle output creation through existing owner/motorcycle rows, not a new global output mutex.
5. Reload, compare complete admitted canonical material, check access/epoch, then reuse or insert.

This removes several wait sources but does not close global primary-key arbitration. No global output serialization, universal advisory participation, schema change, or identifier-policy change is assumed.

The finding is not that every narrower solution is impossible. A separately qualified, collision-free output-identifier scheme could change the conclusion. It has not been established here.

Evidence is static source/migration inspection, building on the preceding qualification. No new runtime database inventory or concurrency campaign was executed. Source paths below are relative to artifacts/api-server/src unless otherwise stated.

## 1. Owner coordination

Current Health calls `lockGarageOwner` at `routes/healthIntelligence.ts:186`. The helper inserts sync_owner_state with ON CONFLICT DO NOTHING, then locks the row (`lib/garageAccess.ts:178–181`). Both steps can wait; NOWAIT on only the SELECT leaves the UPSERT unprotected.

Account initialization already creates the coordination row (`routes/account.ts:95–116`); migration also initializes and locks it (`234–236`). These are existing account behaviors, not Health prerequisites guaranteed by a foreign key from every user.

| Alternative | Wait/race analysis | Account/writer effect | Conclusion |
|---|---|---|---|
| A. Existing row required | Preclaim sync_owner_state relation NOWAIT, then SELECT FOR UPDATE NOWAIT. If an insertion is uncommitted, its row may be invisible: fail, do not initialize or wait. A committed row being updated/deleted must be acquired immediately or rejected. A successful row lock protects it through the attempt. | Account creation remains unchanged. Legacy/partially initialized accounts can lose current-Health availability until normal account lifecycle establishes the row. No writer change required. | **Recommend A.** Missing coordination is a distinct failed prerequisite, not a successful lock and not a reason to retry. |
| B. Pre-initialize outside Health | Moving UPSERT to an earlier transaction does not make it non-blocking. If Health calls/waits for that initializer, it has merely moved the wait. A readiness check can race with deletion; protected reacquisition remains necessary. | Independent normal account initialization may continue as today; Health must not trigger or wait for it. | Safe only as ordinary account lifecycle plus A, not a new non-blocking initializer. |
| C. Advisory try-lock / alternative mutex | pg_try_advisory_xact_lock is non-waiting for its advisory key, but existing writers do not automatically honor that key. It does not replace the coordination row, FK protection, or native row locks. | Replacing existing coordination would require participation proof and potentially writer changes. | Not a replacement. Redundant advisory locks do not solve missing rows. |

Proposed Health-only acquisition, not executed:

```sql
LOCK TABLE public.sync_owner_state IN ROW SHARE MODE NOWAIT;
SELECT owner_id FROM public.sync_owner_state
WHERE owner_id = $1 FOR UPDATE NOWAIT;
```

An empty result fails this attempt without initializing anything. A confirmed NOWAIT conflict is 55P03. Preserve account behavior; do not change garageAccess.ts merely to impose Health's stricter prerequisite.

## 2. Output uniqueness and visibility

Committed DDL (`lib/db/migrations/0012_phase9_health_snapshots.sql:1–48`) and schema (`lib/db/src/schema/rahal.ts:1600–1642`) establish four unique domains:

| Domain | Key | Protection consequence |
|---|---|---|
| Snapshot primary key | health_snapshots.id | Global across motorcycles and owners |
| Snapshot input identity | motorcycle_id, calculation_version, input_fingerprint | Per motorcycle, but **does not independently include ownership_epoch** |
| Category primary key | health_category_results.id | Global across snapshots and owners |
| Category membership | snapshot_id, category_id | Per parent snapshot |

The snapshot-to-motorcycle and category-to-snapshot relationships are FKs, not additional unique constraints. ownership_epoch is stored text; do not invent an ownership-epoch FK. Lookup predicates and nonunique lookup indexes do not reserve absent keys.

`persisted()` filters epoch (`routes/healthIntelligence.ts:167–170`); INSERT conflict handling and its winner lookup use the three-column input key (`196–201`). The existing route's epoch-aware lookup and epoch-less conflict target must not be conflated. A replacement must refuse any conflicting winner whose epoch/admitted identity/access cannot be proved; it may not bridge historical identity merely because a SQL uniqueness key matched.

PostgreSQL behavior:

* An uncommitted conflicting unique entry can make INSERT wait for the competing transaction. Speculative insertion can also require arbitration.
* ON CONFLICT DO NOTHING can wait before deciding whether to do nothing.
* Plain MVCC lookup can return no row while a concurrent insertion is uncommitted. That absence grants no reservation.
* Ordinary same-owner Health requests currently serialize at O; different application processes are not protected by the in-memory promise map alone.
* Under complete O/M protection, same-motorcycle cooperative insertions cannot race, but unrelated motorcycles still share global PK namespaces.
* Concurrent category inserts can conflict on either their global IDs or the parent/category key. Holding a motorcycle row does not reserve an unrelated category ID.

These are logical database behaviors, not newly executed test results.

### Candidate mechanisms

| Candidate | What it establishes | Remaining gap / semantic cost |
|---|---|---|
| A. Advisory identity try-lock | Serializes only participants using exactly the same key/protocol | Current insertion/deletion paths have no such protocol. Nonparticipants still race. Global ID conflicts need separate keys; existing rows and absent keys remain relevant. Universal adoption cannot be assumed. |
| B. Pre-reservation | A successful durable reservation can establish an allocation right | Its INSERT/unique constraint can itself wait. No existing per-output reservation schema/protocol was established. Reserving outside the transaction also requires crash cleanup and renewed freshness proof. Moving the wait is not removing it. |
| C. Existing O/M parent serialization — Design 4 | Excludes cooperating same-motorcycle creation; protects parent existence and current source scope | Does not exclude cross-owner global PK conflicts. Arbitrary SQL writers need not acquire O. FK checks alone occur too late to reserve a unique key. |
| D. Protected reuse-only | Can return a proven existing snapshot without output INSERT, after full equality/access/epoch proof | On absence, fail without retry/fallback. Safe restricted mode, but creates no new snapshots. It is not a full replacement for current Health generation; a no-result lookup is not proof that insertion would be safe. |
| E. Global output-table DML exclusion NOWAIT | Can exclude competing output DML if its full lock closure is qualified | Requires global serialization of output writers. **Rejected by this brief's constraint**, not proposed as Design 4. |
| F. Collision-free scoped IDs in existing text columns | Could reduce global PK conflicts to already-protected same-motorcycle identity if encoding is injective and namespace separation is proved | Requires proof about existing IDs, every producer, mixed rollout, collation/index semantics, key length, purge, and deterministic category derivation. UUID improbability or a digest is not an injectivity proof. Not qualified or authorized here. |

For A–C and F, the complete set of requested guarantees is **not proven**: no hidden wait and no writer victim remain open; database uniqueness still prevents committed duplicate keys but can do so by waiting. Freshness must independently come from source protection, not the allocation mechanism. D avoids output races by refusing insertion, but changes functionality. E fails the no-global-serialization requirement.

## 3. Full wait-source audit

| Operation/source | Blocking source and blocker | NOWAIT / alternative | Semantic consequence |
|---|---|---|---|
| Explicit catalog protection | Conflicting catalog DML/DDL or lock request | LOCK TABLE ... SHARE NOWAIT in fixed order | Health rejects contention; no partial-group continuation |
| Scoped SELECT FOR UPDATE | Other transaction owns a required row | FOR UPDATE NOWAIT; complete sets, no SKIP LOCKED | Reject, do not calculate from a partial set |
| Implicit SELECT relation locks | Incompatible relation holder/DDL | Preclaim required relation modes NOWAIT | Row NOWAIT alone is insufficient; relation/index/schema closure must be qualified |
| UPDATE reconciliation, garageAccess.ts:60–100 | Bike row writer; relation upgrade; any applicable constraints/triggers | Preclaim motorcycle write mode and all owner bikes before calling helper | Preserve reconciliation; no unprotected row selection followed by UPDATE |
| INSERT/UPSERT owner helper, garageAccess.ts:178–181 | Unique competitor or FK parent | Avoid entirely under A | Missing coordination now fails instead of being created by Health |
| Included-entitlement UPSERT, garageAccess.ts:132–145 | Unique/FK conflict | Keep garageAccessState/assertGarageCapacity outside Health path | Current resolveAccessibleMotorcycle does not call this UPSERT |
| Final source SELECTs, maintenance.ts:59–204; healthIntelligence.ts:80–131 | Relation locks; ordinary MVCC reads do not wait merely for an uncommitted row | Same pinned tx, protected relations and complete sources | No changes to selection, corrections, ordering, or limits |
| Snapshot lookup, healthIntelligence.ts:167–170 | Relation acquisition; not unique-key reservation | Protected relation; validate full result | Empty lookup cannot justify an allegedly nonblocking INSERT |
| Snapshot INSERT/ON CONFLICT, healthIntelligence.ts:196–201 | Uncommitted/speculative unique competitor; FK parent | No INSERT NOWAIT. Parent locks close parent-row wait only | Design 4 does not close global PK arbitration |
| Category INSERT, healthIntelligence.ts:202–205 | Global PK or membership competitor; snapshot FK | Own new parent avoids another transaction owning that parent; does not solve PK arbitration | Remaining cycle is possible without new output protection |
| FK enforcement, migration 0012:3,27 | Incompatible parent row/relation protection | Already-held correct parent locks plus relation closure | Do not rely on deferred parent checks to exclude earlier unique conflicts |
| Health DELETE | Not part of ordinary Health persistence | No new delete proposed | Existing purge is a competing writer, not a helper to invoke |
| Triggers, migrations 0012:44–48 and 0036:5–15 | Health mutation triggers raise on UPDATE/DELETE, except authorized purge; native FK triggers acquire protection | No locking-query body in those mutation triggers; inspect deployed extras/deferred work before certification | Static DDL does not prove an unchanged runtime trigger inventory |
| ID/default allocation | randomUUID at healthIntelligence.ts:181,204; now()/JSON defaults | No sequence used in this path | Random allocation does not exempt IDs from unique checks |
| Helpers / transactions | A root pool call could block on protection held by its own outer transaction | Inspected loaders/access helpers use supplied tx; preserve that discipline | Never open a helper transaction/second connection during protected reload |
| Advisory locks | None added to current Health path | Try-lock only protects participating users of that key | Cannot replace native protection or prove nonparticipant safety |
| Canonical comparison | CPU/event-loop delay, not a database row-lock edge when pure | Keep pure and bounded | No database/network access hidden in comparison |
| COMMIT | WAL/storage/replication; possible deferred work if deployed | No COMMIT NOWAIT | Operational delay is not automatically a row-lock cycle. Unknown acknowledgment stays UNKNOWN; unqualified deferred lock work prevents a full proof |

The source loaders open no nested transaction. Installed Drizzle session.js:180–194 opens the outer transaction, commits, and attempts rollback on failure; its nested-transaction API uses savepoints. Neither facility supplies non-blocking INSERT semantics.

Generic timeout values are not a remedy. Timeouts wait first; deadlock detection may choose an existing writer before a timeout fires.

## 4. Wait-for graph for Design 4

Node H is Health; W is another transaction. Every covered acquisition follows:

```text
no conflict: acquire immediately
conflict: 55P03 → abort H → release all earlier locks
```

Existing writers may temporarily wait for locks H already owns. That alone is not a cycle. Native source insert/reparent writers can wait on H's protected parents while H continues without waiting for those writers, provided the complete lock closure actually holds.

Removing the owner UPSERT removes that outgoing H edge. Explicit relation preclaims remove the covered relation-acquisition edges. Same-motorcycle O/M serialization removes cooperative same-scope insertion competition.

**Remaining graph:**

```text
H owns uncommitted category primary key A.
W owns uncommitted category primary key B.
H inserts its next category using ID B → waits for W.
W inserts its next category using ID A → waits for H.

H → W → H
```

Different owners/motorcycles have different O/M locks, and each transaction owns its own parent snapshot. Therefore scoped parent serialization does not rule this out. The schedule requires extremely improbable UUID collisions, but an absolute guarantee cannot silently replace impossibility with improbability. This is a theoretical counterexample, not an observed incident; a future deterministic test can force IDs without changing production generation.

A second database-level schedule is an uncommitted output-key competitor waiting on H's FK parent while H waits on its unique key. Ordinary same-owner route serialization excludes that particular schedule for cooperating calls; it must not be claimed as an observed ordinary-route failure. It remains relevant when evaluating nonparticipants.

During final reload and lookup, MVCC visibility is not an outgoing transaction-lock edge by itself. Any unclaimed relation or trigger dependency is. Pure comparison contributes no database edge. Output arbitration contributes the demonstrated edge. Commit storage waits are not proof of a cross-transaction lock cycle, but neither are they instantaneous; runtime/deferred-work qualification remains necessary.

**Conclusion:** the requested no-cross-transaction-cycle proof fails before reaching commit. No full wait-free claim is made.

## 5. Writer compatibility

No writer changes are proposed. Native FK and row/table protection, not universal new-protocol participation, must enforce the source boundary.

| Writer family | Compatibility requirement / conclusion |
|---|---|
| Sync | Receipt/user-before-owner inversion is handled by immediate H U/O failure; do not call a blocking owner initializer |
| Ride | Can be motorcycle-first rather than owner-first; complete M NOWAIT protection is required |
| Maintenance | O/reconciliation/workshop/M paths must not induce H to acquire workshop locks; protect all maintenance records including limited-query entrants |
| History | Complete history protection includes corrections/tombstones, not just currently active rows |
| Ownership | Transfer/new owner/epoch changes require owner/user/motorcycle/ownership protection; no reuse across failed access/epoch proof |
| Billing | Protect owner billing sets and parent against insert/reparent; retain access reconciliation semantics |
| Garage | Include deletion and retention purge; retention purge is M-first (garage.ts:166–184), including output deletion before source detachment |
| Manufacturer knowledge | Catalog DML conflicts must reject H at NOWAIT; receipt/catalog ordering does not authorize waiting |
| Account | Existing initializer remains unchanged; missing state rejects H. Deletion must be excluded by U/O/M protection |
| Passport | Owner/access reconciliation callers continue unchanged; H does not acquire share-resource locks |
| Media/scanner | Existing multiphase work is not rolled back merely because another database transaction aborts; H must not rely on choosing these writers as victims |
| Listings | Existing owner/access paths remain; no new listing/advisory participation assumed |
| Access reconciliation | Invoke only after complete billing/bike protection; no skipped writes or limited bike set |

Same-owner output cooperation is established by the current route's owner helper, not assumed for arbitrary SQL or all future producers. A new advisory output protocol would explicitly require participation verification and is not adopted.

## 6. Correctness retained as mandatory

Design 4 does not weaken any of the following to obtain lower contention:

* Full admitted Health input equality under source protection, not generic revision equality.
* Maintenance/evidence selection and all possible limited-query entrants.
* Corrections, tombstones, and complete history composition.
* Catalog applicability and all relevant catalog tables.
* Authoritative mileage and current motorcycle state.
* Ownership epoch and independent current access.
* Deletion and parent/child membership stability.
* Existing snapshot uniqueness and immutable historical snapshots/fingerprints.

Parent locks prevent relevant native-FK insertion/reparent-in after acquisition; complete child locks protect non-key updates, deletes, and reparent-out. Missing/incompatible protection fails the whole attempt; it does not justify ignoring a dependency.

On failure: no result, no persistence from this attempt, no snapshot fallback, no automatic retry, rollback all attempt writes. A confirmed NOWAIT conflict yields typed LOCK_UNAVAILABLE. Missing coordination is a distinct failed prerequisite, not fabricated contention. Lost connection/rollback acknowledgment requires infrastructure-failure semantics; lost commit acknowledgment is UNKNOWN, not definite non-persistence. No HTTP mapping is chosen.

## 7. Design comparison

| Criterion | 1: broad blocking | 2: scoped blocking | 3: explicit NOWAIT, rejected | 4: existing coordinator + relation preclaims + parent serialization |
|---|---|---|---|---|
| Deadlock safety | Not guaranteed | Not guaranteed | Hidden edges remain | Output uniqueness edges remain |
| Hidden waits | DML/FK/unique/commit | Same, plus scoped acquisition | Explicit row/table waits reduced | Owner initialization removed; covered relation waits removed; unique waits unresolved |
| Writer safety | Writer can be victim | Writer can be victim | Not proven | Not proven absolutely |
| Stale-write protection | Possible with complete capture/comparison | Possible with complete dependency protection | Same requirement | Preserved, never traded for no-wait behavior |
| Contention | Broad waiting | Scoped waiting | More immediate Health failures | Scoped immediate failures; no global output gate |
| Schema impact | None assumed | None assumed | None assumed | None proposed |
| Writer participation | Native locks constrain writers | Native locks/FKs constrain writers | Same | Existing O/M cooperation helps; no universal advisory protocol |
| Complexity | Broad lock closure | Complete scoped sets/FKs | Plus hidden-wait closure | Plus allocation/namespace proof still needed |
| Failure behavior | Database victim selection | Database victim selection | Explicit lock failure, possible hidden deadlock | Explicit lock/prerequisite failure, still possible output deadlock |

## 8. Next qualification boundary

The smallest remaining investigation is **output allocation**, not another writer-wide locking rewrite:

* Determine whether injective, per-motorcycle snapshot/category IDs can use a provably disjoint namespace in the existing text columns.
* Prove compatibility with historical IDs, all current producers, mixed rollout, existing unique identity, epoch-aware reuse, collation and PostgreSQL index-key size.
* Prove every same-scope producer is excluded by the existing parent protections before it can own a conflicting output key.
* Separately close deployed relation/index/trigger/deferred-work assumptions.

This is not approval to change IDs, fingerprints, schema, or production code. Alternatively, a protected reuse-only mode could be adjudicated as an explicit functionality restriction; it must not be called full current-Health generation.

No further broad concurrency campaign is needed to establish the present negative result. After a complete candidate exists, targeted independent-session schedules should address missing coordinator, invisible initializer, relation contention, same-identity insertion, cross-owner forced PK collisions, purge, and commit uncertainty before any larger campaign.

## Process-control note

The preceding task workflow recorded completion despite the user's instruction not to mark the task complete. That was a process-control exception, not implementation authorization. This qualification's BLOCKED result must remain separate from task-tracker completion state.

## Final status

**BLOCKED**