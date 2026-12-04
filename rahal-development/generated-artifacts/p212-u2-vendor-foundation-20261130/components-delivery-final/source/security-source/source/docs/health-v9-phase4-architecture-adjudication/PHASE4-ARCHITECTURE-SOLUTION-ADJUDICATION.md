# Health V9 Phase 4 — architecture solution adjudication

## Authority and primary result

**RESULT B — CURRENT ARCHITECTURE CANNOT PROVIDE THE REQUIRED GUARANTEE**

This conclusion is scoped to the **current workspace and inspected candidate boundary**, not a theorem that every possible application redesign is impossible. The workspace demonstrably lacks persistence freshness. The candidate's nonwaiting explicit locks plus positive implicit-lock timeout do not establish the stronger ordinary-writer non-victim guarantee. No source-complete alternative satisfying all restrictions has been established. Do not confuse a possible freshness repair with a solution to the full protected contract.

**Completion status: BLOCKED — EVIDENCE INSUFFICIENT.** The missing fact is a complete ordinary-writer/implicit-acquisition exclusion proof, not permission to execute a campaign. An abstract possible cycle is not a newly observed native deadlock. Neither a universal impossibility theorem nor production qualification is claimed.

Authority: the Phase 4 owner brief, current source, adopted Option B policy, prior recovery design, Phase 1 documents, separate temporal candidate and REINDEX adjudication. Candidate source is reference-only. All citations below are workspace-relative; `candidate/` means `docs/health-v9-final-temporal-implementation/b/`. No installed database state was inspected.

## Current defect and separate evidence layers

The owner-established **PRODUCT DEFECT — PERSISTENCE FRESHNESS VIOLATION** remains unchanged: older inputs were calculated, authoritative mileage changed, and the unchanged operation committed a snapshot and ten categories whose fingerprint differed from a fresh authoritative fingerprint at the same calculation instant.

Workspace `artifacts/api-server/src/routes/healthIntelligence.ts:80–165` loads and calculates before the transaction at 184. Lines 185–193 recheck access/epoch only. Both reuse (194–195) and insert (196–206) consume the earlier fingerprint. This is not a calculator defect or fixture limitation.

Candidate `lib/healthRuntime.ts:13–26` captures, returns from the capture phase, calculates detached inputs, and opens a separate current phase. `lib/healthPhaseActions.ts:70–120` compares before lookup and validates categories. This is a materially different operation, not evidence that workspace behavior is repaired.

## Exact C0 lifecycle

The smallest potentially coherent freshness boundary is an operation with **two database transactions**, not one connection/transaction spanning calculation:

1. Bind trusted principal, motorcycle, request context and one evaluation instant.
2. Acquire an owned capture connection; BEGIN; apply qualified local settings before relevant queries.
3. Authorize and reconcile access under reviewed protection. Capture a coherent input view. A multi-statement READ COMMITTED loader without protection is insufficient; a READ ONLY transaction cannot run the existing reconciliation writes.
4. Produce privately retained canonical bytes, detached numerical input and separate scope/context guards: immutable C0.
5. Finish the capture transaction with a known acknowledgement. Release its locks and lease. **Do not hold capture locks during calculation.** Capture-side reconciliation may have committed even if the later attempt fails; the two phases are not one atomic request.
6. Calculate frozen V9 outside every capture/persistence transaction. No database queries, mutable request rereads or automatic retry.
7. Acquire a new owned connection and begin protected persistence transaction **Y***. It need not be the same physical connection as capture.
8. Set local limits, authorize again, obtain complete source/authorization protection, then reconstruct C* from fresh current rows at C0's exact evaluation instant.
9. Compare canonical bytes and exact separate guards. Any mismatch rejects before lookup or insertion. An old repeatable-read snapshot cannot serve as fresh C*.
10. While retaining protection: look up an eligible winner, or insert one random-UUID snapshot and the complete expected category set. Validate winner/category eligibility.
11. Precommit authorization/temporal check, COMMIT, observe terminal acknowledgement, then delivery check. Delivery failure after known commit does not undo that commit.

**Can capture safely end before calculation? Yes, conditionally.** C0 need only describe its coherent admitted past view; C* establishes whether that same material is still current at persistence. This is architecturally possible but not presently qualified. If source protection is incomplete or released after comparison but before commit, the argument fails.

## C0 → C* exact information

Preserve the adopted identity in `docs/health-v9-snapshot-identity-policy.md:56–104`; do not hash the descriptive canonical-input manifest or add new dimensions.

| Material | Admission and fresh reconstruction | Equality/guard |
|---|---|---|
| Motorcycle/version/ownership epoch/start and 15-minute bucket | Same approved scope/version; fresh ownership; bucket derived from pinned instant | Exact canonical identity; A→B→A is a different epoch |
| Authoritative mileage | `maintenance.ts:63–65`; consumed at Health 145 | Exact approved representation, not display rounding |
| Maintenance result projection | Saved configuration and applicable active facts/versions/conflicts; occurrence summaries and anchors from `maintenance.ts:70–201` | Approved canonical projection, not whole presentation object; retain meaningful order/absence and decoder origins |
| Health evidence | Schedule/completion/service/coverage mapping at Health 101–146 | Exact admitted source/category/provenance/health/time/mileage representation; equal scores alone are insufficient |
| History/conflicts/uncertainty | Active correction/tombstone composition at Health 125–139; conflict projection at 146–147 | Exact admitted composition, including query membership/order effects |
| Numerical input | Frozen version, pinned instant, mileage, evidence, warnings/conflicts/uncertainty | Detached immutable calculator input; must correspond to canonical admission, not caller-provided equivalence |
| Principal, current access, deletion, saved configuration and applicability/request scope | Independently reauthorize and freshly resolve DB context | Separate exact scope/access/context guards; not subscription-tier identity |
| Evaluation instant | Same instant for C0 calculation and C* reconstruction | Exact guard, **not** a new exact-time fingerprint dimension |

Generic revision alone does not change identity. A photo-only row lock may produce contention; it must not be mislabeled as changed canonical inputs. Document names, component wear, arbitrary metadata and new provenance tiers must not be promoted into frozen V9 identity. Unknown legacy context stays unknown/absent; no current-state reconstruction of original historical inputs.

Candidate `healthLiveAdmission.ts:110–158` retains byte copies and detached input, with separate context guard. Its existence does not prove every projected dependency or historical bridge. The workspace still hashes generic revision. These are integration obligations, not a request to reopen settled identity policy.

## Source-derived writer interaction model

Notation: H→W means Health may wait for writer; W→H means writer may wait for Health. “Victim possible” means the design has not excluded a cycle; it does not assert a measured deadlock. All implicit acquisitions depend on installed constraints/triggers/indexes, which were not queried.

| Writer and source | Mutations/new ranges | Dependencies and wait/victim analysis | Safety under proposed boundary |
|---|---|---|---|
| Mileage/garage/profile/delete/restore, `routes/garage.ts:266–299,365–409,458–611`; purge root 166–167 | Root mileage/configuration/deletion; events/corrections/children; cosmetic revision too | Owner upsert, root updates, operation uniqueness, evidence-scope triggers/FKs; H→W and W→H possible; victim not excluded | Fresh mileage/configuration and owner/deletion guard needed; cosmetic-only change is not identity |
| Ride, `routes/ride.ts:140–174,448–449` | Sessions/receipts and root mileage increment | Receipt unique acquisition occurs before root lock; root then session locking; H→W/W→H possible on shared resources | Root protection blocks committed mileage change, but receipt/FK/order graph still needs proof |
| Sync, `routes/sync.ts:152–193,540–544` | Command-specific root/child/tombstone membership | Owner-state insert/lock, command uniqueness and downstream FK/index edges | Owner lock alone does not certify every dependency; cycles not excluded |
| Ownership, `routes/ownership.ts:29–36,367–397` | Owner/epoch transitions, credentials and private dependent rows | Sorted owner locks then credential/root operations; candidate root-first differs; H→W/W→H possible | Revalidate current principal/epoch/start; explicit NOWAIT can break its own edge only |
| Maintenance, `routes/maintenance.ts:348–403` | Completion rows/occurrences/provenance; potentially new aggregate anchors | Owner, workshop/credential, bike, completion FK/unique acquisition | Protect entire relevant maintenance range, not returned 500 rows; existing updates need independent locks |
| History/correction, `routes/history.ts:334–363` | Events, corrections/tombstones affecting active composition | Owner, correction row, same-bike correction FK/root FK and uniqueness | Protect insertion predicates and existing child mutations; limited 200-row result locking is insufficient |
| Manufacturer facts/conflicts, `routes/manufacturerKnowledge.ts:706–784` | Facts/chunks/conflicts and applicability/active set | Parent source/version FKs, receipt uniqueness, table DML/index acquisition | Catalog SHARE excludes ordinary DML but compatible maintenance/index waits survive; graph proof remains incomplete |
| Billing/access, `routes/billing.ts:200–201,242–257,296–299,344–345` | Subscriptions/entitlements and garage classifications | User/owner/billing FK/upsert/root updates; H→W/W→H possible | Protect new billing rows via proven parents plus existing rows; time expiry is not lockable |
| Health access, `lib/garageAccess.ts:35–129,178–182` | Classifies/promotes multiple owner bikes; inserts owner state | Upsert precedes blocking owner select; reconciliation writes other bikes | Capture/current cannot be declared read-only; target-only protection omits writes |
| Health persistence, `healthIntelligence.ts:194–206` | Snapshot/category unique-key membership | FK to root/snapshot, semantic unique index, category index; independent issuer can wait | Atomic transaction and eligible-winner validation required; advisory participation cannot be assumed |

For **every row**, complete freshness protection is possible in principle but the current full writer-victim guarantee is **not established**. The matrix does not claim all listed pairs form cycles.

Schema evidence: `0012_phase9_health_snapshots.sql:3,23,27,42` defines root/category FKs and output uniqueness; `0011_omniscient_vance_astro.sql:2` defines history correction relationship; `0047_phase1_garage_data_foundation.sql:159–179` adds evidence-scope trigger paths; schema definitions include maintenance/history/Health at `lib/db/src/schema/rahal.ts:765,949,1600,1627`. These are definitions, not attested installed enforcement.

An immediate validated FK may make new/reparented child insertion request parent KEY SHARE conflicting with parent FOR UPDATE. It does not generally protect non-key updates/deletes of existing children. Missing children and rows outside limited-query membership require range/predicate protection. Candidate metadata checks do not prove they have passed on a target.

## Writer-victim adjudication

Candidate `healthProtection.ts:5–50` starts target FOR UPDATE NOWAIT, then catalog SHARE and local ROW EXCLUSIVE, metadata checks, user, owner state, owner bikes and target children. The older recovery proposal's catalog-first order is different. ROW EXCLUSIVE does not exclude ordinary DML.

Consider the required counterexample: H owns parent P; W owns child/index X and requests P; H subsequently requests X through an implicit acquisition. Explicit NOWAIT on some earlier statements does not apply to H's implicit X request. A positive `lock_timeout` admits a temporary cycle. PostgreSQL deadlock detection can act before that timeout, and there is no approved victim-priority contract making H the guaranteed victim.

This establishes why **the proposed mechanism is not a proof**, not that the abstract schedule has been reproduced on a particular installed schema. The precise unprovided guarantee is: *for every admitted ordinary writer schedule, a Health attempt never causes that writer to be selected as deadlock victim while still performing the real pipeline*.

Alternatives do not presently close it:

- Reorder explicit locks: does not enumerate or eliminate implicit edges.
- Make L “small enough”: no deterministic scheduling/victim guarantee and no supported zero-duration implicit NOWAIT equivalent.
- Serializable isolation: can introduce serialization failures; it is not deadlock-victim immunity or automatic C* freshness.
- Cooperative per-bike advisory lock: only works if every relevant writer participates, including catalog/billing/independent issuers; no such proof or authorized rewrite exists.
- Lock all source/output tables exclusively or serialize all output: excluded global/broad serialization, not a surgical remedy.
- Savepoint rollback: does not prevent a competing transaction already being chosen as victim.

A narrower source-proven nonwaiting protection graph could solve the problem without changing Health semantics. None is established here. Therefore no legitimate **complete** solution is authorized or certified.

## REINDEX and transaction-local lock boundary

Separate from ordinary writer safety. Prior `docs/health-reindex-blocker-adjudication.md:124–135` records compatible parent SHARE while index access blocks. Do not rerun or reinterpret that receipt.

Explicit table/row NOWAIT and `pg_try_advisory_xact_lock` cover only their own acquisitions. FK, unique/index, upsert and later implicit acquisitions can block. Positive transaction-local lock_timeout can abort a lock wait while the server is functioning; it applies **per acquisition**, not to all work or network response time. Multiple short waits can exceed a whole-attempt budget.

Set local settings separately on capture and Y*, before application relation access. Qualify statement/acquisition/phase/terminal budgets independently; no value is selected. Settings SQL/BEGIN/connection acquisition themselves are not retroactively bounded by a later SET.

After conflict, poison the attempt; no lookup, inserts or COMMIT may continue. Preserve the initiating SQLSTATE and exact nested phase (candidate BODY label alone is inadequate). Issue ROLLBACK only on a safe owned protocol; await valid acknowledgement; release a healthy terminal lease or discard a poisoned/unknown one. Keep cleanup failure separate from the initiating error.

With confirmed rollback, all snapshot/category writes of that transaction disappear. With acknowledgement loss, report UNKNOWN and no successful delivery; do not assert no durable rows. Observer cancellation is containment, not timeout qualification. No table-NOWAIT/index-NOWAIT equivalence, LOCK INDEX, polling fence, global settings, maintenance gateway or provider guarantee.

## Terminal-state contract and delivery

| State | Required knowledge | Honest guarantee |
|---|---|---|
| NOT_STARTED | BEGIN was not dispatched | No transaction started by that phase; earlier ingress/capture may still have committed |
| COMMITTED | Valid COMMIT acknowledgement | Transaction committed atomically; later delivery/access failure is not rollback |
| ROLLED_BACK | Valid ROLLBACK terminal acknowledgement, including server refusal of commit with rollback tag | No output survives from that transaction |
| UNKNOWN | Dispatch/terminal acknowledgement ambiguous, protocol loss, unresolved cleanup | May have committed or rolled back; no claim of absence and no automatic retry |

Candidate `healthPhaseExecutor.ts:285–335` distinguishes these states. Lost COMMIT ACK cannot be eliminated by application-only reasoning. Phase 4 already accepts UNKNOWN: **this is not a new owner policy blocker**. It is not used as an excuse to reject the accepted contract.

Freshness means authority at the protected persistence boundary, not a promise that the motorcycle can never change after commit. Wall-clock access expiry can occur during commit or delivery. Check before commit and before response dispatch, preserving the original evaluation instant. A guarantee through remote client receipt is not established by local checks and must not be claimed.

## Middleware, entrypoints and owned connections

Workspace mount order at `app.ts:214–219`: development mock provisioning → sensitive limiter → garage guard → routes.

`middlewares/garageAccess.ts:11–40` matches motorcycle paths and bypasses recalculation, but otherwise runs a shared-DB transaction that upserts/locks owner and reconciles access. Thus GET and Express HEAD handling of current (`/health`), categories, explanation and history have earlier writing/locking work. There is no separate `/health/current` route asserted here. Recalculation still has earlier mock provisioning when applicable.

`lib/developmentMockAuth.ts:16–46` provisions user/owner state/credits transactionally through the shared DB before Health. This cannot be hidden inside a later Health route budget. `middlewares/rateLimit.ts:85,131–160,170–182` has direct pool queries and asynchronous cleanup, **but its current sensitive-path matcher excludes Health**. It is not claimed as a Health escape merely because mounted earlier.

`loadCalculation` and maintenance load accept DB arguments; access helpers use passed tx. Their dynamic table imports do not by themselves constitute data access escape. Workspace route/history explicitly import shared DB; history at 325–337 ends access transaction before subsequent reads. The separate descriptive `canonicalHealthInputLoader.ts:31–40` opens its own transaction and is not a replacement for V9 collection.

Candidate executor creates a Drizzle adapter over owned `run`; actions dynamically import Health source collection (`healthPhaseActions.ts:40–47`). Consumption, not import syntax, is what needs proof. No assertion that every transitive path is already certified.

A legitimate future boundary can branch only matched Health methods/routes into phase-owned preliminary work, preserving non-Health middleware semantics and authentication. Treat durable ingress, capture and Y* as separate owned units; do not promise every request DB operation shares one transaction. Bootstrap credits/owner creation may precede Health and must retain their own accounting. Late pool acquisition must dispose the lease; timeout of a promise alone is not cancellation. No shared-pool rewrite is presumed authorized.

History needs its own owned, authorized read phase retaining the applicable access/epoch protection through collection; it must not calculate new results or infer absent historical context. Current/categories/explanation and recalculation use the calculation lifecycle above. HEAD must enter the same method-aware protection path even when the response body is suppressed. Exact matching, case/trailing-slash handling and recalculation's existing broad middleware bypass need source-bound integration verification, not removal of authentication or a blanket bypass for motorcycle routes.

## Atomicity, winner and history eligibility

Workspace transaction groups new snapshot and category insertion and uses opaque random UUIDs, but readback `persisted:167–171` merely limits category count to ten. That does not validate exact membership.

Required Y*: compare before lookup and insertion; native uniqueness selects one winner; verify motorcycle, epoch/start, version, identity format/fingerprint, timestamp eligibility and exactly the complete expected category set with no duplicates. Return no partial success and never repair immutable rows.

Independent issuers may bypass advisory arbitration. Existing native uniqueness remains necessary and can itself wait. Legacy rows cannot be relabeled canonical or recomputed. Same-bucket identity is not permission to return an evaluation at the wrong time. Candidate `healthPhaseActions.ts:121–128` distinguishes live evaluation from stored winner; it is reference behavior, not a newly adopted workspace/API policy.

## Workspace/candidate prerequisites and minimum boundary

The minimum **freshness** repair spans immutable admission, detached calculation, current protected reconstruction/comparison, eligible reuse/insertion, atomic categories, owned execution and Health-specific preliminary access. Frozen `healthEngine.ts` is excluded.

Candidate deployment prerequisites remain: proven protection graph; actual schema/trigger enforcement; decoder and canonical projection admission; exact temporal/legacy eligibility; local policy qualification; phase/lease/protocol disposal evidence; ingress route matching and transitive DB ownership; independent issuer compatibility; public-safe errors preserving internal facts.

Workspace migration `0012` uses `(motorcycle_id,calculation_version,input_fingerprint)`. Candidate staged `0065_health_identity_format_cutover.sql:1–14` instead defines legacy/canonical partial indexes and requires an operator-controlled old-binary exclusion/drain. That prerequisite is not supplied by candidate code, a shared credential or this document. No migration/cutover is authorized.

No unresolved assumption is converted into policy automatically. In particular, missing writer/FK/index evidence and an unqualified timeout are engineering gaps, not requests for the owner to invent technical facts.

## Disposition, integrity and accounting

**NO IMPLEMENTATION. NO EXECUTION.** No complete architecture solution meeting every protected contract has been established. Further narrowly scoped source adjudication may establish a protection graph; native evidence and implementation each require separate authorization. Do not reopen G22/AP01 or population work.

Filesystem verification is recorded in the companion matrix. Older recovery baseline has three already documented differences; this task does not repair them or claim historical hashes universally match. Calculator, Option B and candidate comparisons are checked separately. Source-review/document checks are not application tests.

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

Health V9 OPEN; engineering closure IN_PROGRESS; G22 OPEN; AP01 BLOCKED. Implementation/execution unauthorized.

BLOCKED — EVIDENCE INSUFFICIENT
