# G22-AP01-ENTRY-SAFETY-DOSSIER-v1

Version 1. Final classification: **BLOCKED**. G22 OPEN. A0/A1 PROPOSED_OWNER_APPROVAL_REQUIRED. Static documentary examination only.

## 1. Intended candidate versus runner entry

Accepted candidate source root: docs/health-v9-final-temporal-implementation/b. Existing operation module: artifacts/api-server/src/lib/healthRuntime.ts beneath that root. It exposes capture/current/history operation functions; calling them can access and mutate persistence. It is not a standalone safe qualification runner.

The owner selected the existing native.vitest.config.ts MODEL for static review, not a final entrypoint or invocation. That configuration selects five possible test entry files. Exact selection remains conditional on HEALTH_NATIVE_DIAGNOSTIC; no environment value was read. No final G22 executable entry is approved.

## 2. Entry safety result

| Include condition | Existing entry | Classification |
|---|---|---|
| HEALTH_NATIVE_DIAGNOSTIC catalog | docs/health-v9-native-qualification/catalog-diagnostic.test.ts | UNSAFE_FIXTURE_ENTRY |
| HEALTH_NATIVE_DIAGNOSTIC guards | docs/health-v9-native-qualification/catalog-guards.test.ts | UNSAFE_FIXTURE_ENTRY |
| HEALTH_NATIVE_DIAGNOSTIC occurrence | docs/health-v9-native-qualification/occurrence-diagnostic.test.ts | UNSAFE_FIXTURE_ENTRY |
| HEALTH_NATIVE_DIAGNOSTIC extended | docs/health-v9-native-qualification/extended-native.test.ts | UNSAFE_FIXTURE_ENTRY |
| HEALTH_NATIVE_DIAGNOSTIC otherwise | docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthRuntime.integration.test.ts | UNSAFE_FIXTURE_ENTRY |

All five entries reach phase1Harness: default/catalog/guards/occurrence directly; extended through extendedFixture. No safe non-destructive executable G22 entry was established among those entries. This is a bounded conclusion, not a claim about every file in the repository.

Safest existing **documentary** entry: docs/health-v9-native-qualification/native.vitest.config.ts, read strictly as bytes. SAFE_DOCUMENTARY_ENTRY does not mean invoking Vitest with that configuration is safe. A static-only entry can be described without adding code: read this existing configuration, inspect its declared branches and aliases, and recursively inspect source text without import/evaluation. No new executable entrypoint is invented.

The focused temporal config and its controlled tests were examined as comparators only. They do not supply a complete native G22 runner. DB adapter, application and runtime support modules remain UNKNOWN_ENTRY as standalone invocations. G49 driver is excluded and unsafe because it reaches the extended fixture; no G49 campaign is reopened.

## 3. Exact identities and per-entry fields

G22-AP01-ENTRY-MATRIX-v1.json contains 114 individually classified source entries/supporting importers. Each has exact path, byte count, SHA-256, declared purpose, direct/dynamic imports, createRequire anchors, alias limitations, DB/migration/fixture/seed/clock/policy/HTTP/auth fields, invocation effects, eligibility and evidence strength.

The selected graph and supplemental file identity records in G22-AP01-STATIC-GRAPH-v1.json bind all inspected syntax-edge source/target identities. Extra harness importers in the candidate/native/workspace API trees are a bounded contamination index, not new G22 includes, cases or obligations. Source declarations and potential reachability are not successful effects.

## 4. phase1Harness chain and side effects

Candidate harness: docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts.

1. Direct imports: node crypto, child_process execFileSync and pg. createPhase1Database reads configured connection information only when invoked; none was read during this audit.
2. It rewrites a local URL object to the administrative database and executes CREATE DATABASE for a generated disposable name. Test-mode/name checks do not turn these writes into read-only behavior.
3. It launches pnpm --filter @workspace/db run db:migrate twice against the new database. This follows the workspace migration command, not an assumed candidate migration journal.
4. It inserts catalog_sources, motorcycle_configurations and motorcycle_configuration_sources. These are synthetic fixture catalog facts, not genuine manufacturer provenance.
5. Unless enforceBillingCapacity is selected, it creates a test trigger/function granting fixture entitlement capacity. The primary inspected callers explicitly pass enforceBillingCapacity:true; that bypass branch still exists in the reusable helper and is not omitted.
6. It mutates process-local DATABASE_URL/test-auth configuration and provides HMAC-signed test actor headers. No generated credential or header value was captured. Test principal signing does not prove real ownership or Clerk/provider authentication.
7. On setup failure it attempts database drop and pool shutdown. destroy() ends the application pool, drops the database, closes the administrative pool and restores environment state. These are code intentions, not guaranteed cleanup after every failure; cleanup itself mutates state.

Default runtime test additionally runs candidate additive/cutover SQL in an explicit transaction, installs fixture-specific policy, creates an HTTP server, bootstraps test actors, changes configuration and mocks the clock. Helper functions insert maintenance/subscription data and manufacturer-source/version/chunk/fact records bearing synthetic verification labels. None is legitimate-origin authority.

Extended fixture additionally applies the candidate migration pair, installs fixture policy, creates HTTP actors/server, exposes DB writers and clock-controlled calls, and closes/restores/destroys on cleanup. Extended tests import a TCP terminal relay and controlled observation helpers; a real TCP socket does not establish permissible native provenance or approved T1 behavior.

Graph phase1Harness_import_edges inventories all 101 syntax import edges found in the three explicitly listed trees, with line numbers and source hashes. It is not an unbounded repository-wide search.

## 5. Static graph strength

- 96 source modules traversed in the selected roots and explicitly compared focused roots.
- 575 AST import/re-export/dynamic/require edges, plus five declared include edges.
- All six native aliases recorded, including the drizzle-orm subpath regular-expression substitution. Exact materialized alias targets have fresh SHA-256 identities.
- Type-only edges are identified separately and are not recursively treated as runtime imports.
- createRequire expressions are recorded with their anchors. Native Node require does NOT inherit Vitest aliases.
- Candidate/workspace crossover is explicit, including the qualification adapter, workspace migrationReadiness, lib/db package anchoring and native package paths.
- Unmatched relative paths use a documented filesystem-candidate rule; this is CONDITIONAL_STATIC, not a claim of actual Vite module selection.
- Bare package boundaries, unknown/computed expressions, runtime parser identities and externalization remain explicit. The graph has 86 unresolved/runtime-required edges; no promotion occurs.

Exact graph bytes can be reproduced from source observations, but this dossier does not certify full executable package closure. Installed package names, node_modules links and historical manifests do not establish consumption.

## 6. Runtime-only versus missing documentary facts

Later attestation: actual loaded modules, parser registry, package export/condition behavior, effective auth branch, connection/HTTP paths and installed schema. No runtime fact is supplied by this audit.

Still documentary/unresolved: final launcher/version/invocation, selected include branch, permissible input origin and mechanism boundaries, complete external/workspace dependency closure, computed import resolution, independently frozen expectations and approved T1. Some gaps may be closed by further static work; they are not all declared inherently runtime-only.

Future owner selection must name exact runner/config/entry hashes, selected conditional branch and loader conditions, complete dependency scope, exact legitimate mechanism and no-fixture-origin restrictions, target/actor boundaries and independent reference authority. No current selection can override the observed destructive setup. A new entry or changed runner would require separate authorization; none is proposed as existing.

## 7. Cross-gate and accounting

G49 CLOSED; G11 CLOSED; G23 separate. AP02 schema attestation remains later-only; AP03 is isolated local documentary scope; T1 remains proposed; AP05 remains independent authority. No manufacturer/catalog fixture promotion. No production equivalence.

Source changes = 0; production changes = 0; database operations = 0; tests/qualification = 0; fixtures = 0; commit/push/Main/deploy = 0. Four new documentary artifacts only. No application/config/test module evaluated. TypeScript was used only as a syntax parser. No AP01 PASS, A0/A1 approval or runner authorization.
