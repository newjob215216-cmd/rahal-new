# Health dependency lock order — final design qualification

## Decision

**E. BLOCKED — insufficient proof.**

A deterministic Health-only order can cover the identified application dependencies. It cannot be described as an order already followed by all writers, and ordering alone does not eliminate waits.

The proposed order plus NOWAIT closes the identified explicit application-lock inversions conditionally. This report does not certify the complete implicit relation/index/trigger/deferred-work closure or deployment commit behavior. Consequently it does not label the transaction-wide design fail-fast or ready for implementation.

This is not a newly discovered UUID blocker. The accepted opaque UUID policy remains closed. Nor is it proof that writers must change. No production changes, migrations, fixtures, motorcycles, Stage 14, concurrency campaign or adversarial review were performed.

## 1. Actual acquisition graph

Notation: O = sync_owner_state owner row; U = rahal_users row; M = motorcycle rows; E/S = billing entitlement/subscription rows; H = history; R = access reconciliation; C = the five catalog/source tables; P/K = snapshot/category output; I = idempotency receipt. `e` means explicit locking SELECT; `i` means implicit row/relation/constraint protection from SQL. Unless noted, existing acquisitions are blocking. Each listed command group is inside its own transaction; media/provider work can span multiple separate transactions.

All citations are relative to artifacts/api-server/src, except migrations/schema explicitly named.

| Path and source | Actual relevant sequence and boundaries |
|---|---|
| Current Health, routes/healthIntelligence.ts:173–207 | Candidate calculation outside tx → UUID outside tx → begin → O-helper UPSERT(i)/O(e) → R → epoch read → P lookup → P INSERT(i) → K INSERT(i) → persisted lookup → commit. Later steps hold O. No NOWAIT today. |
| O helper, lib/garageAccess.ts:178–181 | INSERT ON CONFLICT(i; possible uniqueness/FK wait) → O FOR UPDATE(e). There is no safe Health initialization shortcut here. |
| R, lib/garageAccess.ts:35–100,109–129 | E SELECT → S SELECT → all live owner M ordered by created_at/id → conditional M UPDATE(i). No nested transaction and no owner acquisition inside this chain. Caller must already hold O. |
| Sync push/clear, routes/sync.ts:175–194,540–547 | I INSERT(i; U FK protection) → owner-state initialization(i) → O(e) → entity/access work → sync writes(i). Another path at 114–115 starts with the O helper. Receipt-first and owner-first branches are distinct. |
| Ride, routes/ride.ts:142–164 | I(i; U FK protection) → M(e) for an existing session → session(e) → ride/session/mileage work(i). Do not assume O is first. |
| Garage owner commands, routes/garage.ts:46–47,299–315,715 onward | Owner-coordinated paths → access/capacity work → M/resource DML. Capacity can also create the included entitlement; this is not the Health resolve-access chain. |
| Maintenance completion, routes/maintenance.ts:348–369 | O → R → optional workshop(e) → credential(e) → M(e) → maintenance/receipt/sync writes(i). Workshop/credential locks can therefore be held alongside O/M. |
| History, routes/history.ts:334–360 | O → R → M(e) → optional corrected-event H(e) → history insertion(i) and sync/audit. |
| Transfer, routes/ownership.ts:415–468 | Routing/receipt reads → sorted owner locks → credential(e) → M(e) → access/ownership changes → new epoch and related writes(i). Owner locks can include both participants; do not replace them with a single-owner assumption. |
| Billing, routes/billing.ts:200–201,242–257,296–297,344–345; apply writes 122–187 | O → purchase/event DML(i) → E/S DML(i) → audit and applicable access/credit work. User FK protection can be requested after O. |
| Account, routes/account.ts:96–116,178–181,233–236,511–516 | Initialization: user upsert(i) → coordinator INSERT(i). Profile branch explicitly locks U. Migration initializes/locks O before imports/capacity. Deletion acquires O before eligibility/dependent cleanup/user deletion. These are different transactions, not one uniform order. |
| Knowledge, routes/manufacturerKnowledge.ts:133–143 and command callers | Claim I(i; U FK protection) → source/version/fact/conflict DML(i) → audit/receipt completion. The claim helper has no O acquisition; no universal Health catalog order is imposed on these writers. |
| Retention purge, routes/garage.ts:166–184 | M(e) → cleanup/resource DML → K DELETE → P DELETE → further resources → motorcycle_sources UPDATE(i) → foundation cleanup/M deletion. It does not begin with O. |
| Passport, routes/passport.ts:305–308,340–342,485–489 | Private command: O → R → share work. Public resolution may read routing first, then takes O and resolves access in its transaction. |
| Media/scanner, routes/aiMedia.ts:299–304,470–500,538 onward; aiReceipt.ts:148–150,205–209; lib/scannerAccess.ts:13–15 | O/access and resource locks occur within setup/finalization transactions. Some receipt branches take proposal(e) after O but before R; media can hold media/credit-operation locks before another access check. Provider execution is not the same transaction. |
| Listings, routes/saleListing.ts:196–198,257–259,309–311,359–364 | O → R → listing work, with public routing reads before the guarded access transaction. |
| Storage, routes/storage.ts:23–26,88–110,131–152 | Owner-protected claim/access work; cleanup discovers routing, acquires sorted owner locks, rechecks references. Resource work is not part of the Health helper closure. |

`recordSyncChange` (`lib/syncPrimitives.ts:39–58`) writes sync entity/change rows; it does **not** itself acquire O. No O edge is inferred from its name.

Health does not call maintenance completion, workshop authorization, scanner, media-credit, passport, listing or storage mutation helpers. Those are competing writers, not additional Health dependencies. Their auxiliary locks can extend a writer's graph, but Health must not add acquisition of those resources merely because the writer exists.

## 2. Global-order compatibility versus a Health-only order

There is no single already-observed order across these paths:

* Receipt/user protection can precede O, while billing holds O before requesting user FK protection.
* Account initialization requests U protection before coordinator insertion, unlike O-first commands.
* Retention purge takes M before source DML. A broad-first Health order takes C before M.
* Reconciliation updates multiple M rows by created_at/id, while other commands first target one motorcycle.

These are ordering contradictions, not claims that every listed pair always conflicts: lock **modes**, target rows, conditional branches and transaction timing determine an actual cycle. For example, many FK KEY SHARE holders coexist; a Health U FOR UPDATE conflicts with them.

No topological ordering can simultaneously preserve both U-before-O and O-before-U, or Health C-before-M and purge M-before-C. Therefore a proof based on “every writer follows the same order” is unavailable without changes.

It does **not** follow that writers must change. A Health-only protocol can tolerate opposite writer order by never waiting for a conflicting acquisition and releasing its partial protection on failure.

## 3. Candidate Health-only canonical sequence

This order is derived from the dependency graph above, not asserted as existing behavior.

### Phase 0 — routing and connection

Use authenticated owner and target motorcycle as routing inputs. Discovery outside protection is advisory only. A precomputed list of child IDs is never authoritative.

Use one pinned transaction with explicitly selected and later verified READ COMMITTED isolation. No helper may use a root pool/second connection while the transaction holds protection.

### Phase 1 — broad shared/catalog relation protection

Acquire individually, all in SHARE MODE NOWAIT:

1. manufacturer_fact_conflicts
2. manufacturer_facts
3. manufacturer_source_versions
4. motorcycle_configurations
5. motorcycle_sources

This protects catalog row changes and future entrants. These SHARE locks are mutually compatible between Health attempts.

### Phase 2 — remaining relation-mode preclaims

Use a fixed order, e.g. the following fully specified table list:

| Table | Required intended operations / relation preclaims |
|---|---|
| billing_entitlements | SELECT and scoped FOR UPDATE: ACCESS SHARE / ROW SHARE |
| billing_subscriptions | SELECT and scoped FOR UPDATE: ACCESS SHARE / ROW SHARE |
| health_category_results | SELECT / INSERT: ACCESS SHARE / ROW EXCLUSIVE |
| health_snapshots | SELECT / INSERT and category FK parent access: ACCESS SHARE / ROW SHARE / ROW EXCLUSIVE |
| maintenance_records | SELECT / FOR UPDATE: ACCESS SHARE / ROW SHARE |
| motorcycle_history_events | SELECT / FOR UPDATE: ACCESS SHARE / ROW SHARE |
| motorcycle_ownerships | SELECT / FOR UPDATE: ACCESS SHARE / ROW SHARE |
| motorcycles | SELECT / FOR UPDATE / reconciliation UPDATE / snapshot FK parent: ACCESS SHARE / ROW SHARE / ROW EXCLUSIVE |
| rahal_users | SELECT / FOR UPDATE: ACCESS SHARE / ROW SHARE |
| sync_owner_state | SELECT / FOR UPDATE: ACCESS SHARE / ROW SHARE |

Each explicit request uses `LOCK TABLE public.<fixed_name> IN <fixed_mode> MODE NOWAIT`. Request needed modes in a fixed order per relation; do not rely on an unqualified subsequent lock upgrade. This is a candidate base-relation inventory, **not proof of every implicit index, trigger, partition or deferred dependency**.

ROW EXCLUSIVE is compatible with another transaction's ROW EXCLUSIVE. This is not the previously rejected global output DML-exclusion mechanism.

### Phase 3 — scoped rows, NOWAIT throughout

1. O: existing owner coordinator; missing row fails; no UPSERT.
2. U: the owner's rahal_users row FOR UPDATE.
3. All M owned by that owner, including rows outside the live-access subset, ordered by id FOR UPDATE NOWAIT.
4. All owner billing_entitlements ordered by id.
5. All owner billing_subscriptions ordered by id.
6. All target motorcycle_ownerships ordered by id.
7. All target maintenance_records ordered by id.
8. All target motorcycle_history_events ordered by id.

The generic form is:

```sql
SELECT id FROM public.<fixed_child_table>
WHERE <fixed_parent_column> = $1
ORDER BY id
FOR UPDATE NOWAIT;
```

O uses owner_id rather than id. Never use SKIP LOCKED, LIMIT, active-only predicates or a discovery-time list as a substitute for the complete protected set. Validate the target as an owner-held eligible M before treating its child scope as authorized.

If any acquisition fails, abort the whole Health transaction. No reconciliation, calculation, output lookup or INSERT follows that decision. Earlier acquired locks remain only until abort/rollback releases them.

### Phase 4 — authoritative reads, capture and calculation

After all required protection:

1. Resolve/reconcile access using the existing helper on the same tx.
2. Freshly read exact source material and current ownership epoch.
3. Admit and copy immutable calculation inputs with the approved numerical asOf/time-scope treatment.
4. Run the unchanged calculation on those captured values.
5. Revalidate admission/access/epoch/time-scope and complete canonical equality before reuse or persistence. Any optional earlier candidate must independently pass equality; it grants no authority.

Do not count advisory discovery reads as authoritative source capture. CPU computation holding locks is a contention cost, not a database wait-edge proof.

### Phase 5 — output and commit

Lookup under current scope, insert only if absent, insert categories only for the inserted snapshot, return only a qualified result after transaction completion. Keep protection until commit/rollback. Do not move commit, authoritative lookup or reconciliation outside exclusion.

This sequence removes explicit acquisition edges **because of NOWAIT**, not because its order magically agrees with every writer.

## 4. Reconciliation closure

Actual path:

```text
resolveAccessibleMotorcycle
  → read target M
  → assertGarageBikeAccessible
  → reconcileGarageClassifications
  → E/S reads
  → ordered live-owner M read
  → conditional M updates
```

Sources: `lib/garageAccess.ts:35–100,109–129`.

The helper does not recursively acquire O and does not begin another transaction. With all owner M/E/S protection established, its differing created_at/id traversal does not acquire new row ownership: those rows are already held.

The helper can be reused without changing garageAccess.ts **if** its complete SQL/constraint/trigger closure is qualified. Do not substitute garageAccessState/assertGarageCapacity: those can INSERT the included entitlement (`132–145`) and add a different unique/FK path.

No garageAccess.ts change is proven unavoidable. Health must replace its own use of the initializing owner helper, not silently alter that helper for every writer.

## 5. Empty and changing dependencies

| State | Protection argument |
|---|---|
| Zero owner motorcycles | U prevents a new owner-linked motorcycle from committing through the native FK while held. Requested target absent means authorization/lifecycle failure, not an empty valid Health calculation |
| Zero maintenance/history rows | An empty SELECT locks no rows. Held target M FOR UPDATE supplies insertion protection through validated immediate FKs |
| Zero billing rows | U FOR UPDATE protects first insertion through user FKs |
| New child inserted after parent protection | It may create an uncommitted row then wait on FK parent protection; it cannot commit into Health's authoritative source set until protection releases |
| Insertion already has parent KEY SHARE | Health's conflicting parent NOWAIT acquisition fails; do not proceed with an incomplete set |
| Row deleted before acquisition | Fresh protected reads use committed absence. Compare/invalidate an earlier candidate as necessary |
| Deletion already owns an encountered row | Health fails NOWAIT; no waiting for the deleter |
| Reparent-in | Destination parent protection prevents commit into the set; acquire every relevant destination parent |
| Reparent-out / non-key update | Parent protection alone is insufficient. Complete existing child locks protect these changes; an in-progress conflicting update causes NOWAIT failure or committed changed state is observed before final capture |
| Multiple owner motorcycles | All are protected for reconciliation, not merely the target motorcycle |
| Missing owner coordinator | Immediate typed failure; no native parent lock substitutes for the absent exclusion row |

This argument requires actual validated, enabled, nondeferrable FKs and correct parent/child scope. Earlier disposable FK qualification remains evidence for those inspected databases, not universal deployment proof. Deferred/disabled/bypassed constraints invalidate the argument.

## 6. Compatibility schedules

| Schedule | Held/requested protection and consequence |
|---|---|
| Health first | H holds C/O/U/M. A writer can wait on one of those. Any later conflicting acquisition by H must be NOWAIT and abort H, never wait back. Fully protected H may commit before the writer; its result is valid at that boundary, not forever after response delivery |
| Purge first | Purge holds M and may progress through K/P deletion toward C DML. H can hold C then fail M NOWAIT. Rollback releases C and lets purge proceed; no H→purge wait is introduced |
| Transfer first | Transfer can hold sorted owner locks, credential, M and epoch rows. H fails O/U/M/ownership acquisition on conflict; after a completed transfer, fresh owner/epoch checks reject stale routing. A→B→A still changes epoch |
| Account deletion first | Deletion holds O and later dependency/user locks. H fails on conflict or observes absence. If H holds a partial set blocking deletion, its subsequent conflicting NOWAIT request aborts H and releases that partial set |
| Reconciliation first | Its transaction holds O and may own multiple M updates. H fails O; if a non-O M writer holds a row, H fails at the complete M acquisition instead of waiting inside UPDATE |

Health rollback must discard reconciliation/output writes performed by that same attempt. A writer waiting on Health is not harmless by declaration: release must complete or connection termination must be independently confirmed. No automatic retry and no promise that rollback reverses a different writer's earlier committed/provider work.

With incomplete protection, stale returns and writer-victim cycles remain possible. With the proposed complete closure, the application-lock reasoning excludes them conditionally; actual closure remains the qualification obligation.

## 7. Output persistence

* Same-owner equivalent creators are excluded by O before lookup/INSERT. A later holder can reuse a committed authorized result; a simultaneous contender fails before reaching the semantic index.
* Different owners use disjoint O/U/local scopes, compatible C SHARE locks and compatible output relation modes. No global Health output mutex is introduced.
* `ON CONFLICT DO NOTHING` can wait. It remains defensive, not a no-wait primitive.
* Normal same-identity conflict should be precluded by the identified single production insertion path and its O ownership. Any unexpected no-row insertion outcome must not be treated as proof no wait happened.
* The current intermediate winner query lacks epoch, while the final persisted lookup includes it (`healthIntelligence.ts:194–206`). An intermediate row is not an authorized result.
* O/M and dependency protection must exclude supported winner deletion. Same epoch alone does not prevent deletion.
* Categories are inserted only by the snapshot-inserting transaction; unique membership is `(snapshot_id, category_id)`. Another ordinary same-owner creator does not insert for that parent.
* Snapshot plus categories are one transaction. Category failure rolls back the whole attempt; no committed partial category set is promised as valid output.
* Lost commit acknowledgment remains INFRASTRUCTURE_FAILURE with UNKNOWN commit state. Do not claim success, definite non-persistence, retry or fallback.

Opaque UUID row IDs remain unchanged. Abnormal UUID collisions are not reopened as an independent architectural blocker.

## 8. Wait-for proof and limits

Blocking counterexample:

```text
H holds C; purge holds M.
H requests M and waits.
Purge requests C DML and waits.
H → Purge → H
```

Candidate protocol:

```text
H holds C; purge holds M.
H requests M NOWAIT → fails → aborts/releases C.
Purge may wait for C until H releases it.
No H → Purge waiting edge is added by that acquisition.
```

The same argument covers H holding O before encountering writer-held U/M, or H holding an earlier catalog table before encountering a later conflicting catalog table.

**Conditional theorem:** if every post-acquisition operation either needs only already-owned protection, performs nonblocking MVCC reads under already-qualified relation protection, or makes a covered NOWAIT request, H has no outgoing cross-transaction lock-wait edge. Without an outgoing H edge, no lock cycle can include H. Writers may still have unrelated pre-existing cycles.

**What is not yet proven:**

1. Complete deployed relation/index/partition/trigger/deferred-work closure, not merely the base-table list. Verify the resolved relation OIDs/search_path used by the actual loaders, not only matching table names in the proposed public-schema locks.
2. Absence of a normal semantic-output competitor outside the qualified production protocol during deployment/rollout.
3. Actual isolation and transaction/connection behavior.
4. Commit-time deferred operations and operational replication/storage behavior.

Database operations can still wait internally after explicit protection: buffer/content synchronization, I/O, WAL flush, replication acknowledgment, and potentially relation/index machinery. These are not all pg_locks row waits; NOWAIT does not eliminate them. Ordinary storage latency is not itself evidence of an application deadlock, but neither source inspection nor a finite timeout proves every deployment-specific dependency cycle impossible.

The report therefore does **not** convert this conditional application-lock theorem into an unconditional transaction-wide fail-fast guarantee. No concrete new normal application cycle is asserted after all proposed assumptions hold.

## 9. Writer classification

A = compatible without relevant conflicting acquisition in that schedule; B = requires Health to yield on conflict; C = proven writer change required; D = unknown deployment behavior.

| Family | Classification and reason |
|---|---|
| Sync | B: receipt/U-before-O paths conflict with O-before-U Health |
| Ride | B: M/session-first paths must be encountered at Health's M NOWAIT phase |
| Garage | B: owner/capacity/M and deletion paths; no helper-wide change established |
| Maintenance | B: O/R/workshop/credential/M; Health must not acquire workshop/credential locks |
| History | B: O/M/correction/event work |
| Ownership transfer | B: multi-owner and M/epoch protection |
| Billing | B: O then billing/U-FK work |
| Account | B: initialization U→O, profile U, deletion O→dependencies |
| Manufacturer knowledge | B: receipt/U then catalog DML |
| Retention purge | B: M→output deletion→C is opposite broad-first Health |
| Access reconciliation | B as competing work; qualified same-tx helper reuse can be A after full preprotection |
| Passport | B for O/reconciliation paths; pure protected projections add no output writes |
| Media/scanner | B: O/resource/R ordering; provider work is outside Health and may be outside that writer transaction |
| Listings | B for O/reconciliation and listing mutation |
| Storage | B for owner-protected claim/reference operations; Health adds none of its resource locks |
| Unrelated owners' Health | A for distinct current scopes with compatible shared relations; same motorcycle after transfer is not an unrelated scope |
| External SQL/mixed deployed versions/schema maintenance | D: deployment assumptions, not invented production participants |

No C classification is established. B is safe only if Health actually fails rather than waits and its transaction cleanup releases partial protection. It is not blanket approval for existing-writer victim selection.

## 10. Design comparison

Scores 1–5, higher is better; analytical judgments, not measured performance. Asterisk means conditional on completing qualification.

| Criterion | A Owner-only NOWAIT | B Owner + some dependency NOWAIT | C Complete canonical closure + NOWAIT | D Protected reuse-only |
|---|---:|---:|---:|---:|
| Stale-write protection | 1 | 2 | 5* | 4*; no new output |
| Deadlock safety | 1 | 2 | 4* | 3*; dependency/reconciliation waits still matter |
| Hidden-wait closure | 1 | 2 | 3* | 3*; removes output INSERT but not all waits |
| Writer compatibility | 2 | 3 | 4* | 4* |
| Cross-owner concurrency | 4 | 4 | 4* | 4* |
| Deletion safety | 1 | 2 | 5* | 4* |
| Small implementation scope | 5 | 3 | 3 | 3; changes feature availability |
| Operational simplicity | 3 | 2 | 2 | 3 |

Ordering alone does not earn C a proof. Reuse-only is not proposed as a silent replacement for generation, and global output serialization is excluded.

## Final qualification boundary

The exact source-grounded candidate is now specified. The unresolved work is to certify its complete runtime/implicit-lock closure and transaction assumptions, not to invent a new UUID allocator or make every writer adopt a new order.

Production scope remains provisional: healthIntelligence.ts, maintenance.ts, new healthFreshness.ts and healthCanonicalAdmission.ts. No evidence establishes unavoidable changes to garageAccess.ts, every writer, schema or identity policy.

**BLOCKED**