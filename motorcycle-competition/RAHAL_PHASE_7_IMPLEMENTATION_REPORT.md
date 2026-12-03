# RAHAL Phase 7 implementation report

## Implemented

- Added pure `MaintenanceIntelligenceEngine` calculation code.
- Added strict normalized maintenance rule validation in manufacturer fact
  `valueJson`, with fail-closed handling for corrupt facts.
- Added exact manufacturer/model/year/engine/variant/market/language matching
  (including Phase 5 UNKNOWN semantics), stable normalized `ruleKey`
  source-version selection, provenance, conflicts, break-in, one-time,
  inspection/action, grouped items, OR intervals, reset policies, severe-use
  evidence, and deterministic warning thresholds.
- Added authenticated overview, upcoming, due, history, item detail, and
  completion endpoints under `/api/motorcycles/:motorcycleId/maintenance`.
- Added transactional append-only completion with server mileage ownership,
  operation receipt idempotency, hash mismatch handling, locking, audit event,
  sync change, stale revision/state-token checks, and calculation metadata.
- Added additive migrations `0007_wild_apocalypse`,
  `0008_clammy_silver_samurai`, and `0009_flat_squirrel_girl` with generated
  snapshots.
- Added fully typed OpenAPI paths/DTOs and regenerated React/Zod clients.
- Added `phase7.integration.test.ts`, a disposable real-PostgreSQL A–AP suite
  covering applicability, evidence, calculation, conflict, completion,
  concurrency, ownership, tombstones, and legacy regression behavior.
- Added architecture documentation.
- Addressed the initial architecture review gaps: completion receipts now bind
  owner, motorcycle, action, and request hash after locked authorization;
  Phase 7 records are immutable through garage, sync, and motorcycle tombstone
  paths; theoretical schedules retain missed grid occurrences and advance from
  prior due-event metadata; independent source lineages cannot supersede one
  another by local version number; and the OpenAPI completion/context flow is
  closed with bounded severe-use conditions and explicit applicability.

## Checks run

- `pnpm --filter @workspace/db db:generate` — passed.
- `pnpm --filter @workspace/db phase2:validate` — passed (10 migration
  metadata entries).
- `pnpm --filter @workspace/api-server typecheck` — passed.
- `pnpm --filter @workspace/api-spec codegen` — passed, including
  `repair-zod3.mjs` and workspace library typecheck.
- `pnpm --filter @workspace/api-server test` — passed (39 fast tests).
- `NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run
  --no-cache src/test/phase7.integration.test.ts` — passed (11 tests).
- `pnpm --filter @workspace/api-server test:integration` — passed (41 tests:
  Phase 1, Phase 6, and Phase 7).
- `pnpm --filter @workspace/rahal test` — passed (17 Expo GPS and Phase 7
  maintenance tests).
- `pnpm run typecheck` — passed for workspace libraries, API, Expo, mockup
  sandbox, and scripts.
- The Phase 7 suite includes explicit wrong-language, unavailable-version,
  corrupt-fact, invalid-history/date/mileage, bounded-fact/no-N+1, and
  transactional rollback assertions.
- `git diff --check` — passed.
- `NODE_ENV=test pnpm --filter @workspace/db phase2:test` — not runnable in
  this environment because `PHASE2_TEST_ADMIN_DATABASE_URL` is unavailable;
  `phase2:validate` and migration metadata checks passed.
- Development only: the existing Phase 6 schema was verified, the empty
  Drizzle ledger was baselined at the already-applied `0006` hash/timestamp
  under the project advisory lock, and Drizzle applied only `0007`–`0009`.
- Production was not accessed or migrated.

## Files changed

See the repository diff for the exact generated client and migration files.
The principal hand-written files are:

- `artifacts/api-server/src/lib/maintenanceEngine.ts`
- `artifacts/api-server/src/routes/maintenance.ts`
- `artifacts/api-server/src/routes/index.ts`
- `lib/db/src/schema/rahal.ts`
- `lib/db/migrations/0007_wild_apocalypse.sql`
- `lib/db/migrations/0008_clammy_silver_samurai.sql`
- `lib/db/migrations/0009_flat_squirrel_girl.sql`
- `lib/api-spec/openapi.yaml`
- `docs/phase7-maintenance-intelligence-architecture.md`

## Execution notes

The first targeted execution failed during fixture setup because the fixture
used `MANUAL_UPLOAD` for an `OFFICIAL_SOURCE`; the immutable Phase 5 provenance
trigger correctly rejected it. Fixtures now use `URL_RETRIEVED` with a valid
HTTPS locator, without weakening the trigger or schema. A second execution
also exposed the completion route's read-only Express request query property;
the route now creates a safe request view and the targeted and full suites
pass. Phase 8 and later features and unrelated domain systems were not
implemented.

## Mobile implementation

Phase 7 mobile integration is implemented in:

- `artifacts/rahal/context/MaintenanceContext.tsx`
- `artifacts/rahal/lib/maintenancePhase7.ts`
- `artifacts/rahal/lib/maintenancePhase7.test.ts`
- `artifacts/rahal/utils/maintenance.ts`
- `artifacts/rahal/app/maintenance/[bikeId]/index.tsx`
- `artifacts/rahal/app/maintenance/[bikeId]/[scheduleId].tsx`
- `artifacts/rahal/app/(tabs)/index.tsx`
- `artifacts/rahal/app/bike/[id].tsx`
- `artifacts/rahal/context/GarageContext.tsx`
- `artifacts/rahal/localization/index.ts`

The maintenance test script is `pnpm --filter @workspace/rahal test`, covering
GPS plus the pure Phase 7 persisted-state, generation, cache, severe-context,
outbox, conflict, and bike/event-scope tests. The final verification ran this
script and the recursive workspace typecheck successfully.

The mobile client consumes generated Phase 7 DTOs/functions, keeps
server-authoritative overview/history cache entries per account and
motorcycle, and queues only canonical completion requests. Completion
outbox entries are serialized, durable, retryable, and retain terminal
server conflicts until the rider acknowledges or discards them. Bike,
rule, and event identity are always resolved inside the selected
motorcycle overview. Applicability remains all-UNKNOWN unless all
authoritative dimensions are known. The UI exposes stale/offline state,
provenance, break-in, warnings, conflicts, and localized English, Arabic
RTL, and Turkish actions with accessibility labels.

Garage and maintenance hydration are account-generation guarded: switching
identity synchronously clears account-owned state, rejects late reads/fetches,
and prevents old-account React writes. Cache read/modify/write and outbox
replay have independent serialized owners. Persisted sending entries
normalize to pending on cold start. Severe-use context is bounded,
sorted/deduplicated, persisted as one canonical per-motorcycle set, and
filtered to the API-safe union of current manufacturer-evidenced
`supportedSevereUseConditions` across the overview. The exact canonical array
is reused for both overview GET and completion requests; if a source update
rejects an old condition, the client re-reads without optional context,
updates the persisted selection, and retains the queued completion as a
localized terminal conflict. The client does not calculate intervals or derive
severe-use context from locale/market.

Mobile checks:

- `pnpm --filter @workspace/rahal test` — passed (17 tests).
- `pnpm --filter @workspace/rahal typecheck` — passed.
- `pnpm run typecheck` — passed recursively.
- `git diff --check` — passed.

The three migrations remain separate additive entries: `0007` adds completion
provenance/idempotency linkage, `0008` adds the stable rule key, and `0009`
adds the bounded rule-history query index. They were not squashed into Phase
0–6 history.

The architecture review initially failed on receipt scope, append-only
enforcement, theoretical-grid advancement, cross-source precedence, OpenAPI
parity, and missing replay/immutability/grid regression coverage. Those gaps
are now covered by completion transfer/tombstone tests, garage and generic
sync mutation tests, first-missed/early/late recurring tests, independent and
same-lineage source-version tests, and the expanded A–AP integration suite.
Final disposable integration facts are 41 passing tests (11 Phase 7 tests),
the fast suite is 39 passing tests, and migration validation reports 10
metadata entries with clean rebuild semantics of 10/9.

The second review additionally required canonical severe-use idempotency
hashing, mixed-basis `nextBy` ordering without a fabricated km/day conversion,
real recurring completion and ownership-transfer replay tests, complete legacy
record CRUD/sync coverage, synthetic discrepancy evidence for implicit
cross-source conflicts, and fail-closed theoretical history metadata. These
are now implemented and covered by the passing targeted/full suites.

The final recurrence review now derives the next bounded occurrence from the
maximum numeric occurrence across all matching history, not completion-date
order. Its matching row supplies the reset anchor; equal or earlier dates
cannot rewind sequence state. Duplicate/conflicting occurrence metadata and
malformed numeric keys fail closed, while legacy keys map once to a
non-recursive occurrence-1 baseline. SQL history retrieval is ordered by
completed timestamp and ID for deterministic replay.

The bounded-history follow-up keeps response history capped at 500 while
using one indexed rule-summary query plus that bounded response query for each
calculation load. The summary returns numeric occurrence cardinality/range,
ambiguity flags, and only the newest legacy/max-numeric anchor; it does not
materialize raw history. Multiple legacy rows therefore advance to N+1 using
completed-time/ID ordering, with no per-row or per-rule N+1 queries. Migration
0009 adds the motorcycle/rule history index, and migration validation now uses
10/9 semantics.

The contract-freeze review adds
`supportedSevereUseConditions` to every maintenance item. The pure parser
accepts only canonical API keys, deduplicates/sorts them within the bound, and
fails closed on camelCase or corrupt keys; generated OpenAPI/React/Zod clients
carry the same constraint. PostgreSQL assertions cover dusty/short_trips and
invalid condition facts.

API parsing now rejects malformed severe-use keys and count/length overflow
with `INVALID_SEVERE_USE_CONTEXT` rather than filtering input. After exact
applicable facts are validated, requested keys are checked against the union
of the motorcycle's current schedule and unsupported keys return
`UNSUPPORTED_SEVERE_USE_CONTEXT` across overview, scoped/detail reads, and
completion. Completion hashes and metadata contain only the canonical,
sorted, validated context; a valid key may remain inactive for the selected
item when supported by another current rule.

## Development runtime verification

- API and Expo managed workflows were restarted once after the development
  migrations and came up cleanly.
- The first web preview exposed an auth-identity update loop and then an
  independent maintenance hydration/replay dependency loop. Identity
  broadcasts are now idempotent, token and identity bridge effects are
  separated, hydration uses a stable replay reference, and anonymous starter
  bikes do not call authenticated maintenance APIs.
- After hot reload, a quiet log window showed no repeated API traffic or
  browser errors.
- Final 402×874 screenshot:
  `screenshots/phase7-maintenance-mobile.jpg`.
- The final preview rendered the Home maintenance summary in the fail-safe
  “Schedule unavailable — no verified interval” state. Browser output
  contained only standard Expo/Clerk development warnings.
- Phase 8 and later functionality was not implemented.