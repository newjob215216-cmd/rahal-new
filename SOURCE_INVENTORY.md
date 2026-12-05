# Source inventory and classifications

Paths are relative to the consolidated repository. Both complete exports
remain; this is an entry map, not an instruction to delete everything else.
Use `git ls-files motorcycle-competition rahal-development` for the full
version-controlled path list. Historical export exclusion inventories describe
separately retained evidence; this repository does not prove archive completeness.

## Component map

| Component | Actual path | Responsibility / boundary |
|---|---|---|
| Selected Companion frontend | `motorcycle-competition/artifacts/rahal/` | Expo Router UI, navigation, contexts, local device state and existing API consumers. `app/_layout.tsx` configures base URL/token getter; `lib/runtimeConfig.ts` selects origins. |
| Companion assets and languages | `motorcycle-competition/artifacts/rahal/assets/`, `localization/` | Existing media/images and localization; retain all. |
| Companion native app | `motorcycle-competition/artifacts/rahal/android/`, `ios/`, `plugins/`, `app.config.js` | Checked-in app projects/config plugins and platform configuration; not disposable prebuild output. |
| Location fork | `motorcycle-competition/lib/expo-location/` | `src/`, `android/`, `ios/`, `plugin/` are source/native inputs; build script uses expo-module-scripts. |
| Selected Development API | `rahal-development/artifacts/api-server/src/index.ts` | Real listener and immediate cleanup/recovery workers; imports `src/app.ts` which mounts middleware/router. |
| API interfaces/services | `rahal-development/artifacts/api-server/src/routes/`, `src/lib/` | Existing authentication, authorization, business rules, adapters and providers. No new workflows invented. |
| Database | `rahal-development/lib/db/src/`, `lib/db/migrations/` | Drizzle schema/PG access, readiness ledger, relational/transaction boundaries and migrations. Runtime build copies migrations beside bundle. |
| Contracts | Each export's `lib/api-spec/openapi.yaml`, `orval.config.ts` | Independently owned OpenAPI/codegen config. Companion has 163 method/path pairs vs Development 178 in controlling review; path inclusion is not behavior equivalence. |
| Generated clients/validators | Each export's `lib/api-client-react/src/`, `lib/api-zod/src/` | Required checked-in API clients, custom fetch and validators; generated source is not a disposable cache. |
| Shared libraries | Each export's `lib/history-sync/`, `lib/integrations-openai-ai-server/` | Existing package ownership/contracts; install only in owning workspace. The workspace glob `lib/integrations/*` does not establish an actual directory. |
| Health V9 engine | `rahal-development/artifacts/api-server/src/lib/healthEngine.ts` | Frozen `HEALTH_CALCULATION_VERSION = "9.0.0"`; pure calculation/provenance behavior unchanged. |
| Health integration | Development `src/routes/health.ts`, `healthIntelligence.ts`, `lib/health*.ts` under API; both apps' `context/HealthContext.tsx`, `app/health/`, `lib/healthPhase9.ts` | Read/projection/publication and client integration. Related Health V2 source is separate and protected, not an invitation to replace V9. |
| P2.12 / native persistence | `rahal-development/artifacts/rahal/lib/rawEvidence/`, especially `persistence/` | Guardian, SQLite VFS, resource/catalog/Owner/backup/inspector and admission/refusal source, native C/C++/Node inputs and qualification artifacts. Preserve LOCKSTEP; no handoff qualification. |
| P2.12 supporting tools/evidence | `rahal-development/scripts/p212/`, `docs/p212*`, `artifacts/rahal/lib/rawEvidence/persistence/native-artifacts/` | Native harnesses, evidence/authority boundaries; do not run as general setup. |
| Development alternate mobile | `rahal-development/artifacts/rahal/` | Retained full source, Health/P2.12 implementation, `plugins/`, `app.config.js` and native persistence inputs. No app-level `android/` or `ios/` directory exists in this export; do not invent or prebuild one as handoff setup. Not selected Companion frontend. |
| Alternate servers/centers | `motorcycle-competition/artifacts/api-server/`; both exports' `artifacts/rahal-control-center/` | Retained alternate API and control centers. Root commands do not launch these; their original workflows are not target evidence. |
| Design/support app | `motorcycle-competition/artifacts/mockup-sandbox/` | Retained existing design tooling, not a newly created handoff app. |
| Build/start configuration | Root `package.json`, `scripts/development.mjs`; each export's `package.json`, `.npmrc`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig*`, artifact package/config files | Two independent build graphs, no root workspace. API `build.mjs` has opt-in output; Expo has native/prebuild restrictions. |

## A. Application source

Retain both workspaces' `artifacts/*` application source (including unfinished
features), `lib/*` runtime code, server routes/middleware, device/local state,
contracts/custom fetch, native C/Node code and platform implementation.
Selected applications are identified above; alternatives are not dead code.

## B. Required build/runtime inputs

Retain package manifests and **both lockfiles**, workspace catalogs/overrides,
TypeScript/Metro/Babel/Expo/build configurations, migrations and journals,
schema/contract-generated checked-in source, platform project files, Gradle,
iOS project/Pod configuration, assets, localization and startup scripts.
`lib/expo-location/plugin/build/` is an existing tracked plugin input/snapshot:
do not remove it based on the directory name.

## C. Tests and developer tools

Keep `*.test.*`, `*.spec.*`, `tests/`, API `src/test/`, fixtures, snapshots,
verification scripts, Kotlin/native tests, `scripts/`, and their dependencies
in place. Root `scripts/handoff/` contains narrowly scoped diagnostic probes.
Do not move tests if imports/scripts refer to them. The entry-based esbuild and
Expo dependency graphs, not file deletion, define runtime bundle contents.
Type-only/test fixtures and historical directories are not production entry
points. No test stripping/dependency removal was introduced here.

## D. Historical evidence and documentation

Retain root `docs/` and each export's docs/reports, `clean-export/`,
`CURRENT_WORKSPACE_EXPORT_EVIDENCE/`, `CURRENT_WORKSPACE_MANIFEST.sha256`,
`SOURCE_MANIFEST.sha256`, `Phase-*` directories, archived packages, exclusion
lists, `generated-artifacts/` **already tracked inside exported source**,
tracked `dist/`, `.expo/` and other historical snapshots.
Names resembling caches do not override their evidence status.
Original manifests are never rewritten to fit an edited descendant.
Fresh handoff evidence is separately identified under `docs/handoff-evidence/`.

## E. New generated/cache/temporary output

Do not newly commit or deploy installed `node_modules/`, package-store caches,
fresh `.expo` cache output, logs, TS build caches, or handoff scratch output:

- `generated-artifacts/` (root handoff logs, tooling fixtures and scan scratch)
- `rahal-development/.development-output/` (API bundle/link/migrations/maps/workers)
- `motorcycle-competition/artifacts/rahal/dist/` (fresh web export)
- `motorcycle-competition/lib/expo-location/build/` (fresh fork compilation)

Root ignores cover these fresh output paths; exported workspace ignores remain
intact. Ignore rules do not untrack existing history. No file was deleted or
cosmetically relocated. Production packaging is entry-based; the local API
dependency symlink is not a portable deployment package.
