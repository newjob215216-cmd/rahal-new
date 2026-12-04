# Candidate scope — not authorization

All paths below are proposed later edits/additions. Protected numerical behavior stays unchanged.

| Production path | Exact responsibility |
|---|---|
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `loadCalculation`, `calculateAndPersistUnshared`, `calculateAndPersist`, `persisted`, `handleCurrent` and four response projections as specified in terminal design |
| `artifacts/api-server/src/lib/healthTimestampAdmission.ts` (new) | `admitHealthTimestamp`, `assertHealthTimestampProfile`: origin-bound validation preserving approved precision/spelling |
| `artifacts/api-server/src/lib/canonicalHealthIdentitySchema.ts` | Ownership/direct-evidence raw-origin admission seam and proof schema only; no identity membership or global decoded-Date policy changes |
| `artifacts/api-server/src/lib/canonicalHealthIdentity.ts` | `canonicalHealthIdentity`: validate approved raw/JSON/synthetic origin cells against capture receipt, retaining byte encoding/domain and historical decoded-Date behavior |
| `artifacts/api-server/src/lib/healthPhaseExecutor.ts` (proposed active module) | Adapt review-only `ownedHealthPhase`, receipt construction, explicit isolation, terminal ACK authority and lease disposal; do not copy wholesale |
| `artifacts/api-server/src/lib/healthSourceProtection.ts` (new) | `acquireHealthSourceProtection`: exact native resource protocol, withheld from activation until unresolved implicit ordering is closed |
| `artifacts/api-server/src/lib/healthLiveAdmission.ts` (proposed active module) | Protected immutable frame/C0 receipt, C* equivalence and dependency-local metadata admission |
| `artifacts/api-server/src/lib/healthTerminalRelay.ts` (new) | Discriminated terminal-to-HTTP projection and late-delivery guards shared by all ingress routes |
| `lib/api-spec/openapi.yaml` | Health result disposition and explicit failure/UNKNOWN schemas, then regenerate only affected API bindings in a later authorized task |
| `artifacts/rahal/context/HealthContext.tsx`, `artifacts/rahal/lib/healthPhase9.ts` | Explicitly handle new disposition/UNKNOWN without stale success or automatic retry; exact generated-client file list must be resolved before activation |

No general change to `routes/maintenance.ts`, ordinary database pool/Drizzle decoder, ride/ownership/catalog writers or AI is authorized by this scope. If source-frame extraction needs a loader export, limit it to Health-specific extraction with unchanged selection and formulas; no maintenance engine edits.

## Schema impact

Timestamp and terminal remedies alone require no timestamp column type/precision change. Option B storage cutover is an existing prerequisite, not silently assumed active. Review-only `b/lib/db/migrations/0064_health_identity_format_additive.sql` adds LEGACY-default identity_format and checks; `0065_health_identity_format_cutover.sql` separates legacy and epoch/format-aware canonical unique indices then removes default. Neither is executed or authorized here. No backfill/retiming/recalculation of history. Actual production migration numbering and compatibility issuer drain must be verified before a later cutover; do not blindly copy these filenames over existing migrations.

## Exact required verification scope

Add future tests (not now): `healthTimestampAdmission.test.ts` for raw/JSON/decoded/derived origins, offsets, six digits, invalid/infinite values, session receipt mismatch and no new identity fields; `healthSourceProtection.test.ts` for full resource membership and refusal of partial capture; `healthTerminalRelay.test.ts` for all terminal/disposition/error combinations. Add native integration scenarios to a dedicated `healthFreshness.integration.test.ts`, not the protected calculator test.

Native barriers: before/after capture, after each source acquisition, final C* read, lookup, unique arbitration, first snapshot write, last category write, COMMIT send/ACK, ROLLBACK send/ACK, late acquisition/query callback. Exercise all 22 attacks in the adversarial document plus unchanged/revision-only controls, repeated canonical same-T reuse, older-instant LIVE_ONLY, full category atomicity, no-response and transfer privacy.

Protect byte-for-byte `artifacts/api-server/src/lib/healthEngine.ts` and `healthEngine.test.ts`, all historical snapshot data and prior evidence/documents. No protected file requires change. Preserve G11/G49, Option B, 9.0.0 and AI boundaries.

Before implementation baseline hashes must cover protected files and candidate-to-active deltas; requalify producer/unit contracts, isolated native terminal/lock tests, then separately authorized broader qualification. Population/catalog/final adversarial remain stopped/not started now.

Rollback/stop criteria: any numerical drift, canonical precision collision, omitted source, stale/partial output, unknown promoted to success, cross-epoch disclosure, unbounded lease lifecycle, incompatible old writer or unproved lock cycle. Stop rollout; do not revert to an incompatible binary after canonical cutover or mutate history to make tests pass. The unresolved lock proof and generated-client/cutover inventory prevent this scope from being an authorization package.
