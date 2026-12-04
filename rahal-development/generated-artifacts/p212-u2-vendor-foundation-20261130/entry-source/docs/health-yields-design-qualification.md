# Health-yields deadlock design qualification

## Decision

**Recommendation B: Design 3, understood as replacing Design 2's explicit blocking acquisitions with NOWAIT, is insufficient. Another narrow design is required.**

**Implementation gate: BLOCKED.**

This is a completed static qualification with a negative result, not production implementation authorization. It does not prove that a more comprehensive Health-yields design is impossible.

The required property is stronger than eventual cancellation: Health must not add an outgoing wait-for edge that closes a cycle and permits PostgreSQL to abort an existing writer. Explicit NOWAIT acquisitions satisfy that property individually; the present transaction as a whole does not inherit it.

No concurrency tests, database writes, fixture creation, runtime configuration, migrations, production changes, timestamp-policy edits, Stage 14, or adversarial review were performed for this qualification. Earlier disposable FK observations are historical evidence, not rerun here. Current runtime trigger/index inventories were not newly certified.

## 1. Candidate acquisition contract

The following is proposed SQL, not executed SQL. Parameters denote trusted server scope, not client-supplied SQL identifiers. Statements execute sequentially on one pinned transaction/connection; do not run a lock group with Promise.all.

### Catalog group

Acquire these tables individually in the order shown:

```sql
LOCK TABLE public.manufacturer_fact_conflicts IN SHARE MODE NOWAIT;
LOCK TABLE public.manufacturer_facts IN SHARE MODE NOWAIT;
LOCK TABLE public.manufacturer_source_versions IN SHARE MODE NOWAIT;
LOCK TABLE public.motorcycle_configurations IN SHARE MODE NOWAIT;
LOCK TABLE public.motorcycle_sources IN SHARE MODE NOWAIT;
```

Each incompatible table lock causes SQLSTATE `55P03` (`lock_not_available`), without waiting for that conflicting lock. Earlier successful acquisitions must be released by aborting the whole Health transaction.

### Scoped row group

```sql
SELECT owner_id FROM public.sync_owner_state
WHERE owner_id = $1 FOR UPDATE NOWAIT;

SELECT id FROM public.rahal_users
WHERE id = $1 FOR UPDATE NOWAIT;

SELECT id FROM public.motorcycles
WHERE owner_id = $1 ORDER BY id FOR UPDATE NOWAIT;

SELECT id FROM public.billing_entitlements
WHERE user_id = $1 ORDER BY id FOR UPDATE NOWAIT;

SELECT id FROM public.billing_subscriptions
WHERE user_id = $1 ORDER BY id FOR UPDATE NOWAIT;

SELECT id FROM public.motorcycle_ownerships
WHERE motorcycle_id = $2 ORDER BY id FOR UPDATE NOWAIT;

SELECT id FROM public.maintenance_records
WHERE motorcycle_id = $2 ORDER BY id FOR UPDATE NOWAIT;

SELECT id FROM public.motorcycle_history_events
WHERE motorcycle_id = $2 ORDER BY id FOR UPDATE NOWAIT;
```

These sets deliberately include inactive/deleted/corrected/tombstoned rows where present. No LIMIT, active-only subset, or SKIP LOCKED is permissible as a substitute for complete protection.

Row contention produces `55P03`. A missing required user/owner/target is a failed precondition, not successful protection. In particular, a missing coordination row is not locked by an empty SELECT.

**Important limitation:** SELECT FOR UPDATE NOWAIT applies NOWAIT to the row locks, not to its implicitly acquired relation lock. Relation protection must be addressed separately:

```sql
LOCK TABLE public.sync_owner_state IN ROW SHARE MODE NOWAIT;
LOCK TABLE public.rahal_users IN ROW SHARE MODE NOWAIT;
LOCK TABLE public.motorcycles IN ROW EXCLUSIVE MODE NOWAIT;
LOCK TABLE public.billing_entitlements IN ROW SHARE MODE NOWAIT;
LOCK TABLE public.billing_subscriptions IN ROW SHARE MODE NOWAIT;
LOCK TABLE public.motorcycle_ownerships IN ROW SHARE MODE NOWAIT;
LOCK TABLE public.maintenance_records IN ROW SHARE MODE NOWAIT;
LOCK TABLE public.motorcycle_history_events IN ROW SHARE MODE NOWAIT;
```

This illustrative fixed relation order precedes the scoped row group. Motorcycle ROW EXCLUSIVE anticipates reconciliation DML. A final design must enumerate every relation/mode required by reads, DML, FK checks, triggers, and output operations, and exclude an unprotected later lock upgrade. This list alone is not that proof.

### Owner helper incompatibility

`garageAccess.ts:178–181` first runs INSERT ON CONFLICT DO NOTHING, then a blocking FOR UPDATE. Adding NOWAIT only to its final SELECT does not make the helper non-blocking.

INSERT/UPSERT has no general NOWAIT suffix. A Health-only acquisition must either:

1. require an existing coordination row and fail when absent, without initialization; or
2. separately qualify non-blocking initialization under additional protection.

The first changes Health's missing-coordinator behavior; the second introduces more protection scope. Neither requires changing every writer, and neither is implicitly authorized.

### Error propagation

The owner/access helpers have no retry or lock-error catch (`garageAccess.ts:60–129,178–182`). Drizzle's installed node-postgres session transaction implementation (`session.js:180–194`) performs BEGIN, callback, COMMIT; on error it attempts ROLLBACK and rethrows. A rollback failure can obscure the original error.

The current route catches errors at `healthIntelligence.ts:284–289`; it does not implement a typed LOCK_UNAVAILABLE contract. Its in-flight map (`216–224`) shares a promise, not a database lock or distributed retry. Errors may be wrapped by the query layer: inspect the driver cause without assuming every error exposes SQLSTATE at the top level.

## 2. Hidden-wait inventory

Paths below are relative to `artifacts/api-server/src` unless otherwise specified.

| Operation and source | Can block / cycle relevance | Immediate-failure conversion and semantic impact |
|---|---|---|
| Owner initialization, `lib/garageAccess.ts:178–181` | UPSERT may wait on an uncommitted conflicting insertion/update; FK enforcement can also wait. If Health already holds catalog protection, the initializer can add a cycle edge. | No INSERT NOWAIT. Skip initialization and fail on missing state, or separately protect initialization. Changes the current helper's create-if-missing behavior. |
| Implicit relation acquisition, all SELECT/DML sites | Row NOWAIT does not prevent waiting for an incompatible relation lock, including DDL. Such a holder can itself wait on Health. | Preclaim required relation modes with table NOWAIT; audit upgrades and implicit relations. Larger acquisition footprint. |
| Reconciliation, `lib/garageAccess.ts:35–100,109–129` | Reads billing and all live owner bikes; updates classification rows. UPDATE does not inherit NOWAIT from an earlier unrelated SELECT. An unprotected row or relation upgrade can wait. | Lock the complete owner motorcycle set and billing dependencies before invoking reconciliation, with required relation modes. Native parent protection must prevent set expansion/reparent-in. Preserve existing reconciliation semantics; do not silently omit writes. |
| Included-entitlement UPSERT, `lib/garageAccess.ts:132–145` | Unique/FK waits are possible. | Not reached by current Health's resolveAccessibleMotorcycle chain. Keep garageAccessState/assertGarageCapacity out of this path unless separately qualified. |
| Final source reload, `routes/maintenance.ts:59–204`; `routes/healthIntelligence.ts:80–131` | Ordinary MVCC reads normally do not wait on row writers, but relation acquisition can wait. Protection is needed for freshness even when the read itself does not block. | Use the same protected transaction, with all relation/source dependencies acquired. No nested transaction is started by these loaders. |
| Canonical comparison | Proposed pure CPU work has no PostgreSQL lock wait. Event-loop/CPU delay can prolong held locks. | Keep it pure and bounded. Do not call database/helper/network work from the comparison. Not implemented here. |
| Snapshot/category lookup, `routes/healthIntelligence.ts:167–170,201,206` | MVCC SELECT does not wait for an uncommitted row merely to become visible. Relation locks can wait; absence does not reserve a unique key. | Protect output relations and define visibility/uniqueness proof separately. A lookup is not a uniqueness lock. |
| Snapshot INSERT ON CONFLICT, `routes/healthIntelligence.ts:196–200` | Unique-index arbitration can wait on an uncommitted/speculative competitor. DO NOTHING does not mean NOWAIT. | No general non-blocking INSERT syntax. Need proof that competitors cannot exist while protected, or an additional output-table DML exclusion acquired NOWAIT. |
| Snapshot PK and input unique key, `lib/db/migrations/0012_phase9_health_snapshots.sql:2,23` | Primary-key and compound-key conflicts can wait, independently of explicit source row locks. UUID collision improbability is not a proof of impossibility. | Account for every unique index. Per-owner coordination alone is not a global UUID-namespace exclusion. Do not replace historical uniqueness semantics. |
| Category INSERT, `routes/healthIntelligence.ts:202–205`; migration 0012 `26–27,42` | PK/composite uniqueness and snapshot FK checks may wait. | Own newly inserted parent removes that parent-row conflict, but not all independent relation/unique conflicts. Additional output protection or a complete exclusion proof is needed. |
| Snapshot FK, migration 0012 `3` | Checks acquire parent protection. Already owning the correct motorcycle lock removes the parent-row wait, not unique-index arbitration. | Establish parent protection before insertion and cover parent relation locks. FK locks do not reserve the output unique key. |
| Triggers, migration 0012 `44–48`, migration 0036 `5–15` | Committed Health immutability triggers apply to UPDATE/DELETE, not ordinary INSERT. Their bodies do not perform locking queries. Native FK triggers remain relevant. | No need to invent an insert-trigger wait in these bodies. Additional runtime triggers, deferred constraints, partitions, or schema drift would invalidate the assumed inventory and require qualification. |
| Defaults/value allocation, migration 0012 `1–43`; route `181,204` | IDs are application randomUUID values, not sequences. Defaults are now()/JSON constants. No sequence wait was found in this path. | No sequence change warranted. Random IDs still participate in unique-index checks. |
| Nested transaction / second connection | The Health persistence transaction starts at `healthIntelligence.ts:184`; the earlier calculation is outside it (`174`). The inspected access/reload helpers use the passed handle rather than opening another transaction. | Future reload must use the pinned tx throughout. A root pool call could self-block while the outer transaction retains protection. Drizzle nested transactions use savepoints; they do not solve the missing-lock problem. |
| COMMIT, installed Drizzle `session.js:187` | Can wait for WAL/storage/synchronous replication. Additional deferred trigger work, if present, can also wait for database locks. Commit has no NOWAIT variant. | Distinguish operational waits from row/relation wait-for cycles. Qualify deferred-work inventory and deployment commit behavior. Lost acknowledgment remains UNKNOWN, never definite success/non-persistence. |

Repository DDL is not a fresh runtime inventory. Earlier FK qualification does not certify all output indexes, triggers, replication settings, or deferred work.

### Concrete failure mechanisms versus proven application schedules

* **Retaining owner initialization disproves a blanket immediate-acquisition claim.** If an uncommitted initializer owns the coordinator's unique key, Health's UPSERT can wait before reaching the NOWAIT SELECT.
* **Without relation preclaims, row NOWAIT is insufficient.** A transaction can hold an incompatible relation lock, then wait for a row/table already held by Health; Health's SELECT can wait on that relation.
* **Output-index counterexample:** a competing output insertion owns the same uncommitted unique key and waits for Health's motorcycle FK parent; Health then waits for that unique key. Parent NOWAIT acquisition alone does not prevent this schedule.

The last example is a database-level counterexample requiring a competitor that reaches output insertion without first being excluded by Health's coordinator. It is **not** a claim that two ordinary same-owner current Health calls bypass their shared owner lock. Those calls are serialized by O. Global PK collisions, alternate producers, mixed rollout, and output/purge paths require their own proof rather than being dismissed by that same-owner observation.

A cross-owner category-PK schedule does not require a coordinator bypass: H inserts category ID A, W inserts category ID B, H's next generated category ID is B, and W's next is A. Each parent snapshot belongs to its inserting transaction, but uniqueness waits form H → W → H. This requires extraordinarily improbable UUID collisions; it is a logical counterexample, not an observed incident or an operational likelihood claim. A deterministic future test can force those IDs without changing production UUID generation. Uniqueness protection cannot be omitted from an absolute deadlock-proof argument.

## 3. Wait-for graphs

An arrow means an actual incompatible-lock wait, not mere ownership or an ordinary MVCC read.

### Blocking Design 2

```text
Health holds O; writer holds U key-share from receipt/FK:
Health --U--> Writer --O--> Health

Health holds catalog SHARE; purge holds O or M:
Health --O/M--> Purge --catalog DML--> Health

Health holds C1; catalog writer holds C2:
Health --C2--> Writer --C1--> Health
```

PostgreSQL can select either participant as victim.

Correction to overly broad prior summaries: retention purge is motorcycle-first at `routes/garage.ts:166–184`, not universally owner-first. It locks the target motorcycle, deletes output rows, then updates motorcycle_sources. Owner-first and motorcycle-first purge paths must both be considered.

### Explicit-only Health-yields

```text
Health --NOWAIT U/O/M/C conflict--> abort Health
```

There is no persistent wait edge for that particular failed acquisition. But:

```text
Health holds source protection
  --implicit relation / UPSERT / unique arbitration--> Other
Other --source protection--> Health
```

remains unexcluded by merely replacing explicit acquisitions. Thus Health **can hold protected locks while waiting elsewhere**, and the transaction-wide theorem does not follow.

### Required theorem for a replacement

For every database operation after Health first holds protection, either it cannot request a conflicting lock under the established invariants, or an incompatible request fails without entering a wait queue. Prove this for final reload, reconciliation, lookup, both output insertions, FK/unique/trigger work, and deferred commit work. Pure comparison supplies no wait edge; storage/replication delay is not automatically an application-lock cycle but must not be mislabeled “commit is immediate.”

## 4. Existing-writer safety by inversion

| Inversion | Blocking Design 2 | Explicit Health-yields improvement | Remaining qualification |
|---|---|---|---|
| Receipt/user ↔ owner | H waits U; writer waits O; either may be victim | U NOWAIT makes H abort, releasing O; writer resumes | No earlier owner UPSERT wait; cover implicit relation acquisition |
| Knowledge receipt ↔ catalog | H waits U; writer waits C | H fails U NOWAIT; catalog locks release | All acquisitions must be non-waiting, not just U |
| Purge owner/motorcycle ↔ catalog | H waits O/M; purge waits C | H fails O/M NOWAIT and releases C | Include retention purge's M-first order and output-table deletion locks |
| Catalog ordering | Opposite partial acquisitions can cycle | Any conflicting catalog request fails H; writer can resume after rollback | Never upgrade/read another unclaimed relation through a blocking path |
| Media/proposal/credit/workshop | Extra locks can extend cycles involving O/M/reconciliation | H must fail O/M rather than wait; H need not acquire these unrelated resource locks | Keep helper closure restricted; no new credit/media/workshop calls or second transactions |

For the explicit-only cases, the writer may wait for Health's already-held lock until rollback, but Health supplies no reciprocal explicit wait edge. That removes those specific cycles. It does **not** prevent writer victims in cycles involving remaining hidden waits, or in unrelated pre-existing writer-only cycles.

## 5. Internal failure contract

Proposed, not implemented:

```text
outcome = LOCK_UNAVAILABLE
stage = ACQUISITION
cause = confirmed NOWAIT conflict
sqlstate = 55P03
result = absent
persistence = forbidden
oldSnapshotFallback = forbidden
automaticRetry = forbidden
staleResult = forbidden
transactionAction = rollback whole attempt
```

The entire attempt stops, including after partial lock-group acquisition. Do not catch inside the transaction and proceed to comparison, lookup, or insertion. Do not commit reconciliation side effects from a failed attempt. Release successful earlier locks through transaction abort/rollback.

Do not classify by SQLSTATE alone: lock_timeout can also emit 55P03. Record which statement/acquisition mode failed. Preserve original failure and rollback acknowledgment separately.

Connection loss is INFRASTRUCTURE_FAILURE, not proof of contention. A confirmed deadlock is an unexpected DEADLOCK qualification failure, not evidence that the Health-yields design worked. A commit acknowledgment loss is INFRASTRUCTURE_FAILURE with commitState UNKNOWN; report neither definite persistence nor definite non-persistence. No HTTP mapping or retry policy is selected.

“No old snapshot fallback” does not prohibit the separately authorized success path reusing a snapshot after complete protected equality/access proof. It prohibits using one after this attempt fails.

## 6. NOWAIT, timeout, and deadlock detection differ

* **NOWAIT:** an incompatible covered acquisition fails instead of sleeping for the conflicting lock. It is not zero CPU/I/O latency and does not automatically apply to subsequent SQL or implicit locks.
* **lock_timeout:** the operation waits first. That wait can already close a cycle. A short timeout does not guarantee Health is the deadlock victim.
* **Deadlock detection:** detects an existing cycle and aborts a selected transaction. It cannot supply the required Health-only-yields policy.
* **statement_timeout:** an execution limit, not a no-wait proof. CPU, I/O, and transaction cleanup still require operational budgets.

## 7. Future concurrency qualification plan — not executed

Use independent PostgreSQL connections for H, W, optional second writer, and an observer. Record backend PIDs and application attempt IDs. Use explicit controller barriers and awaited SQL completions, not timing sleeps, to establish order. Observe pg_locks including relation, transaction-ID and speculative-token locks where applicable, pg_blocking_pids(), SQLSTATE, completion order, and rollback acknowledgment.

Polling absence alone cannot prove absence of a transient wait edge. Pair observations with the static invariant and deliberately hold the conflicting resource until Health has either failed or improperly blocked. Use only approved disposable infrastructure; fixtures or write schedules require separate authorization.

| Scenario | Deterministic arrangement and required assertion |
|---|---|
| 1. Writer holds U | W takes U/key-share; H has prior protection and requests U NOWAIT. H gets LOCK_UNAVAILABLE before W releases U; W is not aborted. |
| 2. H holds O, W requests O | Establish W waiting on O; create a later H acquisition conflict. H must fail without waiting, roll back, and let W complete. |
| 3. Receipt-first writer | W inserts receipt and holds user FK protection; interleave H O acquisition and W O request. No H-to-W wait edge; no writer 40P01. |
| 4. Catalog-first writer | W holds a catalog DML lock; H acquires earlier catalog locks then reaches conflict. H fails; repeat reversed table order. |
| 5. Purge | Exercise both owner-first deletion and M-first retention purge, including category/snapshot deletion before source detachment. H yields; purge completes without a Health-created deadlock. |
| 6. Unique snapshot conflict | Hold uncommitted input-key and PK competitors, including speculative insertion; verify actual same-owner serialization separately. A redesigned output guard must reject H before INSERT waits. Include unrelated-owner/global-PK collision as a forced test case. |
| 7. FK insert/reparent | Hold each relied-on parent; attempt child insert and reparent-in/out, including same-parent non-key updates. Prove membership stability and Health's immediate failure if the writer already owns a required lock. |
| 8. Concurrent Health | Independent processes, not just shared inFlight map. At most one same-scope attempt proceeds; loser does not retry or fall back. |
| 9. Same owner | Different motorcycles sharing billing/coordination and reconciliation. No partial motorcycle set protection; no committed reconciliation from failed H. |
| 10. Unrelated owners | Verify scoped concurrency and characterize any new global output exclusion. Never claim unaffected concurrency if global tables are gated. |
| 11. Deadlock injection | First prove the harness detects a controlled blocking-design cycle. Then repeat with Health-yields; H must fail before creating the closing edge. An unrelated writer-only deadlock is not falsely attributed to H. |
| 12. Acquisition disconnect | Disconnect H after partial acquisition. Confirm cleanup/lock release independently; return infrastructure failure, no retry. |
| 13. Persistence disconnect | Fail during snapshot and category stages. Check transaction outcome from an independent session; no partial committed snapshot/categories; distinguish observed outcome from caller knowledge. |
| 14. Commit uncertainty | Cut acknowledgment around COMMIT using controlled failure injection. Caller reports UNKNOWN; observer may establish the actual outcome separately. No automatic repeated insertion or fallback. |

Additional mandatory cases: missing owner coordination row, uncommitted owner initializer, relation-lock/DDL contention, reconciliation row outside a falsely limited selection, deferred/runtime trigger drift, schema/index drift, queue-order interactions, and cancellation/rollback failure.

Success assertions for every applicable schedule: complete canonical/access revalidation; no stale output commit; no partial output transaction; no automatic retry; no fallback after failure; no existing writer made victim by a Health-created wait edge. Existing old snapshots remain untouched.

## 8. Design comparison

Scores: 5 is most favorable, 1 least. These are design judgments, not benchmark results. Designs 1/2 assume their complete freshness protection is actually acquired; Design 3 here means the explicit-NOWAIT conversion evaluated above.

| Criterion | 1: broad blocking | 2: scoped blocking | 3: explicit Health-yields |
|---|---:|---:|---:|
| Freshness correctness potential | 4 | 4 | 4 if full protection succeeds |
| Deadlock safety | 1 | 1 | 2: explicit cycles removed; hidden waits remain |
| Stale-write safety potential | 4 | 4 | 4 with complete equality/access and fail-closed handling |
| Existing-writer safety | 1 | 2 | 2 until hidden waits are excluded |
| Contention/liveness | 1: broad waiting | 3: scoped waiting | 3: less waiting, more rejected Health attempts |
| Small implementation scope | 3 | 3 | 2: additional closure work required |
| Hidden-wait closure | 2 | 2 | 2: NOWAIT labels alone add no closure |
| Operational simplicity | 2 | 2 | 2: explicit failure plus hidden-wait qualification |

None receives a deadlock-proof rating. Broad source locks do not automatically protect output uniqueness or make every implicit operation non-blocking.

## 9. Narrow next design and scope

Qualify one strengthened Health-only design before implementation:

1. Preclaim the full relation/mode closure with NOWAIT.
2. Require an existing coordinator; fail without UPSERT when absent, or explicitly qualify initialization.
3. Acquire complete parent/child row sets NOWAIT before reconciliation.
4. Exclude output competitors, not merely source competitors. A concrete candidate is `LOCK TABLE public.health_snapshots IN SHARE ROW EXCLUSIVE MODE NOWAIT` and the corresponding category-table lock, in a fixed order and held through commit. These exclude competing DML and each other, but globally serialize output operations and can block existing writers until Health releases them. They are a new design proposal, not a proven or approved solution.
5. Enumerate FK, trigger, relation/index, visibility, and deferred-work requirements under that stronger closure; prohibit hidden transactions and unqualified schema drift.
6. Define storage/replication/commit uncertainty separately from application-lock no-wait safety.

This may still fit `routes/healthIntelligence.ts`, `routes/maintenance.ts`, new `lib/healthFreshness.ts`, and new `lib/healthCanonicalAdmission.ts`, using a Health-specific coordinator acquisition rather than changing garageAccess.ts. That is a scope hypothesis, not final authorization.

No writer redesign or garageAccess.ts modification is established as unavoidable. Global output exclusion has a real concurrency cost and must not be smuggled into the earlier scoped Design 2 approval.

## Final status

**BLOCKED**