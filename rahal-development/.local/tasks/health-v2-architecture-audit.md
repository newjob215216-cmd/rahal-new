# Health V2 Architecture Audit

## What & Why
Produce a code-grounded, read-only design-gate report on Health v9.0.0 after the merged component lifecycle foundation. Establish the exact present calculation and authority boundaries, then recommend a safe future Health/Component Intelligence architecture without changing or silently reinterpreting v9 history. The attached Phase 2 audit brief is the scope and required report outline.

## Done looks like
- The report contains exactly the requested 15 sections, from Current Health architecture through Exact files/modules that would need modification later. Current behavior and proposed behavior are clearly separated, with file/line citations for material current-state claims and explicit 'not implemented' where applicable.
- Every Health input is traced from source table/field through loader transformation, formula, category and overall contribution; formulas, weights, thresholds, caps, recency/mileage decay, evidence deduplication, conflicts, uncertainty, fingerprint, snapshot persistence, routes, and all client/consumer loaders are documented precisely.
- Phase 1 component/profile/configuration/transition/evidence facts are assessed for future integration while predicted wear, observed condition, compliance, evidence quality, coverage, and overall Health remain distinct. The catalog, odometer, evidence, subscription, AI, and historical/version boundaries are audited, including indirect user-confirmed paths and counterexamples where boundaries are imperfect.
- Findings are ranked CRITICAL/HIGH/MEDIUM/LOW with evidence, impact, and a safest future remedy. The target layer diagram, proposed future version identifier (without changing 9.0.0), old-snapshot/profile compatibility, phased modification map, and future test matrix include all scenarios in the brief, including 100+ multi-year synthetic motorcycles.
- No code, tests, schema/migrations, Health calculation, AI, subscription, UI, or component wear implementation is changed. The output is the report for review before any implementation.

## Out of scope
- Implementing wear algorithms, new Health scores, migrations, product UI, AI changes, subscription changes, or changes to odometer authority.
- Retroactively recalculating/mutating historical Health snapshots or treating legacy parts as verified installed components.
- Choosing a final numerical v2 scoring formula before the design gate is reviewed.

## Steps
1. **Trace v9 end to end** — Audit the pure calculator, maintenance and history loaders, routes, persistence, snapshot/fingerprint rules, API/client consumers, and tests. Build an explicit table for each input's table/field, mapping, formula, and resulting contribution, distinguishing absent data from neutral or positive evidence.
2. **Audit component and catalog boundaries** — Verify Phase 1 instance/transition/profile/configuration/evidence invariants, the legacy-parts boundary, and the present request-driven maintenance applicability versus persisted exact configuration. Evaluate a reusable profile-based Component Intelligence Engine and the effects of OEM/aftermarket, unknown fitment, missing/conflicting evidence, variant/market/year/engine/language, and profile version changes without implementing it.
3. **Audit authority and provenance** — Trace current mileage plus events/correction proposals, rides and maintenance mileage; compare Health's actual mileage authority with the desired future authority. Trace maintenance verification, OCR evidence tier, workshop/manufacturer/system/owner/unknown provenance and where the current Health adapter loses precision; separately trace subscription gates and AI read/write or user-confirmed indirect paths without assuming they are harmless.
4. **Design history-safe architecture** — Specify boundaries and data flow for Health Engine, Component Intelligence, Evidence/Confidence, Catalog Context, History, Odometer Authority and Snapshot/Version layers with AI outside calculations. Separate factual condition from confidence/coverage/uncertainty, propose insufficient-evidence handling and independent public coverage, and specify immutable historical interpretation across replacement, profile revisions and calculation versions.
5. **Report findings and verification plan** — Deliver the brief's 15-section report with severity-ranked weaknesses, a proposed future version identifier, exact later-change modules, migration/compatibility considerations as proposals only, and a test matrix for deterministic runs, lifecycle/replacement, OEM/aftermarket, missing/conflicting evidence, context, mileage, history, invalidation, subscription/AI isolation and multi-year simulations. Check each current-state assertion against code and label design recommendations as recommendations rather than existing behavior.

## Relevant files
- `attached_assets/Pasted-RAHAL-PHASE-2-HEALTH-ENGINE-V2-ARCHITECTURE-AUDIT-IMPOR_1790579718764.txt`
- `artifacts/api-server/src/lib/healthEngine.ts`
- `artifacts/api-server/src/routes/healthIntelligence.ts`
- `artifacts/api-server/src/routes/maintenance.ts`
- `artifacts/api-server/src/lib/maintenanceEngine.ts`
- `artifacts/api-server/src/lib/maintenanceCommand.ts`
- `artifacts/api-server/src/routes/components.ts`
- `artifacts/api-server/src/routes/motorcycleCatalog.ts`
- `artifacts/api-server/src/routes/garage.ts`
- `artifacts/api-server/src/routes/ride.ts`
- `artifacts/api-server/src/routes/sync.ts`
- `artifacts/api-server/src/routes/ai.ts`
- `artifacts/api-server/src/lib/aiGrounding.ts`
- `artifacts/api-server/src/lib/aiCredits.ts`
- `artifacts/api-server/src/lib/garageAccess.ts`
- `artifacts/api-server/src/routes/billing.ts`
- `lib/db/src/schema/rahal.ts`
- `lib/db/migrations/0012_phase9_health_snapshots.sql`
- `lib/db/migrations/0036_authorized_health_snapshot_purge.sql`
- `lib/db/migrations/0047_phase1_garage_data_foundation.sql`
- `lib/db/migrations/0057_component_lifecycle.sql`
- `lib/db/migrations/0058_component_lifecycle_hardening.sql`
- `lib/db/migrations/0060_component_override_layers_and_transfer_privacy.sql`
- `docs/component-lifecycle.md`
- `artifacts/rahal/context/HealthContext.tsx`
- `artifacts/rahal/lib/healthPhase9.ts`
- `artifacts/api-server/src/lib/healthEngine.test.ts`
- `artifacts/api-server/src/test/phase9.integration.test.ts`
- `artifacts/api-server/src/test/component-lifecycle.integration.test.ts`
- `artifacts/api-server/src/test/phase1-garage-foundation.integration.test.ts`
- `lib/api-spec/openapi.yaml`
