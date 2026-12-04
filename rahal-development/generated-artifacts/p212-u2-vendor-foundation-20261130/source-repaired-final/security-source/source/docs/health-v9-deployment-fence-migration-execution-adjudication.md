# Health V9 — Deployment Fence + Migration Execution Separation

## 1. Scope

**BLOCKED.** Neither complete old-binary fencing nor separately controlled execution of a merged executable migration is established by the inspected repository/configuration.

Actual-environment follow-up: `health-v9-production-topology-control-design.md` remains **BLOCKED**. Live metadata identifies no active Replit deployment and an accessible Railway Postgres-only project; actual application fleet and production DB-role topology remain unverified.

Brief: `attached_assets/Pasted-Health-V9-Deployment-Fence-Migration-Execution-Separati_1791015962681.txt`. Documentation only. The selected format column, two partial unique indexes, ownership-epoch scope and exact conflict predicates remain unchanged. H4 remains closed. No migration, production code/schema, runner/configuration or activation change.

## 2. Existing deployment/runtime evidence

- `.replit` configures development API, Control Center and Expo workflows; API uses NODE_ENV=development and package start command. Workflow port readiness is not a production fleet fence.
- `.replit` also configures `scripts/post-merge.sh` as the post-merge hook. Its configured path was previously confirmed and remains in the inspected file.
- `artifacts/api-server/src/index.ts:9–30` validates PORT then calls app.listen; it does not await schema readiness before accepting connections.
- `routes/health.ts` exposes `/healthz` and `/readyz`. Healthz returns an OK response; readyz queries DB connectivity and migrationReady.
- `lib/db/src/migrationReadiness.ts:51–63` compares applied migration ledger count/head to the binary's bundled journal. It does not validate the canonical indexes, DB roles or per-request format capability.
- Searches found no project-owned Railway manifest, Dockerfile or `.github/workflows` deployment pipeline establishing fleet replacement/drain enforcement. Development module configuration is not proof of the production database version/topology.

An available Railway integration is not evidence that these particular services/roles are provisioned or fenced. No deployment was initiated and no live provider topology or production role grants were queried. Those are explicitly unknown, not asserted absent.

## 3. Existing DB role evidence

`lib/db/src/index.ts:7–14` builds a pg Pool from DATABASE_URL and exposes Drizzle over it. `lib/db/drizzle.config.ts` also uses DATABASE_URL for migration credentials.

These references prove configuration keys, not their secret values or database principals. No connection string value was accessed or printed.

Source searches for CREATE ROLE, GRANT, REVOKE, DATABASE_ROLE and session termination found no applicable runtime/migrator role provisioning or privilege fence. The code does not establish separate old/new/migration principals, table ownership, non-owner privileges, NOLOGIN control or a privileged termination actor.

Runtime and migration commands may receive different environment values operationally; the repository does not prove that separation. Do not assume either identical or separate actual production principals.

## 4. Existing connection/session controls

The pool has no explicit application_name identifying a binary generation. No API process shutdown handler, pool drain, pg_terminate_backend operation or generation-aware session revocation was found in the production API entry path.

Standalone test/provisioning scripts calling pool.end do not terminate other processes' pools. Mobile build signal handling is unrelated to server DB sessions.

Credential rotation alone would not kill already-authenticated DB sessions. Readiness failure does not terminate them. No evidenced mechanism covers already-running old processes, retry loops or captured in-flight work.

## 5. Existing deployment/drain controls

The readiness endpoint can report a mismatch **if requested**. The repository does not establish a load balancer that removes every old instance based on it, nor that such removal stops background jobs/direct DB access.

Even a configured readiness probe would not by itself revoke old DB privileges or cancel current transactions. Existing old binaries do not gain new checks when new source is merged.

No demonstrated revision-based route admission, old-generation DB connection fence or forced fleet/session termination mechanism was found. Development workflow restart controls are not a proof that every production/API/worker instance has stopped.

## 6. Old-binary read/write analysis

| Existing access | Evidence | Why current controls do not fence old code |
|---|---|---|
| Reuse lookup | `healthIntelligence.ts:167–170` | Epoch/version/fingerprint filter has no identity_format |
| Insert/conflict | Same:197–204 | Old triple target; future index replacement can reject insert, but cannot prevent preceding reads |
| Immediate winner read | Same:201 | Motorcycle/version/fingerprint, no format; not repaired by insertion failure |
| Category reads/inserts | Same:170,202–205 | Snapshot ID relation does not identify the calling binary or its format capability |
| Passport persisted Health | Same:234–247; `passport.ts:6` import | Existing latest persisted selection remains available to an old process |
| History | Same:323–340 | Lists current-epoch snapshots without format discrimination |
| Direct DB access | Shared Pool export | No role/policy boundary demonstrated |
| Ordinary UPDATE/DELETE | 0012/0036 triggers | Immutability blocks ordinary mutation, not SELECT or INSERT; authorized purge exception unchanged |

Latest snapshot selection is legitimate existing presentation behavior for compatible readers, not canonical reuse proof. This gate's fence must nevertheless exclude old readers after cutover as required, rather than treating display endpoints as an exception.

Owner locks and epoch revalidation protect access to a motorcycle. They do not identify executable generations. Process-local inFlight promises at `healthIntelligence.ts:209–223` can survive a readiness change and are not a fleet fence.

## 7. Background worker analysis

`artifacts/api-server/src/index.ts:32–96` invokes recurring work in each API process: motorcycle trash purge, ride trash purge, media/private-object cleanup, abandoned-credit recovery and ride-discard reconciliation.

Motorcycle purge reaches snapshot/category deletion (`routes/garage.ts:167–178,786–813`). Other listed jobs are not independently identified as snapshot readers; they still demonstrate that removing HTTP traffic does not stop DB work.

Timers are unref'ed, not externally revoked. Startup immediately invokes several jobs. No separate worker manifest or central generation fence was established. Every API replica may run its own timers. Unknown external workers cannot be certified covered by a repository-only inventory.

## 8. Migration runner analysis

- `scripts/post-merge.sh:1–6`: strict shell, install, API build, then unconditional `pnpm --filter @workspace/db run db:migrate`.
- `.replit [postMerge]`: selects that script with a 300000-ms timeout.
- `lib/db/package.json`: db:migrate invokes drizzle-kit migrate with drizzle.config.ts; push/push-force and phase2 migration commands also exist as explicit commands, not approved gated execution stages.
- `lib/db/drizzle.config.ts`: standard schema/migrations paths and DATABASE_URL credentials; no approval switch or separate environment condition.
- `scripts/verify-migrations.mjs`: checks SQL/journal correspondence and computes hashes; it does not control execution authorization.

No branch, development-only condition, signed approval, manual CI stage or disabled-by-default migration execution setting was found on the post-merge path. An executable journaled migration merged into this path can run automatically. A shell failure earlier in the hook is not an execution fence.

## 9. Migration implementation/execution separation options

| Option | Actual status |
|---|---|
| Existing manual db:migrate command | Exists, but automatic hook also invokes it; manual availability does not provide separation |
| Environment-specific hook | Not implemented in inspected script; production/development differences cannot be assumed |
| Separate authorized deployment stage | No evidenced stage in repository configuration |
| Runner approval flag | Not implemented; adding it would require a separate authorized control change and bypass analysis |
| Non-executable Markdown specification | Supported by existing docs and ignored by the executable migration journal; safe for design/review only, **not an implemented migration** |

No unjournaled SQL, renamed/invalid migration, hidden journal entry or verification bypass is selected. Documentation can be merged without introducing an executable migration, but cannot be counted as satisfying the requested executable-artifact separation.

There is also a readiness consequence: merging an additional journal entry before applying it changes the expected migration count/head. A binary using that manifest reports not-ready against the old DB. Future separation must define which compatible artifact runs during review/approval; disabling automatic execution alone is not a complete rollout design.

## 10. Selected mechanism, if actually enforceable

**No existing complete mechanism selected.** The two acceptance criteria are not proven.

Candidate for a separately authorized control implementation:

- Distinct non-owner runtime roles for incompatible generations, no shared inherited grants; prevent old-role reconnection, revoke old-role access and terminate existing sessions, with verification covering all old sessions and background processes.
- Separate privileged migration executor; runtime/post-merge contexts lack migration authority. A controlled executor authorizes a specific reviewed migration head/hash and environment, not a user-supplied HTTP flag.
- Compatible runtime readiness/capability checks supplement, not replace, the DB-generation fence.

These are proposals, **not infrastructure asserted to exist**. Actual grants, owners, privileged actor and rollout inventory must be supplied/verified before this can become an enforceable selected mechanism.

## 11. Exact remaining blockers

1. Unknown production DB principals, ownership/grants and privileged role/session control.
2. No demonstrated exclusion of old readers, existing sessions, timers, retries and deployment overlap.
3. Automatic post-merge migration invocation has no separate authorization boundary.
4. No implemented non-bypassable privileged execution stage or safe pending-journal readiness workflow.
5. Production fleet/background inventory and enforced shutdown/connection coverage are not established.

Failure of either A or B suffices for BLOCKED; here both remain unresolved.

## 12. Required future implementation changes

Proposals only, requiring separate authorization:

- Add enforceable generation-specific DB access controls and a privileged, auditable session-fencing operation; implement coverage checks before cutover.
- Separate runtime and migration credentials/permissions without assuming current credentials have suitable privileges.
- Replace automatic execution on merge with validation-only behavior plus an explicitly approved execution stage; assess every migration/push/phase2 command entry point so the boundary cannot be bypassed by the normal automated environment.
- Define migration head approval, schema capability readiness and compatible rollback artifacts, including the pending-journal interval.
- Add bounded shutdown handling for HTTP, timers, in-flight work and pool closure as defense in depth—not the only old-binary fence.

No such code/config changes were made.

## 13. Required operational controls

Before approval, obtain non-secret evidence of:

- Actual database/table owners, runtime roles, inherited grants and ability of a controlled actor to revoke access, block new connections and terminate sessions.
- All production API/worker instances and rollout generations; the source of authoritative inventory.
- How old processes are prevented from restarting/reconnecting and how cached/in-flight operations are cancelled or denied before cutover.
- Who controls migration credentials, how a specific reviewed artifact/environment is authorized, and how merge automation is denied execution authority.
- A compatible rollback deployment that preserves canonical rows, discriminator and indexes.

No credentials should be posted in a report. Privileged operations require separate execution authorization. Operator reminders without enforced DB/runtime controls cannot satisfy this gate.

## 14. Verification/test plan

After controls are separately authorized/implemented, verify with real independent sessions:

1. Old-role SELECT on snapshots/categories, reuse/winner paths and Passport/history is denied after the fence.
2. Old INSERT/UPDATE and authorized-purge attempts cannot bypass the generation fence.
3. Pre-opened pooled sessions and transactions are terminated/denied; retries and old-process restart cannot reconnect.
4. In-flight promise, timer jobs and overlapping old replicas cannot access canonical storage after cutover.
5. Compatible readers/writers retain correct owner/epoch behavior; no role inheritance bypass.
6. Merging a valid journaled migration performs verification but zero migration SQL.
7. Unapproved/mismatched head/environment execution fails; only the authorized executor can apply it.
8. Failed deployment/fence/executor approval leaves canonical activation disabled.
9. Pending journal and rollback binaries have explicit fail-closed readiness behavior.
10. No verifier bypass, old-row rewrite or canonical relabeling during recovery.

This gate performs source/config inspection only; it does not run live SQL, revoke sessions, execute migrations or claim these future tests passed. Repository migration integrity and document diff checks are recorded at delivery.

Executed checks: `node scripts/verify-migrations.mjs` passed (64 ordered/journaled migrations, exit 0); `git diff --check` and document whitespace checks passed. The report has exactly 15 numbered sections. HEAD comparison confirmed no runtime, schema, migration, script or `.replit` changes; only this new report and the two requested report references changed.

## 15. Final decision

**BLOCKED — DEPLOYMENT FENCE + MIGRATION EXECUTION SEPARATION.**

The repository demonstrates a migration-ledger readiness endpoint and automatic migration execution, but not a complete old-binary read/session fence or an approval-separated executable migration workflow.

Next prerequisite is an explicitly authorized controls design/implementation backed by actual role and deployment topology evidence. This report does not authorize that implementation or privileged execution.

No migration, schema/Health change, runner/configuration change, canonical activation, H6/H7/H8 or schema-design reopening.