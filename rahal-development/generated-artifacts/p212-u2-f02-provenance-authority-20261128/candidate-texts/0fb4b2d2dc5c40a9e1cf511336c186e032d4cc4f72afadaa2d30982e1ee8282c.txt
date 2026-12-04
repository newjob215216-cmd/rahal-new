# Master Health V9 closure architecture

## 1. Authority, classifications and limits

**DECIDED:** The controlling planning brief is `attached_assets/Pasted-You-are-working-on-RAHAL-Health-V9-TASK-TYPE-PLANNING-O_1791289543717.txt`, especially lines 23–72, 104–159 and 323–357. This document does not authorize implementation, execution, fixture creation, qualification, database work, a commit, deployment or applying changes to Main.

Every claim in this package carries, or inherits its explicitly labelled section/row classification:

| Label | Meaning |
|---|---|
| DECIDED | Current owner instruction or retained approved contract; not necessarily implemented. |
| IMPLEMENTED | Located current production-source behavior; not runtime qualification. |
| EVIDENCED | A scoped documentary observation or recorded receipt; provenance and limitations accompany it. |
| INFERRED | Proposed architecture, sequencing, recommendation or threat analysis; not adopted policy. |
| UNRESOLVED | Missing owner choice, engineering proof or recovered authority. |
| BLOCKED | A dependent action cannot proceed without the named missing prerequisite. |

**DECIDED:** “Other apps know the rider. RAHAL knows the motorcycle.” “Simple on the surface. Deep underneath.” “AI explains. Core decides.” “Evidence proves. History remembers. Catalog defines. Algorithms calculate.” “Truth is not premium.” Health is deterministic and AI-read-only. Neither presentation, cache, AI nor local inference can create Health authority. A subscription can govern applicable access, but must not change factual scores, verification or deterministic truth. This is the product contract, not a fresh certification of every billing/AI path.

**DECIDED:** Health OPEN; engineering IN_PROGRESS; G11/G49 CLOSED within their retained scopes; G22/G23 OPEN; AP01 BLOCKED; population NOT STARTED. No G11/G49 rerun or scope expansion is scheduled.

## 2. Evidence hierarchy and present implementation

| Classification | Evidence / interpretation |
|---|---|
| DECIDED | Latest brief lines 53–72 supersedes earlier unresolved exact-time/linearization recommendations where explicitly settled. Option B is approved; generic revision alone is not Health identity; immutable history and exact server T remain mandatory. |
| EVIDENCED | `../health-v9-policy-adjudication/ADJUDICATION.md`, §§1–3 records older undecided alternatives. It is historical decision analysis, not permission to reopen decisions the latest brief now settles. Path-specific timestamp fidelity remains governed by its retained policy, not a blanket raw-text conversion. |
| IMPLEMENTED | Workspace `artifacts/api-server/src/routes/healthIntelligence.ts:149–159,173–204` fingerprints revision-containing material, calculates before persistence, then checks access/epoch. It is **not** the complete proposed protected C0/C* path. |
| EVIDENCED | `../health-v9-final-temporal-implementation/IMPLEMENTATION.md:15–71` describes a separate documentary candidate with exact-time STORED/LIVE_ONLY handling and decoded-Date corrections. Its `manifest.json:175–202` says Main not applied and native/population qualification not performed. Its historical focused test receipts do not qualify current production. |
| EVIDENCED / BLOCKED | `../health-v9-phase4c-source-closure/PHASE4C-SOURCE-DEPENDENCY-CLOSURE.md`, §§2–10 and `PHASE4C-REMAINING-RUNTIME-EVIDENCE.md:5–15`: complete narrow protection proof is not established; R1–R7 are unresolved runtime/installed-state boundaries. |
| IMPLEMENTED | `artifacts/rahal/context/HealthContext.tsx:66–179,199–225` caches server responses and fetches history online. There is no located production-client local Health calculator, score uploader or Health outbox in the audited path. |
| EVIDENCED | `../health-v9-offline-audit/` documents account-scoped cache, incomplete resource guards and all 16 policy questions. Source findings are not native/device qualification. |

**UNRESOLVED:** Deployment identity, installed schema, actual issuer roster, native provider semantics, device persistence/privacy, original Health-specific offline planning and release evidence for inherited blocked G-gates are not established by this synthesis.

## 3. Distinct identities and information classes

**DECIDED / INFERRED implementation specification:** Keep these dimensions separate:

1. **Canonical input material C:** admitted Health-relevant membership, selection/order, mileage, maintenance evaluation dependencies, evidence/provenance and history inputs, required saved context, approved producer/decoder lineage and approved calculation/time-bucket semantics. A descriptive manifest, generic revision, display text or checksum alone is not the complete material.
2. **Canonical identity:** approved Option B envelope and full canonical equivalence. Preserve its encoding/version/bucket contract. A fingerprint lookup accelerates identity arbitration; it does not prove full equivalence or complete output by itself.
3. **Authorization identity:** trusted authenticated principal and current server access predicate. Authentication alone is not ownership, garage access or evidence verification.
4. **Ownership epoch:** actual current epoch/ownership-start identity. The same principal after A→B→A is a new authority context, not the old cache epoch.
5. **Saved configuration/context guard:** exact admitted configuration and applicability. Preserve approved identity membership versus separate guard distinction; do not silently insert a new dimension into Option B.
6. **Exact T:** one server-authoritative evaluation instant for this operation, passed unchanged to maintenance and frozen numerical calculation. T is also a reuse/delivery condition; the approved bucket does not permit relabelling another instant.
7. **Operation/receipt identity:** request/transaction correlation, acknowledged terminal state and command idempotency. These are not the canonical Health fingerprint.
8. **Local generation/request sequence:** cancellation and ordering only. Neither grants authorization nor replaces epoch, T, canonical comparison or commit evidence.

**DECIDED:** Authority, evidence, cache, presentation, local information and persisted history are different classes. A maintenance statement can be owner-recorded evidence without being verified condition. A cached STORED response describes a previously stored evaluation, not current ownership. LIVE_ONLY is a current independent server evaluation with no historical insertion. An unacknowledged terminal outcome yields no successful result.

## 4. Target layer model — proposed, not installed

**INFERRED:** This diagram specifies responsibilities, not additional numerical algorithms or approved new modules:

```text
Authenticated ingress / HTTP operation identity
                 |
Server authority: ownership epoch + current access + saved context
                 |
Pinned exact T + approved source/decoder/session boundary
                 |
Consistent canonical admission C0 ----> private immutable admitted frame
                 |                         |
                 |                  Maintenance evaluation at T
                 |                         |
                 |                  Frozen Health 9.0.0 at T
                 |                         |
Qualified protection + fresh C* reconstruction + full comparison
                 |
Complete eligible output / semantic identity arbitration / final access
                 |
Known acknowledged terminal operation
                 |
       +---------+----------------------+
       |                                |
 STORED disposition               LIVE_ONLY disposition
 persisted complete history       independent result at T, no history write
       |                                |
       +---- explicit validated response contract ----+
                                                       |
                                             Client request/epoch guards
                                                       |
                                  policy-governed cache and presentation
                                                       |
                              offline availability / reconnect / invalidation

History: separate protected authorized read -> acknowledged read transaction
         -> original STORED values; no present-context retrofit
AI: read-only explanation of allowed projections; outside all authority layers
```

**BLOCKED:** The qualified protection box is not a solved design. In particular owner-state establishment, hidden reconciliation writes and implicit FK/index/unique acquisitions need the Phase 4C proof and legitimate R1–R7 evidence. “NOWAIT everywhere,” a short timeout or a narrow explicit lock list is not a complete solution.

## 5. End-to-end operation A–V

The classification column distinguishes decided requirements from proposed mechanics; none is called current production merely because a candidate contains it.

| Item | Classification | Required boundary / proposed mechanics |
|---|---|---|
| A. Canonical inputs | DECIDED; mechanics INFERRED | Use the approved admitted projection, preserving membership, branch, order and source lineage. Unknown consumed dependencies deny the canonical claim rather than being erased, verified or substituted. |
| B. Canonical identity | DECIDED | Option B; no generic-revision-only identity. Full equivalence is required even if hashes match; no new exact-T fingerprint dimension selected here. |
| C. Authorization identity | DECIDED | Trusted server principal plus current access; no client-owned authorization predicate. Access helpers can reconcile/write, so “reader” is not automatically read-only. |
| D. Ownership epoch | DECIDED | Bind capture, C*, reuse/persistence and authorized history to the actual current epoch. Same account/bike ID cannot bridge epochs. |
| E. Exact T | DECIDED | Server owns one exact operation T, not device `cachedAt`, bucket start or a prior response time. |
| F. C0 capture | INFERRED implementation of DECIDED freshness | Establish a consistent admitted view and immutable private input bytes/frame plus scope guards. Do not mix statement snapshots or mutable detached objects. Capture itself and access establishment must satisfy writer safety. |
| G. Protected C* | DECIDED freshness; mechanism UNRESOLVED | Reconstruct from current authoritative sources under a proven protection set, the same T and admitted source boundary. Compare complete canonical material plus separate guards before reuse **and** insertion. Mismatch ends the attempt without retry or stale snapshot fallback. |
| H. Maintenance evaluation | DECIDED | Use the same T and authoritative applicability, occurrence membership and original evidence selection; bounded display history alone does not bound all numerical dependencies. |
| I. Deterministic calculation | DECIDED | Invoke byte-protected 9.0.0 unchanged. No AI, tier-specific truth, new wear algorithm, formula, weight or threshold. |
| J. Finalization | INFERRED | Validate complete expected categories/version/identity/time; revalidate applicable access/expiry, guard and output completeness. No invalid winner becomes LIVE_ONLY. |
| K. Persistence | DECIDED; transaction design INFERRED | Insert eligible new snapshot and complete categories atomically, or validate an eligible same-identity winner. Do not update/delete an old snapshot to resolve exact-time collision. Authorized exceptional purge remains separate. |
| L. COMMIT acknowledgement | DECIDED | Application claims persisted authority only at acknowledged server-side COMMIT. Native physical outcome and application knowledge remain distinguishable; a missing ACK is UNKNOWN, not rollback. |
| M. STORED response | DECIDED; DTO mechanics INFERRED | Successful current response evaluated at requested T, eligible fully equivalent stored output, acknowledged operation and permitted release. Marker/time/version are explicit; database IDs/fingerprints need not be public. |
| N. LIVE_ONLY response | DECIDED; arbitration design INFERRED | Independently calculated complete server result at this T when the approved stored-identity arrangement cannot supply that T. No new history row. Not a fallback for stale C*, denial, incomplete output, timeout or UNKNOWN. |
| O. History | DECIDED; protected read design INFERRED | Authority linearizes at acknowledged successful read transaction. Return original persisted STORED results under applicable access; no LIVE_ONLY insertion, recalculation or inference from today's context. |
| P. Cache | IMPLEMENTED, target INFERRED | Current account JSON cache exists. Future envelope/validation/order/resource lineage must follow the selected owner contract; a cached result is not a new acknowledgment. |
| Q. Offline presentation | UNRESOLVED | Sixteen owner choices govern allowed informational availability and privacy. Do not approve or forbid local calculation here. |
| R. Reconnect | UNRESOLVED policy; INFERRED boundary | Separate permission reestablishment, accepted input replay and result refresh. No incidental retry loop or silent local-score promotion; no new conflict-resolution policy selected. |
| S. Invalidation | INFERRED | Distinguish account, resource/epoch, inputs/context/version, request order and availability. Pending local changes invalidate a “current” presentation claim without becoming canonical inputs. Byte eviction/retention remains owner policy. |
| T. Transfer | DECIDED epoch; UNRESOLVED retention | Old epoch cannot authorize new current operations; observed transfer must invalidate corresponding local authority association. Offline private-retention rules require owner review. |
| U. Deletion | DECIDED server access; UNRESOLVED local retention | Server deleted/inaccessible bike cannot be resurrected by bytes, pending commands or restore with old guards. Historical retention and local eviction are separate policy decisions. |
| V. Unknown terminal outcome | DECIDED | Withhold success and output; record bounded uncertainty and connection disposition. No automatic retry, fabricated rollback, snapshot fallback or guessed acknowledged write. |

## 6. Exact-time identity arbitration

**DECIDED:** Different T requires independent calculation; equal bucket or equal numerical scores is insufficient. Same-T reuse needs full canonical equivalence, complete eligible output and current authorization. Retain original stored timestamp.

**INFERRED:** Review the existing documentary candidate's distinct-instant LIVE_ONLY branch as a possible implementation of the approved disposition contract. It must independently use this operation's frozen result and acknowledged operation; it cannot copy/relabel a winner. UUID/output-ID consumption, ordering, unique arbitration and category integrity require dedicated evidence. Independent requests may share immutable support material only if an accepted design proves isolation; they may not share a different-T whole-operation promise.

**UNRESOLVED:** Actual unique/index behavior, winner eligibility and transport terminal semantics remain native questions R5/R6. This plan does not select new storage keys, indexes, full-T identity encoding or a migration.

## 7. Freshness, writers and hidden readers

**EVIDENCED:** Phase 4C distinguishes sync receipt-before-root from ordinary maintenance root-before-receipt; dedicated history correction from rejected generic history sync; multi-bike access reconciliation from target-only reads; active/deleted purge disjointness from shared-resource effects. See its source dependency closure §§4–9. These distinctions must survive the future scenario inventory.

**INFERRED:** Include root mileage/ride completion, maintenance legacy CRUD/completion, owner-confirmed OCR records, history correction, configuration/applicability/source/version changes, ownership, entitlement/reconciliation, imports/sync/tombstones, cleanup/purge and independent issuers. Protect selection/phantom dependencies and transitive FK/index resources, not only rows displayed to the client. AI extraction itself is not a numerical writer, but user-confirmed owner-recorded maintenance and access helpers remain real indirect paths.

**DECIDED:** Health must yield safely rather than make an ordinary writer a deadlock victim. G23 measures both sides; a Health timeout receipt alone does not prove writer safety. G22 path coverage is separate. No hypothetical future G23 success justifies an incomplete protection design today.

## 8. Cache and offline boundaries

**IMPLEMENTED:** `@rahal/health-phase9/v2/<accountId>` contains per-bike `{snapshot,cachedAt,stale}` cells. Namespace v2 is not calculation version 2. Hydration marks admitted cells stale but does not fully validate version, epoch or configuration. Refresh 401/403/423 can retain old data; older same-account responses can overwrite newer cells. Account cleanup generations and serialized removal do not prove current access. Detailed evidence is in the prior Offline Health audit, §§3–9.

**INFERRED:** Separate eventual client availability state from canonical result kind and age. At minimum an approved implementation must not conflate cached/historical bytes, server LIVE_ONLY, server STORED, hypothetical local informational output, pending local inputs, unknown authorization and explicit denial. Markerless legacy cache may remain only in an owner-approved informational/unknown class, never inferred canonical. No TTL, lease, retention law or offline authority model is selected.

**BLOCKED:** Local calculator/uploader/outbox design is not implementation-ready. Policy package recommendations are suggestions for H2, not activation decisions. Offline usefulness is not required to wait for population just to be planned; any claimed canonical admission depends on core closure prerequisites. “Truth is not premium” does not grant access that the server denies.

## 9. Failure, evidence and historical interpretation

**DECIDED:** Keep known COMMITTED, acknowledged ROLLED_BACK, UNKNOWN and NOT_STARTED distinct. A committed-but-withheld response must not be called rolled back. Domain/authorization denial, controlled conflict, canonical ineligibility, infrastructure failure, product defect and oracle/test defect must not be merged.

**INFERRED:** Each qualified operation needs source/schema/policy/toolchain identity, requested T, principal/epoch/scope guards, canonical comparison evidence without publishing private inputs, phase/SQLSTATE, output eligibility, category counts, acknowledged terminal state, disposal and runner footer/exit. Evidence is scope-bound. Preserve historical receipts, but mark changed dependencies superseded rather than silently reusing them.

**DECIDED:** Read old snapshots as original results. Missing original configuration is not a saved UNKNOWN dimension. Never retrofit present profile/catalog/context, recalculate history after replacement, or invent a legacy canonical bridge. Catalog source/profile version changes affect future admitted operations according to approved context, not historical interpretation.

## 10. Closure and next boundary

**INFERRED:** Use the companion H0–H20 DAG for proposed work packages. G25–G37 suites, independent oracle planning and catalog-method preparation can proceed in parallel **only within their own authorized scopes**; the graph does not force every check behind population. H2 owner review comes next; later engineering proof and implementation/execution authorizations remain distinct.

**BLOCKED:** Native protection, AP01 eligibility, complete G22/G23/G24 coverage, affected ordinary gates, independent oracle reconciliation, population, catalog evidence, offline policy/implementation and final adversarial adjudication are not supplied by these documents.

**EVIDENCED:** This turn creates only the six Markdown documents. Tracked-source before/after hashes and documentary consistency checks establish preservation, not application correctness. No source/test/schema/migration/configuration/candidate change or runtime campaign is performed.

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

**DECIDED — FINAL STATUS**

HEALTH = OPEN  
OFFLINE HEALTH = POLICY INCOMPLETE  
IMPLEMENTATION = NOT AUTHORIZED  
EXECUTION = NOT AUTHORIZED

**DECIDED — NEXT AUTHORIZED TASK:** H2 — OFFLINE HEALTH OWNER DECISION PACKAGE REVIEW
