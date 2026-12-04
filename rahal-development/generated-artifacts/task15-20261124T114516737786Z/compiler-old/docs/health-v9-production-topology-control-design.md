# Health V9 — Production Topology / DB Role Evidence + Control Design

## 1. Scope

**BLOCKED — PRODUCTION TOPOLOGY / CONTROL DESIGN.**

Read-only evidence gate under `attached_assets/Pasted-Health-V9-Production-Topology-DB-Role-Evidence-Control-_1791016220507.txt`. H4 remains closed. The selected schema design is unchanged. No controls, roles, grants, runner changes, migration, production Health change, deployment or activation is implemented.

Provider observations are a point-in-time inventory of accessible resources, not proof of the entire production fleet. No secret values, connection strings, private hostnames or credential material were requested or included.

## 2. Repository deployment evidence

- `.replit` defines development API/Control Center/Expo workflows and selects `scripts/post-merge.sh`. It does not enumerate a production API fleet.
- `scripts/post-merge.sh:1–6`: install → API build → unconditional db:migrate.
- `lib/db/src/index.ts:7–14`: a shared pg Pool uses the DATABASE_URL configuration key.
- `lib/db/drizzle.config.ts`: migration credentials use the same key name; that does not prove the same actual principal/environment.
- `lib/db/package.json`: Drizzle migration/generation/push commands and phase2 utility commands; no approval-separated executor.
- `artifacts/api-server/src/index.ts`: listener starts without awaiting migration readiness; in-process recurring DB work starts as well.
- `routes/health.ts` and `lib/db/src/migrationReadiness.ts`: readiness compares migration ledger count/head; it is not a generation access policy.
- Prior repository deployment/grant searches found no project-owned production fleet manifest or applicable role/session fencing implementation. Current source paths above were reinspected rather than treating previous reports as operational proof.

## 3. Actual environment evidence

Read-only live tooling results:

| Inspection | Observed result | What it does not establish |
|---|---|---|
| Replit deployment metadata | Successful response; `isDeployed=false`, no deployment type, no successful current deployment build | No active Replit deployment for this project; not proof there is no external API |
| Railway accessible projects | One accessible project, RAHAL Beta | Name alone does not bind it to the app's DATABASE_URL |
| Railway service/environment inventory | Environment `beta`; one listed service, Postgres; no listed API/worker service in that project | Other accounts/providers/credentials or externally hosted processes remain unknown |
| Railway live service config | Container-image source, deployment config and volume configuration; no staged changes reported | PostgreSQL role grants or application credential mapping |
| Railway recent deployments | One returned successful deployment, belonging to Postgres; metadata indicates redeploy/rollback capability | API rollout, API revision IDs or fleet termination |
| Railway variable **names only** | PostgreSQL connection-variable names, including PGUSER/POSTGRES_USER/DATABASE_URL; also RAILWAY_DEPLOYMENT_DRAINING_SECONDS | No values inspected. A variable name is not a role or a verified drain policy |
| Replit-managed production read-only SQL | Failed: tooling reports no production database for this project | Does not inspect or disprove the external Railway DB |

No role metadata was obtained. The failed SELECT targeted only Replit's managed production database; it was not a query of Railway. No new database or deployment was created in response.

## 4. DB role evidence

**UNKNOWN — LIVE DATABASE ROLE TOPOLOGY NOT ACCESSIBLE.**

The actual application runtime role, migration role, database/table owners, inherited grants, bypass/superuser status and role-administration privileges remain unknown.

A read-only production query requested current_user and role attributes plus existence of health_snapshots. It did not execute successfully because the Replit-managed production target is absent. The Railway metadata connector used here exposes service configuration, not authenticated SQL role metadata; no verified external production SQL channel or runtime-target mapping was established.

Postgres service existence and PGUSER variable-name existence do not prove either an application role or migration executor role. No values were fetched to infer them.

## 5. DB session-control evidence

No live pg_stat_activity, role memberships, grant metadata or session-management permissions were obtained. No session was terminated.

The application's Pool has no explicit generation-specific application_name. Source has no applicable pg_terminate_backend, old-role reconnection fence or runtime generation access check. Therefore:

- Identifying all old API sessions: UNKNOWN.
- Authority to terminate pooled/long-running sessions: UNKNOWN.
- Denying subsequent old-role SELECT/INSERT: UNKNOWN.
- Preventing reconnection/retry/restarted replicas: UNKNOWN.

Credential rotation alone is not proposed as sufficient. Existing sessions must also lose usable access and/or terminate before cutover.

## 6. Deployment topology

Replit: no active deployment reported. Railway accessible project: a database deployment only, no listed API deployment.

Actual controlled production API instance count: **UNKNOWN**, not zero. Separate external workers, load balancer, restart policy, retained old revisions and production application revision identity are UNKNOWN.

Railway's database deployment identity cannot be used to attribute API database sessions to application generations. Development workflows do not establish production generation boundaries.

## 7. Fleet/drain evidence

The Postgres service exposes a draining-related variable name, and provider metadata exposes database deployment redeploy/rollback capabilities. Neither proves an application traffic drain, worker stop, session fence or a privileged DB actor.

No actual mechanism is verified for this full chain:

```text
identify all old API/workers → stop traffic and background work
→ prevent old restart/reconnection → terminate/deny old sessions
→ verify zero unsafe access → cut over → enable compatible generation
```

A readiness endpoint alone does not enforce this chain. This report does not authorize testing it by stopping a service or terminating sessions.

## 8. Old-reader analysis

`routes/healthIntelligence.ts`:

- 168: snapshot reuse by motorcycle/epoch/version/fingerprint, no format.
- 170: category read by snapshot ID.
- 201: immediate winner lookup without format.
- 234–250: Passport persisted Health selection and categories.
- 333–336: current-epoch history and category reads.

`routes/passport.ts` imports the persisted Health loader; sale presentation consumes composed Passport Health. These remain accessible to an old process with DB access. Existing access locks protect owner/epoch authority, not binary capability.

**Old SELECT prevention is not proven.** An incompatible reader must not obtain ambiguous canonical rows merely because INSERT fails or readyz reports a mismatch. No database-role/policy or runtime-generation boundary has been verified to deny these reads.

## 9. Old-writer analysis

The existing snapshot insert uses the old triple conflict target (`healthIntelligence.ts:197–204`). The selected future index design may reject that statement but does not revoke SELECT.

0012/0036 immutability/purge rules do not implement binary-generation control. Compatible category/snapshot transaction behavior is unchanged. Old inFlight promises (`healthIntelligence.ts:209–223`) and retries are not cancelled by a migration ledger mismatch.

It is UNKNOWN whether deployed principals could bypass table grants as owners/superusers. A proposed REVOKE cannot be certified effective without that evidence.

## 10. Background worker analysis

Known repository processes capable of DB access:

| Process/job | Scope |
|---|---|
| API request process | Health snapshots/categories, Passport, history, garage and other domains |
| Motorcycle trash purge timer | Direct category-before-snapshot deletion; garage, ownership and public-representation cleanup |
| Ride trash purge/discard timers | Ride/trash reconciliation; not identified as canonical lookup paths |
| AI media cleanup timer | Media cleanup state |
| Private-object cleanup timer | Private-object cleanup/reconciliation |
| Abandoned-credit recovery timer | Credit recovery state |
| Post-merge migration process | Database DDL/migrations |
| Explicit DB/admin utility scripts | Provisioning and phase2 operations when invoked; not shown as a deployed scheduled service |

Timers start inside `api-server/src/index.ts`, so each such API process can run them. HTTP draining does not stop them. No separate deployed worker is listed in the accessible Railway project; this does not exclude external workers or jobs elsewhere.

Only motorcycle purge among the listed timers was identified as directly deleting Health snapshots/categories. Do not claim every cleanup timer reads Health. All old DB-capable processes nevertheless require inclusion in the connection/fleet inventory.

## 11. Migration execution analysis

The repository's exact chain remains post-merge → install → build → db:migrate. No environment-specific condition or separate approval gate exists in that script.

The existing manual migration command is not separation because automation also invokes it. Neither a verified migration-only credential environment nor an authorized production execution stage was found in live accessible service metadata.

Markdown migration specifications can be reviewed/merged without SQL execution but are not implemented migrations. Unjournaled SQL, hidden journal entries and invalid/renamed migrations remain rejected workarounds.

Only an authorized privileged executor should ultimately be able to apply an approved artifact. Actual current privilege separation is UNKNOWN, so that requirement is not met.

## 12. Pending-journal readiness matrix

Classification is scoped to the specified state, not overall application safety:

| State | Classification | Current evidence/consequence |
|---|---|---|
| Old DB + old binary | SAFE for the existing legacy-only storage contract, assuming matching ledger and existing access checks | No canonical rows or new schema; current readiness may match |
| Old DB + migration-capable binary with new journal | BLOCKED for rollout | Current readiness reports head/count mismatch; server listener itself still starts |
| Pending migration + future compatible reader carrying new journal | BLOCKED | No approved pending-journal readiness contract; cannot invent an “ignore pending” exception |
| Pending source migration + still-running old binary/old DB | SAFE for legacy-only access before application of schema | Its old manifest may still match the unchanged DB. This is not proof automated migration stays disabled |
| Migrated DB + old binary | UNSAFE after canonical cutover | Readiness mismatch does not stop unfiltered reads, existing connections or timers |
| Migrated DB + future canonical-capable binary | UNKNOWN | Such integrated binary/fence is not implemented; matching ledger alone cannot prove schema capabilities, admission or role separation |

The old-binary pending state means a process still carrying the old manifest. If a process sees a new journal, the new-manifest mismatch case applies instead. No new readiness policy is adopted.

## 13. Proposed enforceable control architecture

**Conditional design only; environmental implementability remains unproven.**

1. Generation A and B use distinct non-owner, non-bypass runtime principals with no shared inherited access path; migration actor is separate. Confirm actual ownership/grants first.
2. Before cutover, a separately authorized actor blocks A's reconnection and terminates/denies every existing A session, including transactions, retries and timer pools. Verify the fence from independent connections.
3. Exclude old executable revisions from restarting with B credentials; credential distribution and deployment permission boundaries must enforce this.
4. Give only compatible B readers/writers the approved table access. Keep canonical writers disabled until schema readiness and admission gates are satisfied.
5. Merge automation validates migration integrity but lacks execution authority. A privileged, separate executor accepts a reviewed artifact head/hash and target only after explicit execution approval.
6. Use a rollback-compatible binary/role policy; never restore old unfiltered code against canonical rows.
7. Any failed inventory, role, session, schema or executor-approval check blocks cutover/activation.

This requires provisionable isolated principals, session-management authority, revision/credential distribution controls and an independently authorized executor. The actual environment evidence does not establish these prerequisites. No preferred architecture is automatically approved.

Minimum properties 1–5 (old reads/writes/sessions/reconnect/background exclusion), 6 (activation readiness), 7–8 (merge/executor separation), and 9–10 (rollback/fail-closed orchestration) all remain **unproven operationally**, not inferred from a design diagram.

## 14. Evidence gaps

- Verified mapping from the actual application production deployment to a database target.
- Live runtime/migrator/owner/grant metadata for that target.
- Authorized actor's actual role/session-management permissions.
- Complete API/worker/revision inventory and controlled restart/credential distribution.
- Ability to prove zero old unsafe sessions and deny new ones.
- A concrete approved pending-journal rollout and rollback-compatible binary.
- Independent migration execution authorization, separate from automatic merge hooks.

The live metadata narrows the known resources but does not close these gaps. UNKNOWN is not ABSENT.

## 15. Required privileged operations

None executed or authorized by this report.

| WHAT | WHY | WHO/system must authorize |
|---|---|---|
| Establish verified production target and read role/grant/owner/session metadata | Bind claims to the actual runtime, not an unrelated DB | Application deployment owner and DB administrator; provide a scoped read-only inspection channel |
| Provision generation/runtime/executor roles and adjust grants | Deny old reads/writes without granting runtime DDL authority | DB administrator under separately approved controls gate |
| Disable old reconnection and terminate sessions | Cover already-open pools/transactions and retries | Privileged DB actor with verified permission and explicit operation approval |
| Fence/stop old revisions and background instances | Prevent restart or misuse of new credentials | Deployment owner/orchestrator with authoritative inventory |
| Change merge/executor configuration and privileges | Prevent merge-triggered execution | Repository automation owner plus DB/deployment administrator |
| Apply reviewed schema migration | Execute only the approved artifact against verified target | Separate migration execution approval; not this gate |

No credential values should be supplied in chat or included in reports. A names-only configuration inventory cannot replace the scoped metadata inspection.

## 16. Verification plan

Executed read-only evidence: Replit deployment metadata; Railway project/service/environment/config/recent-deployment metadata; failed Replit-managed production role SELECT; current source inspections. No Railway SQL query, credential retrieval, role/grant change, session termination or deployment occurred.

Required later tests, only after controls are separately authorized:

- Independent old-role reads of snapshots/categories/reuse/winner/Passport/history denied after fence.
- Existing transactions/pools terminated or denied; reconnect/retry/restarted old replicas unable to regain access.
- Old background jobs excluded and compatible owner/epoch checks preserved.
- Merge a valid journaled migration with zero migration SQL execution; only approved executor can apply the exact approved head/target.
- Exercise all six readiness states, failed fence checks, interrupted rollout and compatible rollback.
- Verify canonical history is never deleted/relabelled to restore old code.

Repository integrity/documentation checks do not count as these production-control tests.

Executed local checks: migration verifier PASS (64 ordered/journaled migrations, exit 0); `git diff --check` and report whitespace PASS; exactly 17 numbered sections. HEAD comparison confirms no runtime, schema, scripts or `.replit` changes. Only the new report and the two requested result references changed.

## 17. Final decision

**BLOCKED — PRODUCTION TOPOLOGY / CONTROL DESIGN.**

Actual tooling confirms no active Replit deployment and an accessible Railway database-only project, but does not identify the complete application fleet or live production DB-role topology. Old-reader/session fencing and executor separation therefore remain unproven.

Next prerequisite: a verified application deployment-to-database mapping and scoped non-secret role/grant/session metadata, plus the deployment owner's authoritative API/worker inventory and control authority. Do not implement controls on assumptions.

No migration, schema/production code change, role/grant operation, runner change, canonical activation or H6/H7/H8.