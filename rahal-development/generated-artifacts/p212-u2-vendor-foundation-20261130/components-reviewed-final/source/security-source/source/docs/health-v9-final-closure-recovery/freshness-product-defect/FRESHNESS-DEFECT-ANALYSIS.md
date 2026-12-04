# Freshness product defect — source-bound analysis

**DESIGN ONLY — CURRENT ARCHITECTURE INSUFFICIENT.**

Authority: `attached_assets/Pasted-RAHAL-HEALTH-V9-FRESHNESS-PRODUCT-DEFECT-REMEDIATION-DE_1791302309489.txt`. No implementation, test execution, database access, migration or Main apply. This report does not declare PASS or close the defect.

## 1. Evidence and source boundaries

All paths below are repository-relative; line references describe the inspected tree, not a deployed-target attestation.

- **H** = `artifacts/api-server/src/routes/healthIntelligence.ts`.
- **M** = `artifacts/api-server/src/routes/maintenance.ts`.
- **G** = `artifacts/api-server/src/lib/garageAccess.ts`.
- **S** = `artifacts/api-server/src/lib/canonicalHealthIdentitySchema.ts`.
- **I** = `artifacts/api-server/src/lib/canonicalHealthIdentity.ts`.
- **E** = `artifacts/api-server/src/lib/canonicalHealthIdentityEncoding.ts`.
- **C/** = `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/` — review-only candidate, **not active source**.
- Retained observation: `docs/health-v9-isolated-recovery-qualification.md`, section 2, and its referenced `docs/health-recovery-probe-evidence/run.json`. The report records a real unchanged `calculateAndPersistUnshared` call whose facade allowed a second session's mileage update before the final transaction. One snapshot and ten categories committed; fresh fingerprint at the same persisted instant differed. This review reads the retained account; it does not rerun or independently requalify it.

The retained adversarial actor was direct SQL in an isolated fixture, not an exercised HTTP command. That limits the demonstrated schedule, **not** the product-defect classification: the runtime persisted old canonical material. This is neither numerical-oracle failure, eventual consistency permission, nor a generic-revision defect.

## 2. Fifteen required determinations

| # | Question | Current source finding |
|---|---|---|
| 1 | Where C0 is captured | No admitted immutable C0 object exists in H. `loadCalculation` starts at H:80; H:174 invokes it outside the persistence transaction. Its return at 161–165 is result/fingerprint/bike/epoch/context, not detached canonical bytes plus immutable numerical input. |
| 2 | Exact material | H:149–160 builds the legacy fingerprint projection detailed below. Adopted Option B has a separate non-activating serializer seam S/I, not imported by H. Do not call legacy projection the approved C0. |
| 3 | Calculation begins | Maintenance calculation H:92–100; Health calculation H:144–148. Both precede H:184 transaction entry. |
| 4 | Final eligibility | H:186–193 owner-lock, accessible-bike and epoch check; immediately followed by H:194 existing lookup. There is no canonical-freshness eligibility check. |
| 5 | Where C* belongs | After current authorization/epoch and complete input protection, before H:194, reconstruct through the same loader/projection at the original exact T and trusted request scope. Not by reusing `loaded` or reconstructing only mileage. |
| 6 | Mutable sources | Mileage/configuration, ownership/access, maintenance summaries/service evidence, catalog selection/conflicts and active history; see source matrix. They can change before the final transaction; many are not protected by the owner lock. |
| 7 | Is C* complete now | No C* reconstruction exists in H. Multiple pool-backed initial reads also need a coherent capture contract. A loader name or serializer proof literal establishes neither coherence nor completeness. |
| 8 | Exact equality | H:47 hashes ordinary JSON; no C0/C* comparison occurs. Output-score equality, digest-only identity and generic revision equality are not sufficient. Option B byte equality is discussed below. |
| 9 | Authorization/epoch | H:186–193 rechecks both in the final transaction, before either result path. This helps cooperating owner-locked operations; it does not lock every canonical source or prove all direct/admin writers participate. |
| 10 | Transaction guarantee | H:184–207 atomically groups snapshot/category writes, but cannot make the earlier result fresh. It declares no complete input locks or local isolation/budget contract. |
| 11 | Reject without calculator change | Yes in design: separate capture/admission/equality and abort before use of the result. `healthEngine.ts` and its tests need not change. Runtime integration/protection still requires separate approval and proof. |
| 12 | Pre-admission side effects | No freshness admission exists. G:178–181 may insert owner state; G:60–100 reconciles motorcycle classifications. Middleware also commits its own access transaction before ordinary Health GETs. In-memory rate/coalescing mutations occur. Distinguish these from snapshot/category output. |
| 13 | Insert and winner lookup | Both follow the same access/epoch check, neither follows freshness admission. H:194–206 includes initial reuse, insert, conflict-winner lookup, categories and final reread. All must move behind the same admitted C* decision. |
| 14 | LIVE_ONLY on failure | Active H has no STORED/LIVE_ONLY branch. Preserve the adopted contract, not a claim that H implements it. Candidate `healthPhaseActions.ts:70–129` compares before lookup and reaches LIVE_ONLY only after validating a winner; mismatch throws first. Never use LIVE_ONLY as a freshness-failure fallback. |
| 15 | UNKNOWN outcomes | Active H returns on transaction resolution or catches generic failure at H:284–290; it has no explicit terminal-outcome classification. Do not infer rollback from 503. Candidate executor distinguishes UNKNOWN; adopted acknowledged-terminal authority must survive a remedy. |

## 3. Exact active input construction

H:144–148 passes `asOf`, numeric `currentMileage`, `evidence`, a maintenance conflict descriptor when any loaded conflict exists, history warnings plus `CONFLICTING_EVIDENCE`, and `uncertaintyEvents` to the unchanged calculator. These numerical inputs and the identity projection are related but **not interchangeable**.

Legacy hash fields (H:149–160):

| Member | Exact source/transformation |
|---|---|
| `motorcycle` | `revision`, raw `current_mileage` from M:63–66 |
| `ownership` | `epoch=id`, `startedAt=started_at`, current owner epoch from H:85–91 |
| `maintenance` | Full `calculateMaintenance` result with `asOf: undefined`; ordinary JSON omits that property |
| `safeEvidence[]` | Only `id, sourceKey, category, provenance, health, recordedAt, recordedMileage`, in producer order |
| `safeHistory[]` | Event-type strings in query order |
| `calculationVersion` | `HEALTH_CALCULATION_VERSION` |
| `utcTimeBucket` | ISO start of 15-minute bucket of H's original `asOf` |

The exact T is excluded from that legacy hash, but used by the numerical calculation. The legacy comment about bucket immutability is not permission to relabel a bucket winner as a calculation at the current exact T. Generic revision is present here despite adopted Option B; a remedy must not copy it into canonical freshness.

### Canonical dependency/source and mutation matrix

| Source family | Loader facts and transformation | Relevant mutation / protection requirement |
|---|---|---|
| Motorcycle | M:63–76: `configuration_id`, mileage, existence/owner/deletion filter; saved configuration tuple, not query tuple, determines applicability. Loose descriptive fields do not override it. | Mileage update, configuration reassignment, delete/owner change; root and access scope protection, not generic revision. |
| Saved configuration/catalog | M:72–107: configuration manufacturer/model/year/engine/variant/market/language; `manufacturer_facts` IDs/lineage/type/applicability/value JSON/verification; active `motorcycle_sources` and `manufacturer_source_versions`, version number sorting. Limit 200 facts. | Activation/deactivation, new matching fact, rule update, applicability/verification/version changes, reordering at limit; selected-row locks alone miss new matching rows. |
| Conflict inputs | M:108–134: OPEN/ACKNOWLEDGED `manufacturer_fact_conflicts` and both facts/sources/versions with exact applicability, ordered ID, limit 24. | New/resolved/reparented conflict, source activation; protect predicates and dependencies, not only returned conflict IDs. |
| Maintenance calculation history | M:144–203: for every selected rule key aggregate all matching records, occurrence counts/distinct/min/max/malformed/duplicate state, chosen numeric or legacy anchor. `maintenance_rule_id/key/event_key`, mileage, timestamp, metadata, verification and occurrence summary flow into maintenance. | Insert/delete/correction of records including ones beyond display limit can alter summary/anchor and derived schedule. Lock complete child population plus insertion/reparenting boundary. |
| Direct service evidence | H:115–120: latest 500 `maintenance_records`, ordered completed_at and ID; ID, numeric mileage, timestamp and verification. Health 80; source deduplication key is mapped provenance, not row ID. | Verification/date/mileage/ID/order change can change evidence or selection even if final rounded score does not change. |
| Derived schedule/completion evidence | H:103–114: skip insufficient/conflicting schedule items. Status maps OVERDUE/DUE/APPROACHING/COMPLETED/other to 20/45/65/90/78 for system maintenance evidence; actual completion adds component evidence 85 with completion timestamp/mileage and mapped verification. H:24–40 defines provenance/category mapping. | Maintenance facts/anchors/conflicts/severe-use input may change evidence without a motorcycle update. Preserve exact mapping; do not introduce OCR or component wear authority. |
| Active history | H:125–139: non-tombstoned `motorcycle_history_events` with no correction row referencing same event/motorcycle, created_at/ID descending, limit 200. DAMAGE/INCIDENT add warnings and uncertainty count. | Correction insert, tombstone, event-type/order mutation; correction predicate needs phantom protection including rows not returned. |
| Coverage | H:140: evidence presence adds one system evidence-coverage item health 60. | Derived, not independent source authority. |
| Ownership/access | H:85–91 and 186–193; G:35–129 uses billing subscriptions/entitlements, all owner's nondeleted bikes and classifications. | Transfer, A→B→A, delete, capacity/subscription changes and natural subscription expiry. Authorization is separate from numerical identity; clock expiry is not prevented by row locks. |
| Request/time | M:59–62 parses severe conditions and validates view-tuple completeness. H:174 captures server Date once for initial calculation. | Scope must be detached once; use same exact T for C0/C*, not a second `new Date()`. Revalidate current access separately at current time. |

M:136–143 also loads a capped display history; Health uses `calculationHistory` for maintenance, not that display list. Documentation paths, private evidence files and component instances are not direct H inputs. Evidence changes matter when they change consumed verification/maintenance/selection, not merely because a document exists.

Application counterexample boundaries: `routes/sync.ts:115,319` uses an owner lock and increments mileage for a ride; a commit after initial load but before H's lock is sufficient to invalidate its calculation. `routes/ownership.ts:50–68` ends the prior epoch and starts a new CURRENT epoch. These are source paths, not executed concurrency receipts. Direct SQL, privileged admin and provider actors are not presumed covered by their conventions.

## 4. Option B admission and equality — preserve, do not redefine

S:69–92 defines the non-activating representation: format, version, motorcycle ID, epoch/start, time bucket, exact decimal mileage; maintenance status/knowledge/mileage, items, optional next item/history/conflicts/discrepancies, break-in and thresholds; safe evidence and safe history. Item fields include rule/event identity, item key/label/action/service group, status/due/remaining/warning/next/break-in/one-time/severe-use fields, full fact/source lineage and applicability, and optional last completion (S:42–68).

Completion material retains ID/rule/event identifiers, completed mileage/time, verification, admitted metadata and occurrence summary. Admitted metadata has distinct absent/null/excluded/value states for interval dueMileage/dueDate and retained `sourceId/sourceVersionId/sourceChunkId/historyAnchor` (S:34–50). Conflict and discrepancy identifiers/types/status/lineage are enumerated at S:81–83. Do not replace these with only output scores or the chosen maintenance item.

I:15–44 checks structured admitted input and timestamp-source shape then returns canonical bytes/digest. E:44–77 encodes finite binary64 numbers, exact scale-3 mileage, sorted object keys and preserved array order. Semantic equivalence means equivalence under the **approved path-specific projection and encoding**, then byte equality; not unordered sets, parsed-millisecond equality, JSON deep-equality on raw DB rows or equal rounded scores.

Important version boundary: active S:72,89 still describes decoded Dates for direct paths; the review candidate schema also supports proven raw-query text origins. Retained timestamp policy distinguishes raw Drizzle query text, PostgreSQL JSON strings, synthetic ISO and legacy decoded Date. The candidate admission file itself still constructs a decoded-date proof at `C/lib/healthLiveAdmission.ts:118–126`. That observation does not establish a working raw-query producer. Select and prove the correct existing approved producer path before any integration; never trim/normalize/truncate source precision to manufacture equality. Do not change the adopted identity policy to fit the old seam.

No C0 is complete just because schema parsing accepts it. Trusted capture must prove selection, dependency-local metadata admission, timestamp origin, order, lineage, detached input and execution context. Unsupported consumed values fail admission; quarantined incidental history remains historically preserved, not promoted or deleted.

## 5. Candidate evidence versus current guarantee

`C/lib/healthRuntime.ts:13–26` pins scope/T, captures, calculates detached input, then enters a fresh current phase. `C/lib/healthLiveAdmission.ts:128–169` privately retains copies and compares full bytes plus configuration/context/conditions guard and scope. `C/lib/healthPhaseActions.ts:70–129` places this before identity arbitration, lookup/insertion and LIVE_ONLY. These are useful surgical boundaries, not deployed proof.

`C/lib/healthProtection.ts:4–50` proposes catalog SHARE locks, root/owner/complete-child row locks, relation preclaims and FK checks. It relies on specific installed constraints and lock behavior. Compatible relation preclaims do not exclude every REINDEX/index lock. `C/lib/healthPhaseExecutor.ts:290–336` sets transaction-local settings and retains acknowledged terminal states. Neither importing candidate files wholesale nor observing a serializer seam repairs active H.

**Invariant:** A Health result may be persisted only if the canonical inputs used to calculate it are proven equivalent to the canonical inputs admitted at the final persistence boundary, and current authorization/ownership/epoch remain valid. Protection must cover the final read through persistence/terminal decision. Equality failure means no result persistence, reuse, automatic retry, success conversion or partial categories.

```text
Health V9 = OPEN
Freshness defect = OPEN
Population campaign = STOPPED
Catalog campaign = NOT STARTED
Final adversarial = NOT STARTED
H5 = NOT STARTED
Cloud SQL = CANDIDATE
RDS = CANDIDATE
Provider selection = NOT FINAL
Provisioning = NOT AUTHORIZED
```
