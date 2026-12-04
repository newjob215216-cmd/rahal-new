# REINDEX blocker adjudication — read-only

**Event classification: B. Database maintenance concurrency.**

**Final recommendation: B. Treat REINDEX/index maintenance as an operational maintenance fence outside normal Health concurrency.**

**REINDEX BLOCKER ADJUDICATION READY**

This is a recommendation for approval, not a silently adopted scope change. The prior runtime result remains BLOCKED. Ordinary application concurrency is still incompletely qualified. No fence, lock change or production implementation is authorized or applied.

## 1. Exact reconstructed lock event

Source: [unaltered runtime evidence](health-runtime-closure-evidence/run.json), scenario RC-INDEX-01. PostgreSQL 16.10, disposable database, explicit READ COMMITTED Health transaction. Times below are UTC on 2026-10-04.

| Event | Recorded time |
|---|---|
| Writer PID 75 BEGIN | 23:13:19.471–19.473 |
| Writer REINDEX statement | 19.473–19.478; transaction retained afterward |
| Health PID 76 BEGIN ISOLATION LEVEL READ COMMITTED | 19.478–19.479 |
| Health's first explicit relation preclaim | 19.479–19.480 |
| All candidate catalog/relation/scoped-row protection complete | 19.514 |
| Real access reconciliation complete | 19.531 |
| Production configuration query submitted | 19.533 |
| Ungranted index-lock waitstart | 19.534 |
| Observer confirmed blocker | 19.541 |
| Query ended after observer cancellation | 19.542 |
| Health then writer ROLLBACK submitted | 19.545, then 19.546 |

The first explicit Health relation-lock request was:

```sql
LOCK TABLE public.manufacturer_fact_conflicts IN SHARE MODE NOWAIT;
```

The writer's first recorded lock-taking operation was:

```sql
BEGIN;
REINDEX INDEX public.motorcycle_configurations_pkey;
-- completed statement; transaction intentionally held open
```

**Chronology limit:** the evidence captures statements and later lock snapshots, not a trace of every internal PostgreSQL lock acquisition. It does not establish either session's very first internal lock (including virtual-transaction/catalog locks), or the exact internal acquisition sequence within REINDEX. Calling the index lock the writer's “first lock” would be unsupported.

The observed relevant locks were:

| Session | Resource | OID | Mode | State |
|---|---|---:|---|---|
| Writer 75 | public.motorcycle_configurations | 2519793 | ShareLock | Granted |
| Writer 75 | public.motorcycle_configurations_pkey | 2519804 | AccessExclusiveLock | Granted |
| Health 76 | public.motorcycle_configurations | 2519793 | ShareLock | Granted |
| Health 76 | public.motorcycle_configurations | 2519793 | AccessShareLock | Granted |
| Health 76 | public.motorcycle_configurations_pkey | 2519804 | AccessShareLock | **Waiting** |

The exact blocked SQL was:

```sql
select manufacturer, model, model_year, engine_size, variant, market, language
from motorcycle_configurations where id = $1 limit 1;
```

Parameter: `expanded-aprilia-tuono-v4-2015-standard`, an existing catalog fixture in the disposable copy. Production source: `artifacts/api-server/src/routes/maintenance.ts:71–74`.

At observation:

* Health PID 76: transaction ID 290000; active; `wait_event_type=Lock`, `wait_event=relation`; `pg_blocking_pids(76)=[75]`.
* Writer PID 75: transaction ID 289999; idle in transaction; no blocking PID.
* Observer PID 77 issued `SELECT pg_cancel_backend(76)`.
* Health's query failed with SQLSTATE **57014**, not NOWAIT's 55P03.
* Health became `idle in transaction (aborted)`; writer remained un-aborted.
* Both explicit ROLLBACKs completed. Final activity showed both sessions idle, null backend transaction IDs, no blockers; final sampled locks for those PIDs were empty.
* Reconciliation's `garage_access_type='OWNED'` update reverted to NULL.
* Target snapshot count and category count were both zero.
* The disposable database was dropped.

The graph was **Health → REINDEX writer**. There was no observed reverse edge, deadlock or writer victim. The cancel completion time bounds the observed wait's end; it is not an exact server lock-release timestamp.

## 2. Classification

**B — database maintenance concurrency.**

The competing operation was native REINDEX, deliberately issued by the test controller. The real loader then encountered PostgreSQL's real index lock. PostgreSQL's own documentation describes this behavior: REINDEX takes ACCESS EXCLUSIVE on the index, and query planning ordinarily requests ACCESS SHARE on the table's indexes.

The paused transaction makes the schedule reproducible; it does not fabricate the database behavior. This is therefore not a test-harness artifact. It is not evidence that a normal application writer executes REINDEX or that a production calculation is incorrect.

A source search of production API/database source found no REINDEX command or declared maintenance-fence implementation. That search does not inventory external DBA tools, hosted maintenance or deployment automation. No assertion is made about whether production currently permits overlap.

The result exposes an unresolved contract boundary, but the **event itself** is classified B, not additionally classified as a policy event.

## 3. Design X versus Design Y

This section compares the alternatives without assuming either is already approved.

| Dimension | X: fail-fast against every database activity | Y: fail-fast against business writers; separately fence maintenance |
|---|---|---|
| Correctness | Would need complete acquisition closure across application and maintenance resources; a table-only proof is inadequate | Same input/access/epoch correctness requirements; fence must prevent maintenance overlap, not excuse uncertain snapshots |
| Operational feasibility | Literal zero-wait for all PostgreSQL internals, I/O and commit is not demonstrated by ordinary SQL NOWAIT | Feasible as an operational protocol if all entry points and maintenance issuers are controlled |
| Hidden waits | Must cover index planning, DDL, deferred work, commit and resource waits | Application/FK/unique/trigger/commit cases still require qualification; index-maintenance exclusion must be enforced and verified |
| Production safety | Strong stated scope, but claiming it before proof is unsafe | Safe only with a real exclusion boundary; a runbook promise or best-effort flag is insufficient |
| Deployment implications | Potentially broader acquisition/coordination redesign; unknown costs and contention | Requires explicit close-admission, drain, maintenance, validate and reopen lifecycle |
| Required controls | Atomic nonwaiting protections for all relevant resources; not a pg_locks poll | Authoritative maintenance admission, complete caller coverage, drain proof, operator authorization, failure recovery and audit |

For preserving Health truth, “never waits on any database activity whatsoever” is not intrinsically necessary. For the approved writer-victim safety goal, preventing Health from adding dangerous application wait edges remains necessary. Separately excluding maintenance is a possible scope contract—not permission to ignore an observed wait.

A statement timeout limits duration after a wait has begun. It does not prove either design's fail-fast property.

## 4. Can maintenance be detected safely before broader Health protection?

### Metadata observation

`pg_locks` joined to `pg_class`/`pg_index` can identify presently held or queued relation/index locks. `pg_stat_activity`, progress views and `pg_blocking_pids()` can assist diagnosis, subject to visibility privileges.

That metadata was sufficient to identify this existing blocker. It is **not atomic admission**:

```text
Health sees no conflicting lock.
Maintenance starts immediately afterward.
Health acquires other protection, then requests index access and waits.
```

Polling before acquisition moves observation earlier but does not close this race. Neither SQL text inspection nor absence of a current progress row reserves the resource.

### Actual compatibility

For this event, the parent-table ShareLock held by REINDEX was compatible with Health's catalog ShareLock. The existing catalog preclaim therefore could not detect or exclude the index wait. Local ROW EXCLUSIVE preclaims on other tables do not protect this catalog index.

A real parent-table `ROW EXCLUSIVE NOWAIT` request would conflict with this REINDEX parent SHARE lock. This is **not recommended as a fix**: adding it to the existing catalog SHARE requirement makes concurrent Health transactions conflict with one another—each transaction's ROW EXCLUSIVE conflicts with the other's SHARE. Stronger table modes have comparable or greater concurrency consequences. Replacing SHARE with ROW EXCLUSIVE alone would no longer exclude ordinary catalog DML.

Explicit table NOWAIT can fail instead of waiting for its own conflicting table request. It does not automatically apply to future index locks. A blocking preflight query, EXPLAIN or query-plan warmup can itself enter the very wait being investigated. Cached plans are not a durable exclusion guarantee.

PostgreSQL's ordinary SQL `LOCK TABLE` interface targets tables/views and related supported table objects; it does not provide a general `LOCK INDEX ... NOWAIT` or session-wide “all implicit locks NOWAIT” switch. The fact that indexes appear as relations in pg_locks does not establish such a command. No undocumented index-lock primitive is proposed here.

**Conclusion:** current metadata can support opportunistic rejection or diagnostics, but does not safely guarantee preemptive detection of every new maintenance conflict. A cooperating operational fence can establish admission before broader protection; that is different from detecting arbitrary, uncoordinated DBA activity.

`REINDEX CONCURRENTLY` is not a blanket substitute: its multi-phase locking and transaction waits need their own treatment. Changing the maintenance command was neither tested nor applied.

## 5. Failure semantics

| Alternative | Meaning and tradeoff |
|---|---|
| LOCK_UNAVAILABLE | Fits the existing internal outcome set when required protection or admission is unavailable. Add a trustworthy reason, rather than claim every 55P03 means maintenance |
| DATABASE_MAINTENANCE_CONFLICT | More specific top-level outcome, but expands the contract and requires confirmed maintenance provenance |
| ADMISSION_UNAVAILABLE | Appropriate when the fence authority's state or coverage cannot be established; distinct from known active maintenance |

Recommended proposal: retain **LOCK_UNAVAILABLE**, with `reason=MAINTENANCE_FENCE_ACTIVE` when the authoritative fence is confirmed active; `stage=ADMISSION`, no result, no automatic retry and no fallback reuse. Use ADMISSION_UNAVAILABLE for unknown/unverifiable fence state. Do not manufacture a maintenance diagnosis from a generic lock error.

These are proposals, not implemented outcomes. If fencing is entirely external, the admission layer must own this typed contract; a stopped backend cannot itself emit it. No HTTP mapping is selected.

Existing in-flight commit acknowledgment uncertainty remains INFRASTRUCTURE_FAILURE / COMMIT / UNKNOWN. Draining must not relabel it as definite rollback or LOCK_UNAVAILABLE.

## 6. Required maintenance-fence contract

If Design Y is approved, its minimum contract is:

1. **Complete scope:** REINDEX, index/schema maintenance and migrations affecting the protected runtime are outside ordinary Health concurrency. Concurrent variants are not automatically exempt. Inventory provider/DBA/deployment paths too.
2. **Authoritative closure:** close admission across all instances and every actual snapshot-producing caller, including read endpoints with write side effects and any internal/background callers. Reject new work rather than queue it for an automatic retry.
3. **Drain:** permit only previously admitted attempts to finish or cancel them under an explicit policy. Verify relevant database transactions and uncertain commit outcomes have settled before maintenance starts. Setting a flag is not drain proof.
4. **No race:** maintenance starts only after admission closure is acknowledged everywhere and drain is verified. No caller may be admitted between the drain check and maintenance ownership.
5. **Exclusive operational ownership:** authorized maintenance actors must honor the fence. Restrict bypass privileges and inventory managed operations; uncoordinated superuser activity cannot be made safe by a voluntary flag.
6. **Failure safety:** control-plane loss, crashed maintenance, lost lease or partial rollout must leave admission closed until recovery establishes safety. An expired TTL must not reopen Health while maintenance still runs.
7. **Resume:** confirm maintenance transaction completion, release of conflicting protection and applicable schema/runtime readiness before reopening admission.
8. **Evidence:** audit fence transitions, drain completion, maintenance ownership and resumption. Never return a snapshot from an uncertain boundary.

The fence can be **external to Health engine/application code** if an ingress/admission controller and service/database operational boundary cover every caller and can prove drain. A full service maintenance window with verified connection shutdown is one possible deployment-level arrangement.

An HTTP-only switch is insufficient if internal producers bypass it. A proxy that merely pauses/queues requests violates the proposed fail-fast semantics. Database pooling alone is not a demonstrated fence. External enforcement still needs real configuration, controls and verification; “external” does not mean “already implemented.”

## 7. Impact on existing Health design

| Property | What this event establishes |
|---|---|
| Canonical input freshness | Not falsified. The loader stopped before complete capture/calculation/revalidation; no runtime freshness PASS follows |
| Ownership safety | No unauthorized result observed; transfer/epoch schedules remain untested |
| Same-identity arbitration | Not exercised; no normal creator bypass demonstrated |
| Historical integrity | No historical mutation or output persisted; rollback evidence remains valid |
| UUID allocation | Unaffected; do not reopen allocator changes |
| Health calculation correctness | Not falsified; calculation never completed in this schedule |
| Unrestricted transaction-wide fail-fast claim | Falsified by the observed index wait |

The current proposed Health lock design remains a **candidate for normal application concurrency**, not a validated implementation. This maintenance case alone does not require redesigning its normal-writer order. It also cannot clear the unexecuted application-writer, FK, uniqueness, deletion, isolation or commit cases.

## 8. Decision and exact next gate

**Recommend B: operational maintenance fence outside normal Health concurrency.**

The next gate is **maintenance-fence contract approval and design qualification**, not implementation:

* approve or reject Design Y's explicit runtime boundary;
* identify the authoritative fence layer and all covered callers/maintenance issuers;
* define and qualify the close/drain/maintain/resume protocol, including failure recovery and commit uncertainty;
* then authorize resuming the stopped normal-application runtime matrix under that qualified boundary.

Do not rerun a broad campaign or implement a fence automatically. REINDEX adjudication readiness is distinct from runtime-closure PASS and final implementation authorization.

## Sources and integrity

* Existing captured evidence and runner; no new database concurrency test was run.
* PostgreSQL 16: [REINDEX](https://www.postgresql.org/docs/16/sql-reindex.html), [LOCK](https://www.postgresql.org/docs/16/sql-lock.html), [lock modes and compatibility](https://www.postgresql.org/docs/16/explicit-locking.html).
* Production code, schema/migrations, V9, Option B, timestamp policy, lock design, UUID allocation and ON CONFLICT were not changed. No Stage 14 or adversarial review.

**REINDEX BLOCKER ADJUDICATION READY**