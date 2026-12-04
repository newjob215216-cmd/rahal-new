# Health fail-fast runtime closure qualification

**BLOCKED — RUNTIME CLOSURE NOT PROVEN**

## Scope and stopping rule

One controlled concurrency scenario executed: **RC-INDEX-01**. It produced an uncontrolled native index-relation wait after all proposed explicit protections succeeded. Testing stopped at that first counterexample, as required.

This is an index-maintenance scenario, not an ordinary application command. It establishes a failure of the unrestricted runtime-closure requirement tested here. It does **not** establish that ordinary same-owner Health requests reach semantic-index contention, that an application writer became a deadlock victim, or that UUID allocation must change.

No implementation is authorized by this result. There was no production connection or production mutation, no migration application, and no Stage-14/population campaign or adversarial review.

## Evidence and reproduction

* [Full SQL, parameters, barriers, session observations and outcomes](health-runtime-closure-evidence/run.json)
* [Runtime constraint, index and trigger inventory](health-runtime-closure-evidence/catalog.json)
* [Before/after SHA-256 hashes for 1,756 tracked artifacts/lib files](health-runtime-closure-evidence/source-hashes.json)
* [First setup attempt](health-runtime-closure-evidence/setup-attempt-1.json)
* [Second setup attempt](health-runtime-closure-evidence/setup-attempt-2.json)
* Runner: `artifacts/api-server/.qualification/runtime-closure.mjs`

Reproduction command, **not an instruction to continue this gate automatically**:

```sh
cd artifacts/api-server
NODE_ENV=test node .qualification/runtime-closure.mjs
```

The runner restricts the server to the recognized local/development host set, connects to the administrative database only to find/copy an existing `phase1_test_*` database, creates a uniquely named disposable copy, and drops only its own copy. It never calls the migration runner or opens the configured application database.

The real production access helper and private calculation loader were compiled into an isolated test bundle with additional test exports. Their source bodies were not changed. The production PostgreSQL/Drizzle query path was used. The source schema module's pool was configured for the disposable copy; the tested queries used one explicitly pinned Health client.

Two setup attempts failed before any concurrency barrier: package-local `drizzle-zod` resolution, then an ESM/CommonJS `zod/v4` resolution issue. Both databases were dropped. These are runner failures, not Health outcomes. The successful third runner invocation reached the intended schedule and finished with the recorded counterexample. Its successful process exit means the evidence assertions and cleanup succeeded—not that the design passed.

## Runtime inspected

| Property | Observed |
|---|---|
| PostgreSQL | 16.10 |
| Disposable database | `phase1_test_closure_593_8294168a28564221a5e5701a37bc4a69` |
| Source disposable template | Recorded in run.json; unchanged |
| Default isolation | READ COMMITTED |
| Health transaction | Explicit `BEGIN ISOLATION LEVEL READ COMMITTED` completed |
| search_path | `"$user", public` |
| synchronous_commit | `on` |
| synchronous_standby_names | Empty |
| Inventoried constraints | 99 on the inspected relations; none declared deferrable |
| Inventoried triggers | 278, including native FK triggers |
| Setup PID | 73 |
| Writer PID / transaction ID | 75 / 289999 |
| Health PID / transaction ID while blocked | 76 / 290000 |
| Observer PID | 77 |

Inventory is not execution coverage. No claim is made that all triggers, cascade paths, commit cases, or stronger isolation modes were exercised.

## RC-INDEX-01: exact resource and barriers

The writer session deliberately retains the locks from a completed, native PostgreSQL operation:

```sql
BEGIN;
REINDEX INDEX public.motorcycle_configurations_pkey;
-- B1: statement completed; transaction remains open.
```

No custom trigger, fabricated allocator collision, FK alteration or new logical schema object was introduced.

The Health session then follows the candidate prefix **without weakening or skipping its protections**:

1. Five catalog relations in the prescribed order, `SHARE MODE NOWAIT`.
2. All ten local relations, with every prescribed ACCESS SHARE / ROW SHARE / ROW EXCLUSIVE preclaim, each `NOWAIT`.
3. Existing owner coordinator, then user row, `FOR UPDATE NOWAIT`.
4. All owner motorcycle rows, ordered by ID.
5. All owner entitlement rows, then subscription rows, ordered by ID.
6. All target ownership rows, maintenance rows, then history rows, ordered by ID.
7. Actual `resolveAccessibleMotorcycle` / reconciliation on that same client.
8. Actual protected production loader, which includes the unchanged calculation after loading its inputs.

Exact lock SQL and fixture parameters are in run.json and the runner. The fixture has one target motorcycle, a current epoch and empty billing/maintenance/history sets. Their presence in this schedule does not independently qualify first-insertion or reparenting races.

| Barrier | UTC time | Confirmed state |
|---|---|---|
| B1 | 2026-10-04 23:13:19.478 | Writer REINDEX completed, transaction held open |
| B2 | 23:13:19.514 | Health acquired all catalog, base-relation and scoped row protections |
| B3 | 23:13:19.531 | Real reconciliation completed, including motorcycle UPDATE; protected loader launched |
| B4 | 23:13:19.541 | Observer found Health blocked by the still-paused writer; stop condition reached |

The controller advanced only on completed statements and observed blocking relationships. This was not a sleep-based ordering assumption. The observer's 10-second safety deadline was not reached and did not cause the outcome.

Calculation completion, canonical revalidation, persistence and COMMIT were **not reached**. The first blocked protected read prevented them. This is qualification of the exact candidate prefix through the counterexample, not a claim of an executed end-to-end proposed implementation.

## Observed hidden wait

The actual blocked production query was:

```sql
select manufacturer, model, model_year, engine_size, variant, market, language
from motorcycle_configurations
where id = $1
limit 1;
```

It originates from `artifacts/api-server/src/routes/maintenance.ts:71–74`, called by Health's actual loader.

| PID | Relation | OID | Lock mode | Granted |
|---|---|---:|---|---|
| 75 | motorcycle_configurations | 2519793 | ShareLock | Yes |
| 75 | motorcycle_configurations_pkey | 2519804 | AccessExclusiveLock | Yes |
| 76 | motorcycle_configurations | 2519793 | ShareLock | Yes |
| 76 | motorcycle_configurations | 2519793 | AccessShareLock | Yes |
| 76 | motorcycle_configurations_pkey | 2519804 | AccessShareLock | **No** |

Health's table SHARE lock was compatible with the writer's table SHARE lock. It did not pre-acquire or make nonblocking the later index-relation AccessShareLock request.

`pg_stat_activity` showed:

* Health: `state=active`, `wait_event_type=Lock`, `wait_event=relation`.
* `pg_blocking_pids(76) = [75]`.
* Writer: `state=idle in transaction`, waiting for its controlling client; no blocking PID.
* `pg_locks.waitstart = 2026-10-04T23:13:19.534Z` for the ungranted Health index lock.

Observed wait-for graph:

```text
Health PID 76 -- AccessShareLock on configuration PK index --> writer PID 75
```

No reverse edge was introduced, so **no deadlock was observed or claimed**. The outgoing wait alone violates the requirement that no uncontrolled wait remain after complete proposed protection. Extending the schedule to create a cycle would violate the instruction to stop at the first counterexample.

## Cancellation, transaction and rollback evidence

After B4, the observer—not a timeout or fail-fast guard—issued:

```sql
SELECT pg_cancel_backend(76);
```

The real loader query ended at `23:13:19.542Z` with SQLSTATE **57014**. This is deliberate cancellation, **not** 55P03/NOWAIT and **not** a demonstrated typed `LOCK_UNAVAILABLE` response.

Thus the observed lock wait started at 19.534 and the cancelled operation completed at 19.542. That endpoint is client-observed query completion, not a claimed exact server lock-release timestamp.

After cancellation:

* Health: `idle in transaction (aborted)`.
* Writer: still `idle in transaction`, not aborted and not selected as a victim.

Both sessions then received explicit `ROLLBACK`. The final observation showed both `idle`, no backend transaction ID and no blocking PID.

The actual reconciliation had issued:

```sql
update motorcycles
set updated_at = $1, garage_access_type = 'OWNED'
where id = $2;
```

The post-rollback observer found:

* `garage_access_type = NULL` again.
* Target snapshot count = 0.
* Target category count = 0.

The partial reconciliation was therefore rolled back. No stale snapshot or result was returned in this schedule. This is not proof of the unexecuted winner-reuse, transfer or deletion cases.

All connections were closed and the disposable database was dropped. The rollback of native REINDEX and subsequent database drop left no test schema/index change in the source template or application database.

## Mandatory coverage accounting after STOP

| Required family | Actual disposition |
|---|---|
| Exact candidate protection order | Completed through all protection and actual reconciliation |
| Protected source read | **Counterexample observed** |
| Owner/user/M/ownership/maintenance/history/billing individual conflicting holders | Not run |
| Catalog index resource holder | RC-INDEX-01 executed; base table protection did not close index wait |
| Reconciliation writes | Real update executed and rollback verified; conflicting-reconciler schedule not run |
| Empty sets | Empty sets traversed; concurrent entrant proof not run |
| FK insertion/reparenting, both acquisition orders | Not run |
| Same semantic identity, snapshot/category PK, category membership, winner commit/rollback/deletion | Not run |
| Purge, transfer, account deletion, A→B, A→B→A, deletion/recreation | Not run |
| READ COMMITTED | Explicit actual transaction exercised; winner visibility matrix not run |
| REPEATABLE READ / SERIALIZABLE | Not exercised or qualified |
| Trigger/constraint/cascade behavior | Metadata captured; full behavior matrix not run |
| COMMIT success/loss/unknown acknowledgment | Not run; no Health COMMIT issued |
| Rollback/cancel | Executed and verified for this schedule |
| Deadlock victim selection | No deadlock induced; writer remained un-aborted |
| Cross-owner concurrency | Not run |

No aggregate PASS count is inferred from statements or metadata inspection. Stopping leaves the listed mandatory cases unqualified.

For later commit qualification, the required **untested** uncertainty contract remains:

```text
INFRASTRUCTURE_FAILURE
stage=COMMIT
commitState=UNKNOWN
result=absent
automaticRetry=false
fallbackReuse=false
```

No claim is made that this contract was demonstrated by cancelling a pre-commit query.

## Integrity and implications

All 1,756 tracked artifacts/lib hashes matched before/after, including production Health, loaders, schema and migrations. Only isolated qualification instrumentation and evidence/report files were added; the generated loader bundle was removed after execution. Existing policy documents were not edited.

UUID allocation, production ON CONFLICT, V9, Option B, timestamp treatment and production lock behavior were unchanged. Temporary fixtures existed only in newly copied disposable databases.

The next design decision must address native index-maintenance overlap or explicitly adjudicate its exclusion from the supported runtime envelope. This report does not select an implementation, impose a global lock, change writer code, or narrow that envelope silently.

**BLOCKED — RUNTIME CLOSURE NOT PROVEN**