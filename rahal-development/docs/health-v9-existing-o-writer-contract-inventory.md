# Health V9 — Existing-O writer contract inventory

## Result and scope

**Complete enforceable owner-scoped access-population protection: NOT PROVEN.**
**Production changes: NONE.** The pure access decision remains unwired.

This is a source inventory of located writers, their callers, and declared
database/CLI escape paths, not an installed-schema audit, runtime issuer census,
native concurrency qualification, or change to any H0–H20 dependency. All API
citations below are relative to `artifacts/api-server/src/`. No services or
database connections were opened. No Git or infrastructure operation occurred.

An existing-O lock can exclude **cooperating** writers, including their first
E/S/M insertions. That follows from acquiring the same O before domain changes,
not from locking E/S/M rows that already exist. A source call to a helper is not
proof that every deployed or direct database writer follows that convention.

## Exact protected inputs and semantics to retain

- **E:** sum quantities for owner `user_id`, `kind=purchased_garage_slots`,
  `status=ACTIVE`; preserve the absence of a `valid_until` filter
  (`lib/garageAccess.ts:35–44`).
- **S:** all owner's subscriptions, with the existing granting-status set and
  strict `currentPeriodEndsAt > evaluation time` predicate
  (`lib/garageAccess.ts:3,46–53`). Locks cannot stop time passing.
- **M:** all nondeleted owner motorcycles, their stored classifications and
  database ordering `created_at ASC, id ASC` (`lib/garageAccess.ts:65–71`).
  Insertions, removals, owner changes, classification changes, and ordering-key
  changes can alter the decision. Target-only locks or a capacity-limited list
  are insufficient.
- Null assignment and permanent promotion write multiple M rows. Existing
  OWNED classifications are never demoted (`lib/garageAccess.ts:60–100`).
  The new pure component refuses these write-requiring observations; that is
  not a replacement authorization policy.
- Existing O is required by Health. Its acquisition stays parameterized,
  `FOR UPDATE NOWAIT`, with no initialization (`lib/healthPublicationOwner.ts:21–33`).
  Ownership-epoch validation remains separate.

## Direct application writers and owner-state lifecycle

“Cooperating by source” below means the located entry-point path acquires O in
the mutation transaction before relevant effects. It is not database-enforced
universal participation or a native PASS.

| Family | Effects and source evidence | Coordination / disposition |
|---|---|---|
| Billing purchase verification / restore | Purchased-slot first insert, quantity/status upsert; S first insert/status/period update; subscription entitlement upsert (`routes/billing.ts:137–184`) | Caller holds O at `296–299` before `applyVerifiedTransaction`. Cooperating by source. |
| Billing provider webhook | Same writer helper; account resolution can precede the write transaction (`routes/billing.ts:324–326,344–345`) | Write transaction acquires O. Earlier account discovery is not itself a protected authorization decision. |
| Billing state / entitlements reads | `garageAccessState` inserts included entitlement and reconciles; entitlements route also reconciles (`routes/billing.ts:200–204,242–259`) | O acquired by these callers. Included entitlement is not part of purchased-slot sum, but classification effects are relevant. |
| Garage create / identity insertion | New M/live member and classification; identity/ownership helper writes M (`routes/garage.ts:302–317,358`; `lib/motorcycleIdentity.ts:29–59`) | Fresh non-probe callback takes O through `lockSyncOwner` (`garage.ts:82–83,303`). Probe abort at `314` precedes capacity reconciliation/insertion; historical receipt paths are not fresh membership writers. |
| Garage update / soft delete | Allowed root patch, live removal (`routes/garage.ts:492–504,725–740`) | O held; access helper may first reconcile all owner M rows. These are not just target-row writers. |
| Garage restore | Live insertion and new classification (`routes/garage.ts:759–775`) | O before capacity evaluation and restore. Preserves current capacity/restore semantics. |
| Garage permanent deletion | Deletes a previously deleted root and associated history (`routes/garage.ts:796–847`) | O held. Root is already outside live access population; history/purge safety is a separate boundary. |
| Garage list / owned-resource readers and child CRUD | Classification writes through common access helpers (`routes/garage.ts:45–64,267–268,497,733,908,965,1012,1060`) | O through `ownedMotorcycle`, list transaction, or `lockSyncOwner` (`492,725,891,960,1007,1057`). Child/mileage-only effects are not ordering/classification inputs, but reconciliation is. |
| Sync mutate | First M insertion, root update, soft delete, and reconciliation (`routes/sync.ts:222,356,366,430,468–469`) | Fresh callback O insert/select-lock at `153–160`; probe exits at `200`, before these effects. The shared D1 semantics are unchanged. |
| Sync clear | Live removals and O `clearEpoch` update (`routes/sync.ts:558–597`) | Fresh callback takes O at `560–563`; probe exits at `567`. O is updated, not deleted. |
| Sync listing | Indirect reconciliation / O establishment through its guard (`routes/sync.ts:115–117`; global middleware below) | Cooperating guard/helper path, not a read-only operation guarantee. |
| Explicit account import | M birth/classification plus identity/ownership reservation; existing-image update is not an access input (`routes/account.ts:234–236,273–284,331`) | O initialized and locked before imported domain writes. Input ordering/membership enters at insertion, not later generic revision updates. |
| Ownership transfer preview / confirmation | Classification reconciliation, old-owner removal, recipient membership/classification and epoch transition (`routes/ownership.ts:376,396,428,452–468,512–519`) | Both owners acquired in sorted, deduplicated order (`29–36`). Confirmation keeps changes in one transaction. No source change proposed to this order or epoch semantics. |
| Account deletion | O deletion, E/S deletion, M deletion and final user deletion (`routes/account.ts:583–591`) | O taken first (`516`); retained-ownership guard (`519–523`) rejects accounts with retained ownership. This is not evidence for arbitrary direct user deletion. |
| Account bootstrap | U upsert and O insert-on-conflict-do-nothing (`routes/account.ts:95–117`) | O creation, not E/S/M mutation. Existing row is not rewritten by this O statement. New O is not authority for Health until committed; missing O remains a Health failure. No new U acquisition was added. |
| Development mock bootstrap | User/O establishment and mock credit provisioning (`lib/developmentMockAuth.ts:27–40`) | Development/nondeployed gate (`8–14`). O establishment occurs before routing; it is not a Health-owned initialization mechanism. No E/S/M writer was inferred from credit-only effects. |

The identity insertion helper and classification/billing helpers are not
self-enforcing O capability boundaries. Their typed `tx`/table arguments do not
prove owner locking. The located callers above and below provide source order,
not a database prohibition against invoking a helper or SQL differently.

## Indirect classification writers

These paths may write classification even when their public operation is a read,
AI request, attachment access, or scanner check. They must remain in the writer
inventory. They all converge on `lib/garageAccess.ts:60–100,109–129,132–145`.

| Entry point / helper | Owner acquisition and relevant access call evidence |
|---|---|
| Global motorcycle guard | `middlewares/garageAccess.ts:23–26`; mounted before routes at `app.ts:218–219` |
| Health publication/current and history | Existing-O acquisition before mutating access helper: `routes/healthIntelligence.ts:187–188,327–328` |
| Component reads / writes | `routes/components.ts:128–145`: `ownedBikeForRead` / `lockOwnedBike` acquire O before resolver |
| Maintenance view | `routes/maintenance.ts:349–350` |
| History view | `routes/history.ts:335–336` |
| Passport operations | `routes/passport.ts:307,341,394,408,433`; access-enforcing paths use owner guard/helper before consuming owner data |
| Sale listing operations / share access | `routes/saleListing.ts:198,259,311,364`, paired with local `lockGarageOwner` calls |
| Storage/attachment access | `routes/storage.ts:24–26,90–110,141` and common guard; private attachment changes themselves are not E/S/M inputs |
| AI contextual motorcycle / conversation / streaming access | `routes/ai.ts:122–123,693–694,754–757,769–772,840–843,965–970`; owner acquisition precedes resolver in these transactions |
| AI media extraction / analysis / proposal paths | `routes/aiMedia.ts:186–199,300–333,471–500` |
| Receipt/scanner paths | `routes/aiReceipt.ts:103,163,184,206,228`; `lib/scannerAccess.ts:13–15` acquires O before resolver |
| Ownership credential operations | `routes/ownership.ts:215–216,240–255,291–303,333–346`; two-owner preview/confirm covered above |
| Ride finalization and related root-mileage effects | Fresh non-probe callback takes O (`routes/ride.ts:144`); mileage-only SQL at `452` is not a live/order/classification change. Reconciliation can still occur through routed access guard. |

### Concrete Health middleware gap

The route-local existing-O helper is intact, but that does **not** make the full
request path existing-O-only. The globally mounted guard exempts only
`/health/recalculate` (`middlewares/garageAccess.ts:14–18`). Health GET,
categories/explanation and history therefore still reach `lockGarageOwner`
(`23–26`), which unconditionally issues the O insert before its select-lock
(`lib/garageAccess.ts:178–182`). It can also reconcile classifications before
the Health route runs.

This is an existing indirect Health initialization/mutation path, not a change
introduced here. Fixing only its O statement would leave reconciliation; blanket
bypass would change middleware authorization behavior and would not settle the
pure component's reconciliation-required cases. No partial middleware patch was
applied. A complete request-path repair needs the established nonmutating access
boundary and equivalent denial/missing-resource behavior.

## Background, direct SQL, migrations, and excluded effects

| Surface | Source evidence | Classification |
|---|---|---|
| Opportunistic retention purge | `routes/garage.ts:156–169,213`; invoked by garage list/recently-deleted flows (`266,443`) | Takes deleted root, not O. **O-uncoordinated by source**, but predicate requires root already deleted; not a simultaneous successful active-member access-population deletion. Snapshot/private-history arbitration remains separate. Do not claim it is an active-population bypass. |
| Raw owner/root SQL inside sync, garage, ride | `sync.ts:159,325,562`; `garage.ts:213,927`; `ride.ts:452` | Covered by fresh callback O or excluded deleted-root/mileage-only cases above; SQL syntax alone is not a new actor. |
| Declared schema constraints | `lib/db/migrations/0001_sync_foundation.sql:27–31`; `0018_phase14_billing.sql:84–91` | O, E and S reference U, not an enforced O-participation capability. FK/unique/check constraints do not require a writer to lock O before first E/S insertion. No Health U-lock remedy is allowed. |
| Migration/backfill writers | `lib/db/migrations/0002_motorcycle_identity.sql:2`; `0035_clean_global_motorcycle_catalog.sql:10–16`; classification column creation/check at `0018_phase14_billing.sql:3–8` | DDL/backfill authority, not ordinary O-cooperating routes. Located identity/configuration backfills are not themselves live/classification/order-field edits; do not inflate the access-writer count. Maintenance/DDL exclusion and installed history cannot be inferred from application O locking. |
| DB CLI direct authority | `lib/db/package.json`: `push`, `push-force`, `db:migrate`, `phase2:migrate`; `lib/db/src/phase2.ts:245` | No universal owner-admission contract established for authorized direct schema/migration operations. No command was run. |
| Phase-2 compatibility fixtures | `lib/db/src/phase2.ts:341–354,555–558,604–607`; target validation `15–26`, suite `265–284`, dispatch `783–795` | Direct M/user/O fixture writes deliberately outside route contract. Guarded disposable-test scope, not evidence of a production writer. Neither executed nor rewritten. |
| Review candidates / test harnesses / clients | Review-only code under `docs/`, fake/native test code, mobile local storage and API clients | Not treated as installed production enforcement or independent direct server writers. Source/activation must be proved before reclassifying any candidate or old issuer. |
| Independent deployed processes / privileged direct SQL / provider activity | No live roster, privileges, admission or termination evidence was acquired | **UNACCOUNTED at runtime**, not alleged observed violations. Repository searches cannot prove these actors absent or cooperative. |

## Exact enforcement blocker and smallest prerequisite

There is a useful **source convention** already: most located domain paths take
the affected O before mutation. There is no established **authoritative
participation boundary** for every admitted writer. Adding another reader-side
SELECT FOR UPDATE, a TypeScript token, or a static source test cannot turn that
convention into protection against a direct first insertion.

Source counterexample, not an executed experiment: an admitted role with normal
E INSERT permission can insert an otherwise valid purchased entitlement for an
existing U without explicitly locking O. The declared E FK does not require O.
A Health transaction holding O therefore cannot exclude that operation merely
by locking existing E rows (an empty E set has no row to lock).

The smallest missing architectural prerequisite is to establish the authority
and activation boundary for the existing-O contract:

1. Define the admitted mutation universe, including each direct/old issuer and
   its authority, and demonstrate O participation **before** decision-affecting
   effects for each allowed path; transfers cover both populations atomically.
   Missing O must fail Health, never cause a hidden initialization.
2. Choose/enforce the boundary that prevents nonparticipating mutation paths
   from remaining admitted. Application-only conformance is conditional on that
   boundary. A database-enforced alternative would need separate design for
   acquisition order, initial O lifecycle, cascades and producer semantics;
   blindly adding row triggers could introduce row-before-O inversions.
3. Authoritatively exclude/terminate incompatible old requests and transactions
   before activation. A new source helper or permission lease is not that proof.
4. Repair the complete Health middleware/route path only with nonmutating access
   parity, including its no-decision cases, protected fresh time and epoch
   checks. Do not silently convert reconciliation-required into locked/allowed.

No safe complete writer/middleware patch follows solely from the current source
evidence. Global table locks, speculative advisory locks, Health U coordination,
automatic retries and permission leases were not proposed as substitutes.
No producer, D1, billing, scoring, canonical, history or dependency changes were
made.

## Verification and deliverable

- Added only this inventory/report file.
- No production or test files changed; no application tests were run.
- Focused documentation check passed: 45 explicit file citations resolve and
  their cited line numbers are within the current files. This validates
  references only, not the writer-concurrency conclusions.
- Source inspection is evidence for the stated order/filter/exclusion claims,
  not an executed concurrency or publication-safety result.
- Remaining unprotected/unaccounted scope: arbitrary admitted direct/old issuers,
  installed enforcement and maintenance authority; source-only exported helpers
  have no internal participation proof. The deleted-only purge is a separate
  explicitly identified non-O path, not a live-membership violation.
- Full Health request-path nonmutation/existing-O-only is also not established
  because of the concrete global middleware path above.
- **Complete owner-scoped membership protection remains NOT PROVEN.**
