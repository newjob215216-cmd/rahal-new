# Phase 4C — source-only dependency adjudication

## 1. Authority, scope and result

Authority: `attached_assets/Pasted-HEALTH-V9-FINAL-CLOSURE-RECOVERY-PHASE-4C-SOURCE-ONLY-D_1791283656521.txt`; the Phase 4B adjudication, graph and master roadmap; current source and declared migrations. This document supersedes only unresolved source-level descriptions, not accepted gate dispositions.

**Result B: PROTECTION GRAPH STILL RUNTIME-BLOCKED.**

Health OPEN; engineering IN_PROGRESS; G11/G49 CLOSED; G22/G23 OPEN; AP01 BLOCKED. Implementation and execution remain UNAUTHORIZED. Population NOT STARTED. Overall task not complete.

Bare `routes/`, `lib/` and `middlewares/` citations below are relative to `artifacts/api-server/src/`. “Candidate” means `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/`; it is not installed behavior. Source ordering is not an observed wait. Native installation, live issuer population and terminal receipts were not inspected.

Phase 4B's nine gaps are resolved individually below: missing owner state; its upsert/FK path; sync; import; purge/cleanup; access reconciliation; independent issuers; implicit acquisitions; source-edge versus possible-wait classification. The JSON records the exact investigated edge set, not a claim to every operation PostgreSQL may internally perform.

## 2. Missing owner state: what can and cannot be excluded

`lib/db/migrations/0001_sync_foundation.sql:1–31` creates owner state without backfilling every existing user. Its PK references the user, not the reverse. Neither a motorcycle nor its current ownership row declares an FK requiring owner state. Thus user/motorcycle/current-ownership existence does not establish owner-state existence.

Normal provisioning helps but is not a database invariant:

- `routes/account.ts:96–117`: user UPSERT then owner-state INSERT DO NOTHING in one transaction.
- `lib/developmentMockAuth.ts:27–43`: development-only user/state provisioning, then credit provisioning.
- Garage creation, import and transfers enter owner locking; these paths establish state before committing their work.
- `middlewares/garageAccess.ts:11–40` establishes state for matched ordinary reads, but explicitly bypasses Health recalculation. Authentication is not proof that a particular client completed account bootstrap.
- `routes/healthIntelligence.ts:173–191` calculates first and calls `lockGarageOwner` in persistence; it can itself request owner-state creation.
- Candidate `healthRuntime.ts:17–26` goes directly to capture; candidate `healthPhaseActions.ts:25–38,65–77` invokes protection before access resolution. It does not require successful ordinary middleware provisioning.

A source-permitted missing-state request therefore cannot be discarded as impossible. This is not evidence that such a row set exists today, nor that a historical loose configuration passes all later loader admission. Importantly, candidate protection requests its locks **before** those later checks. A request eventually rejected by configuration or access can still have acquired resources.

**Phase distinction:** candidate capture itself executes the state upsert before producing C0. After an acknowledged successful capture, that operation has established S. The same initially-missing-state schedule cannot simply be replayed in Y* without an intervening removal. The located ordinary state deletion is account cleanup (`account.ts:583`), behind the retained-ownership guard; soft delete/clear does not delete S. Thus “initially absent in capture” and “absent again after an admitted C0” are different propositions. No supported state-removal path preserving that same admitted current ownership was located. This narrows the counterexample to initial capture/history protection, or a separately evidenced removal/external issuer—not every Y* invocation. Full-operation writer safety still includes capture before C0 admission.

An existing-row-only admission restriction would remove that INSERT from the protected phase, but would reject states the current helper repairs. No source-established invariant makes that change semantically neutral. Preliminary provisioning might preserve behavior; its transaction and implicit dependencies need their own proof. No such change is approved here.

## 3. Exact owner-state upsert/FK/unique path

`lib/garageAccess.ts:178–182`: unconditional INSERT DO NOTHING, then SELECT FOR UPDATE. “Unconditional” means the statement is always issued, not that a row is always inserted. There is no existing-row fast path in that helper. Ownership's local helper repeats this order (`ownership.ts:29–36`); sync and import inline equivalent sequences.

Before the explicit row lock, a statement may encounter relation/index acquisition, competing uniqueness arbitration, or—on actual insertion—the declared user FK. A committed existing key is not the same case as a concurrent speculative/uncommitted key. An ordinary row lock on an unchanged existing row does not by itself prove that INSERT DO NOTHING waits. These distinctions invalidate the broad claim that every helper invocation recreates the Phase 4B cycle.

Candidate `healthProtection.ts:42–44` orders user FOR UPDATE NOWAIT → owner-state INSERT DO NOTHING → owner-state FOR UPDATE NOWAIT. The later NOWAIT does not apply retroactively to the insert.

Conditional schedule: H holds user U; W creates the missing owner-state key S and reaches the FK dependency on U; H then encounters W's unresolved S insertion. This supplies a **source-possible**, not measured, cycle. W does not necessarily reach that point first: duplicate/existing state, earlier receipt arbitration, errors and transaction scheduling can prevent it. Neither statement order nor the FK declaration establishes the executor's exact uniqueness/FK interleaving or victim.

Moving a statement earlier does not automatically solve the entire graph: an insertion itself may hold a unique-key dependency before a parent check. Positive lock_timeout allows a wait; it is not writer-victim priority. No smallest sufficient Health-side ordering is proved here.

## 4. Sync transitive closure

`routes/sync.ts:69–101,152–334,335–514,540–575` resolves the earlier generic “sync writer” into branches:

| Branch | Actual order and Health effect |
|---|---|
| Receipt replay | Schema-column discovery → receipt INSERT DO NOTHING → hash/response lookup. A replay returns before owner/root mutation. Unique `(owner_id,operation_id)` and user FK can be encountered before owner locking. |
| New command | Receipt claim → owner-state upsert → owner FOR UPDATE → clear-epoch check → dispatch. |
| History-event | Explicitly rejected in child dispatch. Its allowlist presence does not mean sync can append/correct Health history. |
| Legacy maintenance record | Owner/access reconciliation → existing row/revision/immutable/authority checks → upload-claim consumption when applicable → insert/update/delete → sync entity upsert → change row → receipt response. Can change Health evidence and membership. Linked Phase 7 records reject mutation. |
| Maintenance schedule | Same child command framework; schedule mutation is not automatically a V9 numerical input. Schedule FK relationships and legacy-record linkage remain dependencies. |
| Ride child | Duplicate state-API/client-ID guards → child mutation → conditional root mileage increment → root sync record → child sync record. Delete does not simply reverse previously applied mileage. |
| Fuel/expense/part/document | Child/claim/sync mutations and shared access dependencies, not newly invented V9 condition evidence. Documents cannot assign evidence authority. |
| Motorcycle upsert/delete | Non-delete defaults to upsert. New roots admit initial mileage and creation identity checks. Existing roots reject changed mileage/catalog identity and unsupported fields; only nickname, color, description, VIN and plate are sync-editable. Same-valued identity/mileage fields are removed. Tombstones cannot be restored through upsert. Delete soft-deletes an existing root and revokes shares/listings/credentials; missing-root delete produces a sync tombstone response. Descriptive-only revision is not Option B identity. |
| Garage clear | Receipt → owner-state lock → selected accessible bikes → tombstones; share/listing/credential revocation and private component-link deletion → sync records → clear epoch. It is recoverable deletion, not blanket removal of maintenance/history/snapshots. |

`lib/syncPrimitives.ts:39–67` expands recordSyncChange into sync_entities UPSERT followed by sync_changes INSERT, and audit into audit_logs INSERT. `70–108` is a separate child-deletion helper: it retains history and linked Phase 7 maintenance, deletes legacy maintenance and other listed children. Do not infer that every sync branch calls it.

The separate ride state API is not the sync ride branch: `ride.ts:140–174` claims its operation receipt before locking an existing motorcycle and session; final completion updates mileage (`448–449`). Session/client-ID guards prevent assuming the two APIs are interchangeable mileage issuers.

Other garage branches further narrow Phase 4B's inventory. `garage.ts:458–508` rejects catalog/configuration and mileage changes in profile PATCH; it writes only audited descriptive fields. `513–595` stores mileage observations and pending correction proposals under owner serialization, not a direct update of root currentMileage. These rows must not be mistaken for newly authorized odometer truth. `709–779` soft-deletes/restores under owner serialization; restore requires the recovery window, revision and capacity checks. These access changes are distinct from permanent purge.

Declared sync user FKs and composite keys are in migration 0001. Receipt-before-root is real; a reciprocal Health wait on that receipt is not established merely by its existence. Health does not claim ordinary sync operation keys.

## 5. Import, maintenance and confirmed receipts

`account.ts:233–410`: owner upsert/lock precedes migrated roots, identity mappings, mileage/profile/asset work, schedules, maintenance rows and claims. Records use owner-prefixed IDs; INSERT DO NOTHING is followed by ownership/link validation. The record-field update and receipt-claim consumption are guarded by `!existing`; previously found records are not updated through that branch. Import can add numerical evidence and root inputs; an attachment path alone is not Health identity. Clear epoch must be zero. Creation initializes mileage; identity/reference validation is not permission to overwrite an existing motorcycle's authority.

`maintenance.ts:348–403` and subsequent completion work: owner/access reconciliation → optional workshop row and QR credential locks → bike FOR UPDATE → revision/mileage checks → authoritative load → operation claim → calculation/duplicate checks → maintenance insertion and command bookkeeping. Unlike sync, this completion's operation receipt is **after** root locking. `maintenanceCommand.ts:73–137` reads maximum maintenance mileage and inserts the record; it does not increase motorcycle mileage. Schema `rahal.ts:765–808` supplies root, schedule, fact and workshop FKs; invoice and operation uniqueness are distinct from the **nonunique** schedule-event index.

`aiReceipt.ts:221–251`: owner → proposal FOR UPDATE → scanner access → bike FOR UPDATE → monotonic mileage check → confirmed maintenance insert → sync/audit → credit commit → proposal update. `scannerAccess.ts:9–28` calls owner locking again, resolves accessible bike and validates current ownership epoch. `aiCredits.ts:363–383` again calls owner locking, reads the operation, locks credit account, updates account/operation and appends ledger. Within this same transaction the already held owner lock is not a fresh other-owner inversion.

Confirmed OCR creates a real maintenance record but explicitly keeps `owner_recorded` verification and SELF_REPORTED provenance. Proposal extraction, image generation, transcript text and object metadata are not direct numerical Health writers. AI/media access can still reconcile garage classifications; credit and claim resources remain transitive dependencies.

`maintenance.ts:135–201` uses bounded display history plus separate rule occurrence/anchor aggregation. Protecting only displayed rows misses additional occurrence membership. Legacy CRUD (`garage.ts:120–146,856–1065`) remains a genuine update/delete path despite Phase 7 append-only guards.

## 6. Purge and cleanup closure

- `garage.ts:780–842`: permanent purge takes owner lock, requires a **deleted** root and matching revision, enqueues cleanup, enables authorized purge flags, removes categories before snapshots, removes dependent source/child/ownership rows and finally root. Candidate protection requires `deleted_at is null`. Both cannot successfully admit the same root simultaneously under the assumed effective locks. An in-flight soft delete between C0 and C* must cause rejection. Purge of another owner's/deleted bike can still touch shared catalog/source relations; target disjointness is not universal resource disjointness.
- `account.ts:511–591`: owner lock then ownership-history check. Any retained ownership blocks the deletion callbacks. An admitted CURRENT ownership is therefore incompatible with successful account purge under the same owner serialization. Do not label account deletion an unconditional current-Health snapshot writer.
- `syncPrimitives.ts:70–108`: legacy children may disappear; Phase 7 maintenance/history retention is explicit. Separate the helper from recoverable clear.
- `storage.ts:126–164`: claims/jobs discovery → sorted existing-owner locks → reference checks → live-claim check → provider object deletion. It does not delete maintenance/history rows. A live reference causes refusal.
- `storage.ts:23–65,87–106`: upload issuance/completion and attachment authorization acquire owner/access protection and write claims or read linked evidence; they do not create physical-condition evidence simply by storing bytes.
- `lib/privateObjectCleanup.ts:34–65,79–152`: enqueue uses object-path uniqueness; worker claims bounded jobs with SKIP LOCKED and a lease token, then checks references and calls deletion outside the claim statement. Do not invent one transaction spanning claim, provider and outcome update. This worker is a cleanup issuer, not a Health snapshot issuer.

These source guards close specific alleged overlaps. Installed enforcement and transaction schedules still require evidence. Authorized purge is not historical repair permission.

## 7. Access and billing

`garageAccess.ts:35–129`: entitlement/subscription reads → active bikes ordered by createdAt/id → assignments of null classifications → promotion of earliest subscription-only bikes into permanent capacity. These writes cover **multiple owner bikes**, not only the target. Existing OWNED rows are not demoted. Access resolution may therefore write despite being invoked by a reader.

`billing.ts:200–201,242–259,296–299,344–345` uses owner locking before billing/entitlement/reconciliation work. Included-entitlement creation in `garageAccessState` is another INSERT DO NOTHING (`garageAccess.ts:132–147`). Subscription expiry can change access without a database writer; no row lock freezes wall time.

Candidate locks target root first, then catalog relations, local relations, user/state and all owner bikes (`healthProtection.ts:5–50`), then calls access resolution. Ordinary owner-first reconciliation can wait for that root; H's later explicit owner NOWAIT can reject H. That particular two-lock schedule does **not** prove an unavoidable deadlock. The intervening upsert and later implicit operations must be considered separately.

Development bootstrap is a prior transaction restricted to development mock requests, not universal production admission. Candidate bootstrap is an explicit separate phase (`healthPhaseActions.ts:57–64`), not a guarantee that every real account was provisioned.

The ordinary Health history reader (`healthIntelligence.ts:325–339`) finishes its owner/access transaction before reading root, epoch and saved snapshots through the shared database handle. It is a consumer/access path, not another snapshot inserter. This retained source boundary is not made atomic by this report; it does not authorize recalculating historical rows.

## 8. Independent issuer inventory

| Class | Located source and conclusion |
|---|---|
| PRODUCTION-INTENDED ISSUER | `routes/healthIntelligence.ts:173–223` inserts snapshots/categories; registered by `routes/index.ts:14,47–52`. All its current endpoint calls share this implementation, but process-local coalescing does not coordinate replicas. |
| TEST/COMPATIBILITY ISSUER | `lib/db/src/phase2.ts:538–625` deliberately creates compatibility snapshots, including migration/immutability scenarios. `test/phase15.integration.test.ts:514,577,700` and `test/healthV9Oracle/databaseBoundary.test.ts:292` contain direct inserts. These are not scheduled product issuers. |
| DOCUMENTARY-ONLY PATH | Candidate `healthPhaseActions.ts:79–110` inserts canonical snapshots/categories under its own storage contract. Documentary runners/candidates are not proof of active deployment. |
| Migration/repair path | `lib/db/migrations/0015*` explicitly disables the immutable trigger, updates legacy snapshot ownership context, then restores enforcement. This is a historical storage mutation, not a recurring calculation issuer. Migration 0036's purge exception is separate. Neither authorizes future repair or coexistence with live qualification. |
| UNKNOWN / NOT LOCATED | No additional product background/scheduled snapshot insert was located in searched artifacts/lib/scripts source. Live external services, old replicas and administrative connections cannot be enumerated from this checkout. |

Workspace arbitration is `(motorcycle_id,calculation_version,input_fingerprint)` INSERT ON CONFLICT plus winner lookup. Candidate expects identity_format and separate canonical/legacy indexes (`healthProtection.ts:68–104`). They are not interchangeable. Native uniqueness arbitrates matching keys, not authority, freshness, category completeness or old/new identity equivalence. The actual issuer roster and exclusive compatible cutover remain runtime/deployment facts.

## 9. Relation-level implicit dependency analysis

The edge JSON gives source/target, relation set, operation/order, explicit and implicit acquisitions, evidence and blocking condition for each investigated edge. Classification attaches to the stated property, not to transaction safety.

Its `relation_inventory` also preserves the actual selected ORM declaration lines (FK references, PK, named unique/nonunique indexes and foreignKey declarations), with source locations and links to the investigated operation edges. These are verbatim declarations, not claims about an installed database. Migration-specific composite/trigger relationships supplement, rather than silently replace, that inventory.

| Parent / protected relation | Child or dependency | Key/index, DML and consequence |
|---|---|---|
| rahal_users | sync_owner_state; sync_operations/entities/changes; motorcycles; billing | State PK; receipt and sync composite keys; inserts/upserts and user deletion. Candidate user FOR UPDATE conflicts with possible FK parent key-share. |
| motorcycles | ownerships, maintenance, history, snapshots | Child insert/reparent FK; root delete/update; explicit root and child NOWAIT in candidate. FK alone does not exclude existing-child non-key UPDATE/DELETE. |
| maintenance_schedules / manufacturer_facts / workshops | maintenance_records | Optional FKs; completion/import/legacy mutation. Invoice fingerprint unique globally; operation unique per bike; schedule-event index nonunique. Health is not an invoice-key inserter. |
| motorcycle_history_events | correction row on same motorcycle | Composite correction FK from migration 0011; correction changes active anti-join membership. Dedicated history endpoint, not sync history dispatch. |
| configurations / sources / versions / chunks / facts / conflicts | catalog chain and matching active sets | Candidate SHARE NOWAIT on six relations conflicts with DML table modes; manufacturer routes lock source/version/fact rows and mutate dependent sets (`manufacturerKnowledge.ts:472–781`). Includes new members and activation changes, not only loaded fact IDs. |
| billing subscriptions / entitlements | access decisions and reconciliation | Existing rows locked and new-user-parent relationships relevant; expiry is temporal. No score boost inferred from subscription. |
| health_snapshots | health_category_results | Snapshot semantic unique plus PK; category `(snapshot_id,category_id)` unique and FK. INSERT arbitration can wait independently of explicit lookup NOWAIT. |
| foundation root/evidence | mileage, correction, asset scope triggers | Migration 0047:151–179 uses plain SELECT, not FOR UPDATE. Append-only/purge guards are separate. |
| snapshots/categories | immutable trigger | Migration 0036 permits authorized purge; source declaration does not attest currently installed trigger body/enabled state. |

Candidate's FK metadata query does not even include sync_owner_state among checked child relations (`healthProtection.ts:16–40`). Thus its presence is not an attestation of the owner-state FK. Relation locks also do not pre-acquire every index resource: retain the established REINDEX counterexample. No unsupported LOCK INDEX, arbitrary timeout or global exclusion is proposed.

## 10. Updated graph and minimum boundary

JSON states are deliberately distinct:

- SOURCE-CLOSED: a specific call order, rejection branch, irrelevant-input assertion or declaration is established. This is not complete concurrency safety.
- RUNTIME-BLOCKED: a mandatory overlap, implicit acquisition, installation or terminal property lacks native evidence.
- OWNER-SCOPE-BLOCKED: none established. Missing runtime evidence is not proof that broader writer coordination is necessary.

Reconciliation buckets A/B/C/D: explicit rejection, protection supported only for its stated local resource, impossible successful same-target overlap, and remaining unresolved safety edges. The updated graph records these per edge. No broad “safe” bucket covers the whole candidate.

No minimum sufficient Health-only rule is established. Existing-row admission can eliminate the missing-state insert syntactically but its semantic equivalence is unproved; separating establishment leaves ingress dependencies; changing root/owner ordering may remove one inversion but does not eliminate unique/index/FK paths. These are rejected **as complete proofs**, not claims that no narrow solution exists.

The known C0/fresh-C*/exact comparison, epoch/access guards, protected reuse and insertion, unchanged calculator and known/unknown terminal rules remain necessary. They are not replaced by this graph.

## 11. Adversarial reconciliation

| Attack | Classification and disposition |
|---|---|
| Absent state | SOURCE-POSSIBLE; not excluded by reverse FK or universal bootstrap; native schedule remains unmeasured. |
| Existing state | INVALIDATED-BY-SOURCE as a claim that a fresh row is always inserted. Existing-key conflict is a distinct branch. |
| Duplicate state insert | RUNTIME-DEPENDENT uniqueness/FK interaction before explicit lock. |
| Receipt before root | SOURCE-PROVEN for sync, not ordinary maintenance completion; reciprocal H edge still needed. |
| Root before child / child before root | SOURCE-PROVEN order in candidate versus ride child then mileage; explicit NOWAIT may break schedule, not all implicit edges. |
| Multi-bike reconciliation | SOURCE-PROVEN; owner and target alone are insufficient inventory. |
| A→B→A | SOURCE-POSSIBLE race; same owner ID cannot replace fresh epoch identity. |
| History correction | SOURCE-PROVEN dedicated write/composite dependency; sync history attack INVALIDATED-BY-SOURCE. |
| Maintenance occurrence insertion | SOURCE-PROVEN; display limit is not input-set bound. |
| Manufacturer source/version mutation | SOURCE-PROVEN; broad catalog SHARE addresses DML locally, not every index-maintenance wait. |
| Billing expiry | SOURCE-PROVEN time predicate; lock-only treatment invalid. |
| Independent issuer | SOURCE-PROVEN route can exist in multiple processes; actual roster RUNTIME-DEPENDENT. |
| Same-target permanent purge | INVALIDATED-BY-SOURCE as simultaneous successful active/deleted admission; shared-resource effects remain. |
| Account purge of current ownership | INVALIDATED-BY-SOURCE by retained-ownership rejection. |
| FK key-share / unique arbitration / ON CONFLICT wait | RUNTIME-DEPENDENT exact interleavings; declarations are not victim receipts. |
| Trigger reads | INVALIDATED-BY-SOURCE as invented explicit row FOR UPDATE; relation/index dependencies remain. |
| New rows / phantom membership | SOURCE-POSSIBLE; existing-row locks alone not a universal set fence. |
| Middleware before route | SOURCE-PROVEN, with recalculation bypass; not universal provisioning. |
| Development bootstrap | SOURCE-PROVEN conditional path; universal production premise invalid. |
| Late helper acquisition | SOURCE-PROVEN scanner/credit reentry into owner helper; same-transaction reentry not automatically a cycle. |
| Commit acknowledgement loss | RUNTIME-DEPENDENT outcome; UNKNOWN remains UNKNOWN. |
| Execute fixtures, alter ordinary writers or deploy to settle this | OUT-OF-SCOPE. |

## 12. Remaining boundaries and roadmap impact

The runtime document contains only non-source facts, with specific future evidence and gate effects. Source-known defects/limitations are **not** relabeled as testing requests: candidate upsert placement, incomplete owner-state metadata check, identity-format incompatibility, middleware bypass and current workspace's missing fresh-input persistence guard are already source facts.

No source-level contradiction requires rewriting the existing master roadmap. This addendum narrows false/generalized overlap claims and resolves call-graph gaps; it does not release implementation, execution, G22/AP01 or population. Source review has not proved scope expansion necessary. Phase 4B's empty owner-trigger remains unchanged; no new trigger file is created.

Source-only documentary checks establish file structure and integrity only. No app, SQL, test, fixture, native runner, migration, deployment or commit was run.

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

PROTECTION GRAPH STILL RUNTIME-BLOCKED
