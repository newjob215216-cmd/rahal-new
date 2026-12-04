# Health V9 — Production Deployment → Database Binding Evidence

## 1. Scope

Gate decision: **BLOCKED**.

Brief: `attached_assets/Pasted-RAHAL-HEALTH-V9-NEXT-GATE-PRODUCTION-DEPLOYMENT-DATABAS_1791016524461.txt`.

This gate investigates only the actual production binding:

```text
API runtime → provider deployment → environment
→ database configuration reference → PostgreSQL target → runtime principal
```

It does not design/select the final fence, reopen schema decisions or implement anything. H4 remains closed; H5 remains blocked. No secret values were fetched.

Classification convention for findings: **VERIFIED**, **UNKNOWN**, **ABSENT**, or **NOT APPLICABLE**. ABSENT is used only for a specifically inspected scope, never to infer absence outside accessible resources. Provider evidence is point-in-time.

## 2. Evidence sources inspected

**VERIFIED** — Current repository/configuration sources:

- `.replit`: development workflow definitions, environment declarations and post-merge configuration.
- `scripts/post-merge.sh`: install/build/migrate chain.
- `lib/db/src/index.ts`, `lib/db/drizzle.config.ts`: runtime and migrator configuration-key references.
- `artifacts/api-server/src/lib/deploymentRuntime.ts`: deployment-mode flags.
- `artifacts/rahal/app.config.js`: standalone API-origin validation.
- Root `eas.json` and `artifacts/rahal/eas.json`: mobile build profiles/environment names; inspected environment key names, not secret values.
- Tracked-file/provider-reference searches and project-file searches for Railway/Vercel/Render/Fly manifests, Dockerfiles, Procfile and CI workflow definitions.

**VERIFIED** — Refreshed read-only provider observations: Replit deployment metadata; Railway project inventory, service/environment inventory and live service configuration with variable names only. No variable-value endpoint was used.

**NOT APPLICABLE** — Read-only SQL from an unbound development or unrelated managed database would not establish the requested production mapping. This gate ran no SQL. The preceding gate's failed managed-production query is not substituted for external DB-role evidence.

## 3. API deployment evidence

**ABSENT** — Replit's successful deployment-metadata response reports no active deployment for this specific project. No production URL was returned for an active deployment.

**VERIFIED** — Railway inventory exposes the following non-secret identifiers:

| Resource | Observed identity |
|---|---|
| Accessible project | RAHAL Beta — `31f2459d-f8f5-40b6-aaeb-549745ceb4bd` |
| Listed environment | beta — `fdb4ba38-22c6-45bd-9ca9-fe6b8c597d04` |
| Listed service | Postgres — `8988bf8a-e742-4674-88c4-8ca37806caba` |

**ABSENT** — No API or worker service is listed in that accessible Railway project inventory.

**ABSENT** — The inspected project configuration searches found no Railway/Vercel/Render/Fly API deployment manifest, Procfile, Dockerfile or `.github` workflow binding this API to a production service.

**UNKNOWN** — An actual production API deployment/environment elsewhere, or under other provider access, cannot be identified from these observations. No global claim that an API/fleet does not exist is made.

## 4. API → database binding evidence

**VERIFIED** — Runtime source constructs a Pool from the DATABASE_URL configuration key. Railway Postgres service metadata lists that key alongside PostgreSQL variable names.

**UNKNOWN** — No observed API-service configuration relationship connects a runtime's DATABASE_URL reference to the listed Postgres service. There is no API service in the accessible inventory from which to inspect such wiring.

**UNKNOWN** — The application's actual production database target is not established. The listed database is an accessible candidate resource, not a proven target.

**NOT APPLICABLE** — Matching configuration-key names, project branding, database deployment existence and sample/test API URLs are not binding evidence.

No connection string was read, compared, hashed or printed. No target was inferred from a hostname or credential.

## 5. Runtime environment evidence

**VERIFIED** — `.replit` supplies development workflow commands; these identify workspace preview processes rather than a production API deployment.

**VERIFIED** — `deploymentRuntime.ts` treats NODE_ENV=production, RAHAL_DEPLOYMENT=1 or REPLIT_DEPLOYMENT=1 as deployment mode. These are accepted flags, not observed live values or a provider-service identifier.

**VERIFIED** — Mobile EAS configuration names development/preview/production environments. Standalone `app.config.js` requires an explicit stable HTTPS EXPO_PUBLIC_API_URL and rejects preview/local origins.

**UNKNOWN** — The actual built production client's API origin and the server service that answers it are not established by those validations/profiles.

**UNKNOWN** — Which production server environment supplies DATABASE_URL, and which resource/secret-reference version that environment selects, remain unverified.

## 6. Runtime/migration credential separation

**VERIFIED** — Both Pool creation and Drizzle configuration reference DATABASE_URL. The post-merge hook invokes db:migrate after install/build.

**UNKNOWN** — Whether different invocation environments resolve that key to the same principal, distinct runtime/migration principals, or different databases is not established.

**UNKNOWN** — No provider-backed mapping identifies a separate migration environment/executor or a privileged migration credential reference.

**NOT APPLICABLE** — Equal key names do not prove equal credentials. Distinct key names would likewise not prove separate principals without authoritative mappings.

## 7. Fleet/revision ownership

**VERIFIED** — Railway's accessible inventory is authoritative only for the project/resources visible through this connection; Replit's metadata is authoritative for this project's deployment state.

**UNKNOWN** — The authoritative controller/owner for the production API fleet, current API revision, replica count, worker inventory, restart policy and rollback authority cannot be identified.

**NOT APPLICABLE** — Postgres deployment/redeploy capability or a database draining-variable name does not establish API rollout or session-control authority.

An inventory with no API service in one project does not justify a production API instance count of zero.

## 8. Database principal evidence

**UNKNOWN** — Actual runtime principal, migration principal, database/table ownership, inherited privileges and principal-to-runtime mappings.

**VERIFIED** — Provider configuration lists PGUSER/POSTGRES_USER-related variable names. Values were not fetched.

**NOT APPLICABLE** — Variable-name presence is not actual role evidence. A database image's conventional default role is not accepted as the application's runtime principal.

Required mapping must be supplied by a scoped metadata channel or authorized owner attestation tied to the exact runtime environment and database resource—not guessed from source.

## 9. Session-control authority

**UNKNOWN** — No observed configuration proves an actor's effective permission to inspect relevant pg_stat_activity rows, terminate old sessions, revoke runtime access or prevent old-role reconnection.

**UNKNOWN** — No evidenced mapping connects API generations/workers to attributable DB sessions or principals.

**NOT APPLICABLE** — Readiness responses, owner locks and a provider's generic drain/restart capabilities do not establish these permissions.

No privileged operation or session-management experiment was executed.

## 10. Evidence classification matrix

| Finding | Classification | Scope/reason |
|---|---|---|
| Active Replit deployment | ABSENT | Successful current metadata response for this project |
| Accessible Railway database project/environment/service IDs | VERIFIED | Live provider inventory |
| API/worker service in that Railway project | ABSENT | Not listed in inspected project |
| Provider API deployment manifest in inspected project configuration | ABSENT | Repository/configuration searches |
| Runtime source consumes DATABASE_URL | VERIFIED | Pool construction |
| Mobile production profiles and stable-origin validation | VERIFIED | Build configuration only |
| Actual production API service/environment | UNKNOWN | No authoritative service record identified |
| API variable reference → database target mapping | UNKNOWN | No observed API-side wiring |
| Application's actual production PostgreSQL target | UNKNOWN | Accessible DB not proven bound |
| Runtime/migration roles and separation | UNKNOWN | No effective-principal mapping |
| API fleet/worker/revision owner | UNKNOWN | No API deployment controller identified |
| Session-control actor/authority | UNKNOWN | No scoped grants/authority evidence |
| Generic provider/readiness capability as binding proof | NOT APPLICABLE | Does not identify API target/principal |
| Controls implementation or final architecture selection | NOT APPLICABLE | Outside this gate |

## 11. Exact unknowns

| Unknown | Missing binding link |
|---|---|
| U1 | Deployed API artifact/revision → actual provider project/service/environment |
| U2 | That environment's DATABASE_URL reference → actual database resource |
| U3 | Database reference → effective runtime principal, database and table owner relationships |
| U4 | Migration command/environment → target and effective principal |
| U5 | API/worker instances and revisions → authoritative deployment owner/controller |
| U6 | Identified privileged actor → effective inspection/termination/revocation/reconnection-control permissions |

Each is **UNKNOWN**. None is changed to ABSENT because current tool access cannot establish it.

## 12. Minimum required external evidence/access

**UNKNOWN** — The following owner-provided evidence or an authorized read-only inspection channel is needed. These are requests for non-secret metadata, not credentials:

| Closes | Minimum exact metadata |
|---|---|
| U1 | Provider name; API project/service/environment IDs; current deployment/revision ID; source commit/artifact identifier; optional public API origin linked by the provider to that deployment |
| U2 | API environment's configuration relationship showing DATABASE_URL references a named/ID'd database resource or secret-reference handle; authoritative mapping of that handle to the database service/environment ID, with its value redacted |
| U3 | On that verified target: effective runtime role identifier, database identifier, relevant table owners and role memberships/effective privileges; mapping explicitly tied to the runtime credential reference/version without exposing its value |
| U4 | Migration invocation environment/executor identity, target database resource ID and effective role identifier; evidence whether it is distinct from runtime and whether merge invokes it |
| U5 | Current API/worker revision/instance inventory plus the provider account/team/controller responsible for rollout, restart and rollback; include scheduled/background processes or an explicit scoped inventory statement |
| U6 | DB administrator's identified privileged actor and non-secret effective-permission metadata for session visibility, termination, role/access administration and reconnection control; sufficient to authorize a later verification plan, not permission to perform those actions now |

The smallest useful first packet is **U1 plus U2**. Once the actual API and target are bound, U3–U6 can be obtained through a read-only channel scoped to those resources. A metadata-only provider role and approved DB catalog inspection are suitable alternatives to manually supplied exports.

Do not send passwords, tokens, keys, connection strings or secret values. Public endpoints alone do not prove U2/U3; a successful API health response is also insufficient.

## 13. Consequences for the deployment fence design

**UNKNOWN** — There is no established target fleet/principal against which fence feasibility can be judged.

**NOT APPLICABLE** — Selecting a final fence architecture, creating roles, terminating sessions or changing runner configuration in this gate.

The next controls gate cannot legitimately proceed on the current evidence. Evidence collection may continue through the scoped channels above. The selected snapshot schema remains unchanged.

## 14. Gate decision

**BLOCKED — PRODUCTION DEPLOYMENT → DATABASE BINDING EVIDENCE.**

- **VERIFIED:** runtime/migrator key references and development/mobile configuration; accessible Railway database resource identifiers.
- **ABSENT:** active Replit deployment for this project; API/worker listing within the accessible Railway project; API provider manifests in the inspected configuration scope.
- **UNKNOWN:** actual production API environment, its database binding/principal, credential separation, authoritative fleet owner and session-control authority. U1–U6 specify the evidence that closes each.
- **NOT APPLICABLE:** generic provider existence/drain capability, variable names or readiness configuration as proof of the binding.

The next controls gate **cannot proceed legitimately** until the missing mapping and authority evidence is supplied or observed. No implementation, migration, deployment change, privileged operation, canonical activation or H6/H7/H8 work occurred.

**VERIFIED** — Delivery checks: `git diff --check` passed; migration journal verifier passed with 64 ordered/journaled migrations (exit 0); report whitespace and exactly 14 numbered sections passed. Repository comparison showed only this requested new report; no tracked runtime/schema/migration/deployment files changed. All provider calls were read-only metadata calls; no SQL or privileged operation was executed in this gate.