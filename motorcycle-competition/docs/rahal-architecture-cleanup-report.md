# RAHAL architecture consolidation report

Date: 2026-09-19

## Scope and method

This cleanup reviewed the RAHAL mobile app, API server, Control Center, shared
packages, generated API output, and migration packaging. Static imports,
filesystem routes, Express registrations, package scripts, tests, generated
ownership, persisted-data roles, and production build behavior were checked
before assigning a disposition. The Canvas artifact is a separate design
artifact and was not treated as product duplication.

The baseline was clean. Workspace typechecking and Control Center localization
checks passed. The inventory contained 30 mobile filesystem route modules, 121
OpenAPI paths, 245 Express route declarations (including aliases and chained
registrations), 377 tracked generated files, and 33 tracked SQL migrations.

## Dependency and runtime map

| Area | Authority | Runtime consumers and reachability | Compatibility boundary |
|---|---|---|---|
| Authentication | Clerk providers at each artifact boundary; server middleware owns API identity | Mobile root layout, Control Center root, all protected API routers | Client auth gates presentation only; server authorization remains authoritative |
| API contract/access | `lib/api-spec/openapi.yaml`; Orval output; `customFetch` transport | Mobile and Control Center import `@workspace/api-client-react`; API validates with `@workspace/api-zod` | Generated files are committed derived output and must not be edited manually |
| Catalog and motorcycle identity | API catalog/identity routes and PostgreSQL schema | Mobile `catalogFlow` is an orchestration/cache adapter; garage consumes server identities | Legacy free-form and owner-scoped ID mappings remain supported persisted-data readers |
| Garage state | Server motorcycles and billing access are authoritative; `GarageContext` owns the mobile projection | Tabs, bike detail, history, maintenance, Passport, sale, and ride flows | Local state supports offline UX but cannot grant ownership or paid access |
| Cloud/history sync | `@workspace/history-sync` owns journals, locks, replay IDs, cursors, and reconciliation | Mobile `lib/historySync.ts` adapts files/uploads and generated API calls; contexts consume it | Account-scoped keys, legacy migration snapshots, and clear epochs must remain |
| Manufacturer knowledge | API knowledge services and DB evidence/version tables | AI, maintenance, health, and operator routes consume verified evidence | `UNKNOWN` is exact, not a wildcard; append-only provenance is retained |
| AI context | Server builds bounded, owner-authorized motorcycle context | Mobile AI screen sends user input and selected motorcycle identity | Client caches are not authority and cannot supply trusted evidence |
| Maintenance | Server evidence/schedule services; mobile `MaintenanceContext` owns local projection | Maintenance screens and history synchronization | Offline replay and append-only completion records remain |
| Health score | Server deterministic health projection; mobile `HealthContext` caches presentation state | Health screens and Passport composition | Insufficient evidence remains explicit; client does not invent a score |
| Passport and sale sharing | Server live composition, privacy policy, epochs, and hashed credentials | Mobile Passport/sale contexts and public filesystem routes | Public reads, owner reads, and compatibility links intentionally differ |
| Map providers | Server map provider abstraction and policy | Mobile map screen consumes generated API operations | Native/web map components remain platform-specific |
| Localization | Mobile localization module and Control Center i18n module are artifact-specific authorities | Every visible screen in its artifact | Separate catalogs are intentional because products and key sets differ |
| Database migrations | `lib/db/migrations` and Drizzle journal | API build copies the canonical directory into `dist/migrations`; readiness hashes it | History is append-only and cannot be renumbered or regenerated |
| Build output | API build and Vite/Expo builds | Deployment/start commands consume derived `dist` or exported web assets | Build output is not source and is not tracked |

## Candidate ledger

| Candidate | Import/use evidence | Runtime/production reachability | Tests/generation/persistence | Disposition |
|---|---|---|---|---|
| Mobile `lib/historySync.ts` versus `@workspace/history-sync` | Mobile adapter imports shared primitives and adds upload/API mapping | Used by account migration and history contexts | Shared package tests concurrency; local adapter handles device URIs | Retain adapter; not duplicate authority |
| Mobile catalog flow versus server catalog | Mobile flow calls generated catalog operations | Add-bike and garage flows | Server owns canonical configurations and persisted identity | Retain cache/orchestration adapter |
| Contexts for garage/history/maintenance/health/Passport | Imported by root provider tree and screens | Filesystem routes make them production reachable | Preserve offline and account-scoped state | Retain distinct projections; do not merge domains |
| Raw client `fetch` calls | Limited to reading local device URIs and uploading bytes | Attachment and AI media paths | Generated JSON client cannot replace binary/device URI transport | Retain intentional transport boundary |
| Native/web map implementations | Resolved by platform suffix | Map tab is reachable on native and web | Web bundle must not import native map package | Retain intentional platform variants |
| Public Passport/sale APIs versus authenticated generated hooks | Public credentials must not enter React Query bearer caches | Public share routes are filesystem reachable | Security tests cover token/epoch behavior | Retain deliberate raw/public boundary |
| Express aliases and compatibility endpoints | Registered beside canonical handlers | Existing clients and persisted links may call them | Removal lacks production-call evidence | Retain and identify as compatibility paths |
| Generated API client and Zod validators | 377 tracked files imported across artifacts/server | Build and typecheck require them | Reproducible from OpenAPI plus Zod 3 repair | Retain derived output; add drift check |
| Zod repair step | Orval emits Zod 4 helpers while workspace consumers use Zod 3 | Required after every generation | `codegen` runs repair before library typecheck | Retain explicit compatibility transform |
| SQL migrations | 33 SQL files plus journal entries | Copied into API deployment and checked at readiness | Represents deployed schema history | Retain all; add journal consistency check |
| `dist` and `*.tsbuildinfo` | No tracked instances | Rebuilt by package scripts | Derived and ignored | Keep untracked; never treat as source |
| Root `@replit/connectors-sdk` dependency | No source import found; historical audit references only | No proven runtime consumer | Lockfile/package removal was not independently runtime-tested | Defer removal; candidate remains unresolved |
| UI/package dependencies with no obvious page import | Many are imported indirectly by component library files | Tree-shaking and dynamic component use are possible | Manifest-only evidence is insufficient | Retain pending package-by-package runtime proof |
| Canvas/mockup sandbox | Separate registered artifact | Reachable only at its own preview path | Different purpose and ownership | Out of scope; retain |

No domain implementation was deleted: the evidence showed intentional
adapters, platform files, compatibility contracts, or persisted-data readers.
Deleting them would violate the cleanup rule requiring proven production
unreachability. The cleanup instead made generated and migration ownership
machine-verifiable.

## Generated and migration ownership

`pnpm run verify:generated` regenerates both API packages from OpenAPI, applies
the required Zod compatibility repair, typechecks shared libraries, and fails
if tracked generated output changes. `pnpm run verify:migrations` fails when
the Drizzle journal and SQL filenames diverge and prints a deterministic hash
of the ordered canonical history. `pnpm run verify:architecture` runs both.

The API build remains the only owner of `artifacts/api-server/dist`; it copies
the canonical migration directory for deployment. Vite remains the owner of
Control Center build output. No migration was removed, reordered, or rewritten.

## Behavior parity and verification

| Check | Baseline | Final |
|---|---|---|
| Workspace typecheck | Pass | Pass |
| Control Center localization parity/scanner | Pass: 213 keys, EN/AR/TR parity | Pass: 213 keys, 209 references, zero visible-string findings |
| Mobile filesystem route inventory | 30 modules recorded | No route changes |
| OpenAPI/generated ownership | 121 paths; generated output tracked | Pass: regeneration produced no diff |
| Authentication/authorization boundaries | Server middleware remains authoritative | No runtime auth changes |
| Sync/storage behavior | Shared journal plus mobile binary adapter | No runtime sync/storage changes |
| Native/web platform boundary | Platform map files retained | No platform changes |
| Migration packaging | 33 canonical SQL files | Pass: all 33 match journal; API build copied migrations |
| API production build | Not changed | Pass |
| Control Center production build | Not changed | Pass; sourcemap and chunk-size warnings only |
| Root production build | Requires artifact environment | Environment-dependent: progressed through typecheck and Canvas build, then mobile correctly refused to build without a deployment domain |
| Admin authorization suite | Not changed | Pass |
| Manufacturer knowledge suite | Not changed | Pass: 30 tests |
| Phase 1–17 aggregate suite | Existing integration fixtures | 99 passed, 26 failed across five files because older fixtures violate the current `manufacturer_facts_evidence_columns_match_check`; no runtime/schema/test code changed in this cleanup |

The aggregate Phase 1–17 integration command was run in isolation after an
initial concurrent run was discarded. Its remaining failures are deterministic
fixture/schema drift: older phase fixtures insert manufacturer facts that no
longer satisfy the canonical evidence-column constraint. Repairing those
historical fixtures changes a large, unrelated test surface and is recorded as
follow-up work rather than weakening the production constraint. The root build
also requires a canonical Expo deployment domain; API and Control Center builds
were therefore verified independently rather than supplying a false domain.

## Unresolved candidates

- Remove the root connectors SDK only after a package-manager lockfile update
  and a runtime check prove no deployment/bootstrap integration consumes it.
- A normalized Express/OpenAPI method-and-path parity checker remains useful,
  but aliases, router mounts, and chained registrations require AST-aware
  extraction; raw declaration counts are not valid parity evidence.
- Package-level dead-dependency removal should be performed only with import,
  bundle, and representative runtime evidence for each package.