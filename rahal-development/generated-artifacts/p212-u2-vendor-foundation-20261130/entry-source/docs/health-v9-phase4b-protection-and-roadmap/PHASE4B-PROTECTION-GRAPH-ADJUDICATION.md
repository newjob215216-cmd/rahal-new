# Phase 4B — protection graph adjudication

## Authority and result

**PROTECTION GRAPH CANNOT BE CLOSED WITHIN CURRENT SCOPE**

Meaning: the complete required protection guarantee is not established inside the authorized Health-specific boundary. This is not “Health is impossible,” an implementation authorization, or proof that broader coordination is necessarily required. The owner-scope trigger file is intentionally empty.

Health OPEN; engineering IN_PROGRESS; G22 OPEN; AP01 BLOCKED; G11 and G49 CLOSED within their retained scopes. No gates are reopened.

Authority: current Phase 4B brief; Phase 4 and Phase 1 documents; `docs/health-v9-final-closure-recovery-design.md`; adopted Option B policy; prior REINDEX adjudication; current workspace source and separate candidate. The candidate prefix below is `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/`. Bare route/lib references are under `artifacts/api-server/src/`.

Source declarations establish code and declared relationships, not installed schema, runtime issuer population, provider behavior or measured interleavings. Historical receipts retain their scope and are not current qualification. The graph classifies order/data edges separately from possible wait edges; **PROVEN_BY_SOURCE never means a native concurrency PASS**.

## Defect and C0/C* consequence

The owner-established product defect remains a persistence freshness violation. Workspace `routes/healthIntelligence.ts:173–206` loads/calculates before its transaction, then revalidates only access/epoch. Neither existing-winner lookup nor insertion has complete fresh-input comparison. Generic revision remains fingerprint material at 149–160 despite adopted Option B.

The minimum potential repair is still:

1. Own a capture transaction, authorize, obtain a coherent view, detach immutable canonical C0 and corresponding numerical inputs.
2. Finish that transaction with known outcome and release its locks.
3. Run unchanged V9 outside database transactions.
4. Begin a new owned protected Y*; freshly authorize/resolve epoch/context, acquire a complete protection set, reconstruct C* at the pinned C0 calculation instant.
5. Require exact approved canonical equality and separate principal/epoch/start/configuration/context guards before **both** reuse and insertion.
6. Keep protection through output validation and acknowledged terminal completion. Commit is the persistence boundary, not a promise that inputs never change afterward.

Two phases are not one atomic request: capture/ingress reconciliation may already have committed when Y* fails. Missing/changed inputs reject the attempt without fallback or automatic retry. Generic revision alone is not a mismatch. Neither score equality nor descriptive-manifest equality substitutes for approved identity.

## Writer inventory and acquisition graph

The companion JSON enumerates 30 operation families, including the required 18 coverage subjects, and identifies source regions, tables, possible new membership, parent/child dependencies, upserts, ordering and unresolved waits.

| Operation family | Source and important graph edge |
|---|---|
| Mileage changes | `routes/garage.ts:524–611`: owner/root and mileage event/correction evidence relationships. A pending correction proposal is not itself authoritative mileage. |
| Profile/configuration | `garage.ts:458–508`: root and audit/command relationships; cosmetic revision excluded from identity. |
| Delete/restore | `garage.ts:709–779`: deletion/access/root membership; revalidate current state. |
| Permanent purge | `garage.ts:800–844`: child cleanup and root deletion include maintenance/history/output dependencies; keep authorized purge separate from immutable historical repair. |
| Ride completion | `ride.ts:140–174,448–449`: operation receipt before root/session locks; completed distance updates root mileage. |
| Sync dispatch | `sync.ts:152–193,540–544`: owner-state/command receipt and dispatched root/child commands. Transitive command paths remain proof obligations. |
| Ownership | `ownership.ts:29–36,367–397`: sorted owner locks before credential and root/dependent operations. |
| Maintenance completion | `maintenance.ts:348–403`: owner, workshop/credential, bike, calculation and record insertion. Do not invent a generic correction endpoint; other authorized record mutations/imports must be assessed by actual source. |
| Occurrence aggregation | `maintenance.ts:135–201`: **read dependency**, not writer. All matching rule rows influence counts/anchors; bounded presentation history does not bound this set. |
| History insert | `history.ts:334–363`: owner then event; insertion changes active membership. |
| Correction/tombstone | Same transaction family; correction-source row and composite same-bike FK affect anti-join membership. |
| Manufacturer facts/source/version | `manufacturerKnowledge.ts:472–610,706–723`: source/version row locks and fact/chunk mutation; active-set changes matter. |
| Manufacturer conflicts | `manufacturerKnowledge.ts:730–784`: both fact parents and conflict row mutations. |
| Billing/entitlements | `billing.ts:200–201,242–257,296–299,344–345`: owner/user/billing/reconciliation resources. Expiry is temporal, not a lockable row mutation. |
| Access reconciliation | `lib/garageAccess.ts:35–129`: billing reads and multiple owner-bike classification writes. |
| Owner/access helper | `garageAccess.ts:178–182`: owner-state INSERT ON CONFLICT precedes blocking FOR UPDATE. |
| Snapshot insertion | `healthIntelligence.ts:194–201`: root FK, UUID PK and semantic uniqueness arbitration. |
| Category insertion | `healthIntelligence.ts:202–206`: snapshot FK and per-snapshot/category uniqueness. |
| Independent issuers | Process-local in-flight map at 216–222 is not global coordination; candidate actions use a different identity format/index contract. Actual issuer set is unresolved. |
| Earlier garage middleware | `middlewares/garageAccess.ts:11–40`: shared transaction before most Health reads; it writes/reconciles. |
| Development bootstrap | `lib/developmentMockAuth.ts:16–46`: user/owner/credit provisioning before route-owned protection. |
| Account migration | `routes/account.ts:233–410`: owner upsert/lock, roots/schedules, maintenance insert ON CONFLICT and receipt-related update/claim dependencies. |
| Account deletion | `account.ts:511–580`: locks owner, **rejects when ownership history exists**, then proceeds with cleanup. Child deletion callbacks are not unconditionally reachable for a current Health-owned motorcycle. |
| Health history reader | `healthIntelligence.ts:325–339`: access transaction ends before shared-pool snapshot/history reads. Requires an owned authorized read boundary without recalculation. |
| Legacy maintenance CRUD | `garage.ts:89,120–146,856–1065`: generic resource POST/PATCH/DELETE can create/change/delete legacy maintenance. The mutable-record guard rejects linked Phase 7 record mutation; do not omit the permitted legacy branches. |
| Owner-confirmed receipt | `aiReceipt.ts:221–251`: owner → proposal FOR UPDATE → access/epoch → bike FOR UPDATE → maintenance insertion → sync/audit → credit commit. This is a genuine indirect writer, not merely AI explanation. Verification remains owner-recorded and provenance SELF_REPORTED despite OCR tier. |
| Storage reference/cleanup paths | `storage.ts:23–46,87–106,126–151`: owner/access/claim writes and maintenance/history reference scans. A private path is not new physical-condition evidence, but the shared owner and relation dependencies matter. |
| AI/media access paths | `ai.ts:121–122`; `aiMedia.ts:185–199,299–333,470–500`: owner/access reconciliation and request/credit dependencies; do not infer direct Health writes from AI text. |
| Sync child deletion | `lib/syncPrimitives.ts:70–108`: sync tombstones and guarded child deletes retain history and linked Phase 7 maintenance, while legacy maintenance can be deleted. |
| Shared maintenance insert | `lib/maintenanceCommand.ts:73–137`: maximum-mileage aggregate and authoritative insert, called by ordinary and owner-confirmed paths; optional schedule/fact/workshop FKs and invoice/operation uniqueness remain relevant. |

This is the source-derived coverage inventory, **not a certified complete installed wait graph**. Remaining transitive command/helper/trigger and issuer closure is explicitly unresolved. We do not equate a listed writer family with proof that every branch has been exhausted.

### Declared dependencies that constrain any solution

- `lib/db/src/schema/rahal.ts:765–808`: maintenance references motorcycle, optional schedule, manufacturer fact and workshop. Unique operation and invoice-fingerprint indexes are distinct from nonunique history/event indexes. In particular, the schedule-event index is **not** itself a unique occurrence constraint.
- `lib/db/migrations/0001_sync_foundation.sql:27–31`: owner-state primary key also references user. Missing owner state is an insertion/unique/FK path, not just a later row lock.
- `0012_phase9_health_snapshots.sql:3,23,27,42`: snapshot→motorcycle, category→snapshot, semantic snapshot and category uniqueness.
- `0011_omniscient_vance_astro.sql:2`: history correction has a composite same-motorcycle relationship.
- `0047_phase1_garage_data_foundation.sql:151–179`: foundation triggers read motorcycle/evidence scope. Those plain SELECTs do **not** declare row FOR UPDATE locks. Index/relation access and subsequent FK work still matter.
- `0036_authorized_health_snapshot_purge.sql`: authorized purge exception is separate from ordinary immutable Health history. It is not a freshness remedy or permission to repair old rows.

Foreign-key protection of a new/reparented child does not prove exclusion of non-key existing-child updates/deletes. New corrections, changed top-limit membership and occurrence rows outside presentation limits need complete protection. Immediate, validated, enabled enforcement must eventually be verified natively; candidate metadata checks do not establish that verification occurred.

## Explicit versus implicit acquisition

Candidate `lib/healthProtection.ts:5–50` orders target root FOR UPDATE NOWAIT, catalog SHARE NOWAIT, local ROW EXCLUSIVE NOWAIT, metadata reads, user NOWAIT, owner-state upsert, owner-state NOWAIT, all owner bikes, target children and billing rows.

The upsert at 43 is not NOWAIT. ROW EXCLUSIVE table locks are compatible with ordinary DML and do not protect input membership. Candidate root-first is different from the historical catalog-first proposal; neither is a universal safety proof.

Explicit NOWAIT prevents its own acquisition waiting. It does not cover ON CONFLICT's transaction/unique-key arbitration, FK checks, later indexes, trigger queries or every implicit operation. A `pg_try_advisory_xact_lock` protects only cooperating issuers.

### Concrete conditional owner-state counterexample

Resources: user row U; owner-state unique key S.

Precondition: a motorcycle/user is eligible to reach protection while its owner-state row is absent. This absence is schema-permitted; ordinary domain reachability and installed constraints remain unqualified.

1. H holds U FOR UPDATE (candidate protection line 42).
2. W enters ordinary `lockGarageOwner`, inserts missing S and reaches its user FK check, which requests a lock conflicting with H's U.
3. H executes its own INSERT ON CONFLICT for S (line 43), which can wait for W's unresolved insertion/transaction.
4. Possible cycle: H waits for W on S; W waits for H on U.

The writer statement and FK/unique relationship are source/declaration-backed. Precise insertion/FK timing and reachable precondition are **POSSIBLE_BUT_UNPROVEN**, not a native deadlock receipt. The subsequent NOWAIT SELECT cannot prevent an earlier insert wait. No approved deadlock-victim priority makes H the guaranteed victim.

A narrow candidate change might separate owner-state establishment from later protected work, or use a proved existing-row-only path. But silently rejecting a legitimate missing-state case could change access behavior, and preliminary creation has its own terminal/concurrency dependencies. Neither is a complete graph solution or an implementation proposal ready for approval.

### Other unresolved cycle surfaces

Owner-first writers versus candidate root-first protection; multi-bike reconciliation; root/child FK insertion versus child/index acquisition; receipt uniqueness before parent access; output uniqueness across independent issuers; manufacturer version/fact/record FK dependencies; purge/cleanup graph membership.

These are edge obligations, not assertions that each creates a cycle. Some schedules are safely broken by an explicit NOWAIT failure. A complete proof must establish that **every** otherwise dangerous implicit edge is excluded or harmless for all admitted branches.

Positive lock_timeout bounds an acquisition but admits a wait edge. Deadlock detection may occur before it; a “small” budget is not victim safety. Global serialization, all-table exclusion, unsupported LOCK INDEX, retries, blanket writer rewrites or an invented gateway are not surgical solutions.

## REINDEX and terminal implications

Keep maintenance separate from ordinary writer safety. `docs/health-reindex-blocker-adjudication.md:124–135` retains the compatible parent SHARE / blocked index counterexample.

Per-transaction positive lock_timeout can provide a bounded server lock-failure contract for implicit acquisition; it is per lock, not total statement/request/transport time. No number is selected. Qualify acquisition, statement, phase and terminal bounds independently.

On conflict: stop all attempt work; retain initiating SQLSTATE and exact subphase; no lookup fallback/insertion/COMMIT continuation; safely request rollback and record its acknowledgement; release/discard the owned lease appropriately. Lost COMMIT or ROLLBACK acknowledgement is UNKNOWN, never assumed absence of rows. Confirmed rollback preserves no partial snapshot/categories. Observer cancellation is not timeout qualification.

## Scope adjudication and completeness limit

Required source families are represented, with additional migration, guarded account deletion, bootstrap, legacy CRUD, owner-confirmed receipt and storage/AI access edges. But transitive helper/command/credit/cleanup closure, the absent-owner-state branch, independent issuer compatibility and complete implicit acquisition exclusion are unresolved. Source/schema declarations cannot supply installed enforcement or provider receipts.

Therefore the complete relevant wait/victim problem is **not closed**. The evidence does not prove that wider owner-authorized coordination is *necessary*: potential narrow Health-specific alternatives remain unproved. Consequently `PHASE4B-OWNER-SCOPE-TRIGGER.md` is empty, rather than asking the owner to select technical facts or waive evidence.

Next permissible direction is a bounded source-only closure of these exact edges and preconditions. Implementation, native execution, G22/AP01 work and population remain unauthorized.

## Integrity/accounting

The graph records tracked-file comparison and the frozen identities. Older historical baseline differences remain disclosed in Phase 1/4; they are not changes made here. This report does not claim every historical protected manifest universally matches.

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

PROTECTION GRAPH CANNOT BE CLOSED WITHIN CURRENT SCOPE
