# D4 — no-U protection

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

Decision: **MORE DESIGN REQUIRED**. No complete permissible protection mechanism is proved. Source is characterizable; this is not missing-source BLOCKED.

## Candidate assessment

* **D4-A existing O only:** lock an existing O without INSERT; reject missing O without creating it. This is a definite proposed missing-state behavior, not implemented. It distinguishes O absence from U absence. Participating O-first writers are excluded until transaction termination. Existing P/E/M/H/BIL row protection helps existing rows, but cannot alone fence catalog predicate insertion or all nonparticipating writers. Current raw ride is not O-first.
* **D4-B relation/index exclusion:** old H4's relation-wide O/output/catalog gates are global table locks, not a permissible loophole around the latest prohibition. A per-owner index gap cannot be assumed to be an available row lock. Initializing O invokes actual U FK checking and can wait; omitting an explicit U lock does not establish a nonwaiting or no-coordination proof. Not selected.
* **D4-C capture and C* equality:** rejects committed relevant changes visible before final collection, provided canonical inputs and separate access/epoch guards are complete. A matching C* followed by a writer commit before persistence is still a race. Equality is detection, not exclusion. No serializable/retry system is silently introduced.
* **D4-D configuration/source-parent alternative:** locking the saved configuration plus existing source/version/fact parents can fence dependent inserts only when the new row actually references a locked parent. It does not cover a wholly new matching source: the loader matches denormalized applicability, not a mandatory configuration/profile link. The concrete counterexample below defeats this narrower alternative as a complete protocol. No new universal participation rule is assumed.

## Dependency graph

Paths below are under `artifacts/api-server/src/`. O and I have U FK, not I→O. P owner and BIL user depend on U, not automatically on O. SQL declared FKs are source evidence, not deployed-constraint qualification (`lib/db/src/schema/rahal.ts:46–62,262–307`; P/BIL declarations).

“After” below means after proposed **existing-O plus scoped existing-source-row** protection. Detect = canonical/access guard detects a relevant committed change before C*; not incidental revision alone.

| Writer/source | Actual resources / FK-index | Missing O and U acquisition | After protection / detection / exclusion needed |
|---|---|---|---|
| O creation, garageAccess.ts:178–182; account.ts:96–117 | INSERT O PK then O update lock | O may be missing; actual insertion checks U FK. Bootstrap explicitly writes U first | Missing O rejected by Health candidate. Existing O update blocked; initialization safety must not be inferred from plain U lookup |
| O update, sync.ts:540–575 | O lock then clearEpoch update | Helper may initialize O; no explicit U lock in normal update | Blocked by O; epoch/access change requires guard, not just score comparison |
| Motorcycle creation, garage.ts:299–423; account.ts:233–406 | I→O for create; import O; capacity/BIL, P owner FK, E | O can initialize; U implicit on new dependent rows | Participating creation blocked by O. Current I-before-O can still form writer cycles outside Health |
| All-owner P writes, garageAccess.ts:60–110 | Ordered selection, classification UPDATE P | Helper itself does not acquire O or U | Safe only when caller holds O; existing-row locks do not protect absent incoming owner rows by themselves |
| Billing, billing.ts:200–258,296–300,344–346 | O→BIL unique keys/U FK→P reconciliation | O helper initializes; U implicit FK, not explicit tuple lock | Participating writes blocked. Full caller coverage and expiration-at-time guard remain required |
| Access helper, garageAccess.ts:135–175 | Included-entitlement INSERT then P reconciliation | Helper itself no O; actual new entitlement U FK | Do not invoke bootstrap helper inside Health. Use only justified reconciliation of protected rows; no implicit new BIL dependency |
| Transfer, ownership.ts:29–63,415–543 | Sorted O set→Q→P/E→I/U FK→privacy/Y | Initializes owner states; reads U, not generic U-exclusive manager | Target-owner O blocks transfer into/out of protected owner. Revalidate epoch; A→B→A same owner ID is insufficient |
| Delete, account.ts:511–592 | O→retained-E denial→children/I/O/BIL/P→U DELETE | O may initialize; U explicitly deleted late | Existing-O protection blocks participating deletion. No Health U acquisition needed for this edge |
| Maintenance/history/components | O→target P/E→I and M/H/component effects; target and user FKs | O helper initializes, U implicit on actual dependent insertion | O/scoped rows block participating effects; all correction/hidden input rows must be covered |
| Raw ride, ride.ts:140–168,438–476 | I→P/S/R, mileage; no O in current source | I FK checks U; O can remain absent | Existing P lock can exclude target update, but O-only proof false. D1 would change participation |
| Catalog new matching fact, manufacturerKnowledge.ts:133–143,275–777 | Iknowledge→K configuration/source/version/fact/conflict indexes/FKs; no O | U implicit on I; no required O | Can add absent matching row despite existing-O/existing-fact locks. Detect only if committed before C*. Must exclude relevant predicate mutation until persistence |
| Catalog admin/importer, admin.ts:596–630; vpicCatalogImporter.ts:136–284 | K status/normalized keys/source activation and retirement | No owner protocol implied | Existing rows may be locked, new matches/predicate membership unresolved. Global K gate now prohibited |
| Health capture, healthIntelligence.ts:173–223 | Current detached load/calculate, then owner helper in persistence | Current helper can initialize O and invoke U FK | Current source is not proposed protected C0 capture; no implementation claimed |
| Health output, healthIntelligence.ts:186–208 | O/access/E→X unique key/P FK→C/X FK | Actual O initialization must be removed or separately justified, not hidden | C* mismatch must reject before lookup/insertion. Parent ownership and output unique competitors need a nonwaiting proof without old global output gate |

## What can and cannot be carried forward

Option B identity, immutable history, detached pure calculation, exact C0/C* comparison, current ownership/access/epoch and time guards remain unchanged requirements. The proposed missing-O action is reject without setup, retry or fabricated state.

Old H4 U fencing and relation-wide gates are not usable here. A scoped O lock provides meaningful protection against proven participants, not a universal FK insertion fence. A new matching catalog fact after C* is a concrete unprotected predicate schedule. Output uniqueness and maintenance/purge interactions also need a bounded no-global-gate treatment; a timeout is not proof.

The smallest next proof boundary is predicate membership and output arbitration under existing scoped resources, plus exhaustive O-participation for access/population effects. No schema, calculation, global table gate or gateway is proposed to fill that gap.

## Concrete configuration-parent counterexample

`routes/maintenance.ts:71–133` reads the saved configuration, then selects facts by source dimensions and fact JSON applicability. It does **not** require a knowledge-profile/source link. `lib/db/src/schema/rahal.ts:348–379` gives a source an optional motorcycle FK but no configuration FK; `458–492` gives facts source/version/chunk parents and conflicts fact parents. Configuration→knowledge-profile relationships elsewhere do not transitively protect this query's source population.

`routes/manufacturerKnowledge.ts:465–487` permits operator source creation without motorcycleId; its receipt does not acquire O. Choose a new checksum to avoid an existing unique key, then create its own version and applicable fact using the source's operator paths. New source/version parents are not any of Health's already locked rows. Linking that source to a profile is not required by the Health loader.

Schedule: Health locks existing O/P/E/source rows and the saved configuration, finishes a matching C*, then pauses before output while the new matching source, version and fact are committed through their separate writer transactions. New evidence can change the admitted frame. Existing-parent locks and Option B equality do not prevent it; a foreign key to a newly created parent does not touch Health's old parent set.

This is a **source-level defect in the proposed finite-existing-row protection**, not a claim of runtime reproduction or impossibility of every future narrow catalog protocol. A future design would need an explicit, complete catalog-predicate participation contract rather than assuming a nonexistent FK. Introducing such participation has not been authorized as implementation.
