# Maintenance fence contract qualification

**BLOCKED / NOT QUALIFIED**

The state-machine model passed its cooperative closure/drain/maintenance/reopening checks. It did **not** prove complete admission or maintenance coverage. Direct SQL bypasses were demonstrated, and a reservation granted before closure started a PostgreSQL transaction after closure.

No production implementation was changed. These are disposable-infrastructure findings and source inventory, not a claim that a fence is installed in production.

## 1. Evidence and limits

* [Final run: exact SQL, timestamps, states, barriers and observations](maintenance-fence-evidence/run.json)
* [Protected-file hashes](maintenance-fence-evidence/hashes.json)
* [Initial narrower run](maintenance-fence-evidence/initial-run.json)
* Isolated runner: `artifacts/api-server/.qualification/maintenance-fence.mjs`

The final run used a newly cloned, pre-migrated disposable PostgreSQL database. No migration runner was invoked. Sessions were independent: Health-labelled client **177**, late client **179**, maintenance **180**, observer **181**. The database was dropped afterward.

The fence was a **single-authority, in-memory contract model**, with separate random control-plane and service credentials and synchronous admission/state decisions. Those credentials were neither logged nor persisted. It is not deployed control-plane infrastructure.

Health-labelled transactions in this test execute native PostgreSQL BEGIN/read/COMMIT or ROLLBACK. They do **not** invoke production Health calculation, HTTP middleware or snapshot persistence. The test proves specific coordinator/transaction properties, not end-to-end production integration or every route.

The initial run covered nine scenarios. The final run added the delayed-BEGIN race and tested unfenced REINDEX specifically while OPEN. Counts are not summed across runs. Both disposable databases were removed.

## 2. Health execution/admission inventory

All paths below have the `/api` prefix from `artifacts/api-server/src/app.ts:219`.

### Snapshot-producing routes

`routes/healthIntelligence.ts:298–301`:

1. `GET /motorcycles/:motorcycleId/health`
2. `GET /motorcycles/:motorcycleId/health/categories`
3. `GET /motorcycles/:motorcycleId/health/explanation`
4. `POST /motorcycles/:motorcycleId/health/recalculate`

All call `handleCurrent` → `calculateAndPersist` → `calculateAndPersistUnshared`. The exported function is also a potential direct server-call boundary. Source search found its ordinary production caller in `handleCurrent`, not a second production writer.

The current implementation loads/calculates before its final database transaction (`healthIntelligence.ts:173–184`). Admission only around snapshot INSERT would therefore be too late.

### Earlier middleware transaction

`app.ts:218` installs `garageAccessMiddleware` before routing. For motorcycle-scoped paths it starts an owner/access transaction before the handler (`middlewares/garageAccess.ts:12–26`). It specifically bypasses the `/health/recalculate` path, not the three GET calculation routes.

Consequently, a fence inserted only inside `handleCurrent` or the persistence helper would not prevent every Health-related transaction. Admission must cover the earlier middleware, or that boundary needs an independently qualified design. No middleware was changed.

### Other Health reads

* `GET /motorcycles/:motorcycleId/health/history` (`healthIntelligence.ts:302`): historical read, not generation; it still passes the earlier access middleware.
* `loadCurrentPersistedHealthForPassport` (`healthIntelligence.ts:231–250`) reads current-epoch persisted output and never creates a snapshot.
* Passport payload construction calls that adapter (`passport.ts:264`) when its Health section is selected. Its internal compose calls are private `GET /motorcycles/:motorcycleId/passport/preview` and public passport resolution (`passport.ts:309,490`). Public aliases at `passport.ts:500–507` are `/passport/:credential`, `.json`, `/page`, `/public/passport/:credential`, `/public/passports/:credential`, and `/passport/s/:publicShareId` with its JSON/page variants. Share CRUD is not another direct compose/Health-generation call.
* Public sale listings are an indirect consumer: `composeSale` → exported `composePassport` → persisted Health adapter (`saleListing.ts:158–160,365`). Cover GET `/sale/:credential` and `/sale-listings/:credential`, each with JSON/page variants, plus `/public/sale-listings/:credential` (`373–380`). They do not generate snapshots.
* AI is another persisted-output reader: `userContext` selects current-owner/current-epoch Health snapshots (`ai.ts:212–226`) when the conversation has a motorcycle (`859`). This is reached by `POST /ai/conversations/:id/messages` (`1045`), not by the separate retrieval-preview handler. It neither calls the pure Health calculator nor inserts a Health snapshot. A fence limited to `/motorcycles/*/health*` misses this reader.
* HealthContext's mobile/web requests are clients of the server routes, not independent database generators. Offline display of already-local data starts no server transaction.
* `healthEngine.ts:164` exports the pure calculator. Pure calculation alone takes no database protection; the authoritative admission boundary is the DB-backed operation, not a blanket ban on this mathematical function.

No additional normal production snapshot producer or scheduled generator was found in the source search. Test/oracle utilities are not production participants. External consumers, undocumented workers and deployed route/topology differences have **not** been exhaustively inventoried.

### Coverage result

The repository currently has no implemented authoritative maintenance fence covering these boundaries. The isolated model is not wired into any of them. Coverage is therefore **not proved**, including trailing-path aliases, ingress normalization, direct service calls, coalesced requests and multi-instance admission.

New callers must not join an existing in-flight calculation after closure merely because it is already running. Previously admitted shared work must retain its lease until the actual work ends, even if an HTTP client disconnects.

## 3. Maintenance issuer inventory

| Issuer/path | Evidence and coverage |
|---|---|
| `@workspace/db` `db:migrate` | Direct `drizzle-kit migrate`, lib/db/package.json:14. No Health fence admission |
| `push` / `push-force` | Direct Drizzle schema push, same package:11–12. Can modify schema outside a migration wrapper |
| Post-merge setup | `scripts/post-merge.sh:6` invokes `db:migrate` directly. No fence/drain step in that script |
| Phase-2 controlled migration CLI | `lib/db/src/phase2.ts:241–259` uses a PostgreSQL advisory lock to serialize participating migration runners. Health does not participate; it is not a Health drain fence |
| Shell/DB-console SQL by owners or privileged roles | REINDEX/ALTER/index commands can bypass application admission unless privilege/network/operational controls prevent it |
| Native autovacuum/autoanalyze | Disposable runtime reported `autovacuum=on`. Native workers do not call an HTTP maintenance fence |
| Manual VACUUM/ANALYZE and VACUUM FULL | Different lock behavior; must be separately covered or explicitly qualified as supported autonomous operations. They are not all equivalent to REINDEX |
| Index maintenance variants | REINDEX, concurrent variants, CREATE/DROP/ALTER INDEX and schema operations need issuer coverage; changing command flavor is not an exemption |
| Deployment jobs, operator automation, hosted/provider maintenance, extensions/background workers | Actual production identities, schedules and bypass privileges not supplied or inspected; **unknown**, not presumed covered |
| Test/schema utilities | Can issue DDL in test environments; do not invent them as ordinary production Health writers |

The disposable role had `rolsuper=true`, `rolcreatedb=true`, `rolcreaterole=true`, and authority to act as the configuration-table owner. This describes the **test credential**, not production privileges. The negative controls deliberately demonstrate why a voluntary state machine does not constrain such direct access.

There is no proof that every production maintenance issuer has been enumerated or must honor the proposed fence. Automatic maintenance must not be silently exempted, nor disabled as an unapproved workaround.

## 4. Exact state contract

| State | Required behavior |
|---|---|
| OPEN | Eligible work may be admitted through the authoritative service; maintenance execution is not permitted |
| DRAINING | No new Health transaction enters. Already-started, admitted transactions may finish. Maintenance must wait for verified drain; new Health requests fail rather than queue |
| MAINTENANCE | No Health admission. Only the authorized maintenance owner for the current operation/generation may act. Admission stays closed until explicitly validated reopening |

Transitions:

* OPEN → DRAINING: authorized closure, globally effective and ordered with transaction admission.
* DRAINING → MAINTENANCE: no live/pending/uncertain Health activity, complete drain evidence and exclusive maintenance ownership.
* MAINTENANCE → OPEN: explicit authorized action after successful maintenance and validation.
* Failure/incomplete work: remain closed. No time-based reopening or automatic reopening after a partial failure.

A new process must not default to OPEN when durable state is unavailable. The test model does default to OPEN at construction; it is therefore **not a crash-safe production coordinator**.

### Observed admission-to-BEGIN gap

MF-10 deliberately scheduled:

```text
OPEN: reservation issued to client 179.
Controller changes state to DRAINING.
Client 179 sends BEGIN, then SELECT txid_current().
Observer sees idle in transaction, xid 290011, while state is DRAINING.
```

A prior reservation is not proof that the database transaction began before closure. The synchronous admission check closes the race for *new reservations*, but not the gap between an old grant and PostgreSQL BEGIN.

Under the user's literal **no new Health transaction during DRAINING** requirement, this is unqualified behavior. Treating a reservation as an already-started logical transaction would be a contract reinterpretation, not a demonstrated fix. No such reinterpretation is adopted here.

The next design must make database-start admission and closure mutually ordered, including middleware and subsequent transactions of the same request. A lease must not authorize arbitrary later BEGINs.

## 5. Drain proof

Required drain evidence combines:

1. Authoritative closure acknowledged by every admission participant.
2. Registry of all admitted/pending Health work, bound to operation generation and real database sessions/transactions.
3. Database observation confirming those transactions ended, with unresolved disconnect/commit outcomes retained as unresolved.
4. No grant can be redeemed into a new transaction after the verified boundary.
5. No unregistered caller can create another relevant transaction through direct credentials, background paths or another replica.

`pg_stat_activity` alone is insufficient: an idle connection or no active query can precede more work, and a request can still be calculating outside SQL. Client-supplied application_name is not a security boundary. Binding must handle pool reassignment, backend PID reuse and shared work.

The prototype registered client 177, observed it `idle in transaction`, rejected premature maintenance and refused release with an unconfirmed outcome. After COMMIT it observed `idle`, released the lease, and rejected an admission injected **after drain observation but before MAINTENANCE**.

That proves the model's local new-reservation race is closed. It does not prove all-session drain, multi-process consistency, delayed-BEGIN safety or bypass exclusion.

## 6. Authority, maintenance ownership and security

The proposed authority must be a designated control-plane service/principal, not a browser, application query parameter, ordinary API credential or arbitrary maintenance process.

No actual production service identity has yet been designated and verified as that authority. The runner's control credential is test-only.

Required controls—not currently proved:

* Separate Health admission identity, control-plane transition identity and maintenance execution identity.
* Authenticated service-to-service operations; callers cannot set state/generation or forge a lease.
* One exclusive maintenance owner with a durable generation, safe takeover, and replay/stale-token rejection.
* Database/network privileges ensuring ordinary services cannot execute owner/DBA maintenance or bypass admission.
* A governed exception protocol for platform administrators; unrestricted superusers are not constrained by a voluntary application flag.
* Durable fail-closed recovery after controller crash, partition or lost ownership; no expired lease may silently reopen service.

MF-01 rejected an invalid control credential without changing OPEN. This is a local capability check, not qualification of network authentication, credential distribution, production RBAC or multiple controllers.

MF-09 then ran native REINDEX while OPEN without any maintenance capability. MF-08 entered a database transaction/read while MAINTENANCE without an admission lease. These negative controls demonstrate **missing enforcement**, not a newly discovered production security exploit.

## 7. Reopening and failure semantics

The cooperative test committed native REINDEX, checked configuration indexes were valid/ready, observed maintenance PID 180 idle, and required an explicit reopening action. Reopening before validation was rejected.

A later deliberately failed maintenance transaction produced SQLSTATE **22012**. After rollback, a validation call did not clear the failed-operation flag; reopening remained refused and state remained MAINTENANCE.

Production completion validation must additionally establish the intended operation finished, no maintenance transaction/session remains, schema/runtime expectations still hold, and all relevant instances agree on the new generation. A Boolean supplied by an operator or a single valid-index query is not sufficient for every migration.

Closed-fence Health result:

```text
code = LOCK_UNAVAILABLE
reason = MAINTENANCE_FENCE_ACTIVE
result = null
automaticRetry = false
fallbackReuse = false
```

Unknown/unverifiable admission authority: `ADMISSION_UNAVAILABLE`, with the actual reason. Unauthenticated control operations are denied separately; they must not change state.

In MF-03 the closed-state decision executed synchronously and generated **no database request**. This establishes no hidden DB wait for that local decision, not for an unbuilt network control plane. Do not put a blocking database lookup in front of this result and still call it immediate.

Lost commit acknowledgment must retain `INFRASTRUCTURE_FAILURE`, `stage=COMMIT`, `commitState=UNKNOWN`, absent result, no retry and no fallback. The test refused an unconfirmed lease release; it did **not** inject or qualify actual commit-ack loss.

## 8. Application/maintenance boundary

* Normal business writers—sync, ride, maintenance records, billing, transfer, deletion and reconciliation—remain subject to the Health dependency-lock contract. The maintenance fence does not excuse their wait edges.
* DBA/schema/index maintenance requires an enforced operational boundary before it begins; it cannot merely be detected after Health has started.
* Autonomous PostgreSQL maintenance requires explicit treatment and qualification. No blanket exclusion is claimed.
* A Health-only fence is not automatically sufficient for schema changes affecting other business workloads. Maintenance may require broader service quiescence, whose scope is not silently selected here.

An external admission/service controller can be the chosen location, but only if every service/worker/database path is forced through it and drain is established. Gateway routing alone does not prove that. An implementation that pauses/queues new Health work would violate the required fail-fast behavior.

## 9. Executed scenario ledger

| ID | Deterministic schedule and result |
|---|---|
| MF-01 | Invalid control credential → denied, OPEN unchanged |
| MF-02 | Admit client 177 → BEGIN/transaction ID established before closure |
| MF-03 | Close → late admission denied without issuing SQL |
| MF-04 | Observe transaction still active → maintenance entry denied; uncertain release denied |
| MF-05 | COMMIT → observe idle → release → attempt admission between drain observation and transition → denied → enter MAINTENANCE |
| MF-06 | Native REINDEX/COMMIT → premature reopen denied → index validity and session completion observed → explicit reopen → new admission/transaction succeeds |
| MF-07 | Maintenance SQL failure 22012 → rollback → reopen remains denied |
| MF-08 | Direct DB transaction/read succeeds while MAINTENANCE; bypass demonstrated |
| MF-09 | REINDEX succeeds while OPEN without a fence transition/grant; bypass demonstrated |
| MF-10 | Pre-close reservation → close → delayed BEGIN succeeds during DRAINING; database-start gap demonstrated |

The SQL trace supplies exact ordering, PIDs, transaction observations and SQLSTATE. No sleep-only barriers or production maintenance were used. Positive model checks and negative controls are not a ten-case production PASS.

## 10. Exact missing evidence and next gate

Qualification is blocked on:

1. Complete deployed ingress/direct-call/worker inventory and admission before earlier middleware/source reads.
2. An admission-to-BEGIN interlock satisfying the literal no-new-transaction rule, including multi-transaction requests.
3. Real multi-instance authority, durable state, crash/restart/partition behavior and stale-token fencing.
4. Production-role/network restrictions preventing direct Health and maintenance bypass; the privileged disposable role does not model them.
5. Full DBA/provider/deployment/autonomous-maintenance issuer inventory and enforceable ownership.
6. Complete operation-specific maintenance validation and explicit recovery from partial failure.
7. All-session drain and uncertain-commit recovery, not merely the known test clients.
8. End-to-end tests through every actual Health route and consumer under the chosen enforcement layer.

**Next gate:** design the enforceable admission/database-start boundary and maintenance authority/privilege model, then qualify them on representative disposable infrastructure with actual routed Health callers. No production fix, privilege change or deployment is authorized by this report.

All **1,763 tracked artifacts/lib/scripts/configuration files** matched their before/after hashes. Changes are limited to isolated test instrumentation, evidence, this report and agent notes recording the user's qualification requirements; no production source, migration, UUID, ON CONFLICT, V9, Option B or timestamp-policy change was made.

**BLOCKED / NOT QUALIFIED**