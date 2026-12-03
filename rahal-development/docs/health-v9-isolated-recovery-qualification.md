# Health V9 isolated recovery qualification

**PRODUCT DEFECT — PERSISTENCE FRESHNESS VIOLATION. CAMPAIGN STOPPED.**

**Health NOT CLOSED. Task NOT COMPLETE. No Main application.**

## Scope and executed command

Owner-approved isolated qualification only. The application database was not opened, no migration ran and no protected source was edited.

```sh
cd artifacts/api-server
NODE_ENV=test node .qualification/health-recovery-probe.mjs
```

The command completed with **exit 1**, no termination signal and no runner/setup errors. This is a failing qualification outcome, intentionally emitted after the stale-identity commit was observed. It is not a passing combined test run.

The runner adapts the existing disposable fixture plumbing in memory. It compiles the unchanged production Health route into a separate generated test bundle, appending private helper exports only. It does not import an application server or start background jobs.

Fixture: a newly owned disposable clone of an existing `phase1_test_*` database, PostgreSQL **16.10**, READ COMMITTED. The source fixture is recorded in raw evidence and was not changed or forcibly disconnected. The runner dropped its own clone and closed its clients/shared test pool.

Evidence:

* `docs/health-recovery-probe-evidence/run.json` — SQL operations, settings, schedules, error/timing observations, rollback assertions, freshness witness and cleanup.
* `docs/health-recovery-probe-evidence/catalog.json` — actual disposable constraints, indexes and triggers.
* `docs/health-recovery-probe-evidence/source-hashes.json` — tracked source before/after comparison.
* `artifacts/api-server/.qualification/health-recovery-probe.mjs` — adapter, strict source anchors, separate output path and runner exit handling.
* `artifacts/api-server/.qualification/health-recovery-scenarios.mjs` — probes and real-operation scheduling barrier.

## 1. Native lock observations

The actual server metadata reported:

| Setting | Baseline | Unit | Minimum | Maximum |
|---|---:|---|---:|---:|
| lock_timeout | 0 | ms | 0 | 2147483647 |
| statement_timeout | 0 | ms | 0 | 2147483647 |
| deadlock_timeout | 1000 | ms | 1 | 2147483647 |

The probe derived **1 ms** as the smallest supported positive integer lock setting. It set this locally inside each candidate Health transaction, not globally.

**1 ms is a mechanism candidate, not a selected production policy.** This sample does not qualify availability under population/load or establish the smallest safe production budget.

Fifteen subcase observations completed: five schedules repeated three times.

| Schedule | Observations | Actual outcome |
|---|---:|---|
| No competing writer | 3 | Real access and calculation loader completed; no numerical-oracle assertion |
| Catalog REINDEX held before preclaims | 3 | Native `55P03`, `canceling statement due to lock timeout` |
| Catalog REINDEX started after preclaims | 3 | Same native timeout outcome, demonstrating the compatible-table-preclaim race |
| Motorcycle row held by competing session | 3 | Native `55P03`, could not obtain motorcycle row lock, explicit NOWAIT |
| Snapshot primary index REINDEX held | 3 | Native `55P03` at snapshot relation ROW EXCLUSIVE NOWAIT preclaim |

For all 12 conflict observations:

* No safety cancellation was used.
* A later statement on the failed Health transaction returned **25P02**, proving it was aborted before explicit rollback.
* Rollback was acknowledged.
* Snapshot/category counts were **0 / 0**.
* Rolled-back Garage classification returned to its fixture value.
* The transaction-local setting reverted to the original value.
* Health was idle and had no remaining relation locks.

For the six catalog REINDEX observations, the failing real loader query was:

```sql
select manufacturer, model, model_year, engine_size, variant, market, language
from motorcycle_configurations where id = $1 limit 1
```

Its client-observed query durations ranged **1.394–3.424 ms**. These include client/server delivery overhead and are not measurements of exact server lock-wait duration.

The recorded `loaderElapsedMs` field covers protection setup plus the loader attempt; catalog REINDEX case durations ranged **12.312–20.237 ms**. Do not interpret that field as a one-millisecond whole-request guarantee.

Clean case durations were approximately **96.190, 24.726 and 20.002 ms**. Their differing output digests include differing calculation instants; these are not a determinism campaign.

The five-second safety cancellation was test containment only. It never fired and is not a proposed production deadline or evidence supporting a production timeout.

## 2. Genuine frozen-runtime freshness counterexample

The final scenario invoked the actual unchanged **calculateAndPersistUnshared** function—not a replacement persistence implementation.

Schedule:

1. The frozen function loads/calculates using the fixture motorcycle.
2. The test DB facade reaches that function's actual `transaction()` call.
3. Before delegating to the real transaction, a second PostgreSQL session commits:

   ```sql
   update motorcycles set current_mileage = '1000.123' where id = $1
   ```

   The injected SQL changes mileage, not the generic revision column.
4. The facade delegates unchanged to the actual Drizzle persistence transaction.
5. The operation returns a snapshot, and SQL confirms **one snapshot with 10 categories committed**.
6. The real loader is called at that snapshot's exact persisted calculation instant, with current mileage **1000.123**.
7. Its fresh fingerprint differs from the committed snapshot's fingerprint.

Recorded witness:

* Persisted fingerprint: `578f4fe768d4ef8c12ae4ab29dc7b5e87a27206b965f0f1c55651cb91b645b5f`
* Fresh fingerprint at the same calculation instant: `443556ddc4ae872c8b6822b046f56af015b78d4b4ffcedf37fd8c260ba5f4d85`

**Classification: PRODUCT DEFECT — persistence accepted an identity computed before an authoritative Health input changed.**

This is not evidence that the V9 numerical formula is wrong. The comparison uses the existing production loader/fingerprint, not an independent numerical oracle. The actor is a synthetic direct-SQL writer in an isolated fixture, not an exercised HTTP mileage command or an authorization penetration test.

The counterexample is still material: the runtime itself treats current mileage as a fingerprint input, and the owner requires C0 → C* freshness, including fail-safe behavior under external PostgreSQL activity.

### Exact causal source

* `healthIntelligence.ts:174`: initial load/calculation occurs before the final transaction.
* `healthIntelligence.ts:149–160`: fingerprint includes current mileage and generic revision.
* `healthIntelligence.ts:184–193`: the final transaction checks access/current ownership epoch.
* `healthIntelligence.ts:194`: it proceeds to existing-snapshot lookup using the earlier fingerprint.
* `healthIntelligence.ts:195–206`: it can insert snapshot/categories without reconstructing all admitted current material.

Changing the calculator cannot repair this race. A generic-revision-only check is not an acceptable Option B remedy.

## 3. Stop decision and unqualified boundaries

After the first freshness violation, no further database qualification, oracle, population, catalog or adversarial run occurred.

No old passing counts are transferred to this recovery design. No mandatory scenario is silently marked passed or skipped.

Still unqualified:

* Release-boundary and workload calibration of a production budget.
* All actual application-writer permutations and writer-victim safety.
* C0/C* guard and Option B integration into the live runtime.
* Middleware/HTTP lock classification and pool-escape containment.
* FK, uniqueness, other indexes, deferred work, commit and transport outcomes.
* Independent calculation/persistence oracle and pristine full-persistence paired control.
* Cumulative 14→28→56→112→224→448 and extended 100/1000 stages.
* Exact complete current catalog population and provenance audit.
* Full adversarial/API/mobile/typecheck/build/architecture checks.

The 15 native subcases are not population stages, a complete concurrency receipt or full Health PASS.

## 4. Exact surgical boundary change proposed before authorization

**No protected edit has been made.**

Proposed primary file: `artifacts/api-server/src/routes/healthIntelligence.ts`.

1. **loadCalculation:** build calculator input once and return detached admitted canonical material alongside the unchanged V9 result. Use the adopted Option B projection, retaining source/epoch/time/version semantics and decoder fidelity. Do not treat raw descriptive manifest or generic revision as canonical identity.
2. **calculateAndPersistUnshared admission:** pin one calculation instant and trusted scope; capture immutable C0 in bounded, consistent DB execution. The current pre-transaction unbounded load is not sufficient.
3. **calculateAndPersistUnshared final transaction:** after actual qualified application/input protection and current access/epoch checks, reconstruct C* at the identical pinned instant/context. Require exact canonical equivalence before either lookup/reuse or insertion. On mismatch, abort without persistence, stale fallback or automatic retry.
4. **Persistence identity:** use the adopted canonical identity for new decisions, preserve original legacy snapshot bytes/interpretation, and reject ambiguous/unadmitted reuse. Do not simply compare the current revision-containing fingerprint or repurpose historical roots.
5. **Transaction failure:** scope budgets to the actual Health transactions, preserve native SQLSTATE internally, and prove rollback for failures. Do not ship the probe's 1 ms candidate merely because these observations completed.

Necessary accompanying scope:

* A Health-specific transaction/admission helper, with proof that all queries use the configured connection.
* Method-specific preliminary Health DB checks in `middlewares/garageAccess.ts`, if they otherwise escape the bounded contract; preserve access checks and unrelated routes.
* Focused isolation/regression tests, including a pristine full-persistence control and this same operation-path attack.

Before applying any protected patch, prepare its literal diff against the frozen source and confirm compatibility with the existing approved canonical modules and persistence schema. If additional schema, canonical encoding, public API or historical compatibility changes are necessary, report their exact proposal separately—this report does not authorize them.

The V9 calculator, weights, scoring version, AI/subscription policy and historical snapshots are outside the proposed fix.

## 5. Integrity and disposition

All **1,763 protected baseline hashes** match after execution. No original runner, compiled capture, calculator, route, schema, migration or configuration file was overwritten. Generated probe artifacts are separate from the original runtime.

The disposable database was dropped, source template retained and test connections closed. No application database, production service, role/credential or Main deployment was changed.

**Required next decision:** authorize preparation and review of the exact surgical protected-runtime fix. Do not restart the qualification campaign until the demonstrated failure has an authorized remedy. Do not mark the task complete on delivery of this report.