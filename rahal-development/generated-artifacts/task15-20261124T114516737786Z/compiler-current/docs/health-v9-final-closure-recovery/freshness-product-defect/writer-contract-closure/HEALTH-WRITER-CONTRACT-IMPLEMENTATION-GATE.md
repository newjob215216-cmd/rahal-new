# H4 — future implementation gate

**NOT AUTHORIZED. Decision B.** The brief forbids implementation regardless of result. No migration, workflow, application or qualification is started.

## Required design gate before implementation authorization

1. Review the exact source-derived A roster and one order; approve relation-wide contention costs explicitly. The O gate serializes all owner-state DML, output gates all X/C DML, and K gate catalog writes. These are not per-motorcycle availability guarantees.
2. Decide whether the demanded closure is Health-relative safety or the brief's stronger full IN-CONTRACT acyclic graph. This report follows the latter and therefore does not hide R1.
3. Resolve R1 through the proposed owner-before-raw-receipt change in live sync/clear/ride, or prove another narrow common boundary. Preserve hashes/receipt keys, denial precedence, idempotent replay, clear epochs, transfer privacy and odometer authority.
4. Expand and check the **changed** receipt/owner graph, including cross-owner transfer and background cleanup. It is not enough to state “owner-first” without showing real insert/FK prefixes.
5. Confirm all output-producing Health paths use exactly one protected action; old executable output issuers are drained or rejected by supported storage/issuer cutover. A no-op route-local advisory key is not rollout isolation.
6. Supported native schema/trigger/index/default/rule and issuer admission must fail closed on unsupported behavior. Source-level proof is not runtime attestation; actual native qualification remains separate.

## Exact candidate production scope — proposal only

Paths relative to `artifacts/api-server/src/`. Existing versus new matters:

| Production path/function | Future work if separately authorized |
|---|---|
| Existing `routes/healthIntelligence.ts`: `loadCalculation`, `calculateAndPersistUnshared`, `calculateAndPersist`, current/categories/explanation/recalculate/history handlers | Connect all output paths to protected source-frame/capture-current actions; eliminate old stale persistence route. Keep V9 calculator and DTO/history/version behavior frozen |
| Proposed new `lib/healthProtection.ts`: `protectHealth`, `assertCanonicalStorage` | Replace target-first review candidate prefix with the single order, G_O/G_X/G_K and complete source rows. Include owner-state FK support and category/owner unique-index/trigger assumptions, not only snapshot arbiter checks |
| Proposed new `lib/healthPhaseActions.ts`: `createHealthActions` authorize/collect/capture/current/history/bootstrap | Apply identical protection order to source phases; keep provisioning outside them; equality before lookup/arbitration; no Health acquisition of credit/proposal/workshop/outbox rows |
| Proposed executor/admission modules from prior temporal package (`healthPhaseExecutor.ts`, `healthLiveAdmission.ts`, `healthRuntime.ts`) | Integration only with frozen temporal/terminal rules, no redesign. One retained phase connection, exact admitted C0/C*, supported scope validation |
| Existing `routes/sync.ts`: `claimSyncOperation` callers in `/sync/mutate` and `/sync/clear` tx callbacks | **Design candidate, not approved change:** owner acquisition before raw receipt claim, preserve evidence/authority validation and replay contracts; avoid duplicate incompatible initialization |
| Existing `routes/ride.ts`: ride command tx at 140 | Same narrowly proposed owner-before-raw-receipt ordering; preserve P-before-existing-session and mileage update semantics |
| Existing `lib/garageAccess.ts`: `lockGarageOwner`, `reconcileGarageClassifications`, `resolveAccessibleMotorcycle` | Read dependencies only. Do not silently globally replace the shared helper. Health gets its own gated prefix; reconciliation limited to already protected rows/columns |
| Existing `routes/maintenance.ts`, `lib/maintenanceCommand.ts`, `routes/account.ts` import | No default changes. Regression coverage for O→receipt and legacy updates; any later change requires separate named scope |

No universal gateway, global configuration, provider architecture, identity/odometer/scoring rewrite or all-writer rewrite. Existing proposed identity schema cutover remains a separately authorized prerequisite; **this H4 work neither adds nor executes a migration**. New module names above are proposed production destinations; files under prior `docs/.../b/` are documentary, not production implementation.

## Future tests and native qualification — NOT EXECUTED

| Scope | Required future evidence |
|---|---|
| `src/test/phase9.integration.test.ts` and proposed dedicated Health writer-boundary integration test | Every A roster path; old output path rejection/drain; real C0 change then C* rejection; atomic complete X/C; exact epoch/context/T; STORED/LIVE_ONLY |
| `src/test/phase1-garage-foundation.integration.test.ts`, component lifecycle suite | Live account import record downgrade; all-owner classification promotion; component helper access mutation without component scoring; evidence/authority denial precedence |
| Real sync/ride/maintenance command suites and offline serializers | Exact raw ID equal to `maintenance-complete:<bike>:<op>`; mutate/clear/ride replay; no owner/receipt inversion; no double mileage; preserve prior validation/hash semantics |
| Native owner gate | Existing/absent O, pending unique/FK claim, tuple-only reader, U KEY SHARE→upgrade conflict, different owners. Identify actual conflict statement and rollback outcome |
| Native source gates | Existing edits, insert/reparent/delete, entire owner population, M summary and H outside-window corrections; K new matching fact/activation/import retirement |
| Native output gates | C-before-X exclusion, same-key/different UUID, PK/category uniqueness, immutable winner reader, purge P-first schedule, old issuer ordinary DML; winner epoch/format/category completeness |
| Native full graph | R1 schedule before/after the proposed narrow writer change; cross-owner transfer and all receipt issuer families; prove full remaining graph, not only Health-relative failure |
| Maintenance/terminal qualification | Existing authorized isolated campaign only; no new provider fence or invented timeout. Authoritative cleanup versus UNKNOWN; no hidden retry/retiming |

All native work requires later explicit authorization, isolated supported database selection, actual enabled immediate constraints and accepted schema/issuer manifest. Record statement/transaction timeline, exact SQLSTATE, both possible victims, rollback/COMMIT facts and target output counts. Controlled conflict is the expected scenario outcome, not a numerical calculator PASS.

## Protected files and rollback criteria

All pre-existing inventoried files are protected during H4. The final file-integrity check covers their SHA256 values, including all previous design packages. Core calculator, Option B policy, terminal/timestamp packages and G11/G49 remain unchanged. Selected exact SHA256 values are listed below after documentary verification; the full in-memory baseline covers the entire inventoried set, not merely this list.

| Workspace-relative protected path | SHA256 at H4 entry |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de` |
| `artifacts/api-server/src/routes/maintenance.ts` | `e3d9e9cfd8d989940fcc1e69a9039ec84801b52dcf14361940b05c9c6625a242` |
| `artifacts/api-server/src/lib/maintenanceEngine.ts` | `93e99242ba77a99fbaafe5d4d57a4e6b3d0c743d55eda2315d8a9ee80463f639` |
| `artifacts/api-server/src/lib/maintenanceCommand.ts` | `7c37c1fe06f5eb3b4f015dc834d9f5b16dd33146c25fb448bfd2b51de7f42890` |
| `artifacts/api-server/src/routes/sync.ts` | `62f23f4e6dc9c424b8557f8cea9a9c9b6ce828fb3500c9a12b1e0b6ab78fbe4d` |
| `artifacts/api-server/src/routes/ride.ts` | `09fd80600fa9a9c002c88cc0529d4c4931cac5bcf5777fc780a562957c3b3a20` |
| `artifacts/api-server/src/lib/garageAccess.ts` | `b020b52fdb3bebbc424fd0a06170d37f17800d9bff63539822062f3175b1b5e2` |
| `lib/db/src/schema/rahal.ts` | `e79ef15bbfb684085af168e7d2440a2cf7cdd120b2a049b37854d5035d0698eb` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

Any future authorized implementation must compare a fresh protected baseline and stop on unscoped changes. Stop/rollback the proposed release if any stale admitted snapshot, partial category commit, unauthorized epoch/access response, new unsupported issuer/constraint behavior, unintended waiting acquisition, unresolved R1-equivalent cycle, or protected calculator/authority change is found. Return to the prior qualified release through separately approved rollback; do not mutate old snapshots to repair a failed rollout. Unqualified current stale path is not thereby declared a safe fallback.
