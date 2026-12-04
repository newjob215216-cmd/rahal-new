# Infrastructure feasibility and database access scope gate

**INFRASTRUCTURE / DEPLOYMENT BLOCKER**

**Gate stopped by user instruction. Not PASS; not qualified.**

Do not implement the gateway, database roles, maintenance fence, credential changes, migrations or Health changes. Keep protected Health files unchanged. Subsequent Development work must be independent of Health concurrency qualification and must not modify Health V9. The findings and potential decisions below are retained as evidence, not authorization to continue this gate or implement its proposals.

Read-only Development assessment. No production connection, role change, credential rotation, migration, infrastructure mutation or adversarial scenario was performed. Findings below distinguish source/configuration evidence, live metadata, engine-level feasibility and unverified provider capabilities.

## 1. Actual Development topology

Two independent read paths identified the same database:

| Observation | Direct evidence |
|---|---|
| Application-configured connection | A temporary node-postgres client using the same DATABASE_URL input as the application |
| Application-side endpoint | `helium:5432`, from the client's resolved connection parameters; no connection string/password printed |
| Database / role | `heliumdb` / `postgres`, returned by SQL |
| Engine | PostgreSQL 16.10, x86_64 Linux |
| Platform metadata connection | Development SQL tool also returned `heliumdb`, `postgres`, same version |
| Server-reported connection | inet_server_addr/port NULL; listen_addresses empty; unix_socket_directories `/run/postgresql`; socket permissions `0777` |
| Server settings | max_connections 112; autovacuum on; shared_preload_libraries `timescaledb,helium` |
| Installed extensions in this database | plpgsql 1.0, btree_gist 1.7 |

**Do not conflate the two connection views.** The application connects to a named service on port 5432, while PostgreSQL reports a local backend connection. That is consistent with platform-mediated transport; its precise forwarding/pooling implementation was not inspected. The SQL listener settings do not prove that the application cannot connect over its `helium` endpoint. No PgBouncer or transaction-aware admission gateway was verified.

Official Replit documentation identifies Helium as its current Development PostgreSQL infrastructure and distinguishes Development from production. Documentation does not establish the per-process isolation, custom HBA control, or stale-instance fencing capabilities required here.

## 2. Connection paths, pools and processes

### Source-confirmed execution paths

| Path | Connection mechanism / role binding |
|---|---|
| API route and library operations | `lib/db/src/index.ts:13–14`: node-postgres Pool from DATABASE_URL, wrapped by Drizzle |
| Each additional API process | Its own module instance/pool; no cross-process singleton or admission authority in this constructor |
| Drizzle migration/push | `lib/db/drizzle.config.ts` uses the same DATABASE_URL |
| Post-merge automation | `.replit` selects `scripts/post-merge.sh`; line 6 runs db:migrate directly |
| Phase-2 migration CLI | `lib/db/src/phase2.ts:245–258` opens its own pg.Client and launches a migration child with the selected URL; advisory serialization is only among participating migration runners |
| Simulator registration script | `artifacts/api-server/src/scripts/registerSimulatorMotorcycle.ts` imports the shared DB package |
| Workspace shell/admin/agent SQL | Direct connection possible; the read-only inspection itself succeeded without any proposed gateway |
| Test/qualification clients | Can open pg.Client connections using configured credentials or selected test URLs. These demonstrate credential reachability, not ordinary production callers |

The runtime role binding was verified by a read-only client constructed from the configured application connection input. It was not inferred solely from the SQL tool's administrative role.

The application Pool constructor sets no explicit size, transaction-fencing, or external-pooler configuration. It is a client-side pool, not an authorization boundary. Provider-side pooling remains unknown.

### Source inventory of shared-DB importers

Under `artifacts/api-server/src`:

* Entry point: `index.ts`.
* Libraries: canonicalHealthInputLoader, catalogQuality, creditRecovery, developmentMockAuth, provisionAdmin, scannerAccess, vpicCatalogImporter.
* Middleware: garageAccess, rateLimit.
* Routes: account, admin, aiMedia, aiReceipt, ai, billing, components, garage, goldenRoads, healthIntelligence, health, history, maintenance, manufacturerKnowledge, map, motorcycleCatalog, ownership, passport, ride, saleListing, storage, sync, workshops.
* Operational script: registerSimulatorMotorcycle.

Helpers receiving `db`/`tx` from those callers share the same access path even without importing the package themselves. This source search is not an inventory of undocumented external jobs.

### Background work

`artifacts/api-server/src/index.ts:60–95` starts work immediately and schedules:

1. Motorcycle trash purge: hourly.
2. Ride trash purge: hourly.
3. AI media cleanup: every five minutes.
4. Private object cleanup: every minute.
5. Abandoned AI credit recovery: every minute.
6. Expired ride-discard reconciliation: every second.

These are in-process jobs, not separately isolated worker identities. When started with the configured runtime input, they use the same shared database authority as the API. Every extra API process can instantiate them again; this assessment does not assert their internal idempotency or global exclusivity.

### Current versus possible instance count

`.replit` configures one API workflow, one Control Center dev server and one Expo preview. No replica limit or database-access exclusivity follows from that configuration.

The shell process-name snapshot exposed one Node process but did not establish its application identity. The sampled database activity contained the inspection backend, not identifiable live API sessions. Neither observation proves a global one-instance limit. Additional workspace processes can open their own connections; future deployment replicas and external jobs are unknown.

Frontend source search found no browser/mobile DATABASE_URL use; the sole match was a test forbidding it. Browser clients use the API, not PostgreSQL. This does not prove that frontend **development-server/build processes** are isolated from inherited workspace credentials.

## 3. Actual roles and privileges

The only catalog role with LOGIN was **postgres**:

* SUPERUSER, INHERIT, CREATEROLE, CREATEDB, REPLICATION, BYPASSRLS all true.
* Connection limit -1.
* Owns `heliumdb`; datacl NULL means default privileges, not denial.
* Effective CONNECT true.
* Effective USAGE and CREATE on public schema true.
* Owns all observed public objects: 80 ordinary tables, 227 indexes and one sequence.
* Effective SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES and TRIGGER privileges: **80/80 public tables for each privilege**.
* Sequence `sync_changes_cursor_seq`: USAGE, SELECT and UPDATE true.
* EXECUTE on `pg_terminate_backend(integer,bigint)` true; no termination was attempted.

Public schema owner is `pg_database_owner`. Its ACL grants that owner USAGE/CREATE and PUBLIC USAGE. Drizzle schema owner is postgres.

Other roles were PostgreSQL predefined **NOLOGIN** roles:

`pg_checkpoint`, `pg_create_subscription`, `pg_database_owner`, `pg_execute_server_program`, `pg_monitor`, `pg_read_all_data`, `pg_read_all_settings`, `pg_read_all_stats`, `pg_read_server_files`, `pg_signal_backend`, `pg_stat_scan_tables`, `pg_use_reserved_connections`, `pg_write_all_data`, `pg_write_server_files`.

Observed memberships: pg_monitor includes pg_read_all_settings, pg_read_all_stats and pg_stat_scan_tables. These are not separate deployed application or maintenance login identities. Their effective CONNECT privileges do not turn NOLOGIN roles into authenticated entry points.

**Consequence:** every component holding the configured postgres credential can open transaction-starting SQL and has engine-level authority for REINDEX, ALTER, VACUUM, index maintenance and administrative operations. That is a capability finding, not a claim that normal API handlers currently issue these commands.

PostgreSQL supports narrower roles/grants, and the current role advertises role-management authority. **Engine-level role separation is feasible but unconfigured.** Actual Helium support/persistence for custom login roles, provider restrictions and secure distribution must still be established. No CREATE ROLE or permission-denial experiment was performed.

## 4. Direct-SQL bypasses and deny-by-default feasibility

Current bypasses are concrete:

* The shared Pool directly reaches PostgreSQL.
* A newly constructed pg.Client reached it during this assessment.
* API middleware runs database work before Health handlers.
* Background timers do not traverse HTTP ingress.
* Migration/push tools and the post-merge hook have direct database configuration.
* Phase-2 tooling has an independent connection and child-process path.
* Workspace/admin SQL and test tooling can use the same privileged connection authority.

The effective server HBA metadata returned:

```text
local: all databases, all users, password
host:  all databases, all users, all addresses, password
```

These rules are not a per-gateway allowlist. They also do **not** prove that this database is publicly reachable: provider networking may impose additional boundaries, and the server listener reports no TCP listeners.

A true deny-by-default application boundary needs both exclusive credential custody and a connection path that ordinary processes cannot use. Neither currently exists as a verified control. An unused weaker credential alongside an accessible postgres credential would not fix the bypass.

## 5. Trusted-gateway feasibility and credential custody

DATABASE_URL and PGPASSWORD were confirmed present through the secret-existence API and identified as **runtime-managed**. No secret values were displayed or saved.

Runtime and migration source consume DATABASE_URL directly. Workflow commands do not themselves remove inherited database credentials. A gateway written in the same workspace does not automatically become their exclusive custodian.

Required changes, proposals only:

1. Separate gateway execution/credential custody from ordinary API, worker and development-tool processes.
2. Remove every ordinary runtime's ability to obtain/reuse the target database's privileged credential.
3. Bind permitted database connections to the gateway identity, including alternate endpoints and already-open sessions.
4. Split application-runtime permissions, maintenance ownership and migration/admin authority.
5. Move callers and operational tools onto mediated execution rather than leaving a second raw SQL path.
6. Provide a separately durable controller and enforceable gateway-incarnation revocation.

The available environment tooling treats DATABASE_URL and PGPASSWORD as runtime-managed keys, not ordinary removable custom secrets. No verified per-workflow capability was found to withhold them from ordinary application processes while exposing them only to a trusted sibling gateway.

Unsetting a variable in a child shell, changing the variable used by the ORM, or promising not to read the old credential is not proof of isolation from peer processes, tooling or platform injection.

**Current conclusion:** PostgreSQL-level permission splitting is possible in principle. Exclusive gateway custody in this Development topology is **not established**. It requires an approved execution-isolation/provider arrangement, potentially a separate service/workspace boundary, not just an application helper.

There is no demonstrated fundamental PostgreSQL requirement to share one credential. Sharing is a property of the current configuration; the ability to eliminate it securely on this platform is the unresolved infrastructure question.

## 6. Stale-instance, revocation and multi-instance control

An old API process may retain:

* a copy of the postgres credential;
* authenticated idle pool connections;
* an active transaction;
* timer work, pending callbacks or queued client work.

A process-local flag or replacement deployment does not revoke those capabilities.

| Control | Actual availability / limitation |
|---|---|
| pg_terminate_backend | Function privilege verified; no execution tested. Terminates a session, not the holder's ability to reconnect |
| Revoke CONNECT / change password / NOLOGIN | Native PostgreSQL mechanisms; changes were not attempted. Existing sessions need separate handling; superuser authority cannot be constrained by ordinary table grants |
| Role privilege reduction | Native capability; not configured or tested against this provider's runtime management |
| Gateway-incarnation network revocation | No verified control/API, endpoint policy or enforcement acknowledgment |
| Separate process/credential boundary | Not configured; per-workflow isolation not evidenced |
| Durable closure flag | Proposed only; even if implemented, cannot stop current raw SQL clients |

Exact surviving races:

* A credential holder reconnects after an observer terminates its known PID.
* A still-authenticated pooled session starts a transaction after credential rotation.
* A delayed BEGIN arrives after a request-level flag check.
* A replaced service resumes using its retained pool or credential.
* Maintenance verification sees idle sessions, then an unfenced process issues SQL.

Under current controls there is no proved way to clear an uncertain gateway permit and know the old sender cannot later act. Such a permit must remain unresolved. This is unrecoverable **within the proposed controller protocol without an external isolation/termination authority**, not proof that the provider can never shut down the environment.

## 7. Maintenance issuer coverage

| Issuer | Current capability / bypass | Possible control and limit |
|---|---|---|
| API/in-process jobs | postgres capability, direct pool; no normal REINDEX execution established | Technical role reduction and mandatory gateway possible in principle; absent now |
| Drizzle push/migrate | Same direct credential input | Can be redesigned behind maintenance execution; currently bypasses |
| Post-merge automation | Configured direct db:migrate | Must be included in lifecycle approval; currently not fenced |
| Phase-2 runner | Independent connection and migration child | Its advisory lock is not Health admission; must be adapted |
| Workspace shell/admin SQL | Direct privileged access demonstrated read-only | Can be governed operationally; cannot technically constrain an unrestricted administrator with its own voluntary flag |
| Test/qualification tooling | Can reach target using supplied credentials | Constrain targets/credentials; not misclassified as production workers |
| Provider/platform SQL and lifecycle actions | Full operational inventory/identity not visible | Requires provider contract/control decision; not claimed technically fenced |
| Autovacuum/autoanalyze | autovacuum on; launcher observed | Does not honor application permits; native activity remains a residual boundary |
| TimescaleDB launcher | Background launcher observed; preloaded library present | Provider/native activity, not an application timer; active scheduled Timescale jobs were not established |
| Checkpointer, background writer, WAL writer, logical replication launcher | Observed backend types | Outside the application controller; not all are SQL/index maintenance, and none imply universal no-wait guarantees |

The current database lacks a timescaledb extension entry despite its preloaded launcher. Do not infer installed hypertables or active scheduled maintenance from the launcher alone.

An operator can choose to route its own commands through a controller. That is not technical exclusion until alternate credentials and execution paths are removed. Provider administrators and native workers remain outside application IAM unless the provider supplies an enforceable arrangement.

## 8. Development versus future deployment

**Verified Development:** Helium endpoint, configured application role, engine metadata, current role/ACL ownership, shared Pool, source-defined timers/tooling, configured workflows and direct read-only access.

**Not established:** future production database/service binding, production role names/grants, deployment replica topology, private networking, gateway identity isolation, provider maintenance controls, production failover behavior or durable authority hosting.

A Railway management integration is listed in the environment, but that does not bind this application's Development database or establish a production PostgreSQL deployment. No production service was queried.

Official documentation's Development/production separation does not transfer this Development superuser finding to production, nor does it prove that a future external/provider topology supports the gateway design.

Controls that can be investigated next in an authorized disposable setup include custom-role behavior, least-privilege grants, gateway-only credentials, process replacement and connection fencing—**only after the required platform isolation mechanism is selected**. A local mock cannot prove a provider control that does not exist.

## 9. Recovery and autonomous-maintenance limits

A separately durable control store can preserve closure intent and operation records across controller replacement. No such store/controller is configured or verified here.

Durability alone is insufficient: a recovered CLOSED record cannot stop an old process with direct postgres access. Recovery needs both state preservation and enforceable sender revocation, including live connections and reconnection.

The application's controller cannot technically exclude an unrestricted provider/superuser or make autonomous PostgreSQL background work consult its permit ledger. Native features may offer selective operational configuration, but neither disabling autovacuum nor altering provider settings is approved or qualified here.

The residual boundary must therefore name uncontrolled provider/native work and its possible waits/failures. **No transaction-wide fail-fast protection against all database activity is established.**

## 10. Required assumptions — explicit classification

A = VERIFIED NOW; B = FEASIBLE BUT NOT YET CONFIGURED; C = REQUIRES PROVIDER / DEPLOYMENT DECISION; D = NOT TECHNICALLY ENFORCEABLE within the stated application authority; E = UNKNOWN.

| Assumption | Class | Evidence / limit |
|---|---|---|
| Current Development DB/role identified | A | Independent configured-client and metadata observations |
| Applications currently access SQL directly | A | Successful read-only client and shared Pool source |
| Distinct roles/grants exist as native PostgreSQL capabilities | B | Engine/version and current role attributes; no mutation tested |
| Provider permits/preserves the intended custom-role setup | E | No documented/tested provider guarantee obtained |
| Gateway alone can hold target DB credentials | C | Needs execution/secret isolation not proved by current workflow configuration |
| All alternate target DB connection paths can be denied | C | HBA is broad; provider front-door/network control unverified |
| Old gateway incarnations can be conclusively disconnected and prevented from reconnecting | C | Session termination alone is insufficient |
| Every caller and external maintenance issuer has been inventoried | E | Source inventory established; external/provider inventories missing |
| Shared durable admission authority is available with required recovery semantics | C | Hosting/failure model and implementation unselected |
| Local cooperative flags can constrain raw postgres clients | D | Those clients bypass the flag entirely |
| Application fence can constrain unrestricted provider/superuser action | D | Privilege and operational authority exceed the fence |
| Native background activity must honor application permits | D | No such native integration exists in this design |
| Future production supports these controls | E | No verified production binding/topology |

“B” is not a deployment qualification or permission to configure roles. The composite gateway boundary remains blocked because its essential C/E assumptions have not been established.

## 11. Blockers and minimum decisions

| Blocker | Exact missing capability and present bypass | Category | Minimum decision/evidence before implementation |
|---|---|---|---|
| B1 Exclusive credential custody | Ordinary processes can use runtime-managed postgres input; no verified isolated custody | Development / architectural / provider | Select and demonstrate an execution boundary that prevents ordinary services obtaining target credentials |
| B2 Deny-by-default connection access | Direct pg.Client works; no verified gateway-only endpoint policy | Provider / deployment | Identify the provider-supported connection restriction and how existing/alternate sessions are covered |
| B3 Stale sender revocation | Old pool/credential can outlive a flag, restart or PID termination | Architectural / provider | Specify an enforceable per-incarnation isolation action with completion evidence and reconnection exclusion |
| B4 Least-privilege identities | Only postgres LOGIN; shared superuser across runtime and tools | Development / deployment | Confirm supported role lifecycle and approve exact application, maintenance, migration and observer privilege ownership |
| B5 Maintenance issuer closure | Scripts, shell/admin and provider/native activity bypass admission | Architectural / provider | Approve full issuer inventory and controlled execution paths; explicitly accept or reject residual uncontrolled activity |
| B6 Durable recovery | No deployed authority/store; stored state cannot fence raw clients | Architectural / deployment | Choose independent durable authority and fault/recovery model, contingent on B1–B3 |
| B7 Complete topology | Configured workflow count is not actual replica/external-job inventory | Deployment | Establish process/service/job ownership and future database binding before cross-instance qualification |

These are infrastructure/scope decisions, not requests to modify protected Health code.

## 12. Read-only evidence ledger

Live metadata queries inspected:

* version/current_database/current_user/connection settings;
* pg_roles and pg_auth_members, without authentication secret catalogs;
* pg_database, pg_namespace and public-object ownership;
* has_database_privilege, has_schema_privilege, has_table_privilege, has_sequence_privilege and has_function_privilege;
* pg_stat_activity grouped by backend type/user/application/state, without business query text;
* pg_extension and selected pg_settings;
* pg_hba_file_rules without authentication options/secrets.

The configured-client probe ran SELECT only and disconnected. It did not start an application server, trigger its timers, terminate a backend or attempt maintenance.

Source/configuration evidence: `.replit`, `lib/db/src/index.ts`, `lib/db/drizzle.config.ts`, `lib/db/package.json`, `lib/db/src/phase2.ts`, `scripts/post-merge.sh`, `artifacts/api-server/src/index.ts`, plus the bounded importer/connection search recorded above.

Platform references consulted:

* https://docs.replit.com/features/data-and-storage/development-and-production
* https://docs.replit.com/features/data-and-storage/sql-database
* https://docs.replit.com/features/data-and-storage/connection-details
* https://docs.replit.com/core-concepts/project-editor/app-setup/secrets

Platform documentation is contextual evidence, not proof of a gateway-specific ACL or revocation mechanism. No 22-case adversarial run was executed. Report completion is not architecture qualification.

The targeted documentation search did not establish custom-role support, per-workflow credential withholding, gateway-only endpoint policy or per-incarnation revocation. Those are unknowns, not assertions that Replit cannot support them.

Integrity check: all **1,763 protected artifacts/lib/scripts/configuration file hashes** match the prior captured baseline. Changes are confined to this report and an agent note about interpreting Helium client/server connection metadata.

**INFRASTRUCTURE / DEPLOYMENT BLOCKER — STOPPED; NOT PASS**