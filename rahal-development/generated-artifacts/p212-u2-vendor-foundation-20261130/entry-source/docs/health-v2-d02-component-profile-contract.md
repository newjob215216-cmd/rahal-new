# Health V2 — D02 internal component-profile structural contract

**D02 remains OPEN.** This adds a bounded, internal semantic contract, not
manufacturer truth, mechanical validation, a deployed profile catalog, or Health
eligibility. The latest continuation attachment was read in full, together with
the command-boundary compatibility, Health-history and mobile-compiler memory.
No independent approval is claimed.

**Discovered lifecycle defect fixed:** changing an existing slot assignment from
v1 to v2 blocked retirement of the still-current v1 instance. After scope
clarification authorized a narrow forward migration, 0062 separates current
assignment admission from historical pinned lifecycle updates. The original
HTTP 200 regression now passes normally. **No expected-failure tests remain.**
The fix has been applied and tested only in disposable integration databases;
no development or production database migration was manually run.

## 1. Files changed

`lib/db/migrations/meta/_journal.json` appends the 0062 migration registration.
No old migration, table/column schema, route, command guard, candidate, formula,
generated client, mobile, or pre-existing test was modified. The new migration
changes existing DB scope-validation behavior only; no public fields/endpoints
are added and no production deployment is claimed.

## 2. Files added

Relative to `artifacts/api-server/src/`:

- `lib/componentProfilePrimitives.ts`: bounded data-only inspection, seven tagged
  absence states, conventional structural units and exact representation checks.
- `lib/componentProfileContract.ts`: strict semantic overlay, unavailable method
  requirements, review-family compatibility, canonical hash, immutable pin lookup.
- `lib/componentProfileProjection.ts`: read-only projection using the existing
  authorized canonical loader, with explicit abstention.
- `test/componentProfileFixtures.ts`: synthetic internal overlays only.
- `test/componentProfileContract.test.ts`: 23 requested categories plus portable
  committed V9 safety hashes.
- `test/componentProfileMutations.test.ts`: 13 actual-source memory mutants.
- `test/component-profile-contract.integration.test.ts`: actual component routes,
  disposable PostgreSQL, saved-profile loader boundary, actual forward-upgrade
  regression, historical removal/replacement and default-deny write tests.

Also added: `docs/health-v2-d02-component-profile-contract.md`, this report.
Also added: `lib/db/migrations/0062_component_historical_profile_lifecycle.sql`,
a forward-only function correction with no data/history rewrite.

## 3. Files removed

None.

## 4. Existing abstractions reused

Existing component type/profile IDs, `(componentTypeId, profileKey,
versionNumber)` identity, immutable profile rows, exact configuration/type/slot
assignments, instance profile snapshots and append-only transitions are retained.
`domainDefinitions` supplies the existing seven domains and review-only families;
`measurementTypes` supplies the existing eight source/measurement types.
`referenceDataOnly`, `decimal`, `serializeResearch`, `freezeResearch` and the
authorized canonical input loader are reused. The existing authority guards and
strict route schemas remain the only production command-admission system.

No parallel authorization, domain registry, production family bindings, database
profile registry, profile-authoring endpoint or replacement `profile_data` schema
was introduced. The immutable in-memory collection contains internal overlays
referencing existing profile identities, not independently minted production
component definitions.

## 5. D02 contract implemented

`component-profile-semantics/1` is a strict, pure internal overlay. It describes
identity, family/domain, a property, measurement/source semantics, unit/method
requirements, applicability, configuration dependence, lifecycle relevance,
separate capabilities, status and authority.

Data-only inspection rejects accessors without executing them, executable
plugins, hidden/symbol fields, nonstandard prototypes, cycles and bounded-resource
violations before schema parsing. Strict schemas reject missing/extra fields,
ambiguous domains, unsupported types/methods, impossible versions and promotions.
Serialization is deterministic; interchange must already be canonical, rejecting
corrupt JSON, duplicate JSON keys and unstable encodings instead of repairing them.

This is structural progress only. There are **zero approved physical methods**.
Consequently a claim that a property is currently measurable is rejected until an
approved method/unit/authority contract exists; no placeholder grants that claim.

## 6. Profile fields added

**Internal fields only; zero DB fields.** Root fields are `contractVersion`,
`identity`, `familyId`, `domainId`, `domainVersion`, `subdomain`, `property`,
`applicability`, `configurationDependency`, `lifecycleRelevance`, `capabilities`,
`authority` and `status`.

Identity references existing profile ID, type ID, profile key and version number.
Property includes property ID/kind, measurable flag, unit, method,
measurement/source class, observation semantics and absence-valued physical input.
Method holds unavailable identifier/version, expected property/unit, source class,
input form, applicability, required evidence, authority, limitations, uncertainty
and time requirements. Pins add semantic `contentHash`, not a persisted column.

Existing strict persisted `profile_data.schemaVersion:1` is untouched.

## 7. Measurement semantics

All eight distinctions remain: direct mechanical, laboratory/instrument,
qualified inspection, documented service, repair/failure, owner observation,
AI/OCR extraction and telemetry/device observation. Source and method classes must
match explicitly; none confers authority.

AI/OCR is extraction-only, telemetry device-observation-only, documented service
documentation-only, and other admitted records remain claims. No actual numerical
measurement is admitted. IS, OBSERVED, MEASURED, DOCUMENTED, VERIFIED,
AUTHENTICATED and USABLE_HEALTH are distinct capability fields, not one truth flag.
Describing a capability is not an occurrence of observation or installation.

## 8. Unit semantics

Conventional dimensional syntax is bounded to mm/m (length), V (electric
potential), Pa (pressure), K (temperature), s (time), kg (mass) and 1
(dimensionless). This is not a claim of applicability, OEM approval, method
adequacy or physical validity for any component.

Quantity, unit, exact base-10 string representation, declared decimal precision
and signedness are explicit. Bounds of 128 representation characters and 0–32
fractional places are parser/resource limits, **not physical tolerances**.
Signed values are allowed unless the explicit representation contract is
unsigned. JavaScript numeric measurements, implicit unit conversions and inferred
units are not accepted. Exact normalization reuses the existing decimal primitive.

UNKNOWN, UNAVAILABLE, NOT_APPLICABLE, NOT_MEASURED, UNSUPPORTED, CONTRADICTORY and
UNAUTHORIZED retain distinct tagged states and hashes; none becomes zero.

## 9. Versioning semantics

Positive safe integer versions preserve the existing numbered identity. Pins
bind profile ID, component type, key, version and validated semantic content hash.
The immutable registry defensively parses/copies/freezes input and has no mutation
or latest-version lookup. Duplicate IDs and duplicate canonical identities both
reject, including byte-identical duplicate entries.

Synthetic v1/v2 tests retain old semantics when v2 is appended and when the caller
later mutates its original input. Missing historical records return UNAVAILABLE.
No historical value is rebuilt from a current assignment.

## 10. Configuration semantics

Exact scope contains configuration ID, revision and the seven saved identity
dimensions: manufacturer, model, model year, engine size, market, variant and
language. Exact matching rejects any different dimension, revision or ID;
UNKNOWN is not a wildcard. Unavailable revision never yields exact compatibility.
Source version is neither accepted as a revision field nor substituted for one.

Family, partial, unknown and unsupported scopes are separate outcomes.
Family-only compatibility never becomes exact. Method scope must equal the
profile scope; family scope must agree with the existing review family.
Even exact structural compatibility is explicitly **not authenticated fitment**.

## 11. Authority semantics

Authority, verification and authentication remain NOT_ESTABLISHED and Health
usability false. All method authority remains unestablished independently of
source class. No test or internal parser makes evidence authoritative.

Actual create/activate/remove/replace commands and applicable nested component
envelopes reject all seven requested forged keys with true, false and null:
verified, authoritative, manufacturer_verified, measurement_authority,
exact_fitment, installed and authenticated. **126 HTTP rejection cases** leave
component rows and operation receipt counts unchanged. Explicit 400 strict-schema
rejection and 403 existing-guard rejection are both legitimate; nothing is
silently stripped. No production guard change was necessary.

Coverage is the defined component command envelopes, not arbitrary private JSON
or a claim of comprehensive application-wide penetration testing.

## 12. Lifecycle semantics

Profiles are definitions, not instances or installation evidence. The loader
projection preserves saved instance IDs, type, profile version and lifecycle
state. CURRENT means installation CLAIM_ONLY, never verified installation.
STAGED/REMOVED are NOT_CURRENT. Definition objects reject installation/lifecycle
truth fields. Removed/current distinction is mutation-tested.

Advancing a same-slot assignment no longer blocks retirement of an existing
instance with unchanged pins. New instance INSERTs, STAGED→CURRENT activation,
and changed assignment/pin identity still require the current exact assignment.
Profile/version/type validity and all ownership, lifecycle-transition,
immutability, override and privacy constraints remain enforced. See sections
20–23 for the discovered defect and narrow migration.

## 13. Tests added

**30 test cases:** 24 contract tests, one mutation test and five integration tests.
**All 30 pass normally; zero expected failures/skips.** Case counts below are not
additional test counts.

The contract suite names each required category:

1. Profile schema validation
2. Canonical serialization
3. Version pinning
4. Duplicate profile detection
5. Unit validation
6. Measurement-method validation
7. Unknown/unavailable semantics
8. Configuration compatibility
9. Component-family/domain mapping
10. Lifecycle separation
11. Authority boundary enforcement
12. AI/OCR boundary enforcement
13. Catalog fallback rejection
14. Historical version isolation
15. Deterministic repeated evaluation
16. Malformed profile fuzzing
17. Property-based profile generation
18. Metamorphic serialization
19. Cross-profile contamination
20. Cross-configuration contamination
21. Exact-vs-family configuration
22. Unsupported components
23. Unauthorized profile promotion

An additional test pins five pre-work V9 hashes as committed constants, without
depending on `/tmp` at test runtime.

## 14. Tests executed

The complete previous 35-file/486-test command from
`health-v2-controlled-verification-foundation.md` was run unchanged, with these
four suites appended:

```sh
src/routes/configurationContext.test.ts
src/test/componentProfileContract.test.ts
src/test/componentProfileMutations.test.ts
src/test/component-profile-contract.integration.test.ts
```

This includes all existing component lifecycle/response/override, historical
version, authority, ownership, configuration, canonical, candidate and Health
regressions. Existing saved-configuration context adds eight tests.

Also executed:

```sh
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/api-server exec tsc --version
pnpm --filter @workspace/rahal exec tsc --version
pnpm --filter @workspace/rahal run typecheck
pnpm --filter @workspace/history-sync run typecheck
pnpm run verify:generated
pnpm --filter @workspace/history-sync test
pnpm --filter @workspace/rahal run test:history
pnpm --filter @workspace/rahal run test:maintenance
pnpm dlx tsx --test artifacts/rahal/lib/controlledVerificationSync.test.ts artifacts/rahal/lib/historySync.test.ts artifacts/rahal/lib/historySyncPhase8.test.ts
git diff --check
```

API compiler 5.9.3; mobile package-local compiler 6.0.3. Actual mobile serialized
outbox/journal suites **23/23**, shared journal **14/14**, maintenance **13/13**,
and separate history **5/5** passed. The five history tests overlap the combined
23 and are not counted twice. Generated contracts match; no generated changes.
No mobile serializer or receipt compatibility change was made.

## 15. Property-test count

**256 new seeded generated valid profiles**, seed 20261001. Each exercises
successful parsing, canonical round-trip/reordering, immutable pin resolution,
positive exact structural match, negative cross-configuration match and negative
version validation. Variation includes all eight measurement classes, seven
domains and review families, versions and all absence states. These are meaningful
accepted contracts plus adverse transformations, not an all-reject generator.

The existing controlled **1,000** property cases also reran unchanged. Neither
workload claims physical monotonicity, accuracy or calibration.

## 16. Fuzz-test count

**480 new bounded malformed profiles: 32 rounds × 15 categories.** Invalid units,
malformed versions, nulls, impossible combinations, duplicate identifiers,
circular structures, malformed applicability, unknown domains, invalid
measurement types, unsupported source classes, conflicting authority, large
numeric representations, structurally forbidden negative versions, excessive
precision and corrupt serialization all reject. Duplicate registry and corrupt
serialized-input checks accompany those categories. Runtime gadget/accessor/
prototype tests are additional deterministic adversaries.

Existing controlled 1,000 malformed inputs also reran unchanged. No exhaustive,
coverage-guided or unbounded fuzz campaign is claimed.

## 17. Mutation count

**13 attempted / 13 baseline probes passed / 13 killed.** Actual implementation
source is transformed in isolated in-memory esbuild CJS bundles, using the
existing controlled harness approach; no production mutation hook or file patch.
Fresh CJS loading avoids the earlier Vitest dynamic-import callback problem.

Operators: accept invalid unit; repair unknown domain; collapse unavailable into
unknown; unsupported-profile fallback; skip version validity; remove exact
configuration comparison; bypass authority; allow AI promotion; installation
promotion; unstable canonical key order; ignore pinned version; ignore lifecycle;
unsupported applicability becoming exact.

Existing controlled **11/11** mutants reran independently and remain killed.

## 18. Mutation survivors

**Zero new survivors, zero failing baselines.** This is coverage of 13 named
source sites, not an exhaustive mutation score. The database lifecycle fix is
covered by real old-function/new-migration integration, not counted as an
additional in-memory source mutant.

## 19. Integration results

Actual disposable PostgreSQL and real mounted component routes verify 126
forgery rejections, saved A/B scope rejection, foreign-owner denial, persisted
v1/v2 pins, immutable profile trigger rejection and unchanged old instance data.
The actual authorized canonical loader drives the new read-only projection.

Missing semantic content pins, unconfirmed fitment and unrecorded configuration
revision produce ABSTAIN with null physical value. The adapter does not pretend
that a saved profile ID/version supplies missing historical semantic content.
An empty catalog/profile selection remains empty and abstains.

The exact same-slot replacement now returns 200: old v1 becomes REMOVED with
its v1 pin intact; the new instance is CURRENT and binds v2. Existing transition
snapshots are unchanged and one new REPLACE transition is appended; retry is
idempotent. Direct REMOVE of current v1 after assignment advance also succeeds.

The upgrade test temporarily restores the exact old 0058 scope function in the
disposable database, reproduces the 503 with atomic rollback/no receipt, applies
the actual 0062 SQL, verifies zero row/history rewriting, then retries the same
operation successfully. No result mocking or expected-failure annotation.

Separate adverse tests reject stale replacement/new admission, stale staged
activation, foreign-owner removal, HTTP rebinding, direct profile/pin/config/
slot/type writes and history edits. Native invalid INSERTs assert exact
assignment-layer and profile-version errors. Rows, transitions and receipts
remain unchanged. Stale staged activation retains the existing generic 503
constraint-error response; no route/error mapping was changed.

The existing post-merge script already runs committed migrations and needs no
change. It was inspected, **not run**. Only disposable databases received 0062
during this work; the owning agent handles subsequent environment application.

## 20. Any discovered defects

- Test-harness assumption: create response was incorrectly read as
  `body.component.id`; the existing route returns `body.id`.
- Test expectation: exact-assignment mismatch was initially expected as 409;
  the established route correctly returns 400/PROFILE_NOT_ASSIGNED.
- Test diagnostic: a direct no-op UPDATE intended to isolate the scope check
  encountered the earlier immutable-record trigger instead. One full rerun
  therefore had 522 accepted tests and one failing diagnostic assertion.
- **Existing product defect, fixed by 0062:** same-slot v1→v2 assignment advance caused
  replacement of current v1 to return 503 rather than perform the authorized
  lifecycle transition. Atomic rollback preserved data but prevented the workflow.
- Migration-phase test diagnostic: a stale native INSERT was correctly rejected
  first by the existing override-layer trigger, rather than the later scope
  trigger expected by the initial assertion. One focused run had 25 passes and
  one failed error-message assertion; production rejection was correct.

Review also corrected unused initial test assumptions about receipt table naming,
replacement success status and forgery case count before those assertions ran;
these were test authoring errors, not production failures.

## 21. First divergence for each defect

| Failure | First observed divergence | Scope |
| --- | --- | --- |
| Create response assumption | Cannot read `.id` from undefined `body.component` in setup; three integration cases skipped | Test harness only |
| Assignment mismatch expectation | HTTP 400 received vs expected 409 | Test expectation; actual rejection correct |
| Direct SQL diagnostic | Immutable-record error precedes expected scope-trigger error | Diagnostic test, not a new product failure |
| Assignment advance lifecycle | HTTP 503/COMPONENTS_UNAVAILABLE vs expected 200 at replace | Existing DB lifecycle scope validation |
| Native INSERT diagnostic | Override-layer exact-assignment error precedes expected scope error | Diagnostic assertion; actual admission rejection correct |

No candidate physical value, model selection or authority promotion diverged.
The lifecycle failure has no physical measurement or candidate-manifest result;
inventing one would misstate the diagnostic.

## 22. Root cause

The first two failures were incorrect assumptions about established response
shape/status, verified against the existing route and integration suites.
The later direct-UPDATE diagnostic did not have a lifecycle transition, so the
existing immutable-record trigger rejected it before scope validation; it could
not identify the actual route's error.

For the product defect, `rahal_validate_component_scope` from migration 0058
checks an instance's profile against **today's** exact slot assignment on UPDATE,
not only initial admission. After the assignment advances to v2, the pinned v1
instance fails that check during removal. The route catches the DB error as the
existing generic COMPONENTS_UNAVAILABLE response. The final upgrade test
reproduces the old function's failure and the new function's success against the
same existing pins. No query result, guard or HTTP response is mocked.
The native INSERT diagnostic originally expected the later scope error; PostgreSQL
runs the unchanged override-layer admission trigger first, which already rejects
the stale assignment.

The old v1 pin remains valid and immutable; it must not be rewritten to v2.
Disabling the trigger or temporarily rewriting catalog assignments would weaken
the invariant and is not an acceptable D02 workaround.

## 23. Fix

Test assumptions now match actual response/error precedence. The intermediate
transaction observer and temporary expected-failure annotation were removed.

After clarification that necessary narrow migrations are authorized,
**0062 replaces only `rahal_validate_component_scope`**, preserving the 0058
function apart from a current-assignment predicate. It requires current assignment
for INSERT, STAGED→CURRENT installation, or any null-safe change to motorcycle,
configuration, component type, profile ID, profile version or slot. Unchanged
historical pins may proceed through ordinary removal/replacement without today's
assignment redefining them. Profile ID/type/version integrity is still checked
on every profiled operation.

Owner/epoch/configuration checks, contiguous append-only transitions, matching
before/after snapshots, lifecycle dates/mileage, evidence scope and override
validation are unchanged. The 0060/0061 immutable/private-data triggers are
untouched. No temporary catalog rebinding, bypass setting, historical pin rewrite,
new table/column or backfill was used. The journal entry is append-only and all
old migrations remain byte-unchanged. Existing post-merge migration convention
was reused without adding a deployment/startup DDL hook.

## 24. Full rerun result

Migration-focused regression: **6 files / 51 tests passed** (new D02 plus existing
lifecycle, override and transfer/privacy). This followed correction of the
native INSERT diagnostic.

Final complete backend regression after the actual upgrade regression was added:
**39 files / 524 tests passed in 108.34 seconds, zero failures, skips or expected
failures.** The prior 35-file/486 tests remain unchanged; eight existing
configuration-context tests and 30 D02 tests account for the total. Earlier
523-case runs with a tracked expected failure are superseded, not represented
as full success. No final test failure remains.

The unchanged real-catalog cohort executed **100 distinct configurations × four
research candidates × two full captures = 800 designated executions**, with
expected abstention and deterministic repeated bytes. Existing 1,000 property/
fuzz cases and 11 source mutants passed. New 256 properties, 480 malformed
profiles and 13 mutants passed. API/mobile/shared typechecks and generated
verification passed; actual mobile/shared/maintenance totals are in section 14.

Final owning-agent checks also passed: backend build, mobile preview export
(`EXPO_PUBLIC_APP_ENV=preview pnpm --filter @workspace/rahal run build`),
API restart with clean startup logs and `/api/healthz` returning `{"status":"ok"}`.
All five separate pre-work session hashes matched; zero temporary integration-test
databases remain. The existing React Native DevTools missing-`libglib-2.0.so.0`
warning was nonfatal and export completed. These runtime checks do not imply
that migration 0062 was applied to the development or production database.
No deployment or independent approval is claimed.

## 25. Remaining D02 gaps

**OPEN:** external manufacturer/OEM authority, real mechanical and laboratory
measurements, approved method identifiers/procedures, component-specific unit/
property applicability, validated exact fitment and configuration generation,
evidence sufficiency and independent authentication, calibration datasets,
uncertainty characterization, lifespan/failure cohorts, independent mechanical
review and any required legal/privacy decision.

**OPEN:** authoritative production family bindings, historical semantic content
capture/pinning and validated method/unit/profile ingestion. Current IDs/version
snapshots alone cannot recreate absent historical contents or configuration
revisions. The internal overlay is not catalog backfill.

The demonstrated same-slot assignment-advance lifecycle defect is fixed and
verified in disposable databases; no production rollout is claimed.
Structural contract coverage is not a declaration that D02 is fully closed.
External evidence-dependent portions stop rather than receive invented values.

## 26. Confirmation V9 unchanged

No V9 files changed. The five existing backend/mobile Health files have committed
expected SHA-256 constants in the new portable test and passed. V9 snapshots and
unavailable historical configuration context were not rewritten or inferred.
The separate owning-agent pre/post session hash comparison also passed.

## 27. Confirmation no production Health model activated

No candidate, formula, weight, production gate or endpoint was changed.
No Health number is produced by this layer; all projected physical decisions
abstain. All four existing candidates remain research-only.

## 28. Confirmation no physical coefficient/lifespan model invented

No manufacturer numerical specification, physical tolerance, range, brake/tread/
chain threshold, wear coefficient, lifespan curve, failure probability or
calibration data was introduced. Synthetic fixtures contain structural metadata
and absence states, not measured numerical truths. Unit parser examples exercise
exact textual syntax only.

## 29. Confirmation D04/D08/D09/D10 not implemented

No D04, D08, D09 or D10 design/implementation was added. Those gates remain OPEN.
The final principle check is preserved: motorcycle identity and saved scope stay
central; AI extracts but never authenticates; evidence, history, catalog and
algorithms retain distinct responsibilities. The discovered lifecycle conflict
was reproduced and corrected without reinterpreting saved pins or redefining
truth. Remaining evidence-dependent gates are reported rather than fabricated.