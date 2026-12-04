# Application writer order matrix

Sources relative to `artifacts/api-server/src/`. Constraints/modes are in the graph document. All transaction-scoped locks normally release at COMMIT/ROLLBACK; uncertain connection termination is not an observed release. All inside actors can overlap detached C0. No runtime exhaustive-issuer claim.

| Actor/source | First explicit / first implicit / later acquisitions | Health overlap and cycle |
|---|---|---|
| Health `routes/healthIntelligence.ts:173–207` | Explicit owner FOR UPDATE; earlier owner INSERT ROW EXCLUSIVE/PK/FK; later access writes, snapshot unique/FK, categories | Inside. Old active route has no C*. Candidate root/user-first prefix adds inversion |
| Ride `routes/ride.ts:140–466` | First implicit operation INSERT unique/user FK; explicit P FOR UPDATE then session FOR UPDATE for existing session; ride INSERT and mileage update | Inside for P mileage. I→P, not session→P on inspected existing branch |
| Maintenance `routes/maintenance.ts:348–384` onward | Owner INSERT first implicit; owner explicit; access→optional workshop/QR FOR UPDATE→P→operation unique→M | Inside. O→I opposes sync I→O for overlapping key, regardless of later hash rejection |
| Garage/state `routes/garage.ts:46–47,299 onward`; `lib/garageAccess.ts:35–182` | Owner initialization then owner tuple; classification updates ordered bikes; resource/identity/FK/sync work | Inside. All owner's access bikes matter; updated rows can precede target-specific work |
| Transfer `routes/ownership.ts:27–49,367–471` | Sorted owner insertion/unique/FK then explicit owner locks; credential→P/epoch→sync/cleanup | Inside. Sorted owners helps only participating paths, not P-first cleanup |
| Delete/restore/account `routes/garage.ts`; `routes/account.ts:511–591` | Owner initialization/lock then root/child/access work; account purge many FKs/triggers | Inside; source-only partial helper graph cannot certify all cascade edges |
| Garage retention `routes/garage.ts:156 onward` | P FOR UPDATE first explicit/ROW SHARE; cleanup outbox/AI then output category/snapshot DELETE and children | Inside. P→outputs opposes output gates→P; later Health P NOWAIT must reject rather than wait |
| Sync `routes/sync.ts:152–194,543–545` | Operation claim first implicit in live command, then owner initialization/FOR UPDATE, dispatch | Inside. Distinct handlers must not be conflated with owner-first helper route |
| Evidence/document/OCR `routes/aiReceipt.ts:221–249`, storage/garage document handlers | OCR owner→proposal FOR UPDATE→access→P→M→credits; document writes FK/unique and possibly owner helper | Confirmed M mutation inside; document alone not physical Health input. Shared locks still relevant |
| History `routes/history.ts:334–371` | Owner INSERT/FOR UPDATE→P FOR UPDATE→event INSERT self/root/user FK and unique | Inside. Complete anti-join predicate and insert/reparent fence required |
| Configuration/applicability `routes/manufacturerKnowledge.ts:568–781`; `lib/vpicCatalogImporter.ts:195–282` | DML ROW EXCLUSIVE first implicit; conflict-resolution row lock or import transaction; catalog FK chain, possibly source→P | Inside. Catalog→P is an actual declared dependency, not an independent catalog universe |
| Billing `routes/billing.ts:256–345` | Owner initialization/lock→billing unique/user FK→access mutations | Inside for access; clock expiry separately rechecked |
| Workshop `routes/workshops.ts:119–153` | Workshop FOR UPDATE then credential updates/locks | Transitive completion participant; does not itself revise persisted maintenance provenance |
| Credit recovery `lib/creditRecovery.ts:8–25` | Owner→credit refund→proposal expiry | Transitive OCR dependency; not numerical source DML by itself |
| Ride discard/trash `routes/ride.ts:511 onward` | Conditional session UPDATE or ride FOR UPDATE→sync redaction/delete | No current-mileage decrement identified in these helpers; shared locks remain |
| Media/private cleanup | `lib/aiMediaCleanup.ts`, `lib/privateObjectCleanup.ts`: media/outbox claims and deletes | Transitive purge dependencies, not independent physical evidence |
| Simulator/repair/import utilities | `scripts/registerSimulatorMotorcycle.ts` and executable utilities: direct root/config creation | Inside if enabled on accepted target. Capability and all implicit order not yet attested; cannot silently exclude |
| Compatibility/test/migration | `lib/db/src/phase2.ts:241–256` migration session advisory lock and fixtures | Out of normal contract only if actually isolated/drained; advisory lock not common Health coordination |

## Smallest additional mechanisms identified

1. Owner preparation gate (user KEY SHARE NOWAIT + owner-state SHARE ROW EXCLUSIVE NOWAIT) removes the demonstrated initialization cycle.
2. Two output relation SHARE ROW EXCLUSIVE NOWAIT gates remove uncommitted-output-unique→parent-FK inversion.
3. Keep scoped complete source row/FK and catalog predicate protection. Acquire all explicit competing row locks NOWAIT; retain through persistence.

These are Health-local native protections, not a universal gateway or global rewrite. They nevertheless serialize relation-wide initialization/output traffic. Their costs and combined order are not negligible.

The remaining combined graph includes Health's access-reconciliation writes, catalog parent dependencies, triggers/cascades and capable utility issuers. Until every implicit later acquisition is covered, naming three mechanisms is not a proof. An advisory lock only Health takes cannot substitute for native exclusion of other writers.

No claim is made that either Health or a writer is always/never the victim. For every unresolved reciprocal edge either may be selected. NOWAIT removes only the particular requested wait edge; timeout merely bounds some waits and is not architectural safety.
