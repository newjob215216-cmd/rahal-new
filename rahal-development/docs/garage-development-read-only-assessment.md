# Garage Development assessment — read-only

**Assessment delivered; Garage implementation is not declared complete or PASS. No implementation authorized or performed by this report.**

The Health infrastructure gate remains **INFRASTRUCTURE / DEPLOYMENT BLOCKER**. Health V9, concurrency, identity and protected source are unchanged.

## Review baseline and requirements

Inspected the clean local Development **main** worktree at `9f6b9cc` (`Record stopped infrastructure gate as infrastructure deployment blocker`). This is the current checked-out Development code, not a production assessment. The separate local `main-repl/main` reference points to older `ae8bd13`; it is not interchangeable with this baseline. No checkout, fetch, merge or deployment was performed.

Requirement evidence:

* Existing Garage source and `tests/phase2-garage-ui.test.ts` / `tests/garage-phase2-closure.test.ts`: cards, loading/empty states, profile edit, private photo flows, revision handling, capacity guidance, accessibility and localization.
* `docs/garage-foundation-baseline-decisions.md`: retained mileage precision and sanitized migration rejection contracts.
* Merged Task #4, **Build motorcycle component lifecycle foundation**, and `docs/component-lifecycle.md`: additive component data/API foundation, explicit lifecycle/provenance, preserved legacy parts and Health. That plan explicitly excluded UI redesign.
* `docs/rahal-product-foundation-and-future-architecture.md` and `docs/rahal-product-experience-and-differentiation.md`: private Garage/ownership view and proposed future experiences. Proposals are not current acceptance criteria.

The task search found no separate active, fully specified Garage implementation plan. Therefore this assessment does not invent a full “Garage V2” specification or treat every future product idea as a defect.

## 1. What Garage functionality already exists

These are source findings, not claims of full runtime validation.

| Area | Existing implementation / evidence |
|---|---|
| Garage list | Real motorcycle cards, photos, selected state, nickname/catalog identity/mileage, loading/empty handling, sync error/retry and selection failure. `app/(tabs)/garage.tsx:13–125` |
| Add motorcycle | Catalog-selection flow, exact configuration ID, mileage validation and submission, capacity-specific feedback. `app/add-bike.tsx:192–230`; API create route `routes/garage.ts:286` |
| Motorcycle detail | Identity, image, selection, maintenance overview, edit/delete actions, and navigation to Health, maintenance, rides, history, passport and sale. `app/bike/[id].tsx:15–40,140–201` |
| Profile edit | Nickname, color, description, VIN and plate. UI uses a narrow revision-aware patch and retains unsaved inputs. Server rejects catalog identity changes and unknown fields. `app/bike/[id]/edit.tsx`; `routes/garage.ts:458–511` |
| Photo edit | Library/camera selection, preview, cancel/retry, private upload claim, attach/remove, authoritative reload and revision-conflict handling. Existing editor/context flow; source-contract tests cover presence of those controls |
| State and guest mode | GarageContext maps server state, account-scoped sync/cache and selection; guest adapter supplies local temporary motorcycles and restricts persistence-dependent actions. `context/GarageContext.tsx:149–167,805–901,1035–1060` |
| Deletion lifecycle | Soft delete, Recently Deleted, restore and permanent deletion routes, plus a Recently Deleted screen. `routes/garage.ts:430,709,744,780`; `app/recently-deleted.tsx`. These routes were inventoried, not executed |
| Mileage authority | Dedicated mileage-event and correction endpoints, not generic profile editing. `routes/garage.ts:513,555`. Existing semantics must be retained |
| Legacy child records | Generic resource list/create/edit/delete routes at `routes/garage.ts:849,856,972,1025` |
| Components | Existing documented owner-scoped staged-create/activate/remove/replace foundation, immutable profile versions and composed History. Dedicated component commands are distinct from generic legacy parts. This assessment did not re-run lifecycle integration tests |
| Ownership/public projections | Existing transfer controls and Passport/sale navigation. These are adjacent contracts, not permission to redesign identity or Health |
| Localization/accessibility | Base EN/AR/TR and Saudi Arabic coverage plus explicit roles/labels/selected state in the focused Garage tests |

Do not rebuild the existing profile editor, photo pipeline or catalog flow merely because the work is now labeled “Garage.”

## 2. What is incomplete or unvalidated

### Confirmed source-level gaps

**G1 — cold detail route conflates loading with missing data.**

`app/bike/[id].tsx:21` reads motorcycles from GarageContext but does not read its `isLoading`; at `36–38`, an absent motorcycle immediately renders `bike.notFound`. On a cold/deep-linked route, the context can still be loading. The editor already has a loading/hydration contract; the detail page does not apply an equivalent Garage-loading distinction.

This is a code-grounded state-handling gap. Its visible timing and recovery have not been reproduced in a browser/device this turn.

**G2 — guest deletion confirmation is hard-coded Arabic.**

`app/bike/[id].tsx:44–48` supplies Arabic title/body/confirmation when `!canSaveMotorcycle`, without locale selection. The authenticated branch selects locale-specific copy. Guest users in English or Turkish therefore do not receive corresponding localized confirmation text from this branch.

Fixing text must preserve the actual distinction: temporary guest removal is not server-side 30-day recoverable deletion.

### Incomplete surfaces requiring a scope decision

**G3 — Parts and Documents entries are not navigable from detail.**

At `app/bike/[id].tsx:32–33`, these section objects have no route and show unavailable copy. The rendering branch makes route-bearing sections actionable, not these entries. Backend child-record support is not a complete end-user management UI.

Do not automatically implement these surfaces. Requirements are still needed for legacy parts versus installed components, document privacy/uploads, edit/delete behavior and offline policy.

**G4 — no dedicated component lifecycle UI was identified in the inspected Garage route set.**

This is consistent with the merged foundation plan's explicit exclusion of UI redesign. A component management UI would be new scope, not a failed acceptance condition from that foundation.

### Validation gaps, not demonstrated implementation failures

* Authenticated and guest rendered journeys, cold hydration, real photo upload/retry, native camera permission, capacity denial and revision conflict need behavioral evidence.
* Existing delete/restore/permanent-delete and cross-owner backend controls were not exercised.
* No full mobile typecheck/build or integration suite ran.
* Source tests cannot establish correct accessibility announcements, layout/RTL, timing or absence of unintended network side effects.

The old three Garage baseline failures must not be revived as current bugs. Current foundation test expectations already contain `"2468.000"`, `"0.000"` and `"Invalid motorcycle migration request."` (`phase1-garage-foundation.integration.test.ts:162,179,245,346`), matching the documented decisions.

## 3. Dependencies and affected files

### Proposed narrow implementation allowlist

| File | Proposed later change |
|---|---|
| `artifacts/rahal/app/bike/[id].tsx` | Garage-loading versus not-found distinction; localized guest-delete copy only |
| `artifacts/rahal/localization/index.ts` | Explicit guest-removal keys in supported locales, if equivalent keys do not already exist |
| `artifacts/rahal/tests/phase2-garage-ui.test.ts` | Source-contract guard for detail loading |
| `artifacts/rahal/tests/garage-phase2-closure.test.ts` | Locale/guest-copy contract checks |
| `artifacts/rahal/tests/delete-motorcycle-ui.test.ts` | Review/reuse deletion-contract coverage; extend only if needed |
| New focused Garage-detail behavioral test | Loading→loaded, loading→missing, locale selection and cancellation; use the established test stack rather than introducing a new framework without need |

No backend, schema, migration, generated API contract, role, credential or infrastructure change is required for G1/G2.

### Existing dependencies to preserve, not edit

* GarageContext's `isLoading`, selected motorcycle, guest adapter, account-generation guards and mutation methods.
* Clerk session state, capability checks and guest session behavior.
* Localization and existing shared Screen/image components.
* MaintenanceContext display and the existing Health navigation branch.
* Existing owner/access checks, revision CAS, catalog identity, upload claims, storage cleanup, sync, odometer and deletion contracts.

### Broader areas expressly deferred

Parts/components/documents UI would involve dedicated routes, typed clients, evidence/private uploads, lifecycle semantics and potentially composed History. Deletion/transfer changes can affect snapshots, ownership epochs, cache cleanup and publication revocation. These are not included in the proposed narrow task.

## 4. Is Garage truly independent of Health?

**Garage as a whole: no. A carefully bounded presentation task: yes.**

Shared dependencies include:

* Motorcycle rows and owner/access state are inputs to other domains, including Health.
* Detail links to Health and consumes MaintenanceContext.
* Permanent deletion/trash purge, ownership transfer and account cleanup touch shared lifecycle data and Health retention/cache boundaries.
* Catalog and mileage changes can alter Health inputs even without editing the calculator.

Thus “Garage” is not a blanket Health-independent authorization. Do not change `routes/garage.ts`, shared DB transactions/locks, catalog binding, odometer, transfer/deletion or identity semantics as part of this first task.

G1/G2 can be isolated to display readiness and translated confirmation text. They do not require new Health behavior or a Health-concurrency PASS. Tests must preserve the existing Health route/parameters and must not use live Health recalculation as a Garage acceptance prerequisite.

The independence claim is scoped to that proposed diff. It must be checked again against the actual eventual changes; it is not qualification of all existing Garage transactions.

## 5. Exact proposed implementation and test plan

### Implementation sequence — not executed

1. **Confirm narrow acceptance scope:** G1 cold-detail loading and G2 guest-delete localization only. Defer G3/G4 and all backend/identity changes.
2. **Detail readiness:** consume the existing Garage loading signal. If the requested bike is absent while Garage is loading, show the existing loading pattern. Once loading finishes, render detail if present or the existing not-found/back path if absent. Preserve valid already-loaded detail and hook ordering.
3. **Guest copy:** reuse suitable existing translations or add dedicated keys. Replace only the hard-coded guest branch. Preserve authenticated 30-day trash copy, capability logic, confirmation/cancel behavior and deletion calls.
4. **Add targeted assertions/behavioral tests:** cover the exact branches without changing implementation contracts or creating new authority.
5. **Run validation and inspect the complete diff:** only the allowlisted presentation/localization/tests may change. Stop on a requirement for shared backend or protected Health edits.
6. **Report results and remaining limitations:** do not claim Garage-wide completion from these two fixes.

### Test matrix

| Case | Required result |
|---|---|
| Cold authenticated detail | Missing local bike while loading shows loading, not not-found |
| Hydration finds bike | Transitions to correct motorcycle without losing selection or changing identity |
| Hydration finds no bike | Existing not-found and safe back/Garage navigation appear only after loading finishes |
| Warm detail refresh | Existing bike remains usable; no unnecessary replacement with false not-found |
| Guest locales EN/AR/TR/Saudi Arabic | Confirmation is localized and describes temporary local removal, not recoverable server trash |
| Cancel guest deletion | No delete call, navigation or state mutation |
| Confirm guest deletion | Existing guest delete path invoked once; no new server/Health call |
| Authenticated deletion regression | Existing recoverability/revocation copy and current delete flow unchanged |
| Health boundary | Health route, bike parameter and linked behavior remain unchanged; no recalculation or new Health requests introduced |
| Accessibility/RTL | Loading/copy readable and announced appropriately; buttons retain roles/names |
| Integrity | Protected Health files and shared backend/schema/contracts unchanged |

### Validation actually performed

Executed on the current local main source:

```sh
cd artifacts/rahal
node --experimental-strip-types --test \
  tests/phase2-garage-ui.test.ts \
  tests/garage-phase2-closure.test.ts
```

Result: **13 tests, 13 passed, 0 failed, 0 skipped; exit 0**. Node emitted a module-type detection warning; no package configuration was changed.

These are mainly source-contract checks plus a small pure capacity-classifier check. They validate their stated assertions only, not G1/G2 behavior or an end-to-end Garage journey.

### Validation required after separately authorized implementation

* Re-run the focused tests and new behavioral tests.
* Inspect `delete-motorcycle-ui.test.ts` prerequisites, then include its focused regression coverage.
* Use the mobile package-local TypeScript compiler; distinguish baseline diagnostics from introduced errors.
* Verify the rendered authenticated and guest screens through the existing test setup, without auth bypasses or live Health recalculation. If safe authenticated rendering is unavailable, state that limitation rather than substituting a sign-in screenshot.
* Exercise native confirmation/camera only when relevant; G1/G2 do not require changing the camera/photo flow.
* No database fixture/migration/integration campaign is necessary for the proposed presentation-only diff. If the scope grows, stop and re-assess dependencies first.

**No implementation performed. Garage-wide runtime validation remains incomplete. No Garage, Health or infrastructure PASS is declared.**