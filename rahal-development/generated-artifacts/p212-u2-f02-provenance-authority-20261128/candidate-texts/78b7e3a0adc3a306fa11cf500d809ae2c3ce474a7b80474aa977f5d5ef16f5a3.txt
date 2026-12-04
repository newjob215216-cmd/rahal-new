# Canonical Health Input Manifest boundary

**Internal foundation only. D09, D10 and D08 remain OPEN.** No HTTP manifest
endpoint, production calculation, snapshot capture, retention copy or migration
is introduced. This is a minimized current authorized read model, not a promise
that all inputs of a future, as-yet-unapproved formula have been specified.

## 1. Files changed

- `artifacts/api-server/src/lib/canonicalHealthInputManifest.ts` — strict typed
  allowlist, tagged absence, canonical serialization and internal SHA-256.
- `artifacts/api-server/src/lib/canonicalHealthInputLoader.ts` — functional
  PostgreSQL authorization/selection adapter and trusted server read context.
- `artifacts/api-server/src/lib/healthEligibility.ts` — extend the established
  command guard with manifest/hash/generation/authority-state aliases.
- `artifacts/api-server/src/lib/canonicalHealthInputManifest.test.ts`.
- `artifacts/api-server/src/test/canonicalManifestFixture.ts`.
- `artifacts/api-server/src/test/component-lifecycle.integration.test.ts`.
- `artifacts/api-server/src/test/odometer-authority.integration.test.ts`.
- `artifacts/rahal/lib/historySync.test.ts`.
- `lib/history-sync/src/index.test.ts`.
- This document.

Inspection included the three command/history/mobile-compiler memory notes,
all five existing boundary documents (configuration truth is in
`component-lifecycle.md`), the actual D09/D10/D08 closure audits, V9 engine and
route, Maintenance's saved-configuration/source/history loader, ownership
transfer and purge, immutable component profiles, snapshot/fingerprint
construction, mobile Health cache lifecycle, generated contracts and actual
migration/outbox builders. No Health source/test file was edited.

## 2. Exact canonical manifest structure

`loadCanonicalHealthInputManifest(database, ownerId, motorcycleId, context)`
returns `null` for an absent/foreign/deleted bike, throws for inaccessible garage
entitlements or invalid trusted context/data, otherwise returns
`{manifest, serialization, hash}`. It is internal only; no route, public, AI,
Passport, sync or mobile response receives any of these fields.

The manifest contains these strictly allowlisted members:

| Member | Exact fields / interpretation |
| --- | --- |
| `manifestVersion` | `canonical-health-input/1` |
| `generation` | `purpose` (`internal_boundary` or `semantic_test`), `implementation`, `version`; no default or production Health generation |
| `effectiveAt` | Explicit caller evaluation coordinate, **not historical row selection** |
| `motorcycle` | `id`, persisted `revision` |
| `configuration` | Persisted `id`, `revision`, `basis`, `manufacturer`, `model`, `modelYear`, `engineSize`, `market`, `variant`, `language`, `support` |
| `scope` | `kind: authorized_current_read`, actual current `epoch`, `startedAt` |
| `mileage` | `value`, `semantic: application_current_value`, `physicalAuthority: not_established`, `lineage: not_established` |
| `components[]` | `id`, `configurationId`, `typeId`, `slot`, `profileId`, `immutableProfileVersion`, `revision`, `state`, `fitment`, `provenance`, `isOem`, installation/removal dates and mileages, `overrides`, `measurement`, `eligibility` |
| `maintenance[]` | `id`, `ruleId`, `scheduleId`, completion mileage/time, bounded `verification`, `provenance`, `evidenceTier`, `ownershipEpoch`, `sourceVersion`, `privateWork`, `measurement`, `eligibility` |
| `evidence[]` | Authorized `id`, `kind` (`evidence`/`document`), bounded `provenance`, `createdAt`, `availability: authorized_row_only`, `authority: not_established`, `contents` |
| `evidenceLinks[]` | Authorized `componentId`, `evidenceId`, `createdAt` |
| `observations[]` | `id`, `kind` (`mileage_event`/`mileage_correction`), `value`, `previousValue`, bounded `source`/`provenance`, `recordedAt`, `effectiveAt`, `ownershipEpoch`, authorized `evidenceId`, `measurement`, `eligibility` |
| `history[]` | Active nonsuperseded `id`, bounded `eventType`, `effectiveAt`, `mileage`, `provenance`, `revision`, `details` |
| `eligibility` | Existing bounded semantic eligibility model, not a new policy |
| `normalization` | Version, UTF-8 JSON, key/set ordering, reference/decimal/time/absence rules, selection and evaluation-coordinate meaning |
| `replay` | `guarantee: canonical_input_equivalence_only`, `completeCalculationReplay: false`, explicit exclusions |

Value coordinates use `{state: present, value}` or a distinct tag: `missing`,
`unknown`, `null`, `unsupported`, or `unavailable` with reason `deleted`,
`redacted`, `not_recorded`, `privacy_excluded` or `not_selected`. An unavailable
cell cannot contain an old value. Identity keys themselves are required exact
references, not optional cells.

`measurement` keeps the eight existing state booleans, measurement authority,
conflict basis, unresolved resolution, null verifier and adjudication time.
Physical measured authority is not established. The actual SQL proposal pair is
explicitly mapped to the existing camel-case disagreement predicate; competing
proposals remain separate. `eligibility` keeps scope, decision, ten nullable
states, requirement policy, blocking states, allowlisted undecided reasons and
`productionFormula: not_established`. The real adapter supplies no requirements
contract; production remains undecided.

All seventeen requested coordinates have a representation. No configuration
revision exists in the selected catalog: it is `unavailable/not_recorded`, not
the motorcycle revision or catalog update timestamp. Configuration values are
explicitly `present_catalog_not_historical_pin`. Component profile IDs and
`profile_version_snapshot` are legitimate immutable pins, protected by the
existing profile/instance database triggers, **not today's latest profile**.
Recorded lifecycle is not physical installation verification. Missing component
profiles are null/missing, not guessed unsupported.

## 3. Canonicalization rules

- Strict Zod objects reject extra keys. No generic row spreading, arbitrary JSON
  hashing, raw notes or source-text normalization is allowed into the manifest.
- Keys sort by JavaScript code-unit comparison, not host locale. Every array in
  this version is a **set**, not a sequence: sort canonical full-record JSON and
  remove only byte-identical normalized duplicates. Different same-ID variants,
  including adverse ones, remain; there is no newest/strongest/majority winner.
- References and catalog dimension values preserve exact case, whitespace and
  Unicode. Explicit saved `UNKNOWN` dimensions become the unknown tag. Only
  bounded semantic enums trim/case-fold to their declared vocabulary. An
  unrecognized/free-text enum value becomes typed unsupported; its private raw
  spelling is deliberately not retained or hashed.
- Decimal number/string equivalents normalize to exact base-ten strings,
  including exponents. No PG numeric is converted through floating-point
  `Number`. Zero and negative zero normalize to `"0"`, never absence. Nonfinite,
  malformed and excessive decimal encodings fail explicitly.
- Time values accept explicit-offset ISO or PostgreSQL timestamptz syntax.
  UTC output retains six fractional digits; existing microseconds are not lost
  through a millisecond `Date` conversion. Dates supplied as `Date` contain only
  their actual millisecond precision, padded equivalently. Invalid calendar
  dates, timezone-free values and greater precision fail rather than guessing.
- The adapter maps absent/undefined to `missing`, SQL null to `null`. Neither
  becomes unknown or zero. Required missing schema keys fail; an adapter must
  assign the appropriate explicit cell. Canonicalization is clock-free,
  random-free and nonmutating.
- SHA-256 covers UTF-8 canonical JSON including generation and normalization
  version; the internal digest is prefixed
  `sha256:canonical-health-input/1:`. It is neither a complete replay bundle,
  authorization token nor anonymization.

## 4. Privacy rules

The real adapter uses a read-only repeatable-read PostgreSQL transaction.
Owner/deletion authorization is checked **before child/configuration queries**.
It then enforces current garage entitlements without calling a mutating
classification helper. Unclassified/inaccessible bikes fail closed until their
existing garage workflow resolves access; no new entitlement reconciliation is
performed here.

Components require bike + current owner + actual current epoch. Evidence,
events and proposals require bike + current owner; missing historical epoch
columns remain explicitly unavailable. Component links join both the component
and evidence with same-bike/owner/epoch scope before any reference is projected.
Mileage evidence joins return only an already-authorized evidence ID; an
inaccessible/dangling link is `not_selected`, not an existence oracle.

Bike-scoped maintenance/history/document **minimized facts already visible to
the authorized owner** are selected; no prior-owner attribution is fetched.
Document existence is not access to the original artifact. No actor/owner IDs,
private source text, title, provider, serial, invoice, source document,
storage/receipt path, notes, OCR, route or location enters the manifest/hash.
The maintenance documentary flag selects only an existing nonempty-receipt
boolean, never the path; it remains a documentary claim, not proof availability.

Explicitly excluded, not silently asserted complete: unrestricted component
override JSON; private work/history narratives; raw evidence/artifacts; full
manufacturer-rule selection and historical catalog revisions. Their typed
unavailability and/or `replay.exclusions` forbid a complete-replay claim.
An override known redacted by transfer is marked redacted without loading its
former contents. Deleted document rows disappear; no remembered IDs/tombstone
contents or private pre-deletion values are reconstructed. Absence alone cannot
distinguish never-existing from deleted; no false deletion history is invented.

No new persisted/cache/log/export copy, database migration or background job.
Internal references and digest remain linkable/sensitive and must not be
published. The pure engine is not an authorization API; any future caller
requires the same authorized projection discipline.

## 5. Replay guarantees and limitations

Identical authorized **selected semantic input sets** at the same explicit
context produce identical JSON/hash. Changed selected configuration, immutable
profile version, evidence set/link, mileage, epoch, eligibility or generation is
detectable. Full serialization, not hash equality alone, is the equivalence
artifact. Returned in-memory inputs can reproduce canonicalization.

This does **not** reproduce a Health calculation, certify source truth, restore
deleted information, prove provenance independence or ensure future source
availability. The loader selects current rows, not historical-as-of rows. Its
caller coordinate cannot turn current catalog/configuration into a historic
pin. No V9 snapshot can be used to impute this manifest.

Unrestricted override values, private narratives and full selected manufacturer
rules are intentionally absent. Their changes need not alter this minimized
hash (component revision may independently change); no future calculation may
treat that as complete-input equivalence. Future required inputs need separately
reviewed typed projection, minimization, pinning and a new schema/normalization
version. Maintenance source versions are `not_selected`, rather than invented
from current source tables; row epochs without columns are `not_recorded`.
Recorded observation/proposal timestamps never become physical measurement
effective times.

## 6. Versioning behavior

Manifest format, normalization semantics and caller interpretation generation
are distinct and hashed. No omitted/default generation is accepted.
`createManifestReadContext` validates and freezes an explicit generation/time,
and the loader requires that process-local capability (a copied/JSON-shaped
context fails). This constructor is server-only, never fed HTTP data.

All manifest/canonical-hash/calculation-generation/authority-state aliases
are denied by the existing Health eligibility command boundary with
`403 HEALTH_ELIGIBILITY_FORBIDDEN`, including null/false. Eligibility-decision
aliases already have that denial; resolved-conflict aliases keep
`403 MEASUREMENT_ADJUDICATION_FORBIDDEN`. Existing configuration/evidence/
odometer denial precedence and immutable-maintenance **409** remain.
Existing preflight paths enforce this before parsing/stripping, malformed
command handling and receipt/hash replay. Only known command envelopes and
migration collections are inspected; no recursive notes/OCR/location guard.

No API representation was added, so OpenAPI/generated artifacts are unchanged.
Generated verification was nevertheless run. No version was added to V9
snapshots, receipts, cache, current/history endpoints, Passport, sale or AI.

## 7. How the 100-bike fixture infrastructure is prepared

`src/test/canonicalManifestFixture.ts` provides
`syntheticManifestInput(stableSeed)` and
`exportCanonicalManifestFixture(stableSeed)`. Export includes fixture version,
stable seed, motorcycle/configuration identities, canonical manifest, hash,
expected semantic eligibility and calculation generation.

Only a nonnegative safe-integer seed is accepted. Identities are generated under
`SEMANTIC_TEST_ONLY`; no arbitrary manifest, file, private database row or
external source can be passed to the exporter. There is no CLI, database/network/
filesystem access, automatic persistence, model score or cohort runner.
**The 100-bike model test was not run; no model outputs were invented.**

## 8. Tests and results

Acceptance coverage:

1. Identical authorized inputs — byte-identical repeated unit and real DB reads.
2. Configuration change — unit hash sensitivity, saved ID/context in real DB.
3. Profile version change — unit sensitivity and actual immutable v1/v2 profile
   instances; adding a newer catalog profile does not retarget an old instance.
4. Evidence set — unit addition; real authorized proof/link and document removal.
5. Mileage context — unit sensitivity and real proposals/current-mileage writers.
6. Eligibility — nullable/adverse semantic state hash sensitivity.
7. Calculation generation — explicit generation changes hash, absent/invalid fails.
8. Reordering — full record/key/set permutation equality.
9. Irrelevant duplicates — exact dedup with adverse same-ID variants retained.
10. Unknown vs missing — distinct cells and hashes, including SQL null.
11. Zero — decimal/date-format equivalence and actual zero install/remove anchors.
12. Conflict — unit preservation, real competing pending proposals, no winner.
13. Deleted/redacted — strict unavailable cells, document DELETE, transfer override
    redaction and active-history correction composition without private prose.
14. Transfer — actual transfer, new epoch, former-owner denial, private proof/link
    exclusion, retained minimized component facts, soft delete and permanent purge.
15. Forged client inputs — all meaningful HTTP command families, nested/malformed
    envelopes, migration collections, null/false and existing old receipt.
16. V9 — frozen engine suite, **complete stored snapshot/category equality**
    including existing fingerprints across new reads; original five file hashes.
17. Replay — real component/mileage/sync/migration retries; receipt/hash mismatch
    and immutable-service precedence; no operation/receipt rewrite.
18. Migration/outbox — actual production migration builder and durable mobile
    sender/journal, both isVerified booleans, linked records, lost acknowledgements,
    compatible receipts, direct new-field 403 and visible old-hash 409.
19. Repeated canonicalization — repeated calls and normalized-input round trip;
    no clock, randomness or input mutation.

Focused/relevant backend command:

```sh
LOG_LEVEL=silent pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/canonicalHealthInputManifest.test.ts src/lib/healthEligibility.test.ts src/lib/measurementAdjudication.test.ts src/lib/odometerAuthority.test.ts src/lib/evidenceAuthority.test.ts src/lib/configurationTruth.test.ts src/lib/privateHistory.test.ts src/lib/clientHistorySync.integration.test.ts src/lib/healthEngine.test.ts src/test/odometer-authority.integration.test.ts src/test/component-response-contract.integration.test.ts src/test/component-lifecycle.integration.test.ts src/test/component-override-policy.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts src/test/phase1-garage-foundation.integration.test.ts src/test/phase7.integration.test.ts src/test/phase8.integration.test.ts src/test/phase9.integration.test.ts src/test/phase17.integration.test.ts src/routes/rideState.integration.test.ts src/routes/aiReceipt.test.ts src/test/ocr-assurance-presentation.integration.test.ts
```

Other checks:

```sh
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/rahal exec tsc --version
pnpm --filter @workspace/rahal run typecheck
pnpm --filter @workspace/history-sync run typecheck
pnpm run verify:generated
pnpm --filter @workspace/history-sync test
(cd artifacts/rahal && pnpm dlx tsx --test lib/historySync.test.ts)
pnpm --filter @workspace/rahal run test:history
pnpm --filter @workspace/rahal run test:maintenance
sha256sum -c /tmp/manifest-boundary-health-before.sha256
git diff --check
```

Mobile compiler provenance: package-local **TypeScript 6.0.3**, not a root
substitute. API/mobile/history-sync typechecks and generated verification
(including library build/typecheck) passed. History-sync **14**, mobile actual
sender/journal **11**, history **5**, maintenance **13** tests passed. Focused
manifest/lifecycle/odometer run: **3 files / 49 tests passed**.
Final combined backend regression: **22 files / 280 tests passed**.
All five byte-identity checks and `git diff --check` passed. Earlier failures
in the new lifecycle fixture (request field/replay expectations and catalog
assignment cleanup ordering) were corrected; the final combined run is green.

Final owning-agent validation also passed: backend build, mobile preview export
(`EXPO_PUBLIC_APP_ENV=preview pnpm --filter @workspace/rahal run build`),
API workflow restart and `/api/healthz` returning `{"status":"ok"}`.
The existing React Native DevTools missing-`libglib-2.0.so.0` warning was nonfatal;
export completed successfully. Zero temporary integration-test databases remain.
No deployment, independent approval or decision-gate closure is claimed.

## 9. Health V9 byte-identical confirmation

All five entries in the parent's
`/tmp/manifest-boundary-health-before.sha256` pass:
`healthEngine.ts`, `healthEngine.test.ts`, `routes/healthIntelligence.ts`,
mobile `context/HealthContext.tsx` and `lib/healthPhase9.ts`.

The manifest is never fed to V9, its cache or its fingerprint. V9 still uses
saved-configuration Maintenance proxies, active history event types, current
mileage, ownership epoch and its existing fifteen-minute bucket. Its synthetic
proxies, formula, weights, categories, version, snapshots and source references
are untouched. Existing history remains stored-result interpretation without
fabricated original configuration.

## 10. Remaining D09 blockers

[D09 §16](health-v2-d09-manifest-privacy-replay-closure-audit.md) remains open:
approved minimized **per-required-input** retention/replay/erasure contract;
pinning all required executable/transform/profile/configuration/source/authority
versions or explicit unavailability; lawful same-/cross-epoch display and replay;
corruption/missing-input/erasure simulations; legal/privacy/security review;
least-privileged replay workers; object/DB/client/operational copy deletion and
actual external backup/provider verification. This in-memory foundation creates
none of those approvals, retention periods or a complete replay bundle.
D03 evidence truth and D10 remain separate dependencies.

## 11. Remaining D10 blockers

[D10 §§16–17](health-v2-d10-compatibility-versioning-closure-audit.md) still
requires approved V9/future-version negotiation and every reader's semantics;
saved-configuration/unknown mismatch handling; compatible generated/mobile/public/
AI contracts and per-version/config/epoch cache/history isolation; actual shipped
client inventory/telemetry, offline/rollback behavior; D09/D07-compatible replay
and privacy; mixed-version adversarial simulation. Existing latest-history,
Passport/sale/AI readers cannot safely imply future-version compatibility merely
because a manifest format is versioned. No future production row is written.

## 12. Remaining D08 dependencies

[D08 §§49–50](health-v2-d08-aggregation-policy-closure-audit.md) require
formally specified candidate models running on the **same sufficiently complete,
authorized, versioned inputs**; D01–D07 physical identity/profile/authority/
incident/sparse-evidence/usage/odometer prerequisites; D09/D10 replay/version
safety; reviewed target meaning, causal independence and attribution;
independent mechanical/domain/statistical review; deterministic multi-bike
simulation and held-out field validation. This minimized fixture preparation
is not a completed simulation, candidate selection or production aggregator.

## 13. Any legacy replay limitations discovered

- A pre-normalization receipt containing now-omitted cached fields retains its
  old request hash. The actual sender surfaces **409**, retains its operation ID
  and blocked operation, and neither acknowledges nor rewrites the receipt.
- Initial direct HTTP submission of forbidden manifest metadata is **403**,
  not silent ignore; compatible old clients already use business allowlists.
- V9's fingerprint is not a full historical manifest. Same-bucket reuse and
  mutable source selection retain their existing limitations; no history repair.
- Maintenance completion's pre-existing snake/camel response mapper mismatch
  and ride-state GET's shared mutation schema (`operationId`/nullable client ride
  ID mismatch) are documented in the preceding eligibility phase and are not
  broadly repaired. The new adapter reads actual SQL fields and explicitly maps
  the proposal pair, rather than trusting those problematic DTOs.
- Legacy numeric-string wire mismatches, default-zero mileage, strong source
  labels and absent row epochs remain limitations, not verified physical facts.
- Immutable profile-version pins do not guarantee every legacy write can replay:
  the existing component trigger still validates present exact-slot assignment
  availability during ownership transfer. Removing a catalog assignment in the
  test fixture before transfer exposed that constraint; fixture cleanup now
  occurs afterward. No transfer/schema behavior was changed.
- The new internal reader is not a historical selector or throughput benchmark.
  It reads the complete chosen minimized collections without silent truncation;
  large-dataset bounds/pagination require a separately versioned completeness
  policy. Entitlement reconciliation remains outside this read-only adapter.

## 14. Explicit confirmation that no V2 formula/scoring was implemented

No V2 formula, score, weights, physical-condition thresholds, wear/lifespan/
failure logic, source-authority promotion, automatic conflict winner, new
production Health version, historical rewrite, private artifact retention,
scientific validation claim or 100-bike model result was implemented.