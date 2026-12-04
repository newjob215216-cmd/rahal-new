# Health V9 final closure recovery — Phase 1 design

**HEALTH V9 NOT CLOSED. TASK NOT COMPLETE. NO PASS.**

This is a read-only source assessment and proposed design, not implementation or qualification. No Main application, gateway, role, credential, global PostgreSQL setting, migration or protected Health file has been changed.

The new owner brief supersedes the Garage transition. Health remains the current task; Garage, Maintenance/GPS/Maps and new Development tasks are not opened. The earlier infrastructure assessment remains evidence that a universal maintenance-exclusion fence was not established. This design does not reopen that infrastructure implementation.

## 1. Present runtime versus adopted policy

| Boundary | Current source/evidence | Required recovery boundary |
|---|---|---|
| Calculator | `routes/healthIntelligence.ts:144–148` calls the existing `calculateHealth` | Preserve V9 calculator, weights, numerical behavior and version |
| Initial load | `calculateAndPersistUnshared` loads/calculates before entering its persistence transaction, `healthIntelligence.ts:173–184` | Capture admitted, immutable C0 with trusted authorization, ownership epoch and calculation context |
| Fingerprint | `healthIntelligence.ts:149–160` includes generic motorcycle revision and a 15-minute time bucket | Retain adopted Option B; generic profile/sync revision is not independently authoritative |
| Final guard | `healthIntelligence.ts:184–194` locks owner and checks current access/epoch | Reconstruct C* from the same admitted projection and temporal context, not merely epoch/revision |
| Persistence | Snapshot/category writes share a transaction; lookup and conflict path use existing fingerprint, `healthIntelligence.ts:194–206` | Both reuse and new persistence must satisfy canonical identity, final freshness and authorization; atomic complete categories |
| Earlier middleware | `/api` mounts Garage middleware, `app.ts:218`; middleware bypasses recalculation but has a transaction for other motorcycle paths, `middlewares/garageAccess.ts:15–26` | Include every Health method and preliminary DB path in bounded execution |
| Canonical manifest | `lib/canonicalHealthInputLoader.ts` is a separate loader; the inspected Health route imports neither it nor an Option B identity encoder | A descriptive manifest is not automatically admitted calculator material or a production freshness guard |
| REINDEX counterexample | `docs/health-fail-fast-runtime-closure.md` and `docs/health-reindex-blocker-adjudication.md` record an index wait surviving table NOWAIT preclaims | Expected, bounded, verified rollback when the conflict persists—not operational exclusion |

The canonical loader contains broader descriptive lifecycle/evidence material and generic revision. Do not hash it wholesale, promote its unavailable cells to authority or substitute it for the adopted admitted Option B projection. Existing privacy, timestamp-decoder and legacy-root rules still apply.

The frozen runtime does not demonstrate the requested final closure. This is why boundary integration changes may be necessary; an oracle/harness alone cannot fix or qualify a missing runtime guard.

## 2. Separate the four contracts

**A — Calculation correctness:** given admitted immutable inputs and the pinned calculation instant, unchanged V9 produces the independently specified scores, categories, evidence effects and warnings.

**B — Application-writer concurrency:** qualified ordinary writers cannot invalidate accepted persistence; Health must preserve the adopted yield/writer-victim safety contract. Participation and lock dependencies require actual source/schema proof.

**C — Database-maintenance conflicts:** maintenance may overlap. Native PostgreSQL locking plus a qualified local timeout must either allow a fresh, authorized atomic success or produce a verified bounded failure/rollback. No exclusion gateway is assumed.

**D — Provider/autonomous activity:** cannot be made cooperative by an application helper. Test available native conflict cases; record untestable provider, transport and commit boundaries explicitly.

Unrestricted privileged SQL that disables constraints, rewrites output tables or changes schema/authorization semantics is not made trustworthy by a timeout. Do not claim application authorization integrity against a PostgreSQL superuser. Ordinary enforced DB locking still applies to maintenance; privilege does not make those lock conflicts an admitted Health success.

## 3. Proposed C0 → C* transaction model

1. **Health DB admission:** establish transaction-local budgets before any Health application-relation query, including earlier method-specific middleware work. Verify that helpers use the same configured transaction rather than escaping to the shared pool. Keep authentication intact.
2. **Capture C0:** obtain a consistent admitted input view, trusted caller identity, actual current ownership epoch, applicability and pinned calculation/time identity. Admission must not combine incompatible statement snapshots. A repeatable-read admission transaction is a candidate; existing access reconciliation writes must be accounted for, not incorrectly placed in a READ ONLY transaction.
3. **Freeze material:** detach immutable canonical bytes and corresponding calculator inputs. Preserve decoder fidelity, meaningful absence/null distinctions and the approved evidence/mapping boundary. Do not infer missing historical context.
4. **Calculate:** call the unchanged V9 calculator on that material. No mutable request/current-profile substitution, output-guided admission or automatic retry.
5. **Persistence transaction:** install local budgets first. Acquire the qualified nonwaiting application protection set; capture current authorization/access and epoch. Reconstruct C* using the exact same pinned calculation/time/applicability context as C0.
6. **Compare:** require exact admitted material equivalence and matching trusted scope. Generic revision can help locate changed rows but cannot substitute for this comparison or create a different Health identity.
7. **Protected decision:** keep input and authorization protection until commit. Equality observed before protection is acquired leaves a race; an old repeatable-read persistence snapshot is not proof of current freshness.
8. **Reuse or insert:** verify existing semantic-identity rows and complete categories under the same guard. New snapshot and categories commit atomically. Do not reinterpret or rewrite legacy rows merely to make a canonical lookup work.
9. **Failure:** abort the attempt, verify rollback and release/discard the connection appropriately. Do not return an older snapshot as the failed calculation's result.

A two-phase transaction model avoids holding DB locks across pure calculation. It does not eliminate the need for complete final protection, semantic-identity arbitration or native implicit-lock qualification.

## 4. Bounded lock policy — proposal, not configured

PostgreSQL 16 documents:

* `lock_timeout` covers explicit and implicit locks on tables, indexes, rows and other DB objects.
* It applies **separately to each acquisition**, not once to the whole request.
* Zero disables the timeout; it is not NOWAIT.
* `statement_timeout` covers statement duration; setting it at or below the lock limit can obscure lock-specific classification.
* Global settings are inappropriate for this scoped design.

Source: https://www.postgresql.org/docs/16/runtime-config-client.html

**Proposed combination:**

* Explicit `NOWAIT` / native nonblocking advisory acquisition where applicable for normal application exclusion.
* Transaction-local positive `lock_timeout = L` for remaining implicit index/row/FK/uniqueness/DDL acquisition paths.
* Separately qualified statement/request budgets, if needed for cumulative repeated locks, non-lock work and connection delivery. A client Promise timeout alone is not rollback or cancellation proof.
* Local settings established before the first relevant query and reapplied for each separate Health transaction. No global/session leakage to pooled callers.
* Verify actual BEGIN/setup, helpers, reads, writes, deferred work and COMMIT behavior. Any phase not covered remains an explicit gap.

**No numerical L, statement budget or request deadline is adopted here.** Select candidates from the actual server-supported range and observed clean/conflict workloads in a disposable environment. The smallest empirically passing candidate is not proof of universal optimality.

### Calibration protocol

1. Read actual version, supported setting metadata and effective local settings in the disposable environment.
2. Establish clean baselines for admission, canonical reconstruction, lookup, snapshot/category persistence and commit.
3. Exercise server-supported positive candidates, starting at the smallest useful supported setting and escalating only on recorded evidence. Keep injected scheduling pauses out of clean latency baselines.
4. Hold each relevant blocker past the candidate limit; also release immediately before/after boundaries. Cover explicit rows/tables, implicit catalog indexes, output uniqueness, FK and late/deferred acquisition.
5. Record server SQLSTATE, operation phase, effective settings, blocker identity/type, query start/end, elapsed lock wait and rollback acknowledgment. Separate server evidence from client scheduling noise.
6. Repeat clean and competing-writer cases. Document sample sizes, distributions, repeatability and availability cost. No unexplained clean failures, oracle mismatches or writer-victim outcomes may be hidden.
7. Select a candidate only from completed results. If no candidate satisfies the contract, report unresolved; do not change the calculator or silently relax the writer contract.

### Error policy

| Evidence | Proposed classification / required action |
|---|---|
| `55P03` | Lock unavailable. Attribute NOWAIT versus timeout only with reliable operation/server evidence; SQLSTATE alone does not distinguish both. Rollback; no output/fallback/retry |
| `57014` | Query canceled. Distinguish statement budget, operator/test cancellation and other cause using evidence; not a successful NOWAIT result |
| `40P01` | Deadlock. Health transaction abort must be proved; an application writer being selected as victim is a concurrency qualification failure, not hidden by later Health success |
| `40001` | Serialization failure. Record and abort without implicit retry |
| C0/C* or scope mismatch | Freshness/authorization rejection; no persistence or existing-snapshot fallback for that attempt |
| Transport/backend loss | Infrastructure failure or unresolved commit outcome; do not assert successful rollback/commit without evidence |

Safe public responses must not disclose SQL text, private evidence or privileged topology. Exact internal SQLSTATE/phase accounting must survive wrapping. A new external code/status contract would need separate, explicit API review rather than invented retry semantics.

## 5. Lock order and REINDEX qualification

Retain the earlier catalog-relation → local-relation → owner/user → deterministic motorcycle/child → output protection sequence as a **candidate**, not as a proven universal lock order. Explicit NOWAIT prevents its own conflicting request from waiting; order alone does not protect against every writer.

Requirements:

* Enumerate real ordinary writers, earlier middleware and read helpers that reconcile access.
* Prove same-bike child insertion protection using actual immediate FK/parent locking; existing-child updates/deletes need their own complete row protection.
* Verify phantom, zero-child, correction/tombstone, catalog DML, ownership, subscription/access, FK and semantic-identity paths.
* Keep native immutable input protection through final read and commit.
* Retain random opaque UUID row IDs; do not reopen approved output-ID policy, add reservation tables or serialize all output globally.
* Test every implicit edge. **A positive timeout can create a temporary wait edge and cannot by itself preserve the application writer-victim contract.** Resolve this through actual nonwaiting protection/order qualification, not through a claim that L is “small enough.”

**REINDEX schedule:**

1. Valid fresh control succeeds on the same restored disposable baseline.
2. Hold real `REINDEX INDEX` on the catalog index previously implicated.
3. Run the real proposed Health operation through its actual loader and bounded transaction.
4. Confirm the surviving implicit index conflict produces the expected error within the measured envelope. Observer-forced cancellation may contain a failed test but cannot count as timeout success.
5. Verify rollback acknowledged, no new snapshot/category rows, no leaked transaction/locks and unchanged admitted inputs.
6. Release maintenance. A separately initiated clean control may succeed; it is not automatic retry of the failed attempt.
7. Repeat maintenance-before, maintenance-during, release-boundary and output-index cases; also native concurrent-index variants if applicable.

No pg_locks poll, preflight EXPLAIN, cached plan or compatible table SHARE preclaim is treated as atomic exclusion of index maintenance.

## 6. Exact proposed changes requiring authorization

**No code change below has been made.**

* `artifacts/api-server/src/routes/healthIntelligence.ts`: replace the pre-transaction mutable load/fingerprint decision with admitted immutable C0; reconstruct/protect C* before both reuse and insertion; add bounded transaction execution and safe classified failure handling. Preserve calculator calls/results, historical DTO interpretation, UUID allocation and existing authorization.
* `artifacts/api-server/src/middlewares/garageAccess.ts` / possibly route mounting in `app.ts`: cover the actual method-specific preliminary Health DB access within the bounded contract. Preserve non-Health behavior and do not simply remove access checks.
* Health-specific transaction/adapter helpers and tests: prove no pool escape; encode approved Option B material rather than wholesale descriptive manifest/revision. New helper placement and use of existing canonical modules require an explicit reviewed diff.
* Existing canonical modules: no encoder/identity-policy rewrite is presumed necessary. Timestamp/decoder and legacy-root admission must be resolved from approved contracts before integration; do not coerce values merely to pass a harness.
* Persistence/schema: first verify current indexes, epoch uniqueness, canonical lookup/legacy compatibility and category completeness. If the current schema cannot safely represent the adopted identity, report the exact additive schema proposal before any migration. No historical rewrite is authorized.
* API/mobile: change error decoding only if an approved external error contract requires it; preserve no-stale-fallback/no-automatic-retry behavior.

The calculator file is not a proposed modification. Existing runtime gaps are evidence for boundary work, not blanket permission to change protected code.

## 7. Full closure campaign retained

**Phase 2 — independent oracle:** exercise every real calculation path and reconcile mileage boundaries/decimal precision, maintenance thresholds/profiles, evidence strength/age/missing/conflicting inputs, history, epochs, applicability, timestamps including future/invalid cases, determinism, canonical identity, categories and persistence equivalence. A genuine incorrect result stops immediately. Do not alter V9 to fit the oracle.

**Phase 3 — cumulative population:** retain `14 → 28 → 56 → 112 → 224 → 448`, followed by additional `100` and `1000` motorcycle runs. Every stage must have zero unexpected correctness/authorization/identity/history/persistence violations, zero unresolved infrastructure failures, zero skipped mandatory scenarios and exact oracle reconciliation. Preserve seeds, complete cumulative membership, manifests, input/output digests, operation schedules, raw runner footer/exit and mismatch accounting. Earlier passing counts do not qualify the changed boundary.

**Phase 4 — full current catalog:** not run yet; exact population is **not measured in this assessment**. Define the physical entity population from current schema/source before counting, rather than assuming “12,000.” Audit actual required fields, identity/manufacturer/model/year, Health configuration/applicability, provenance, references/orphans, normalization, deterministic lookup and ambiguity. Report exact total/valid/invalid/duplicate/ambiguous/missing/unresolved/Health-relevant counts; explain overlapping defect tags and provide an exclusive primary partition. Unverifiable provenance remains explicitly unverified.

**Phase 5 — adversarial:** retain ownership A→B and A→B→A; deletion/restore/access loss; stale epoch/authorization; mileage, maintenance, evidence, history, canonical and generic-revision mutations; concurrent Health/application writers; REINDEX/index conflicts; DB timeout/failure; persistence/semantic-identity/category races. Classify every outcome as PRODUCT DEFECT, TEST/ORACLE DEFECT, INFRASTRUCTURE FAILURE, EXPECTED CONTROLLED FAILURE or UNRESOLVED.

An EXPECTED CONTROLLED FAILURE satisfies only an explicitly approved failure contract backed by error, timing and rollback/persistence evidence. It is not a general product PASS.

**Phase 6 — closure:** all 14 owner criteria remain mandatory: calculator/oracle/identity/freshness, application concurrency, bounded fail-safe maintenance, stages through 448 plus 100/1000, complete catalog audit, full adversarial regression, protected integrity, complete API/mobile/tests and applicable typecheck/build/migration/architecture checks, and no unresolved mandatory gate.

Only then may Health be CLOSED and Apply Changes to Main be prepared. Applying/verification requires the separate explicit Main action. Do not open the next Development task now.

## 8. Evidence and next decision

Performed here: source/policy inspection, official PostgreSQL timeout documentation review, and protected integrity comparison: **1,763 hashes checked, zero changed**.

Not performed: lock calibration, new REINDEX scenario, runtime implementation, oracle campaign, population stages, current catalog enumeration, adversarial suite, full API/mobile/build validation, production access or Main application.

**Next proposed action:** qualify the candidate in a disposable environment without modifying protected production source. Establish budgets, rollback evidence and writer-victim safety before requesting an exact surgical runtime diff. A prototype receipt must not be substituted for current production closure.

The task remains active. This report is not a completion receipt.

## Subsequent isolated qualification disposition

Owner-authorized isolated probes are recorded in `docs/health-v9-isolated-recovery-qualification.md`. Fifteen native mechanism subcases produced three clean loader observations and twelve controlled lock failures with rollback evidence. No production budget was selected.

A subsequent actual frozen domain-operation schedule demonstrated stale-input fingerprint persistence after authoritative mileage changed. The runner completed with exit 1 and the campaign stopped on **PRODUCT DEFECT**. Remaining mandatory gates stay unqualified. Protected baseline hashes remain unchanged.