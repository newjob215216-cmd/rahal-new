# Controlled local CI stabilization — Owner review required

## Outcome

Local source implementation only. No commit, push, GitHub Actions dispatch, deployment,
production migration, API restart, live RAHAL database/R2 access, U2 qualification,
U2 closure or U3/U4 activation was performed.

This is NOT a repository-wide PASS. Seven of eight integration commands passed;
the remaining command has 11 failed and 121 passed tests. The mobile typecheck
cleared all 100 original diagnostics. API-wide typechecking and generated-output
freshness remain unsuccessful. Strict byte-for-byte Git index preservation also
cannot be certified: see the preservation exception below.

Original source: branch chore/dev-workspace-auth-hardening,
HEAD 9eaf34b04853aa0b810fd19f18ab9bd8af6b35d4,
tree 4b8c826fb396dcb9f421ffd328515860cb2bcbb8.
Protected remote Main: f53eabb3c6a552b603d9d169a146281a765d2f86.

## Changes grouped by finding

1. Generator safety: scripts/verify-generated.mjs now copies the spec, package
   metadata, configuration, mutator and repair inputs into temporary directories.
   It validates before invoking Orval, executes Orval and repair hooks only in
   scratch, compares missing/extra/changed output, and cleans scratch in finally.
   The CLI refuses a generated baseline that differs from committed HEAD.
   scripts/validate-openapi.mjs uses Orval's own installed YAML parser and Scalar
   validator, and rejects external references rather than fetching them.
   Four new regression tests cover malformed OpenAPI, generator partial failure,
   missing/extra/changed detection and matching output. Tracked output is never
   refreshed by this verifier.
2. OpenAPI: only the two malformed response descriptions were quoted. Their
   strings, routes, response codes and semantics were not changed.
3. Lint: expo-location explicitly declares eslint 8.57.1, compatible with its
   existing legacy Expo configuration and TypeScript ESLint peer range. The
   initial attempted config-subpath correction was disproven by the package
   exports map and reverted; .eslintrc.js is byte-identical to baseline.
   react-hooks 7.1.1 imports zod-validation-error/v4 but its declared range also
   admits incompatible 3.x. A selector-scoped override pins that dependency to
   4.0.2; Zod itself stays at 3.25.76. No lint rules or source formatting changed.
4. Native typing: childEnvironment.node.ts asserts only the ProcessEnv API
   boundary imposed by Expo's ambient required NODE_ENV. All eleven environment
   objects retain exactly their explicitly supplied keys; neither inherited
   variables nor NODE_ENV were added. The helper has a focused regression test.
5. Journal: the selected persistent row is narrowed at the existing journalImage
   validation boundary. Exact column validation and journal value validation are
   unchanged; no database schema or persistence behavior was changed.
6. SQLite tests: the refusal getter has an explicit function contract and throws;
   numeric O_RDONLY|O_NOATIME flags are applied by openSync, with readFileSync(fd)
   and finally closeSync; corrupt patch fixtures have an explicit FixtureRow[]
   type. Assertions and numeric no-atime intent remain intact.
7. Ride types: the three total keys have an explicit shape, retaining the same
   values and iteration order; readonly fixture omission uses destructuring.
8. Auth: withIsolatedFixtureAuth bypasses only external identity middleware when
   NODE_ENV=test, a process-local fixture secret exists, and neither deployment
   flag indicates a deployed runtime. Route authorization and signed HMAC
   verification remain enabled. Deployment gating also protects the route-level
   fixture identity path. Malformed non-hex signatures are refused. Production
   still invokes external auth; no live Clerk credential was introduced.
9. CORS: a test-only helper temporarily establishes the existing exact published
   test origin and restores the previous setting on success or failure. Production
   origin logic is unchanged. The helper refuses deployed/non-test processes.
10. Native inventory: only support_sha256 in scripts/ci/commands.json was corrected
    to 39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621.
    Owner confirmation: attached A34 directive section 2, also reaffirmed by the
    current authorization. No support artifact, native binary or runtime guard
    was replaced.

changed-files.json and SOURCE.diff give the exact 22 modified and eight new
Git-visible paths. source/ and before/ contain complete changed files and their
HEAD before-images; new files have no before-image. Two ignored engineering
memory notes about dependency-installation preservation are supplied separately,
not counted as Git-visible source changes.

## Validation results

Raw .log files and matching .json command receipts are authoritative.
No failed integration command was retried.

| Check | Result |
|---|---|
| Generator preservation | 4 tests passed |
| OpenAPI validation | exit 0, Orval's validator |
| Isolated Orval/repair verification | exit 1: 0 missing, 22 extra, 4 changed generated outputs |
| Tracked generated-file preservation | all 558 files remain byte-identical to baseline |
| Exact expo-location lint command | exit 0: 0 errors, 133 warnings |
| Library project typecheck | exit 0 |
| Mobile package typecheck | exit 0: all 100 original diagnostics cleared |
| API package typecheck after library build | exit 2: 846 diagnostic entries |
| Test-auth isolation / CORS boundary | 10 tests passed |
| Native environment key minimization | 1 test passed |
| Ordinary pure journal/SQLite fixtures | 64 tests passed, no native qualification |
| Ride intelligence regressions | 39 tests passed |
| Complete CI tooling regression | 48 tests passed |
| Seven-skill mirrors | 7 exact matches |
| Scoped source manifest | exact match: 0 added/removed/changed |
| git diff --check | exit 0 |

The 100 original diagnostics were reported in artifacts/rahal. The first repaired
mobile check found two newly introduced duplicate-import errors, which were
corrected; the final check has zero. Original CI recursive typechecking had
stopped before proving the complete API result. An early direct API check also
used stale library declarations; building library projects reduced that result
from 968 to 846 entries. The remaining entries are in unchanged source and
archived/protected Health imports, including TS6059 files outside rootDir,
missing declarations/modules and cascading parameter types. Their complete
baseline reproducibility is not established; do not call them all newly caused,
or all proven pre-existing. No API compiler exclusions or Health files were
changed to suppress them. api-typecheck-built.log contains every diagnostic.

The generated freshness mismatch is not suppressed and generated output was NOT
refreshed. isolated-generation-final.log lists every extra/changed file. A
separate authorized generated-client refresh/review is required before claiming
this check green.

### Dependency setup evidence and limits

All intermediate failed commands were retained, not overwritten. An initial
offline install recreated node_modules but lacked a cached S3 SDK tarball;
subsequent checks could not execute their actual tools. These are dependency
setup failures, not application test results. A successful online frozen
installation restored the tools. The lint export-path experiment was reverted.
Later lint runs exposed the real react-hooks /v4 dependency mismatch. CI's
default frozen install rejected the new override until the authorized lockfile
was updated explicitly. No integration test was run in those failed setup
attempts; each of the eight actual integration commands ran only once.

The lockfile adds the ESLint dependency graph and the scoped validation-error
override. pnpm also rebound transitive TypeScript peer contexts (including
Orval/Expo script contexts) to the already installed 6.0.3. Root TypeScript
5.9.3 and mobile TypeScript 6.0.3 direct declarations and versions were NOT
downgraded, replaced or globally relaxed. dependency-review.json records these
peer-context changes explicitly; they are not represented as only a one-line
lockfile addition. Owner review should include their scope before committing.
No unrelated package-version upgrade is being claimed as a necessary fix.

## Eight integration commands — one actual attempt each

All commands have prefix: pnpm --filter @workspace/api-server run

| Command | Exit | Passed | Failed | Duration seconds |
|---|---:|---:|---:|---:|
| test:integration | 1 | 121 | 11 | 66.554 |
| test:integration:phase14 | 0 | 13 | 0 | 8.621 |
| test:phase15 | 0 | 27 | 0 | 11.158 |
| test:phase16 | 0 | 19 | 0 | 7.688 |
| test:phase17 | 0 | 43 | 0 | 10.019 |
| test:phase18 | 0 | 7 | 0 | 12.298 |
| test:knowledge | 0 | 31 | 0 | 9.118 |
| test:integration:curated-catalog | 0 | 4 | 0 | 7.898 |

Infrastructure: a new local PostgreSQL 16.10 cluster, bound to 127.0.0.1 on a
dedicated port, synthetic fixture database, minimal child environment without
workspace credentials. Each suite created/dropped its own phase1_test databases
and applied committed migrations there. The cluster was stopped in finally.
No pre-existing RAHAL development/production database was targeted.

Binding limit: integration receipts predate the final lint-only dependency
relinking. Application/test source in those eight commands was not subsequently
changed, but no contemporaneous full working-tree/dependency manifest was
captured at each command start. The final manifest binds the delivered bytes;
it is not retroactive proof that the complete final lockfile graph was exercised
by those runs. The eight commands were not repeated to conceal this limitation.

### Remaining failures in test:integration

| Source | Observation / safe diagnosis | Disposition and decision |
|---|---|---|
| phase12.integration.test.ts:495 | DELETE /api/account returns 409 vs expected 204. account.ts:492 explicitly returns USE_ACCOUNT_DELETION_LIFECYCLE. | Confirmed application/test contract disagreement; lifecycle decision/reconciliation required, not an auth repair. |
| phase13.integration.test.ts:139 | GET /api/map/search provider spy remains at zero calls rather than two. | Fixture injection does not control actual per-request provider path. |
| phase13.integration.test.ts:168 | POST geocoding returns actual Nominatim results instead of the injected Amman fixture. | Confirmed external-provider leakage from this test fixture. |
| phase13.integration.test.ts:178 | GET /api/map/nearby owner-scoped dealer lookup returns 503 instead of 200 before manufacturer-context assertions. | Provider failure symptom; injected provider did not control the request-local path. |
| phase13.integration.test.ts:187 | GET /api/map/nearby workshop lookup returns 503 instead of 200. | Dependency/provider failure symptom; underlying provider response not established. |
| phase13.integration.test.ts:205 | GET /api/map/nearby progressive lookup returns 503 instead of 200. | Same area, no shared underlying provider cause proven. |
| phase13.integration.test.ts:226 | GET /api/map/search?q=fuel injected failure expected 503 but actual lookup returns 200. | Fixture/provider disagreement. |
| phase7.integration.test.ts:369 | Maintenance overview executes seven captured queries vs maximum six. | Confirmed performance-budget disagreement, not enough evidence to remove a query or relax the budget. |
| phase8.integration.test.ts:283 | DELETE /api/account returns USE_ACCOUNT_DELETION_LIFECYCLE rather than OWNERSHIP_HISTORY_RETAINED, both 409. | Confirmed contract disagreement; preserve deletion/History rules. |
| phase9.integration.test.ts:354 | Concurrent recalculation responses not all 200. | Logs show 503 and FOR UPDATE NOWAIT on sync_owner_state; redacted underlying cause. Protected Health/source semantics not changed. |
| phase9.integration.test.ts:555 | Concurrent recalculation responses not all 200 in rate-limit/context test. | Preserve protected Health behavior; independent causal investigation required. |

There are SIX map failures; the other five failures are account deletion (two),
maintenance budget (one), and Health concurrency (two). The machine
inventory contains the exact original failure names/locations for all eleven
entries and is authoritative if a grouped row above spans multiple assertions.

Map source evidence: routes/map.ts:203,349,388,423 creates a request-local provider
using accountFetch rather than the module-level provider set by the test hook.
This explains why fixture spies do not govern those paths. The original exact
command consequently performed map-provider requests; this was not fully
network-isolated. It did not use live R2 or a live RAHAL database. Do not call
these runs entirely offline or claim the map results reproducible. No rerun or
map-provider/authorization behavior change was made after discovering this.

Safe server logs were retained; private causes remain redacted. No shared root
cause or race is inferred from assertion names, NOWAIT alone, or HTTP status.

## Production auth versus test auth

The ten focused tests prove valid and invalid HMAC fixture handling, absent
credentials, deployment-flag refusal, NODE_ENV=production/development refusal,
external middleware invocation, external rejection propagation, and preservation
of externally supplied identity decisions. They also prove CORS restoration on
success/failure, no implicit production origin expansion and deployment refusal.

External Clerk behavior is mocked at that unit boundary: these are NOT live
Clerk bearer-token/provider verification or production sign-in qualification.
The seven passing integration commands are additional actual application
evidence under the approved local signed test fixture, not production credentials.

## Native / U2 prerequisite closure matrix

Native classification remains Runtime Failure / BLOCKED / NOT RUN.

| Prerequisite | Current result / missing evidence |
|---|---|
| Approved Node 26.13.0 executable/image | Not executed; historical approved identity is not a current stable-source qualification. commands.json's Node digest also differs from the A34 record and needs separately governed reconciliation. |
| Approved support artifact/digest | Inventory corrected from confirmed Owner record; no file replacement or fresh artifact qualification. |
| Current-source native build inputs | Not built in this stabilization; native source/ABI closure not established. |
| Successful native loading | Not executed; historical load receipt cannot certify current changed source. |
| SQLite 3.54.0 / Source ID | Required Source ID: 2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3. Not requalified. |
| Kernel/provider/trust capabilities | No new authority or capability evidence obtained; provider reservation/release is not fabricated. |
| Complete current acceptance entry point | Historical A29 inventory is not a complete current U2 acceptance entry point. |
| Stable complete U2 source | Not established by this CI stabilization; U2 remains OPEN. |
| Eligible mandatory acceptance | Not eligible/not executed under this authorization. |
| Replit-only / external-hosted boundary | No authorization or reconciliation for external native qualification. |

Additional unchanged stale support guards:
inspectionSupervisor.node.ts:45, inspectionPins.node.ts:7,
runtimeClosureA28.node.ts:9. Only the authorized inventory field was corrected;
runtime guards were not silently rewritten or weakened. U1 CLOSED, U2 OPEN,
U3/U4 NOT ACTIVATED; application admission CLOSED, native materialization REFUSED,
capacity NOT_RESERVED, accounting incomplete.

## Preservation exception and exact Git boundary

HEAD, branch, committed tree and remote refs remain unchanged, with no staged
diff and all work local/unstaged. The raw Git index checksum changed:

- Before: d6f6017f9ca225c2018b174045eb3ca32adf380f11c6ad5ea6e8e103c70ae388
- After observed: 0a9c65941f6a01c1f492553830be19ef63b54ea88e4a4706bbf360b330eefd16

The index timestamp is 2026-11-24 01:03:30 UTC. No intentional Git write command
was issued, and the staged content remains identical to HEAD. The writer and
exact metadata change are not proven from available evidence. Do NOT report
byte-identical index preservation or conceal this as a clean preservation PASS.
No reset, index restoration or corrective Git mutation was attempted.

preservation.json records final identities, hashes, exact changed paths,
generated-file equality and original artifact integrity. Every tracked file
outside the 22 listed modifications remains byte-identical to the entry snapshot.
Historical evidence, Health V9/V2, workflows/actions, DB schema and migrations
were not changed. No assertion was weakened and no remaining behavioral failure
was automatically repaired.

## Owner review needed

1. Review generated-client refresh scope (22 additional files and four changed
   generated files detected without touching them).
2. Review unchanged API/archived Health typecheck dependencies separately.
3. Decide/reconcile account deletion contracts, map test/provider injection,
   maintenance query budget and protected Health concurrency expectations.
4. Review pnpm peer-binding scope and the byte-level index-preservation exception.
5. Keep native qualification and future GitHub validation separately authorized.

No commit or push is proposed as an automatic next operation. Work stops for review.
