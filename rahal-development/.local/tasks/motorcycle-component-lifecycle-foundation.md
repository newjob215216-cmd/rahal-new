# Motorcycle Component Lifecycle Foundation

## What & Why
Add an authoritative, additive component-instance and reusable profile data foundation for motorcycles. Today `parts` is a generic editable child record (name, brand, part number, optional installation data); it cannot distinguish active from replaced components or establish fitment, OEM status, profile version, or evidence. Keep the existing parts and maintenance contracts working while introducing explicit, auditable lifecycle facts. This is data/API work, not a wear calculation or UI redesign.

## Done looks like
- An authenticated owner can create a component instance, activate it, remove it, and replace it; each operation preserves a reconstructable timeline, rejects conflicting active occupants of the same motorcycle slot, and does not change another motorcycle's data.
- Components expose typed type/slot, active state and installation/removal facts, OEM/aftermarket/unknown, explicit-or-unknown fitment with provenance, evidence, maintenance-event relation, and the assigned immutable profile version when known; unknown values remain unknown.
- Catalog configuration associations select reusable, versioned component profiles and optional parameters only for an explicitly identified exact configuration. Existing legacy bikes and generic parts continue to read/write unchanged, with no invented lifecycle backfill.
- History includes component installation/removal/replacement from authoritative lifecycle records without a second editable history store. Existing sync clients remain compatible; Health v9.0.0, AI write permissions, subscriptions, and the UI are unchanged.
- Focused migration, API, concurrency, ownership, History, sync compatibility, and regression tests pass; executor reports files/routes/migrations/tests/results and unresolved risks.

## Out of scope
- Wear formulas, Health weights/scores/snapshots, AI behavior or write authority, subscription logic, UI redesign, broad maintenance-context rewrites, inferred fitment, automatic promotion of legacy `parts`, or a new odometer authority.

## Proposed schema and migration
- Add an extensible component-type taxonomy (stable keys, not a fixed enum of examples), immutable/versioned reusable component profiles with structured and validated units, input declarations, baseline parameters, evidence requirements, uncertainty, source references and override policy; keep these separate from existing `motorcycle_knowledge_profiles` (those are configuration knowledge records, not component wear profiles).
- Add exact-configuration-to-component-profile assignments keyed by existing `motorcycle_configurations` ID plus component type/slot and profile version, with explicitly sourced fitment and bounded parameter overrides. Never match on similar names or treat `UNKNOWN` dimensions as wildcards; absence means unknown, not compatible. Define deterministic precedence: immutable profile baseline, exact configuration assignment, then explicitly attributed instance override (if permitted), without evaluating formulas.
- Add motorcycle-owned component instances keyed by ID, motorcycle and explicit slot; nullable install/remove dates and mileage, brand/part number, OEM classification (`OEM`/`AFTERMARKET`/`UNKNOWN`), fitment status/provenance, source, optional maintenance-record link, and a snapshotted profile ID/version. Distinguish staged/current/removed states without inferring a date or mileage from old parts. Enforce one current instance per motorcycle+slot with a partial unique index; explicit distinct slots handle multiple tires/brake sets. Add check constraints for nonnegative mileage, temporal ordering when both endpoints exist, valid state transitions, and same-motorcycle associations where references cross tables.
- Add append-only lifecycle transition/audit records (actor, operation ID/hash, before/after state, occurred-at, supplied effective date/mileage and evidence references) while storing only the current lifecycle projection on the instance. Link component evidence to existing `motorcycle_evidence`/`motorcycle_evidence_links`, checking owner and motorcycle match; AI-extracted information is never promoted to verified evidence. Use a new additive migration after the current latest migration, matching Drizzle schema and migration journal conventions. Do not mutate/backfill `parts`; optionally expose a read-only legacy/unclassified view, never claim legacy rows are active.

## Proposed API, validation, and History
- Add owner-scoped component list/detail and command endpoints for create, activate, remove and atomic replace, plus read-only profile/assignment lookup as needed. Define request/response schemas in the OpenAPI spec and generated typed client/Zod contracts. Commands have allowlisted fields, bounded strings/JSON, valid type+slot and dates/mileage, explicit source/provenance, operation-id idempotency and revision/conflict behavior; lock the bike/slot and transact replacement (remove old + activate new + transition log + audit) so races cannot create duplicate occupants. Reject foreign motorcycle, evidence, maintenance record, configuration or profile references without leaking their existence; apply existing garage access/ownership boundaries.
- Use persisted `configurationId` and its exact market/variant/engine/language context for new fitment/profile decisions. The existing maintenance loader currently takes variant/market/language from request query parameters; document that gap and avoid changing its unrelated calculation flows in this phase unless a narrow, regression-tested change is clearly safe. Installation/removal mileage is a reported fact, not a write to `motorcycles.current_mileage`; allow unknown, validate against authoritative mileage policy, optionally reference an existing same-bike mileage event/evidence, and do not promote pending corrections or observations to odometer authority.
- Extend composed History's authoritative-source query, event DTO, filters and summary for component lifecycle transitions with stable IDs and provenance; keep legacy `PART` and `MAINTENANCE` events and avoid duplicate synthetic events for the same operation. Do not write to the manual History event table. Keep generic `parts` and `/sync/mutate` legacy part semantics unchanged; choose a forward-compatible component sync read/change contract only after verifying client behavior with unknown entity types, and route component writes through dedicated transactional commands rather than generic mutable child CRUD. Cover deletion/garage clear, ownership transfer, account erasure and privacy-safe projections so new rows neither leak nor strand foreign-owner references.

## Legacy migration strategy
- Schema-only forward migration: retain all `parts`, `maintenance_records.parts_used`, existing routes, sync payloads and freeform motorcycles. No automatic creation of active instances, replacements, fitment, OEM status, or profile assignment. A future explicit, owner-confirmed import can map a legacy part into a component instance, recording the original part ID and truthful provenance; that import is not implemented here.

## Test plan and risks
- Test staged creation, activation, removal, atomic replacement, retry/idempotency and concurrent same-slot conflicts; timeline preservation and event ordering; OEM and fitment unknown-versus-explicit states; profile version/override precedence and exact market/variant isolation; cross-owner/cross-bike evidence and maintenance FK rejection; ownership transfer/clear/erasure; legacy parts CRUD and sync pull/mutate compatibility; composed History filters/detail/summary; unchanged Health v9.0.0 outputs, no AI write path, and no entitlement-induced fact mutation. Run migration/schema verification, generated-contract verification, typechecks and focused existing integration suites.
- Risks to resolve before coding: exact slot vocabulary for multi-position components, profile parameter/override schema, safe treatment of previously collected evidence on ownership transfer, and old-client response to new sync entity types. If any cannot be made explicit and compatible with existing contracts, stop and report the decision instead of assuming it.

## Steps
1. **Inspect and finalize contracts** — Confirm actual parts, catalog, evidence, maintenance, mileage, history, sync, transfer, deletion and test behavior; settle slot keys, profile parameter validation, lifecycle transitions and sync compatibility before making changes.
2. **Add additive data foundation** — Create migrations and typed domain schemas for taxonomy, immutable profile versions, exact-configuration assignments, component instances and auditable transition/evidence links with database-backed integrity and no legacy backfill.
3. **Implement scoped commands and reads** — Build owner-authorized, validated, idempotent create/activate/remove/replace flows with transaction/locking, profile selection and explicit fitment; publish typed API contracts while preserving generic parts and old sync commands.
4. **Integrate History and lifecycle boundaries** — Compose new transition events into History and handle transfer, garage deletion, clear, account erasure and sync behavior without introducing another History authority or leaking private evidence.
5. **Verify and report** — Add focused tests and run relevant checks; report changed files, migrations, routes, tests/results, unresolved risks and explicit confirmation that Health calculation and AI write authority were not changed.

## Relevant files
- `attached_assets/Pasted-RAHAL-PHASE-1-MOTORCYCLE-DATA-FOUNDATION-COMPONENT-LIFE_1790573655791.txt`
- `lib/db/src/schema/rahal.ts`
- `lib/db/src/schema/index.ts`
- `lib/db/migrations/0047_phase1_garage_data_foundation.sql`
- `lib/db/migrations/0056_offline_saved_ride_deletion_events.sql`
- `lib/db/migrations/meta/_journal.json`
- `artifacts/api-server/src/routes/garage.ts`
- `artifacts/api-server/src/routes/motorcycleCatalog.ts`
- `artifacts/api-server/src/routes/maintenance.ts`
- `artifacts/api-server/src/routes/history.ts`
- `artifacts/api-server/src/routes/sync.ts`
- `artifacts/api-server/src/routes/ownership.ts`
- `artifacts/api-server/src/routes/account.ts`
- `artifacts/api-server/src/lib/syncPrimitives.ts`
- `artifacts/api-server/src/lib/maintenanceCommand.ts`
- `artifacts/api-server/src/lib/healthEngine.ts`
- `artifacts/api-server/src/app.ts`
- `lib/api-spec/openapi.yaml`
- `lib/history-sync/src/index.ts`
- `artifacts/rahal/context/GarageContext.tsx`
- `artifacts/api-server/src/test/phase1-garage-foundation.integration.test.ts`
- `artifacts/api-server/src/test/phase15.integration.test.ts`
- `artifacts/api-server/src/lib/clientHistorySync.integration.test.ts`
- `scripts/verify-migrations.mjs`
- `scripts/verify-generated.mjs`
