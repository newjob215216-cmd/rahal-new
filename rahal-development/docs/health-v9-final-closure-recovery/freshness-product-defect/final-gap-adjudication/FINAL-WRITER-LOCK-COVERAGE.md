# Gap B — application writers and global lock dependencies

**WRITER/LOCK COVERAGE = OPEN.** This is a source inventory, not exhaustive runtime coverage.

The detailed field inventory in `../design-gap-closure/WRITER-LOCK-COVERAGE-MATRIX.md` remains reference material; this document adds actual order differences and transitive background paths. Paths below are relative to `artifacts/api-server/src/`. “Inside” means must be covered by a successful Health application guarantee, **not that active Health currently covers it**.

Notation: O owner-state initialization then row lock; P motorcycle root; E ownership; M maintenance; H history; K catalog; U sync-operation uniqueness; S ride session; Q receipt proposal; X snapshot identity uniqueness; C category FK/index; A access/classification rows. Transaction locks release at COMMIT/ROLLBACK; a lost connection/ACK is not proof of a release instant.

## Enumerated writer set and order

All real writers can overlap detached C0 calculation. Under the active path, source changes can commit before its final owner lock and escape detection. “Post-C*” below refers to the proposed protected phase; active C* does not exist.

| Writer and exact source region | Sources/operation; transaction and observed order | Implicit/advisory; post-C* / scope |
|---|---|---|
| Current/categories/explanation/recalculate, `routes/healthIntelligence.ts:173–223,268–301` | Shared load outside transaction; tx O→A→E read→snapshot read→X→C | O unique/FK, snapshot/category FK/unique. No active Health advisory arbitration. Inside; existing output path lacks freshness |
| Maintenance complete, `routes/maintenance.ts:348–384` and remainder; `lib/maintenanceCommand.ts:111` | Tx O→access reconciliation→optional workshop row FOR UPDATE→QR row FOR UPDATE→P FOR UPDATE→load→U claim→M plus audit/sync | M FK/unique, workshop/receipt indices. Inside; optional evidence locks must not be omitted from order |
| Garage resource create/edit/delete, `routes/garage.ts:resource handlers through 1046` | Dynamic M/doc/ride/legacy resources, owner serialization and transaction/revision checks | FK/index and sync output; not all dynamic resources are canonical. Inside for M/mileage/config |
| Garage create/edit/delete/restore, same file `299–398,524 onward` | P mileage/config/deleted state, child initial service, classification; transaction owner-first helpers | Identity/config FK/unique and child writes; inside; parent alone insufficient for existing M updates |
| Garage retention purge, `routes/garage.ts:156–190 onward` | Per-bike tx P FOR UPDATE→cleanup outbox→AI children→C→snapshots→remaining children/root | **No owner lock at entry**; broad FK/trigger/delete order. Inside; cannot exclude timer. Output deletion separately authorized, not regular immutable history update |
| Ride command SAVE etc., `routes/ride.ts:140–466` | Tx U→session read→P FOR UPDATE→S FOR UPDATE for existing session (157–164); SAVE ride insert→P mileage increment at 448; START has separate branch | U unique before later locks, ride FK; no global owner-first order proved. Inside for mileage |
| Sync command, `routes/sync.ts:152 onward` | Tx claim/replay→O insertion/FOR UPDATE (191–194)→dispatch P/M/rides; separate handlers at 114 and 540 | U precedes O on live command; early replay skips remaining writes. U/FK/unique and dispatch order; inside |
| History, `routes/history.ts:334–371` | Tx O→P FOR UPDATE→H event/correction insert | H parent/correction FK/index; inside; complete predicate set required |
| OCR confirmation, `routes/aiReceipt.ts:221–249` | Tx O→Q FOR UPDATE→scanner access→P FOR UPDATE→M | Proposal/credit/maintenance FK/unique. Inside: user confirmation is factual mutation despite Health-read-only AI |
| AI chat/media, `routes/ai.ts:656–840`, `routes/aiMedia.ts`; storage routes | Provider/media/credits/documents, owner/access helper transactions | No direct numerical Health writer. Shared O/A dependencies still matter; subsequent confirmed mutations above are inside |
| Catalog admin, `routes/manufacturerKnowledge.ts:568–781` | Source/version/fact/conflict transactions; conflict row FOR UPDATE during resolution | K FK/unique, no owner contract. Inside because membership/activation changes applicability |
| Workshop credential administration, `routes/workshops.ts:119–153` | Tx workshop FOR UPDATE→credential rotation/update or QR FOR UPDATE→revoke | Workshop/credential FK/unique. Does not rewrite completed verification, but shares locks with factual maintenance completion. Must be included in dependency scope |
| Catalog importer, `lib/vpicCatalogImporter.ts:195–282` | Multiple operations; config retirement transaction updates supported/deletes configurations | Configuration FK/index; inside production-intended import; cannot exempt it because not an HTTP mutation |
| Ownership, `routes/ownership.ts:27–49,367–471` | Each O established with insert/FOR UPDATE; multiple owners sorted; credential/P/E and transfer updates within transaction | O insert FK/unique, transfer credential/epoch uniqueness, sync receipt. Inside; A→B→A requires epoch identity |
| Account delete, `routes/account.ts:511–591` | Tx O→purge flags→dependent rows/P deletions | Broad FKs/triggers/output purge. Inside; no claim all operations use Health's proposed order |
| Garage access, `lib/garageAccess.ts:35–181`, middleware callers | Caller tx O where requested; initialization then classification/promotions A | O unique/FK before FOR UPDATE; all owner's access bikes relevant. Inside; natural expiry additionally needs wall-clock recheck |
| Billing, `routes/billing.ts:256–345` | Transactions O→subscriptions/entitlements/A changes | FK/unique; inside access guarantee; not a numerical score input |
| Ride discard timer, `routes/ride.ts:511–552` | Tx session scan→conditional S update→related sync work | No mileage rollback in this helper; session-only mutations not canonical, but shared locks belong in graph |
| Ride trash timer, `routes/ride.ts:554 onward` | Per-candidate tx ride FOR UPDATE→sync_entities redaction→deletion | Not direct current mileage decrement; FK/index shared dependencies. Not a numerical source writer by itself |
| Credit recovery timer, `lib/creditRecovery.ts:8–25` | Candidate scan; each tx O→refund operation→receipt proposal expiry | Q/credits locks; can interact with OCR O→Q. Noncanonical but lock-relevant |
| Media/private cleanup timers, `lib/aiMediaCleanup.ts`, `lib/privateObjectCleanup.ts` | Media state/outbox plus external deletion; enqueue occurs in caller transaction | No direct H/M/P numerical mutation identified in cleanup itself; outbox dependencies of purge retained. External deletion is not a canonical lock |
| Simulator registration, `scripts/registerSimulatorMotorcycle.ts:120–147` | Creates P with initial mileage; direct utility execution | FK/unique; production use/capability and full order not established. Cannot silently exclude if permitted against accepted DB |
| Compatibility/migration utility, `lib/db/src/phase2.ts:241–256,336–343` | Session advisory migration lock; fixture/bootstrap SQL | Advisory session release differs from transaction locks. Deployment/setup, not normal application contract; must not run concurrently without separate qualification |
| Test/qualification sources | Direct client fixtures/mutations; not application routes | Outside normal production issuer set only if truly isolated. No production capability asserted or disproved |
| Uncontrolled SQL/DBA/provider | Arbitrary DML/DDL/index/constraint operations | Outside application guarantee. Ordinary DML may be blocked by native locks; privileged bypass not covered. Explicit limitation acceptable, unlike excluding a live application writer |

## One global dependency graph

Solid arrows below are observed acquisition/dependency families, not a claim every branch holds all nodes. Dashed arrows are the proposed Health additions.

```text
Owner-based commands: O-insert[unique, user FK] → O-row → A/P → M/H/E → sync/audit
Maintenance complete: O → A → workshop → QR → P → U → M → sync/audit
Workshop admin:      workshop → QR/update
Transfer:            O(min owner) → O(max owner) → credential → P/E → sync/audit
Ride (existing):     U[unique] → P → S → ride[FK] → P-mileage
Sync (live command): U → O → dispatch P/M/ride
OCR:                 O → Q → A → P → M/credits
Credit recovery:     O → credits → Q
Garage purge:        P → outbox/AI → categories → snapshots → children/root
Catalog:             K parent/version/fact/conflict → FK/unique work
Active Health:       O → A → E-read → X → C
Proposed Health:      relation preclaims --→ K SHARE --→ O/user --→ P/all children/access
                     --→ C* --→ equality/access --→ X --→ C --→ COMMIT
Maintenance:         index/relation locks ↔ each indexed query/DML/commit dependency
```

This graph exposes unresolved dependencies; it is **not a topological proof**:

1. Target-first Health (review candidate) P→O can oppose normal O→P. Writer holds O and awaits P while Health holds P and awaits O. NOWAIT on every applicable request can fail Health instead of waiting, but O initialization unique/FK work happens before its explicit row NOWAIT and is not covered by that slogan.
2. Parent-held Health then children opposes child-held writers that later require parent FK/updates. Preclaiming relation modes does not acquire all child/index/FK locks.
3. OCR and refund paths involve Q and credit operations in different contexts; complete nested helper acquisition order must be expanded before asserting no cycle. This is a potential dependency, not a proven runtime deadlock.
4. X arbitration can wait on another transaction; categories request snapshot FK/index access afterward. Equality must precede all arbitration, and no connection/lock may be released meanwhile.
5. Catalog SHARE prevents ordinary membership DML only after acquisition. Catalog writers already holding K locks and requesting other relations can oppose partial Health acquisition.
6. Migration advisory lock is not the Health owner lock. No shared advisory hierarchy with setup/qualification is established. No advisory lock in the inspected active Health route fixes the graph.
7. REINDEX/index acquisition is not prevented universally by relation preclaims. No arbitrary timeout establishes correctness or bounds cleanup.

8. Maintenance completion claims U after O/P, whereas live sync claims U before O. Overlapping owner/operation-key claims can create O→U versus U→O dependencies even when a later request-hash check rejects the incompatible operation: the unique wait comes first. This is a source-level potential cycle, not an executed schedule. Namespace/collision exclusion would need proof before deleting the edge.

The existing-session ride branch is explicitly **P before S**, matching the source's transfer-order comment. It is not evidence of a ride S→P inversion. Any cycle argument must use a real branch or implicit dependency rather than that incorrect shorthand.

Release and ambiguity: active transactions use ordinary Drizzle completion, with no Health-owned deadline. All table/row locks normally last to transaction end; session advisory utilities have explicit unlock calls. Lost ACKs require uncertainty, not an assumed instantaneous release.

## Boundary decision

Protected complete sources would prevent ordinary covered DML after C*; this is conditional on actual acquisition, FK/constraint validity and retention through COMMIT. The graph still has unresolved implicit acquisition/caller-order branches. Thus the full inside set cannot be certified; excluding ride, purge, importer or OCR to claim closure would be unacceptable.

Background scope is now narrower and explicit: purge is relevant; discard/trash/media/credit jobs are primarily noncanonical but may share locks. This removes the generic “unknown background jobs” assertion without inventing runtime exhaustiveness. Exact accepted utility/deployment capabilities and the remaining nested lock dependencies remain open. No broader architecture is shown necessary.
