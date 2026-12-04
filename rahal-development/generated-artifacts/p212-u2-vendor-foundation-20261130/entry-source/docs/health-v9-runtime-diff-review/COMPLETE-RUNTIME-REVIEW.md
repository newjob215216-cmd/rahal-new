# Complete runtime fix request — blocking disposition

**NOT READY FOR AUTHORIZATION**

This document does **not** deliver the requested complete literal implementation diff. The earlier nine-file diff remains a prerequisite proposal, not a runtime fix. A complete candidate cannot be represented by wiring its helpers into the existing route unchanged.

Only read-only source inspection and this review document were performed for this request. No proposed program, SQL, migration, test, generator, qualification campaign or Main operation was executed. No protected production source was changed. Earlier static receipts do not validate a new runtime integration.

## A. Exact literal diff: not delivered

The missing work is actual implementation drafting, not merely deployment approval. In particular, there is no completed live admission adapter, bounded connection implementation, complete protected reload, middleware integration, readiness validator or executable regression suite in this package.

Do not treat existing `broader-prerequisites.patch` as satisfying A. Its helper preconditions do not become established facts by passing `"proven"` literals.

### Repository contradictions and gaps found in this inspection

1. **Completion timestamp origins are mixed.**
   * `routes/maintenance.ts:135–143`: the direct history query maps raw `completed_at`.
   * `routes/maintenance.ts:180–181`: selected scheduling anchors are built with PostgreSQL `jsonb_build_object`.
   * `routes/maintenance.ts:192–200`: the loader decodes those JSON anchors, or constructs a synthetic summary with `new Date(0).toISOString()`.
   * `routes/healthIntelligence.ts:92–100`: Health passes `loaded.calculationHistory`, not the direct history array, into maintenance calculation.
   * `routes/healthIntelligence.ts:113`: completion evidence uses the selected completion's timestamp.
   * `routes/healthIntelligence.ts:115–120`: separate direct-service evidence uses raw-query `completed_at`.
   
   A live adapter must distinguish direct raw-query text, database-produced JSON text and synthetic derived ISO text. Source kind must come from the query/producer branch, never from parsing the value or from the completion ID alone. The earlier raw-query completion-source proof permits only `postgres-query-text`/`json-string`, so it does not explicitly attest the synthetic branch. The earlier description that completion/history uniformly uses the SQL-column tag must not be implemented.

2. **The canonical schema does not admit raw metadata.**
   * `lib/canonicalHealthIdentitySchema.ts:38–45` requires admitted interval anchor states and retained lineage.
   * `routes/maintenance.ts:199–200` returns original metadata, including potentially null/untrusted shapes.
   * `lib/maintenanceEngine.ts:320–340` tests/consumes theoretical mileage and date anchors conditionally.
   
   A generic object copy, `JSON.parse` success or global removal of all unsupported metadata cannot supply dependency-local admission. The adapter must establish each actually consumed anchor independently while preserving historical roots and lineage. It must distinguish “absent,” “null,” “excluded” and accepted values rather than convert unsupported values into neutral evidence. That production adapter has not been drafted.

3. **There is preliminary database work outside the route.**
   * `app.ts` mounts `provisionDevelopmentMockAccount`, rate limiting and garage middleware before the router.
   * `lib/developmentMockAuth.ts:17–28` begins the development provisioning path, including a DB transaction.
   * `middlewares/garageAccess.ts:15–26` bypasses only recalculation; other motorcycle Health paths can enter its independent transaction.
   * `lib/garageAccess.ts:60–100` performs classification updates, not just authorization reads.
   * `lib/garageAccess.ts:178–181` can insert owner state before waiting for the owner lock.
   
   The final design must cover applicable provisioning and access work without removing authentication or silently skipping authorization. A final-INSERT-only timeout misses this boundary.

4. **History has its own access/read race.**
   `routes/healthIntelligence.ts:325–336` finishes the access transaction before reading the bike, ownership, snapshots and categories from the outer database. The complete Health-path transaction proposal must account for this path; only fixing recalculation is insufficient.

5. **The current pool is not a bounded transaction receipt.**
   `lib/db/src/index.ts:13–14` constructs a pool and a Drizzle wrapper. A future wrapper must control acquisition, one checked-out connection, BEGIN, setting installation, every query, COMMIT/ROLLBACK and release/destruction. Statement/lock settings do not themselves bound pool acquisition, transport or acknowledgement. A Promise deadline is not cancellation or rollback evidence.

6. **Application-writer safety remains unqualified.**
   Explicit NOWAIT on one owner row does not cover complete child sets, zero-child inserts, reparenting, corrections, catalog changes, access changes or implicit index/FK/unique waits. Nor does a small lock timeout prove that an application writer cannot become a deadlock victim. No invented global table-lock strategy is substituted for that missing proof.

## B. Changed-file list

### Actual changes in this request

* `docs/health-v9-runtime-diff-review/COMPLETE-RUNTIME-REVIEW.md` — this review disposition only.

### Known future production change boundaries — not a final implementation manifest

| Path | Why it must be addressed |
|---|---|
| `artifacts/api-server/src/routes/healthIntelligence.ts` | Capture numerical input/C0 together; guarded C* before lookup/write; canonical persistence; history transaction; failure mapping |
| `artifacts/api-server/src/routes/maintenance.ts` | Expose trustworthy producer-branch attribution and selected source material without modifying calculation semantics |
| `artifacts/api-server/src/lib/canonicalHealthIdentitySchema.ts` | Exact mixed timestamp source contract, including derived synthetic branch |
| `artifacts/api-server/src/lib/canonicalHealthIdentity.ts` | Source/projection coherence validation |
| `artifacts/api-server/src/lib/garageAccess.ts` | Same-connection, nonwaiting protection before initialization/reconciliation; keep existing non-Health behavior |
| `artifacts/api-server/src/middlewares/garageAccess.ts` | Avoid independent unbounded preliminary Health transactions; preserve access enforcement |
| `artifacts/api-server/src/lib/developmentMockAuth.ts` | Cover applicable preliminary provisioning without introducing a test/auth bypass |
| `artifacts/api-server/src/app.ts` | Establish the proposed boundary before applicable DB middleware, if the finalized design requires request-scoped connection ownership |
| `lib/db/src/index.ts` or a new Health-specific connection module | Checked-out connection ownership and complete transaction outcome accounting; do not globally change PostgreSQL settings |
| `lib/db/src/schema/rahal.ts` | Format discriminator and final indexes/checks |
| New Health admission/protection/failure/readiness modules | These implementations remain absent; names alone would not satisfy the diff request |
| `artifacts/api-server/src/test/healthV9Oracle/sourceAdmission.ts` and affected independent vectors | Independently specify mixed producer boundaries; do not reuse the SUT adapter to generate expected bytes |
| New operation-path integration tests | The executable tests in G remain to be drafted |

This is deliberately not labeled an exact complete future file list: that list depends on the missing literal implementation.

### Files and behavior that must remain unchanged

* `artifacts/api-server/src/lib/healthEngine.ts`: no proof requires a numerical calculator change.
* `artifacts/api-server/src/lib/maintenanceEngine.ts`: retain current selection, scheduling and numerical behavior.
* Adopted Option B policy: generic revision remains outside canonical Health identity.
* Historical snapshot results/fingerprints and original maintenance metadata: no rewrite/recalculation.
* Mobile/UI, AI scoring paths, subscription rules, odometer authority and component wear logic: no feature changes.
* Actual migration files, journal and snapshots: untouched in this request.

### Known production snapshot readers/writers

The source search locates direct runtime snapshot/category queries in `routes/healthIntelligence.ts`:

* `persisted`: identity reuse reader — must be format-explicit.
* `calculateAndPersistUnshared`: writer and conflict-winner reader — must be replaced, not merely given a new digest.
* `loadCurrentPersistedHealthForPassport`: presentation reader — retains epoch authorization and original historical presentation; not canonical admission/reuse.
* `/health/history`: presentation reader — preserve original values, but bring authorization and reading under the appropriate protected boundary.

Test/oracle/replay harnesses also inspect these tables. Destructive purge/account/garage paths and deployed/background binaries require a separate exhaustive dependency and operational inventory before calling the consumer list complete. An import search is not proof of the deployed fleet.

## C. Proposed schema phases — SQL remains text only

No migration file is created or registered. Numbers are **unassigned**. These two phase labels are not executable migration filenames.

### Additive phase

```sql
ALTER TABLE public.health_snapshots
  ADD COLUMN identity_format text NOT NULL DEFAULT 'LEGACY';
ALTER TABLE public.health_snapshots
  ADD CONSTRAINT health_snapshots_identity_format_check
    CHECK (identity_format IN ('LEGACY','health-v9-option-b-1')),
  ADD CONSTRAINT health_snapshots_canonical_identity_check
    CHECK (identity_format <> 'health-v9-option-b-1'
      OR (calculation_version = '9.0.0'
          AND input_fingerprint ~ '^[0-9a-f]{64}$'));
```

Preconditions: verified legacy-only state; exact existing column/index/constraint/trigger definitions; supported server behavior; backup/restore plan and independently approved execution budgets. No name-only `IF NOT EXISTS` acceptance.

Postconditions: old rows expose LEGACY without historical UPDATE; old global uniqueness remains; canonical activation stays disabled. Ordinary immutable guards remain enabled.

Locking: ALTER TABLE takes strong table locks; check validation may scan existing rows. Constant-default physical rewrite behavior is server/version dependent. No zero-downtime assertion.

Rollback: if enclosed in one actual transaction, failure before acknowledged commit rolls back the phase. A transport failure around COMMIT is unknown until independently reconciled. Once compatible binaries depend on the column, dropping it is not a safe routine rollback.

Compatibility: original binaries can continue only during a legacy-only stage with the old index/default. This is schema-additive, not authorization for canonical writers.

### Separately fenced cutover phase

```sql
CREATE UNIQUE INDEX health_snapshots_legacy_input_unique
  ON public.health_snapshots
    (motorcycle_id, calculation_version, input_fingerprint)
  WHERE identity_format = 'LEGACY';
CREATE UNIQUE INDEX health_snapshots_canonical_input_unique
  ON public.health_snapshots
    (motorcycle_id, ownership_epoch, calculation_version,
     identity_format, input_fingerprint)
  WHERE identity_format = 'health-v9-option-b-1';
DROP INDEX public.health_snapshots_input_unique;
ALTER TABLE public.health_snapshots
  ALTER COLUMN identity_format DROP DEFAULT;
```

Preconditions: additive phase verified; compatible format-explicit readers/writers; evidenced exclusion and drain of old instances/connections/readers; compatible rollback binary; no concurrent migration runner; qualified transaction and lock/statement budgets.

Postconditions: valid exact partial indexes, old global index absent, default absent, exact checks and immutability intact. Canonical activation still requires readiness plus complete admitted runtime.

Locking: ordinary CREATE INDEX blocks conflicting writes; ALTER/DROP require additional strong locks. The entire unit requires a real transaction. Creating both indexes inside cutover is the earlier broader draft's proposed ordering change, not an already-approved operational procedure.

Rollback: before acknowledged commit, actual transactional failure can roll back. After canonical writes, **do not** restore the old global key blindly: equal digest text across formats/epochs may be legitimate under the new keys and violate it. Do not delete/rewrite canonical or legacy rows to make downgrade succeed. Safe application rollback disables new canonical calculations and uses a compatible reader, retaining the discriminator/indexes/history.

Compatibility/fence: unmodified old writes can fail on missing default/conflict inference; old unfiltered cached readers can still read. Insert failure is not a read fence. Excluding old instances, sessions and background jobs depends on future deployment/provider controls not established in Development.

### Exact canonical lookup and conflict scope

```sql
SELECT * FROM public.health_snapshots
WHERE motorcycle_id = $1
  AND ownership_epoch = $2
  AND calculation_version = '9.0.0'
  AND identity_format = 'health-v9-option-b-1'
  AND input_fingerprint = $3;

-- On the canonical INSERT:
ON CONFLICT
  (motorcycle_id, ownership_epoch, calculation_version,
   identity_format, input_fingerprint)
WHERE identity_format = 'health-v9-option-b-1'
DO NOTHING
```

Execute neither until protected C* matches C0, access/epoch are current and schema readiness is established. Conflict-winner lookup uses the same full scope. LEGACY lookup is separately format-explicit and authorized by epoch; it is never a fallback after canonical failure.

## D. Protected-file safety

No protected files changed in this request. The preceding 1,763-hash receipt belongs to the preceding review work; it was not rerun here and is not a new runtime/test receipt.

The future protected change boundaries are listed in B; the absence of completed admission/transaction/test code means an exhaustive exact protected-change manifest has not yet been delivered.

## E. Unresolved assumptions

1. Accepted raw-query/JSON/derived timestamp representation and path evidence, with exact exceptional-value policy.
2. A production implementation of dependency-local metadata admission, preserving original lineage and root metadata.
3. Complete source, authorization, phantom and output protection across real writers, including implicit wait edges.
4. Qualified positive lock budget, aggregate statement/request limits and connection delivery/termination behavior. No 1 ms production default is selected.
5. Driver/server evidence available for transaction state, cancellation cause and COMMIT acknowledgement.
6. Actual schema metadata/readiness validation and all old-binary/readers/writers inventory.
7. Real deployment/provider exclusion and compatible rollback controls.
8. New independent expected source representations and executable operation-path test fixtures.

Required configuration could be represented by a future no-default, fail-closed interface. However, defining an interface is not proof that its budgets or infrastructure are qualified, nor is disabling every calculation a successful fix.

## F. Implementation risks and failure semantics

* **Incorrect source relabeling:** a valid timestamp spelling does not identify its producer.
* **Numerical drift:** filtering completion rows before maintenance calculation can change scheduling. Quarantine must follow the approved dependency boundary rather than silently change inputs.
* **Mutable capture:** freeze/copy trusted principal, pinned time, request view/severe-use inputs and the resolved saved context before asynchronous reuse. C0 and C* must use the same projection; distinguish an actual changed saved context from a mutated request.
* **Partial transaction coverage:** preliminary auth/access/provisioning and history queries can escape a final-route-only transaction.
* **Writer victimization:** bounded implicit waits do not prove nonwaiting application safety.
* **Unknown outcome:** never translate every thrown error into “rolled back.”
* **Incorrect rollout:** registering additive and cutover SQL together could execute the destructive phase before the old-reader fence.
* **Overclaiming validation:** prior six-file static checking neither compiles nor validates a not-yet-authored runtime integration.

Required internal classification:

| Evidence | Classification and required behavior |
|---|---|
| `55P03` | Lock unavailable; distinguish NOWAIT/timeout only using reliable operation/server evidence, not SQLSTATE alone |
| `40P01` | Deadlock; record victim/outcome and fail application-writer qualification where applicable |
| `40001` | Serialization failure; no implicit retry |
| `57014` | Cancellation; only attribute statement budget/operator/client cause when evidenced |
| Verified failed-transaction response | Aborted state evidence, not yet rollback acknowledgement |
| Acknowledged ROLLBACK | Rollback confirmed for that actual connection/transaction |
| Acknowledged COMMIT | Committed outcome; never subsequently label rollback because response delivery failed |
| Connection loss during COMMIT or uncertain send | Unknown outcome; destroy/reconcile appropriately, no automatic retry or stale fallback |
| Transport loss before final acknowledgement | Preserve uncertainty; local rejection/timeout is not server-state evidence |

No error or bounded maintenance conflict is a successful Health calculation. Snapshot/category atomicity requires the actual owning transaction, not only a helper accepting `tx: any`.

## G. Exact required regression cases — specifications, not executable tests

The following test bodies and their deterministic barriers remain **unwritten/unrun**. This table does not satisfy the brief's request to add exact executable tests.

| Required test | Operation/barrier | Required assertions |
|---|---|---|
| Pristine control | Actual admitted load and persistence at pinned instant without a writer | Successful runner exit, independent numerical/identity agreement, one snapshot and exact ten-category set; otherwise paired attack is invalid |
| Original mileage race | Writer commits `1000.123` between actual C0 and persistence entry | C* mismatch before any reuse/insert; no attempt-owned snapshot/categories; acknowledged rollback; no retry |
| Maintenance change race | Change selected completion/anchor after C0 | Exact reconstruction detects consumed change; separately preserve equality for approved excluded annotation changes |
| Evidence change race | Change consumed service verification/time or active incident/correction composition after C0 | Relevant change invalidates; zero-child insertion and correction phantom cases included |
| Ownership/epoch race | A→B and A→B→A after C0 | No cross-owner or old-epoch reuse, including hypothetical identical digest text |
| Stale authorization | Revoke effective access after C0, and across middleware/handler boundary | No private output/persistence; current access is checked inside protection |
| Concurrent application writer | Real writer holds/requests each relevant lock before and after Health preclaims | Health does not create prohibited wait/deadlock-victim behavior; writer result and wait evidence checked independently |
| Index/REINDEX | Native maintenance holds the demonstrated index conflict | Bounded native failure and confirmed rollback, no output, no safety-cancel mislabeling |
| FK/uniqueness | Real FK parent and competing semantic-identity insert conflicts | Native outcome accounted for; no hidden retry, wrong winner or partial categories |
| Category completeness | Missing, duplicate, extra and wrong category identities | Reject malformed canonical snapshot; fetching only ten must not hide an eleventh |
| Semantic identity conflict | Concurrent equivalent admitted captures; separate equal-text legacy/canonical and epoch scopes | Only authorized full canonical scope can win/reuse; categories inserted only by new-row winner |
| Pool escape | Instrument every preliminary/loader/access/output query with connection identity | Same configured connection in each owning phase; global-pool helper calls fail test; no query precedes phase settings |
| Unknown commit/transport | Drop delivery before/after COMMIT send and after server commit | Correct unknown vs acknowledged outcomes; no false rollback claim, stale fallback or duplicate automatic retry |
| Producer branches | Raw ownership/service, JSON numeric/legacy anchors, synthetic summary, microsecond distinctions | Independent expected source tags/bytes; no Date normalization or raw/JSON relabeling |
| Dependency quarantine | Mixed unsupported metadata with accepted independent mileage/time dependencies | Preserve unrelated admissible dependencies, original lineage/history and frozen numerical contract |
| Middleware/history | GET current/categories/explanation/history and POST recalculate; applicable development provisioning | No unbounded preliminary DB work or access/read gap; ordinary auth remains intact |
| Schema/cutover | Additive interruption, cutover interruption, invalid index/check/default, old reader still alive | No activation from journal/name-only checks; no unfenced canonical activation; compatible rollback retains historical rows |

All original closure populations, actual catalog coverage, adversarial/API/mobile/build checks and independent-oracle obligations remain mandatory after separately authorized implementation. None was run or waived here.

## Disposition and next necessary work

**The requested complete diff is still outstanding.** The next implementation-drafting work must join a concrete producer-aware admission adapter to a concrete owning-connection/protection implementation, then route every affected Health path through it and write the actual barrier-driven tests. Unsupported activation inputs must remain explicit fail-closed dependencies, not invented operational controls.

Do not authorize the existing prerequisite bundle on the strength of this document. No implementation, qualification resumption or Main operation is authorized.

Health is not fixed, CLOSED or PASS. Task remains incomplete.