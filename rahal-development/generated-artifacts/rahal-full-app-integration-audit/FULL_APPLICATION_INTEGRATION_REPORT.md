# Full Application Integration Report

Date: 2026-12-03 (UTC)
Repository: https://github.com/newjob215216-cmd/rahal-new
Branch: integration/full-app
Commit: 8fed650ab1b41c67ac333ba6a88064f9b5d34208
Tree: b58bfcc0e3cc259af336001cb947466a82974269

## 1. Executive result

The requested sibling integration copy was created at /home/runner/rahal-full-app-integration. Both imported projects are present and checksum-verified. The new integration branch was created directly from origin/import/motorcycle-competition and pushed normally. No merge or new commit was necessary. The branch is locally configured to track origin/integration/full-app, with zero ahead/behind commits.

Both API bundles and both Control Center web bundles built successfully. Both Control Center type checks, Development's scoped application API type check, and Competition's API TypeScript project check passed after the necessary library declarations were compiled. All 58 selected local tests passed: 32 Development and 26 Competition.

This proves source co-location, import integrity, selected compilation and local unit behavior. It does NOT establish a combined application, successful server startup, authenticated operation, database compatibility, mobile/native functionality or end-to-end readiness. Application source and lockfiles were not changed. No integration adapters or new user-facing functionality were implemented, as requested.

## 2. Authority and operation boundaries

| Requirement | Authority | Action taken | Remaining limitation |
| --- | --- | --- | --- |
| Preserve current workspace | Current attached continuation directive, FIRST and IMPORTANT sections | Read-only Git/source inspection; separate sibling clone | None observed in recorded original identities |
| Separate integration copy | SECOND section | Cloned target into exact suggested sibling location | Sibling storage is outside the original project; persistence across environment recreation is not assumed |
| Verify imports | THIRD section | Authenticated GitHub refs/tree, local ancestry and all manifest entries verified | Import manifests are evidence of byte identity, not proof of application correctness |
| Publish integration branch only | FOURTH section | Ordinary push of integration/full-app at existing Competition commit | No main/import branch update; no merge, PR or additional commit |
| Inspect and safely test without source changes | FIFTH section | Reviewed configuration/lifecycle scripts; frozen, script-disabled dependency installs; isolated builds and selected pure tests | No live credentials, database/provider connections, application startup, migration or deployment |
| Report results honestly | SIXTH section | This report plus raw receipts and inventories | Full runtime testing remains outstanding |

The current explicit directive authorizes a sibling clone and integration branch as an exception to the usual direct-workspace workflow. It does not grant broader application changes or qualification authority. P2.12 U2 remains OPEN; U3/U4 remain inactive. Protected Health and production admission boundaries were not changed.

## 3. Original workspace preservation

Original workspace: /home/runner/workspace
Original branch, before and after: chore/dev-workspace-auth-hardening
Original HEAD, before and after: ebb02547b711f38f827d9d4b3d219adad399765e
Original tree, before and after: 24ebf1f517fbd998bf83204041fc4a97ffab5f27
Original raw index SHA-256, before and after: 49e7cf5503d09919b8f4bedfcef561ceaf9b6dcc7f5475eff78a3a4f35ea8ec9
Original refs checksum: e9a11fa829f71f0c792ef4c116f197ad6ace8c70c30015a5c82b296fba57d1e5

Original staged/unstaged diffs and nonignored untracked inventory were empty. They remained unchanged. All 4,909 original tracked file hashes were recaptured with zero mismatches. Index entry content, branch, HEAD, tree, refs, remotes, status, raw index bytes and staged/working diff hashes all matched the pre-operation capture.

Original remotes, credentials removed:
- origin: https://github.replit.internal/newjob215216-cmd/rahal.git
- gitsafe-backup: git://gitsafe/backup.git
- subrepl-shared: git+ssh://ssh.sisko.replit.dev/home/runner/workspace

No original file was deleted or overwritten. No original branch or remote was changed. All Git writes occurred only in the new sibling clone. The final downloadable report/evidence is additionally retained in a new ignored generated-artifacts directory; it is not an application change. No reset, clean, destructive checkout, force-push, Git-internal workaround or original-repository write was performed.

Raw preservation evidence: ORIGINAL_BASELINE.json and PRESERVATION.json. The original baseline includes the existing root inventory and tracked hashes.

## 4. GitHub history and remote verification

| Ref | Verified remote SHA | Outcome |
| --- | --- | --- |
| main | 5aaf7662f7215b4f5516ea128a13e4356ce33783 | Unchanged neutral baseline |
| import/rahal-development | 43eb2de59cbb8a10e3105dcbdbe6d36c19c660cf | Unchanged |
| import/motorcycle-competition | 8fed650ab1b41c67ac333ba6a88064f9b5d34208 | Unchanged |
| integration/full-app | 8fed650ab1b41c67ac333ba6a88064f9b5d34208 | Newly created and pushed |

Verified direct ancestry:
5aaf7662f7215b4f5516ea128a13e4356ce33783 -> 43eb2de59cbb8a10e3105dcbdbe6d36c19c660cf -> 8fed650ab1b41c67ac333ba6a88064f9b5d34208

Competition has exactly one parent: the stated Development import commit. Development's subtree remains unchanged in Competition's commit. No second merge of the import branches was made.

Authenticated GitHub API inspection returned an untruncated recursive tree. Every one of the 7,643 remote tracked blobs matched the isolated clone's committed blob identity and file mode. This includes the two root files and both project directories. Remote tips were checked after the push. See REMOTE_VERIFICATION.json and LOCAL_TREE.json.

A first attempt to return the entire remote tree through the tool exceeded its per-entry result-size limit. No repository operation failed or changed because of that reporting limit. Verification was then performed inside the processing sandbox and only its comparison result returned. The final remote comparison completed with zero mismatches; no failure was relabeled as a pass.

## 5. Directory and manifest integrity

| Directory | Original source files | Manifest entries | Tracked files including import metadata | Manifest SHA-256 |
| --- | ---: | ---: | ---: | --- |
| rahal-development | 4,911 | 4,911 | 4,913 | d23511b6492adf449d43127b464359f26ee96e6a3e9e0592dc4eeb8d309d418f |
| motorcycle-competition | 2,725 | 2,727 | 2,728 | 6339019b9b931e7a13d9baa7482f888f70cb1568f169d890ba59884efeb85482 |

Development's manifest excludes its own manifest and import report. Competition's manifest includes its import report and exclusions inventory, but excludes itself. Their different counting conventions explain the totals; there is no missing-file inference from comparing the raw counts.

All manifest entries were checked for existence, size and SHA-256 before builds and rechecked afterwards: zero mismatches across 7,638 manifest-bound files. Development manifest-listed bytes: 258,082,757. Competition manifest-listed bytes: 29,364,672 (including its two checksummed import documents). The source manifests and original import reports were not rewritten.

Historical imported whitespace exceptions remain unchanged. No reformatting or new full-import whitespace claim was made. No fresh exhaustive security audit was requested or claimed; existing import security reports were read as provenance, not as universal security guarantees.

## 6. Architecture inspection

Both imports are related RAHAL application variants rather than independently wired services. Each contains its own pnpm workspace, API, Expo app, Control Center, database package, generated API client/schema packages, history-sync library and supporting scripts. Competition also contains a historical clean-export tree, which was left intact and was not selected as the active application.

Active code comparison covers non-output TypeScript/JavaScript/JSON/YAML files under artifacts and lib, not historical evidence: 1,923 Development paths and 1,068 Competition paths, with 996 shared relative paths. Of those, 870 are identical and 126 differ. These figures are a bounded static comparison, not a semantic equivalence proof. Full path lists are in ARCHITECTURE_AUDIT.json.

### Frontends and entry points
- Mobile/web rider app: artifacts/rahal, Expo Router entry and app/_layout.tsx. React 19.2.3 and React Native 0.86.3; Expo declarations differ (~57.0.34 Development versus ~57.0.24 Competition).
- Web Control Center: artifacts/rahal-control-center/src/main.tsx -> App.tsx; React, Vite 7, Tailwind and Wouter; Clerk React authentication.
- Control Center build configuration requires PORT and BASE_PATH even for a build. Safe isolated values PORT=5299 and BASE_PATH=/ were supplied. No listener was started by the Vite build.
- An optional mockup sandbox is not the primary application and was not built or launched.

### Backend, API and data
- API entry: artifacts/api-server/src/index.ts -> app.ts -> routes/index.ts; Express 5.
- Backend bundles are created by artifacts/api-server/build.mjs with esbuild. The build copies migration files into dist; this does not execute a migration.
- Both OpenAPI specifications are version 3.1.0 with /api as the base URL, and generated React query clients/Zod contracts under lib. The specifications are not byte-identical.
- Static parsing found 153 OpenAPI path keys in Development and 141 in Competition. A separate source regex found 207 and 192 route declarations; these are declaration inventories, not a runtime route-coverage claim.
- PostgreSQL with pg and Drizzle supplies relational persistence. Both configurations request PostgreSQL 16. Neither database was opened.
- The main rahal.ts schema contains 79 pgTable declarations in Development and 73 in Competition. Development additionally declares component_types, component_profiles, configuration_component_profiles, motorcycle_components, component_transitions and component_evidence_links. Development also exports the scannerConsent schema separately. Shared table names do not establish identical columns, constraints or migration compatibility.
- Both retain motorcycle, ownership, history, maintenance, ride, workshop, billing and related models; schema and API divergences must be reconciled explicitly before sharing one database or client contract.

### Authentication and services
- Both use Clerk across Express, Expo and the Control Center. The current project's Clerk-management status was observed read-only as managed; no credentials were inspected, transferred, provisioned or tested. That status does not establish a working Clerk environment for the sibling clone or for the imported Competition app.
- Configuration references PostgreSQL, private object storage (including Development's R2/S3-facing code), billing/store providers, maps and OpenAI-compatible integrations. No corresponding provider was contacted.
- API startup includes periodic cleanup/reconciliation jobs. Launching it against an inherited database would be unsafe. No API process was started.

## 7. Dependency and runtime compatibility

The project roots both declare the package name workspace, and their child packages reuse the same @workspace names and expo-location name. They must continue to be installed separately in this preparation copy. Combining both into one root pnpm package graph without renaming/reconciling packages is not safe.

| Item | Development | Competition | Impact |
| --- | --- | --- | --- |
| Declared Replit Node module | nodejs-22 | nodejs-24 | One runtime was not silently substituted as the final supported runtime for both |
| Actual check runtime | Node 22.23.5 | Node 22.23.5 | Competition's intended Node 24 behavior remains unverified |
| pnpm used | 10.26.1 | 10.26.1 | Existing lockfiles retained; frozen installs |
| Resolved Control Center Vite | 7.3.8 | 7.3.6 | Different existing lockfile resolutions preserved |
| Resolved React | 19.2.3 | 19.2.3 | Shared major/version does not prove app compatibility |
| Resolved Control Center Zod | 4.6.7 | 3.25.76 | Major-version contract/code-generation conflict if packages are unified |
| Resolved Express | 5.3.0 | 5.2.1 | Separate current backend resolutions |
| Resolved esbuild | 0.28.1 | 0.27.3 | Separate override/build policies retained |
| Resolved Vitest | 4.1.12 | 3.2.7 | No combined Vitest configuration or suite claimed |
| Resolved API/Control Center TypeScript | 5.9.3 | 5.9.3 | Rider package separately declares TypeScript ~6.0.3 |

The catalogs explicitly differ for Zod (^4.6.7 versus ^3.25.76) and Vite (^7.3.8 versus ^7.3.2). Other declared differences include Expo patches, Google storage, multer, Vitest, direct AWS SDK packages and native-location development dependencies. See PACKAGE_METADATA.json, ARCHITECTURE_AUDIT.json and COMPATIBILITY_DETAILS.json for exact declarations/resolutions.

No dependency upgrade, lockfile regeneration or source/configuration correction was made.

## 8. Installation safety and build/test results

Before installation, project package manifests and lifecycle scripts were inspected. The root preinstall script removes alternate-manager lockfiles and requires pnpm; native mobile prebuild scripts can remove generated native directories. These scripts were not executed. Dependency installs used --frozen-lockfile --ignore-scripts, selected API/Control Center/history/integration workspace dependencies, a separate package store, an isolated HOME/cache and an explicit environment allowlist. Original workspace node_modules and package store were not reused as writable installation targets. Network use was limited to authorized GitHub and dependency-registry operations, not application providers.

Commands, working directories, exit codes, durations and raw outputs are retained in INSTALL_RESULTS.json, CHECK_RESULTS.json, PREREQUISITE_CHECK_RESULTS.json, FINAL_PREREQUISITE_RESULTS.json and their .log files. The runner's own successful exit is not used to hide individual failing checks; inspect each recorded exit_code.

| Check | Development | Competition |
| --- | --- | --- |
| Frozen, lifecycle-disabled selected dependency install | PASS | PASS |
| API bundle: node build.mjs | PASS | PASS |
| Control Center: pnpm run build | PASS | PASS |
| Library declaration compilation | PASS, selected libraries | PASS, complete root reference graph after prerequisites |
| API TypeScript | PASS, maintained application scope | PASS, project --noEmit after all declarations |
| Control Center TypeScript | PASS after declarations | PASS after declarations |
| Mobile startup/session unit tests | 14 passed | 14 passed |
| Web startup-shell unit tests | 4 passed | 4 passed |
| History-sync in-memory unit tests | 14 passed | 8 passed |
| Total selected tests | 32 passed, 0 failed | 26 passed, 0 failed |

The selected tests use local pure/in-memory behavior and Node's test runner. They do not open SQLite, PostgreSQL, a production lease, Guardian or Owner, or authenticate against a service. Passing startup-state tests is not evidence of a launched app or successful login.

### Original failures preserved
1. Both initial Control Center type checks failed with missing declaration outputs (TS6305) and resulting implicit-any diagnostics. Compiling the required library declarations made both pass, without source edits.
2. Competition's initial API project check failed because referenced library declarations had not been built. The first prerequisite pass built db/client/Zod/history but left the OpenAI integration declaration outstanding (TS6305 and a dependent unknown-type diagnostic). Installing/selecting that existing integration package and compiling the full root reference graph made the final API check pass. No annotation, dependency version or application code was changed.
3. All original and intermediate failed logs remain separate; none was overwritten or relabeled PASS.
4. An inspection command initially referenced a nonexistent authCallbacks.ts filename; actual imports identify oauthCallback.ts, which was inspected. A log-tail invocation also had an option-placement error. Neither was an application build/test failure or a source change.

No already-passing build or test suite was rerun. Only type checks affected by newly compiled prerequisites were repeated.

### Intentionally not run / blocked
- Combined root build: no shared root application/package graph or integration adapter exists. The package-level builds above are not the root security-preflight/typecheck/recursive build chain.
- Mobile full web export/native build and device tests: selected installs did not prepare the complete mobile toolchain. Existing mobile build scripts spawn Metro and require deployment/domain/auth inputs; they were not run using fake production identity or inherited credentials.
- Competition Node 24 qualification: Node 24 was not installed or activated; current-environment checks used Node 22.23.5.
- Full Vitest/API database integration suites, historical qualification suites and hosted CI: not run. They are outside this safe no-service preparation pass.
- Authenticated UI, API startup, actual database operations and cross-project end-to-end flows: blocked on an explicitly isolated runtime/test-data/provider environment and resolution of API/model compatibility.
- No server/UI screenshot was taken: no integration application was launched. An image of the original preview would not verify the sibling clone.

## 9. Required integration changes and residual matrix

These are findings, not applied source changes or a new approved implementation plan.

| Area | Exact source boundary | Required work/input before functionality claim | Current impact |
| --- | --- | --- | --- |
| Root orchestration | Root README/.gitignore; both pnpm-workspace.yaml files | Decide and implement bounded service/package orchestration without duplicate names | Repository co-location only |
| API contract | Both lib/api-spec/openapi.yaml and generated client/Zod packages | Reconcile differing endpoints/payloads and preserve accepted RAHAL authority | Clients cannot be presumed interchangeable |
| Relational model | Both lib/db/src/schema/rahal.ts, Development scannerConsent.ts and migration directories | Explicit schema/migration review; only disposable DB migration authority for tests | No shared DB or cross-project data compatibility claim |
| Authentication | Both API app.ts, rider OAuth/startup modules, Control Center App.tsx | Isolated test tenant/callback/origin/session setup, no production credentials | Login/account equivalence unverified |
| Runtime | Both .replit files and native/runtime boundaries | Validate supported Node lines without changing frozen native assumptions | Competition checks are not Node 24 acceptance |
| Dependencies | Both package.json/lockfiles and pnpm catalogs | Reconcile Zod/Expo/Vite/tooling differences only under approved source-change authority | Keep workspaces independent for now |
| App startup | Both artifacts/api-server/src/index.ts and app.ts | Disposable DB/storage, reviewed cleanup scheduler isolation, explicit safe startup configuration | No API runtime launched |
| Storage and services | Object storage, billing, maps, AI modules and environment configuration | Documented disposable resources/mocks and service-specific test authorization | No provider/network runtime evidence |
| Mobile/native | Both artifacts/rahal and local expo-location packages | Full frozen toolchain setup and separate web/native/device validation | Mobile build/runtime not verified |
| Business semantics | Differing history/ownership/Health/component/account paths | Preserve canonical Development contracts while reviewing useful Competition features | No feature merge or semantic acceptance |
| P2.12 qualification | Existing RAHAL gate/authority sources | Separate accepted qualification sequence; genuine predecessor closure | U2 OPEN; U3/U4 inactive |

Exact changed/unique active paths, route inventories, schema names, environment variable NAMES (not values), package differences and build output hashes are attached as JSON evidence. No missing provider/legal/qualification authority was fabricated.

## 10. Manual testing readiness and handoff

Ready: inspect the combined repository tree, examine build artifacts locally, review the compatibility inventory, and plan an explicitly disposable runtime test environment.

Not ready: treating this as one integrated runnable app, authenticating real accounts, sharing a database, connecting production providers, or claiming complete functional/manual acceptance. There is no root run command wiring the two projects together, no launched backend, no authenticated browser check, and no database-backed cross-project test evidence.

The source branch is published at:
https://github.com/newjob215216-cmd/rahal-new/tree/integration/full-app

The report is a new untracked root file in the sibling clone, not an additional commit. No source, import manifest or import report was edited to publish it. A downloadable copy and compact evidence archive are retained under the original workspace's ignored generated-artifacts output directory so they can be delivered without placing the clone inside the original project. Dependencies/caches/build output/.git are excluded from the downloadable evidence archive.

No deployment, release, production migration, provider connection, GitHub Main update, import-branch modification or U2/U3/U4 acceptance occurred.
