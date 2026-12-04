# H4 — one canonical Health order

## Proposed only; source-derived scope

Today `routes/healthIntelligence.ts:173–207` loads/calculates before final owner transaction, without C*. The review candidate `docs/health-v9-final-temporal-implementation/b/.../healthProtection.ts:4–50` takes P before O initialization. Neither is the following protocol.

Use one fixed transaction order for protected **capture, current admission and history access**. Detached calculation holds no connection or lock. User/mock/credit provisioning, if required, completes as a separate setup operation **before** protected capture; the protected phase requires an existing authenticated user. No provider/AI/credit/outbox call runs in the protected action.

## Order and exact scopes

| Position | Acquisition/action | Reason and boundary |
|---|---|---|
| 0 | Trusted principal/request scope; read-only owned/nondeleted target probe. No foreign child queries or target row lock | Authentication is not a database lock. Probe is provisional; reauthorization later is mandatory |
| 1 | U(owner) FOR KEY SHARE **NOWAIT** | Health's own O INSERT FK has a compatible owned parent key; existing key-delete/update rejects, not waits |
| 2 | `sync_owner_state` SHARE ROW EXCLUSIVE **NOWAIT** (`G_O`) | Excludes concurrent O INSERT/UPDATE/DELETE/unique reservations before Health enters implicit O uniqueness checking; relation-wide, all owners |
| 3 | O INSERT ON CONFLICT DO NOTHING; O(owner) FOR UPDATE **NOWAIT** | Existing insert-first writers already holding ROW EXCLUSIVE cause step 2 rejection. Committed conflicting O does not need a peer's pending DML outcome. Tuple-only read lockers handled by step 3 NOWAIT. No root lock yet |
| 4 | `health_category_results` then `health_snapshots`, each SHARE ROW EXCLUSIVE **NOWAIT** (`G_X`) | Output exclusion before any P/source row lock. This is one global order, not reversed for history/purge-compatible reads |
| 5 | K in fixed order: `motorcycle_configurations`, `motorcycle_sources`, `manufacturer_source_versions`, `manufacturer_facts`, `manufacturer_fact_conflicts`, each SHARE **NOWAIT** (`G_K`) | Covers read predicates, activation, configuration and conflict membership, including absent/new matches. Derived from `maintenance.ts:71–133`. Chunk **payload** is not selected; no extra wear/profile/document table added just by association |
| 6 | ROW EXCLUSIVE **NOWAIT** relation preclaims in fixed order on U, P, E, M, H, billing_subscriptions, billing_entitlements | Pins required source/write relations before tuple work. These modes **do not exclude ordinary DML**; row/FK protection below does. Not a REINDEX fence |
| 7 | Upgrade U(owner) to FOR UPDATE **NOWAIT** (`G_U`) | Fences new owner P and billing rows via immediate FK checks. If another writer already holds parent KEY SHARE, upgrade rejects. No positive timeout used to prove safe upgrade |
| 8 | Every existing P with owner_id=owner, including deleted rows, ordered by id, FOR UPDATE **NOWAIT**. Recheck target still owner/nondeleted/saved config | Full owner access population protected, plus target. Incoming inserts/reparenting to owner fenced by U. Existing updates/reparent-out/soft deletion covered by row locks |
| 9 | E all target epochs ordered id, FOR UPDATE NOWAIT; M **all** target records ordered id, FOR UPDATE NOWAIT; H **all** target history ordered id, FOR UPDATE NOWAIT; billing all user subscriptions then entitlements ordered id, FOR UPDATE NOWAIT (`G_ROWS`) | Existing row edits/deletes excluded. P FOR UPDATE fences new/reparented E/M/H through immediate target FK. U fences billing inserts. Not just visible/limited rows |
| 10 | Authorized access reconciliation confined to already locked P's garage_access_type/updated_at; read actual current guards; collect full admitted canonical frame | `garageAccess.ts:82–95` changes these fields, not identity/FK/unique keys. Do not invoke broader garageAccessState (entitlement INSERT) or capacity/bootstrap helpers here |
| 11 | C* exact bytes and separate owner/epoch/context/conditions/T/version guards equal C0; current authorization and epoch validation | Any mismatch: reject before output identity lookup. Merely locking later cannot redeem stale C0 |
| 12 | Canonical-key **try** advisory transaction arbitration, exact scoped snapshot lookup FOR UPDATE NOWAIT, INSERT/DO NOTHING, exact winner reread, category completeness/persistence | G_X stays held; implicit output uniqueness has no concurrent DML owner in accepted scope. P parent is owned; newly inserted X is owned for category FK. Immutable winner is never retimed/rewritten |
| 13 | Existing final delivery/access expiry check and transactional COMMIT under frozen terminal policy | Retain every lock through authoritative transaction termination. No release/reconnect between C* and persistence. ACK uncertainty remains UNKNOWN |

**Earliest exclusion point:** completion of step 9, followed by the controlled step-10 reconciliation. After that point, no required ordinary application writer can commit a relevant source/guard/output change until Health releases protection. A writer can start and block. An in-flight source modification causing conflict at steps 1–9 rejects Health; a modification that committed before those acquisitions is seen by C* and must either preserve exact canonical material or cause mismatch. This is not a repeatable-read stale view: protected collection requires the accepted current-read transaction policy, not a snapshot fixed before locking.

Phase applicability does not create a second lock order: all three protected actions use the same acquisition prefix (steps 0–10). Capture freezes C0 and ends its transaction without identity lookup or output; detached calculation follows that authoritative release. Current admission repeats the prefix, collects C*, then executes steps 11–13. History repeats the prefix for current access/epoch and reads immutable eligible history; it does not compare an absent C0, calculate a new result or arbitrate a new identity. Its snapshot/category tuple requests, where required, remain NOWAIT and retain the existing historical interpretation.

K gate covers complete catalog predicates; M covers hidden rule counts/anchors (`maintenance.ts:149–185`); H covers correction anti-join outside the displayed window (`healthIntelligence.ts:122–132`). Chunk lineage IDs in facts cannot change while facts are protected. If a future frame reads chunk payload or any new relation, contract/order must be revised before admission; do not silently inherit this proof.

## Why the two candidates coexist in this order

The requested owner prefix is retained, with **NOWAIT** on its final row step. Health does not hold user FOR UPDATE before O uniqueness. O DML peers are excluded at step 2; its own FK uses the compatible owned U key. Upgrade at step 7 happens nonwaiting: a writer holding U KEY SHARE and waiting for O cannot make Health wait for that writer.

Output gates are after O prefix but **before source row protection**. Retention purge can hold P before requesting output DML: either output gate finds existing ROW EXCLUSIVE and rejects, or Health obtains gate and subsequently rejects P NOWAIT. No Health P wait is allowed while G_X is held. Active owner-first Health writers already carrying O INSERT relation locks cause step-2 rejection; nonowner output issuers are caught by step 4. Read-only X tuple lockers are not excluded by SHARE ROW EXCLUSIVE and are handled by lookup NOWAIT.

The protected action does not later take I/proposal/credit/workshop/outbox locks. Other writers may hold them while waiting for P/O/output; there is no reciprocal Health acquisition of those resources.

## Supported semantics, not unsupported optimism

Require qualified immediate validated/enabled U/P/FK protections, including O→U and E/M/H/X→P, billing→U, C→X, and H correction scope. Nondeferrable behavior is essential to insertion fencing. Require actual supported output indexes/identity cutover, ordinary transaction locks and known trigger/default/check behavior on Health's own writes. Unknown trigger/rule/schema behavior is unsupported admission, not successful best-effort protection. Qualification must inspect actual selected schema; no SQL was run here.

Under those assumptions, Health's **explicit** lock requests never wait on an in-contract writer; O/X/C implicit write dependencies are covered by owned FK parents and relation exclusion. P reconciliation does not change FK/unique keys. This supplies a Health-relative cycle cut, but does **not** remove the existing writer-to-writer operation-receipt cycle R1. Accordingly this is a candidate order, not an overall closed acyclic application graph.
