# Health V9 — Phase 1 concurrency closure design

## 1. Authority, disposition and evidence layers

Read-only design. Health V9 remains OPEN and the engineering closure remains IN_PROGRESS. G22 remains OPEN; AP01 remains BLOCKED. Its feasibility decision is unchanged and is not investigated or redesigned here. No population qualification, implementation or execution is authorized.

The owner-established observation is **PRODUCT DEFECT — persistence freshness violation**: the unchanged `calculateAndPersistUnshared` admitted older inputs; authoritative mileage changed; one snapshot and ten categories committed; the stored fingerprint differed from a fresh authoritative fingerprint at the same persisted calculation instant. This is not a numerical calculator defect or a test limitation. This design accepts that observation without rerunning it.

Three evidence layers must not be conflated:

1. **Workspace source:** `artifacts/api-server/src/…`, including the defective unchanged operation.
2. **Separate candidate:** `docs/health-v9-final-temporal-implementation/b/…`. It contains proposed admission, phase execution and protection machinery, but its existence is not evidence of deployment, complete concurrency safety or approved production settings.
3. **Prior documentary evidence:** adopted Option B policy, recovery design and REINDEX adjudication. Their historical receipts are not new test results.

File/line references below refer to inspected source, not running production. No database metadata was queried. The companion JSON binds proposed change regions and integrity observations.

## 2. Exact current admission, calculation, persistence and delivery boundaries

### Workspace operation

`routes/healthIntelligence.ts:80–165`, `loadCalculation`:

- Loads saved applicability, manufacturer facts/conflicts and maintenance history.
- Separately loads ownership at 85–90, service records at 115–120 and active history at 125–139.
- Builds evidence and calls unchanged `calculateHealth` at 144–148.
- Builds the existing fingerprint at 149–160. It includes generic revision, which is not aligned with the adopted Option B policy.
- Returns mutable loaded material/result. This is **not an immutable admitted C0** and is not one demonstrated coherent protected read.

`calculateAndPersistUnshared:173–207` calls that entire load/calculation before the transaction. The transaction starts at 184. It locks the owner, resolves access and compares ownership epoch at 185–193. It does **not** recollect mileage, maintenance, evidence, history or applicability.

Both reuse at 194–195 and insertion at 196–206 therefore use the earlier fingerprint/result. Revalidation is authorization/epoch-only, not C0→C* freshness. A fresh epoch check cannot certify fresh Health inputs.

`calculateAndPersist:216–222` coalesces by owner/bike/request dimensions, not a protected input identity. `handleCurrent:268–290` awaits the operation and emits JSON. A successful transaction resolution precedes response construction, but the route does not establish a complete connection/commit-acknowledgement failure model or a continuous authorization guarantee through client receipt.

History has its own transaction at `healthIntelligence.ts:325–347`; earlier GET access work occurs in `middlewares/garageAccess.ts:11–40`. These are not automatically covered by fixing only the explicit recalculation handler.

### Separate candidate

Candidate references below are prefixed by `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/`.

- `lib/healthRuntime.ts:13–26`: scope captures request dimensions and one instant; capture phase completes, detached calculation runs, then a distinct current phase starts.
- `lib/healthLiveAdmission.ts:110–158`: canonical material omits generic revision, retains ownership/bucket/material, copies canonical bytes, detaches numerical input and stores private capture provenance. A separate guard retains saved configuration/context/conditions. `assertCaptureCurrent` checks the owned captures, scope, guard and bytes.
- `lib/healthPhaseActions.ts:65–88`: capture authorizes/collects; current reauthorizes, recollects, compares before identity lookup.
- `lib/healthPhaseActions.ts:91–120`: snapshot/category writes are in the phase transaction; complete category membership is checked.
- `lib/healthPhaseExecutor.ts:285–315`: owned connection, BEGIN, local settings, fixed actions, precommit delivery check, COMMIT acknowledgement, then delivery check.
- `lib/healthPhaseExecutor.ts:316–335`: preserves known terminal facts; otherwise classifies potentially dispatched/lost commit as UNKNOWN.

This candidate demonstrates the intended *shape* of the missing boundary, not proof that its protection set covers every writer or that all its policy/storage prerequisites are established. It must not be silently substituted for the workspace runtime.

## 3. Health-relevant input inventory and allowed identity

This inventory follows the actual V9 loaders. Changes to selected row membership/order are inputs too; protecting only rows returned by a limited query is insufficient.

| Input/source fields | Loader/use | Mutation that can invalidate C0 |
|---|---|---|
| `motorcycles.current_mileage` | Maintenance 63–65; Health 94,145 | Mileage corrections, ride completion, authoritative updates |
| Saved `configuration_id`; configuration manufacturer/model/year/engine/variant/market/language | Maintenance 70–76 | Saved configuration change, configuration edit/removal, changed applicability |
| Request severe-use conditions and validated context presence | Maintenance 59–62,99,204 | Request mutation between phases; freeze request scope, do not reread mutable request |
| Manufacturer facts: id, source/version/chunk lineage, type, applicability, value JSON, verification | Maintenance 77–107 | Fact insert/update/delete; applicability or verification change |
| Source/version active status, exact applicability fields, version ordering | Maintenance 82–100 | Active-set change, version activation, inserted higher-priority fact; limit membership |
| Fact conflicts: endpoints/type/status and both applicable active source/version joins | Maintenance 108–134 | New conflict, resolution or changed applicability |
| Rule-keyed maintenance history: rule/event keys, mileage/date, metadata, verification and occurrence counts/anchors | Maintenance 135–201 | Completion insert/change/delete, malformed/duplicate/numeric/legacy occurrence change, anchor reorder |
| Service-history maintenance id/mileage/date/verification | Health 115–120 | Provenance or date/mileage mutation; top-500 membership/order change |
| Active history event types, tombstone and correction graph | Health 125–139 | Damage/incident change, correction insertion, tombstone, top-200 membership |
| Derived schedule/completion/service/coverage evidence, conflicts, warnings and uncertainty | Health 101–148 | Changes above alter mapped evidence even when final numerical score coincides |
| Ownership epoch and start boundary | Health 85–90,151 | Transfer, A→B→A, ownership-start mutation |
| Frozen V9 version and approved bucket, one pinned evaluation instant | Health 143–159 | Context/time mismatch between phases; preserve bucket identity separately from evaluation instant |
| Current principal, owner/deletion, entitlements and capacity classification | `garageAccess.ts:35–129` | Access loss, deletion, transfer, entitlement change or expiry; authorization guard, not a new scoring/identity dimension |

The metadata that the maintenance engine actually consumes must follow the approved projection, not all stored JSON. Neither descriptive canonical-loader fields nor whole row objects may become new identity dimensions.

Generic revision alone is explicitly **not** identity. A photo/nickname revision-only update with identical admitted material must not become `HEALTH_INPUT_CHANGED` merely because revision differs. A concurrent row lock conflict may still cause a distinct contention failure; that is not evidence of identity change.

Motorcycle evidence documents and component lifecycle records are not independently consumed as physical-condition inputs by this Health route. They matter only through an already admitted maintenance/provenance/history effect. Adding evidence-table contents, document paths, component wear, profile versions or subscription tier to C0 would silently widen V9 and is excluded.

Do not replace source-sensitive timestamps with generic ISO strings, round numeric data to displayed values, sort order-sensitive evidence, merge null with absent, omit conflicts because scores match, or derive missing legacy context from current state. Byte equality is meaningful only for a correctly admitted, versioned projection.

## 4. Minimum surgical C0 → C* boundary

The minimum is not an extra epoch/revision check. It requires the following coherent operation boundary:

1. Establish trusted principal/bike scope and one calculation instant. Detach request applicability/severe-use input before asynchronous work.
2. Admit C0 through a single owned transaction/connection with a complete qualified protection set and a coherent read. Earlier access reconciliation is a real writer and must be explicitly included, not called under fictitious READ ONLY safety.
3. Retain immutable canonical bytes, detached V9 numerical input, original epoch/start, principal and separate applicability guard. Neither callers nor a returned mutable object may alter the authoritative copy.
4. Release the capture transaction only after known terminal outcome. Run the unchanged V9 calculator outside its locks using the detached numerical input.
5. Begin a **new** protected persistence phase. Establish local conflict limits before application-relation access. Revalidate current principal/ownership/deletion/access/epoch and protect all source ranges needed for reconstruction.
6. Reconstruct C* using the same admitted projection and the same calculation instant/request context. Database-derived applicability must be freshly resolved and compared, not replaced by C0 merely to force equality.
7. Compare exact canonical material and scope/epoch/context guards before **either** snapshot reuse or insertion. Mismatch rejects the attempt; no stale fallback, stale DTO, automatic recalculation or retry.
8. Hold complete source/auth protection through canonical lookup, insertion/category validation and acknowledged commit. Equality followed by an unprotected interval is not freshness.
9. Deliver only under the approved temporal/access contract. Pinned calculation time does not pin current entitlement validity.

READ COMMITTED with complete protection avoids using an old persistence snapshot established before protection. Repeatable read without a current protected recheck can hide an intervening commit. Changing isolation alone is not a surgical proof of freshness. Read-only rejection is not an implementation or qualification of this operation.

Option B identity retains approved motorcycle/version/epoch/start/bucket/canonical material; generic revision remains command/sync metadata. Separate guards do not silently become new fingerprint dimensions. Existing numerical/time/decoder adjudications remain prerequisites, not decisions made here.

## 5. Four distinct concurrency contracts

| Contract | Required guarantee | What does not prove it |
|---|---|---|
| Calculation correctness | Unchanged V9 on immutable admitted inputs at the pinned instant | Lock timeout; successful insert |
| Ordinary application writers | Inputs/auth cannot change after protected C* through commit; writer-victim constraints satisfied | Lock order alone; a “small” positive timeout |
| Database maintenance | Qualifiable bounded fail-safe conflict handling | Invented maintenance fence; catalog table NOWAIT alone |
| Provider/autonomous activity | Explicit limits and accurate known/unknown outcomes | Local PostgreSQL behavior as provider/production equivalence |

No trusted gateway is invented in the Development topology. Unrestricted direct SQL, disabled constraints, provider behavior and schema replacement are not made safe by an application helper.

## 6. Actual lock order and writer interactions

The older recovery proposal lists catalog → local relations → owner/user → motorcycles/children → outputs. The inspected candidate instead locks the **target motorcycle first** (`healthProtection.ts:5–8`), then catalog SHARE, local ROW EXCLUSIVE, FK metadata, user row, owner state, all owner motorcycles, target children and billing rows (`9–50`). These are different orders. Neither is accepted as universally safe.

`ROW EXCLUSIVE` table locks are compatible with ordinary DML's same mode; they are not source-mutation exclusion. Catalog SHARE can exclude DML but does not exclude every index-maintenance wait.

`lockGarageOwner` currently performs an `INSERT … ON CONFLICT` then blocking row `FOR UPDATE` (`lib/garageAccess.ts:178–182`). Adding NOWAIT only to its later select leaves an earlier unique/FK wait.

| Writer/interaction and evidence | Can invalidate C0? | Can Health wait / writer become victim? | Proposed protection and source/schema limit |
|---|---|---|---|
| Garage/profile/deletion/restore: `routes/garage.ts:46–83,266–299,458–508`; purge root lock at 166–167 | Mileage/applicability/deletion yes; cosmetic revision alone no | Owner/root row and cleanup conflicts; mixed implicit edges can make either side a victim | Root/owner protection plus canonical comparison; broad owner helper does not prove all entrypoints participate |
| Ride completion: `routes/ride.ts:140–198,448–449` increments authoritative mileage | Yes, even without a new maintenance/history row | Bike updates, ride-private/FK locks and Health's reverse ordering need schedule evidence | Fresh root mileage comparison and held root protection; cannot rely solely on owner sync lock |
| Sync batch: `routes/sync.ts:152–193,540–544` | Admitted mutations and deletion/access yes | Owner-state insert/lock plus later child/root operations | Classify every command actually affecting projection; same-owner serialization is only part of protection |
| Ownership: `routes/ownership.ts:29–36,367–397` locks sorted owners then transfer credential | Epoch/owner/start yes | Health root-first vs transfer owner-first can create reverse ordering; explicit NOWAIT yields only at its own acquisition | Verify legitimate owner before child access, current epoch/start and both owner paths; do not widen disclosure to lock another owner's rows |
| Maintenance completion: `routes/maintenance.ts:348–403` owner → workshop/credential → bike → calculation/insert | Yes | Workshop, root, maintenance FK and unique waits can overlap catalog locks | Root plus full relevant maintenance row/range protection; preserve evidence authority; workshop path is an extra edge |
| History insert/correction: `routes/history.ts:334–363` owner then target correction row | Yes | Correction FK and existing-row conflicts; phantom insert can evade returned-row locking | Parent + existing child/correction protection; composite same-bike FK required |
| Evidence/provenance: maintenance verification mapping; `routes/garage.ts` evidence references/deletion; manufacturer knowledge fact/conflict writers at `706–784` | Only admitted effects; generic documents alone no | Manufacturer source/fact/conflict table DML and FK/unique edges; not all share an owner lock | Catalog relation protection for predicates plus maintenance/history protection; no new document identity |
| Billing/access: `routes/billing.ts:200–201,242–257,296–299,344–345` owner reconciliation | Authorization yes, not Health score identity | User/billing/owner/bike ordering, upserts and temporal expiry | Protect parent/user, existing billing rows and new-row paths; recheck current access; locks cannot stop wall-clock expiry |
| Earlier middleware: `middlewares/garageAccess.ts:11–40` GET transaction, recalculate bypass | Reconciliation changes access classification | Blocking owner insert/select occurs before route-level budget | Health-specific phase ownership must cover GET/HEAD/categories/explanation/history and recalculation; preserve non-Health paths |
| Health readers/access reconciliation: `garageAccess.ts:60–100,109–129`; Health history 325–347 | Reconciles bike access; not pure read | Can acquire write locks and enter cycles while called by a read route | Explicit phase boundary and ordering; never assume read-only execution |
| Output lookup/insertion: Health 194–206; candidate actions 81–120 | Does not change C0, but races on winner/completeness | Unique index, snapshot FK, category uniqueness and legacy/other issuers can wait | Scoped nonwaiting identity arbitration only among participants, native index conflict handling for all others |

### FK and schema proof limits

Source declarations include motorcycle child FKs in migrations `0010_shiny_naoko.sql:29`, `0012_phase9_health_snapshots.sql:3,27`, `0047_phase1_garage_data_foundation.sql:27–29,62–67,83–95`; history's composite correction FK is in `0011_omniscient_vance_astro.sql:2`. Owner sync state references users in `0001_sync_foundation.sql:28`. These are declaration evidence, not installed-schema attestation.

A validated immediate FK can require a key-share parent lock for a **new/reparented child**, conflicting with parent FOR UPDATE. It does not force every non-key update/delete of an existing child to lock the parent. Existing children must be protected separately. A correction insert also introduces its own parent-lock dependency. Zero-child cases and predicate phantoms must be explicitly covered.

The candidate checks FK columns/schema/validation/deferrability/trigger enablement at `healthProtection.ts:16–41`; this is not evidence those checks passed on any target. Constraint triggers, enforcement mode and exact indexes require separately authorized native attestation.

**Remaining contradiction:** explicit NOWAIT does not apply to implicit index/FK/unique waits. A writer can hold a child/index resource, wait for a parent held by Health, and Health can then wait for that resource. A positive lock timeout bounds one wait but does not prove the writer cannot be a deadlock victim. Reversing the order without a complete writer proof is not a solution. No global serialization or writer-wide refactor is proposed as “surgical.”

## 7. Smallest bounded maintenance mechanism and REINDEX behavior

Proposed mechanism: existing PostgreSQL explicit NOWAIT/nonblocking transaction advisory acquisition where supported, plus **transaction-local positive `lock_timeout = L`** for remaining implicit lock waits. No numerical L is selected. No global setting changes.

`lock_timeout` is per acquisition, not a whole-request/statement bound; zero disables it. Separately qualified statement, acquisition, lease and delivery/terminal budgets may be needed for cumulative work and transport. No values or production applicability are invented. Existing candidate policy fields are not adopted production settings.

The REINDEX counterexample in `docs/health-reindex-blocker-adjudication.md:124–135` records a compatible parent SHARE lock while the catalog index still blocked access. Table NOWAIT does not imply index NOWAIT. PostgreSQL does not supply a general SQL “all implicit locks NOWAIT” switch. No invented `LOCK INDEX` primitive, polling reservation, cached-plan protection or preflight exclusion is proposed.

Required overlap sequence, for **later separately authorized native evidence only**:

1. Establish a fresh authorized control and identify the actual conflicting index/path.
2. Overlap real REINDEX before/during a protected phase, including catalog and output indexes.
3. If a lock conflict survives explicit preclaims, the applicable local server budget must abort the statement; record actual SQLSTATE and internal subphase.
4. Prevent any remaining body/insert/commit dispatch. Send rollback only while the owned client/protocol can safely do so.
5. Require native ROLLBACK acknowledgement before reporting ROLLED_BACK. With acknowledged rollback, no snapshot/category writes from that transaction survive.
6. Dispose/release the lease safely, preserving the initiating failure and any secondary rollback/disposal failure separately.
7. Return a failure distinguishable from successful calculation. No stale fallback or automatic retry.

Observer-forced cancellation is containment evidence only, not evidence of a production timeout. `REINDEX CONCURRENTLY`, queued maintenance, release-before/after-budget and deferred/commit-time waits require distinct evidence; none is qualified here.

Required internal phases: ACQUIRE, BEGIN, SETTINGS, AUTHORIZE, PROTECT, COLLECT_C0, CALCULATE, COLLECT_CSTAR, COMPARE, LOOKUP, INSERT_SNAPSHOT, INSERT_CATEGORIES, VALIDATE_CATEGORIES, PRECOMMIT, COMMIT, ROLLBACK, DISPOSE, DELIVERY. A single BODY label in the candidate executor is insufficient to preserve the exact internal conflict location; nested actions need attributable phase markers.

## 8. Terminal outcomes, lease ownership and delivery

| Evidence | Outcome/action |
|---|---|
| `55P03` at known lock operation | Lock conflict; NOWAIT vs timeout attribution requires more than SQLSTATE; rollback, no retry |
| `40P01` | Deadlock; preserve which participant was victim; writer-victim outcome is unresolved/failed concurrency evidence |
| `40001` | Serialization failure; rollback, no implicit retry |
| `57014` | Cancellation; distinguish server budget from observer/operator cancellation |
| C0/C* or scope/epoch mismatch | Freshness/auth rejection before lookup/insertion; no old-result fallback |
| Valid COMMIT acknowledgement | COMMITTED; later withheld delivery is not rollback |
| Valid ROLLBACK acknowledgement | ROLLED_BACK; no output from the rolled-back transaction |
| COMMIT dispatched but acknowledgement lost | UNKNOWN; may already have committed; cannot claim zero surviving output |
| Rollback acknowledgement lost / connection unusable | UNKNOWN; disposal is not proof of server rollback completion |
| No transaction dispatched | NOT_STARTED, provided that fact is known |

This exposes a limit in the requested REINDEX outcome: confirmed rollback is achievable only with a functioning server/protocol delivering that acknowledgement. It cannot be guaranteed under simultaneous transport loss. The safe response is no success delivery and an explicit UNKNOWN terminal fact, not invented rollback certainty. This unresolved qualification boundary contributes to NOT_READY.

Use one owned leased client per DB phase, a transaction-bound adapter and no exposed shared-pool escape. Reject late/unawaited work; dispose late-acquired clients; prevent duplicate release; retain listeners until ownership ends. Candidate executor `249–300` routes queries through its adapter, but dynamic imports (`healthPhaseActions.ts:44`) and helper internals still require consumption proof. A timeout promise settling is not server cancellation/disposal proof.

A commit can be durable even when delivery fails. Authorization at C0 is never sufficient for C*. Entitlement expiry during calculation/commit/delivery is a separate temporal contract; no invented margin or guarantee through client receipt. Public failure must remain safe and not expose SQL/evidence/credentials; exact internal phase and terminal state must be preserved.

## 9. Atomic outputs, identity and historical compatibility

Preserve random opaque UUID row IDs (`healthIntelligence.ts:181,203–204`; candidate actions 95,109). No deterministic-ID substitution, reservation table or global output lock.

Workspace uniqueness is `(motorcycle_id, calculation_version, input_fingerprint)` and category uniqueness is `(snapshot_id, category_id)` in `0012_phase9_health_snapshots.sql:23,42`. The candidate's staged cutover uses a separate partial canonical key including epoch/format in `0065_health_identity_format_cutover.sql:6–14`. Do not treat that staged schema as installed or silently activate it.

Reuse and insertion must both follow fresh protected C*. All ten expected category IDs must exist exactly once; “LIMIT 10 returned something” is not a completeness proof. A missing/extra/duplicate category fails the attempt, not a repair of immutable historical rows.

Retain atomic snapshot+category transaction semantics and existing approved uniqueness. Native uniqueness handles independent competing issuers; advisory arbitration only covers participating issuers. A conflict winner must satisfy complete identity/epoch/version/format/time and category eligibility, not merely score equality.

Legacy identity compatibility, original timestamps and lineage remain immutable. Do not recompute old fingerprints, infer original context from today's data, or create an alias/reservation schema in this design. Workspace/candidate schema and lookup differences are a prerequisite blocker to a minimal implementable patch.

Within-bucket identity does not authorize stale numerical delivery at a later evaluation instant. Preserve the existing separate temporal adjudication rather than quietly making exact time a new fingerprint dimension. No new output semantics are selected here.

## 10. Surgical change boundary and future evidence

The companion `PHASE1-CONCURRENCY-CHANGE-MAP.json` identifies exact files/functions/regions, current/proposed behavior, necessity, preserved invariants, unchanged areas, required native evidence and rollback/failure semantics. All entries are proposals; none was edited.

The smallest coherent boundary spans admission/projection, operation orchestration, complete protection, phase-owned execution, both output paths and earlier Health access work. The frozen calculator is expressly excluded. Merely transplanting a candidate module does not establish source/loader/schema/policy compatibility.

Future evidence must use the real unchanged calculation and persistence path, not a read-only error, mocked DB or observer-forced timeout as a substitute. Required schedules include every mutation row above, unchanged-input positive controls, empty-child insertions, FK-trigger effects, two owners/bikes, concurrent Health calls, uniqueness winners, all category insertion failure points, REINDEX phases, delayed/lost commit/rollback, late pool acquisition, disposal and middleware transactions.

No such evidence is executed or newly authorized here. No population qualification follows this document.

## 11. Protected integrity and accounting

The companion JSON records fresh filesystem hashes and comparisons:

- Workspace and candidate `healthEngine.ts` match recorded SHA-256 `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b`.
- The inspected older recovery manifest contains **1,758** entries, not a fresh verified 1,763/1,775 count. Three files already differ: `artifacts/api-server/src/test/healthV9Oracle/importAudit.ts`, `artifacts/api-server/src/test/healthV9Oracle/tsconfig.json`, `lib/db/src/index.ts`. This task does not attribute, undo or authorize those differences.
- Candidate start inventory covers **350** files. End comparison and Option B policy hash comparison are recorded in the JSON.
- Thus “all historical protected hashes match” is **not** claimed. No protected source or candidate change is made by this design task.

```text
source_changes = 0
production_changes = 0
database_operations = 0
tests_qualification = 0
fixtures = 0
runner_implementation = 0
configuration_changes = 0
commit_push_Main_deploy = 0
```

Only the three requested documentary outputs are created. Filesystem/hash inspection is not application execution, database attestation or a passing test campaign.

## 12. Readiness decision

Known gaps remain: complete ordinary-writer protection and victim-safety proof; candidate lock-order/implicit-wait interactions; precise terminal behaviour under acknowledgement loss; deployed-vs-candidate canonical/storage/policy alignment; qualified local budgets and native disposal evidence; historical integrity-baseline reconciliation.

This is not yet a contradiction-free minimal implementation specification. Do not implement, close Health, reopen G22/AP01, or start population qualification. Health engineering closure remains IN_PROGRESS; G22 OPEN; AP01 BLOCKED. Later implementation and execution require separate authorization.

NOT_READY_FOR_IMPLEMENTATION_AUTHORIZATION
