# Admission-to-transaction-start enforcement design

**BLOCKED / NOT QUALIFIED — read-only design, no implementation.**

This proposes an enforceable architecture under stated assumptions. It does not claim those assumptions are deployed or runtime-proven. The prior disposable tests proved bypasses in a voluntary fence, not this architecture.

## 1. Proposed authority and durable state

**Authoritative controller:** a dedicated **Database Admission Authority**, operated by an explicitly authorized control-plane service identity. This is a proposed logical service, not an existing verified deployment or named human administrator.

Its single source of truth for admission is an independently hosted, durable, linearizable control store—not process memory, an environment flag, a pub/sub cache, or an ordinary table in the database undergoing maintenance.

Per target database incarnation, persist:

* phase: OPEN / DRAINING / MAINTENANCE;
* monotonic operation generation and controller term;
* durable close intent;
* STARTING permits, bound to gateway identity/incarnation and request identity;
* ACTIVE transaction/session bindings;
* unresolved start/end outcomes;
* maintenance owner and operation identity;
* maintenance job/command start, active and unresolved records, plus durable resume intent;
* completion validation bound to that operation/generation;
* ordered transition audit records.

These are admission/control records, **not Health output-ID reservations**. They do not change UUID allocation or the application schema.

| Phase | Exact semantics |
|---|---|
| OPEN | No maintenance is authorized. New starts may be granted only when no close intent exists |
| DRAINING | New application/Health transactions cannot start. Already-started transactions may finish; no maintenance yet |
| MAINTENANCE | Application/Health admission remains closed. Only the authorized maintenance operation and necessary control/observation operations may execute |

**Close intent is explicit:** closure first records intent while phase is still OPEN. New starts then fail immediately, while already-issued start handshakes settle. Only afterward may the phase become DRAINING. This is not an unannounced fourth phase: it is an in-progress closure operation, and OPEN alone is deliberately not a sufficient admission predicate. The externally reported state must expose the pending closure rather than misleadingly advertise availability.

Existing native transaction state remains a PostgreSQL fact; a control-store record alone cannot prove that a backend started or ended a transaction.

### Restart contract

Acknowledgment of control-state changes requires durable quorum storage. Replacement controllers reconstruct state from that store; they never initialize an existing target to OPEN. Unavailable/ambiguous state fails closed. Maintenance ownership or permits do not disappear merely because a heartbeat or TTL expires.

This survives process replacement **conditionally on the durable store and fencing assumptions**. No selected store, fault budget, recovery implementation or restart evidence currently proves it. Backup restoration must not roll admission generation backward relative to live gateways.

## 2. Enforced database execution boundary

Introduce a **trusted database execution gateway** as the only application-accessible path capable of opening database transactions.

The proposed reference design uses constrained operation/transaction APIs with server-owned SQL, not an unrestricted SQL tunnel. Applications do not receive PostgreSQL credentials or reusable “permission to BEGIN” tokens. Transaction handles bind to one gateway incarnation and one backend connection.

The gateway must:

1. Register STARTING atomically with checking OPEN and absence of close intent.
2. Keep that durable permit live while opening/sending BEGIN to the target backend.
3. Obtain positive PostgreSQL confirmation that the explicit transaction block started, e.g. successful BEGIN and ReadyForQuery status `T`.
4. Atomically promote the same permit to ACTIVE, recording the backend binding; only then remove STARTING.
5. Run authorized operations only inside that bound transaction.
6. Invalidate the handle on completion or loss, and release ACTIVE only after confirmed end or independently verified termination.

A handle cannot reconnect, begin another transaction, survive a gateway incarnation change, or be redeemed after completion. Application operations cannot smuggle COMMIT/BEGIN, transaction-controlling procedures, SET ROLE or arbitrary SQL through a generic query string. A regex check is not a sufficient SQL security boundary.

Every statement that would otherwise run as an implicit autocommit transaction also requires this start boundary. Connection bootstrap/observation traffic must be narrowly identified as control traffic; it is not permission to run business reads before admission.

If unrestricted PostgreSQL wire compatibility is chosen instead, simple-query batches, extended protocol, prepared execution, stored procedures and transaction-state transitions all need an independently qualified protocol mediator. That is not proven by this design.

### Exact ordering argument

Let:

* **G** = atomic registration of STARTING while OPEN and not closing;
* **C** = atomic commit of close intent;
* **B** = backend confirmation of BEGIN;
* **A** = atomic STARTING → ACTIVE promotion;
* **D** = phase transition to DRAINING;
* **M** = phase transition to MAINTENANCE.

The authority imposes a total order on G and C:

* G before C: the permit remains counted until B then A, or conclusive failure/termination.
* G after C: denied; no database start is sent.
* D requires no STARTING and no unresolved start outcomes.
* Therefore a permitted successful start satisfies **B < A < D**.
* M requires no ACTIVE, STARTING or unresolved outcomes, plus verified backend drain.

Thus a pre-close reservation cannot authorize BEGIN after D. The authority does not simply recheck the flag and release a reservation before the remote BEGIN; it keeps the start operation counted across that remote operation.

This is a **conditional protocol proof**, not executed qualification. It relies on gateways being the only path, truthful binding to backend state, and permits never being prematurely cleared.

### In-flight start failure

If BEGIN was sent but acknowledgment is lost, STARTING becomes unresolved. Do not replay BEGIN or remove the record on timeout.

To clear an orphan:

1. Prevent that gateway incarnation from sending more database work or establishing/reusing connections.
2. Terminate/reconcile its known and possibly unregistered target sessions.
3. Independently confirm termination and the absence of delayed executable starts.
4. Only then clear the permit or record a safely draining ACTIVE transaction.

Revoking a credential alone does not terminate existing sessions. Killing one known backend does not prevent a stale process reconnecting. Backend PID alone is not a durable identity. Required bindings include gateway incarnation, database incarnation, connection identity and backend start identity.

If the infrastructure cannot conclusively fence an orphan, closure remains pending and maintenance cannot proceed. Availability is sacrificed rather than inventing a safe boundary.

## 3. Reservations, queues and deferred execution

| Path | Required treatment |
|---|---|
| Incoming HTTP request | Logical request admission grants no later right to start SQL; the gateway performs the authoritative start operation |
| Garage-access middleware | Its earlier transaction uses the same gateway boundary; a route-handler-only fence is too late |
| Calculation before persistence | Completion of CPU work grants no authority to open the later persistence transaction |
| In-memory Health coalescer | Already-running work retains its binding; new callers during closure are rejected, not silently attached as fallback |
| Current rateReservations set | `healthIntelligence.ts:273–277` reserves recalculation-rate accounting, not database admission; it cannot authorize a later BEGIN |
| Worker/job queue | Enqueue time is not transaction admission. A worker must obtain a fresh start through the gateway at execution time |
| Deferred task/timer/offline request | A pre-close reservation cannot be redeemed after D; no automatic replay after reopening |
| Connection pool | A pooled idle connection is not admission. Every new transaction is separately controlled |
| Driver retries/reconnection | No automatic retry or handle rebinding; uncertainty remains explicit |
| Multi-transaction request | Every later transaction is a new start. A request that began earlier can fail at a later transaction boundary during closure |
| Disconnected HTTP client | Do not release the operation merely because the socket closed; the underlying transaction/work may still be active |

Existing transactions may execute statements and commit/roll back during DRAINING. They may not issue another BEGIN using the old handle. If the intended product rule instead allowed all transactions of a pre-admitted *logical request*, that would require an explicit contract change; this design retains the stated transaction-start rule.

## 4. Database roles and non-cooperative bypass prevention

### Proposed role separation

| Principal | Allowed path |
|---|---|
| Web/mobile clients | Authorized API only; no state, permit or database credentials |
| API services/workers | Authenticated constrained gateway operations; no direct PostgreSQL network access or login credentials |
| Application runtime DB role | NOLOGIN permission role used only by the gateway; audited minimum object/function privileges, no ownership or administrative role membership |
| Execution-gateway login | Restricted origin/identity; may use only the runtime role, not maintenance/control roles |
| Maintenance runner | Separate identity/credential reachable only through the maintenance execution service for the current authorized operation |
| Observer | Narrow metadata/transaction inspection and specifically authorized recovery; not an alternative application SQL endpoint |
| Schema owner | Non-application identity; execution through the authorized maintenance path |
| DBA/provider superuser | Explicit privileged operational boundary; not falsely claimed constrained by normal SQL grants |

Applications must be unable to reach PostgreSQL through public/private endpoints, local sockets, alternative pools, consoles or old credentials. All live pre-cutover sessions must be accounted for. Network policy plus PostgreSQL authentication/authorization are both required.

No application role may CREATE ROLE/DATABASE, bypass RLS, own protected objects, inherit a maintenance role, or access a privilege-escalating SECURITY DEFINER function. Audit PUBLIC/schema/function grants too. Exact grants must be derived from the actual operation set; this report does not claim a completed least-privilege grant manifest.

### Transition authorization

Only the authority service has control-store mutation credentials. Gateways register starts through its authenticated API; they cannot write phase, delete other gateways' records or assert that arbitrary work has drained.

Use distinct authenticated capabilities for application operations, gateway start/end reporting, operator close/resume requests, maintenance execution and independent validation. Authenticate service identities through verified service credentials, not caller-supplied identity headers. Clients and ordinary application identities cannot call transition methods. Authorization is checked on every operation, with generation/request binding and replay rejection.

An authorized operator may request reopening but cannot bypass the state predicates. A maintenance runner's “done” response is evidence to reconcile, not permission to set a validation Boolean and OPEN. Validation must be executed by the trusted control/observation path and bound to the exact maintenance operation. Privileged break-glass authority remains separately audited and explicitly outside any claimed protection against unrestricted administrators.

### Why this exceeds a Health-only patch

Current applications use direct database pools. AI/passport/listing and ordinary business features share tables with Health. Database permissions cannot reliably classify arbitrary SQL by the caller's claimed business intent.

The reference design therefore mediates **all application database transactions** during maintenance, not just a URL prefix. Independent owners remain concurrent while OPEN; no transaction-wide global output lock is introduced.

This is broader than the provisional four-file Health change: common DB access, middleware, callers, credentials, networking, roles, deployment and operations would be affected. That scope is **not authorized** by this read-only brief.

A narrower feature-specific design would need its own proof that every direct role/path cannot recreate a Health transaction. It is not assumed possible merely by naming a “Health role.”

## 5. Current entry points that require coverage

Source-backed inventory from the prior qualification:

* Four generation routes in `healthIntelligence.ts:298–301`: current Health, categories, explanation and explicit recalculation.
* Earlier access middleware at `app.ts:218` / `middlewares/garageAccess.ts:23–26`; the recalculation path has a middleware bypass, unlike the GET routes.
* Direct `calculateAndPersist` server-call boundary and load-before-final-transaction behavior.
* Health history reads.
* Passport's persisted Health adapter, private preview and all public aliases.
* Public sale-listing aliases through composeSale → composePassport.
* AI conversation message handling's current-owner/current-epoch snapshot read.
* Existing DB pools and any worker, retry, timer, CLI or external caller that can issue equivalent SQL.

The first seven groups were source-traced. Complete deployed worker/queue/topology/credential coverage is still missing. The gateway is not installed at any of these boundaries.

## 6. Multi-instance and drain safety

All gateway instances register starts in the same linearizable store. A stale local OPEN cache cannot authorize anything. A cached closed state may conservatively withhold admission, but without current authoritative confirmation its result is ADMISSION_UNAVAILABLE, not an assertion that maintenance is definitely still active.

Concurrent start registrations and closure are serialized at the authority, not through eventual state broadcasts. Multiple independent transactions may be STARTING/ACTIVE concurrently. The control store is a coordination dependency and potential bottleneck, but not permission to serialize whole transactions across owners.

After D:

1. New G operations are denied.
2. Existing ACTIVE handles finish under their original transaction bindings.
3. No queued/reserved work can create a new transaction.
4. The controller verifies all ACTIVE and unresolved outcomes are gone.
5. Backend inspection confirms no controlled application transaction remains.
6. The authority commits M only for the same generation and maintenance owner.

There is no verification-to-M race **if** all start paths are enforced: the authority was already closed before verification and has issued no valid new permits. A polling observation without enforced admission would not establish this.

Reopening is a separate authorized transition with the **symmetric dispatch barrier**:

1. While still MAINTENANCE, durably record resume intent and stop granting new maintenance jobs/commands.
2. Drain all already-registered maintenance jobs/commands and unresolved outcomes. A reusable maintenance credential is not a completion proof.
3. Verify those senders cannot issue delayed work, and reconcile their sessions/locks.
4. Complete operation-specific schema/runtime validation through narrowly authorized observation operations.
5. Commit OPEN for that generation only when the maintenance registry is empty and no new maintenance dispatch can enter.

The maintenance gateway—not a client-held token—owns command dispatch. A maintenance start must be registered before SQL is sent, and a job remains counted through all its statements. This includes VACUUM and REINDEX CONCURRENTLY, which cannot simply be enclosed in an ordinary application BEGIN block. A maintenance runner must not receive a reusable direct database escape path; a legacy CLI that requires one remains uncovered until its execution/session lifetime can be exclusively controlled.

This prevents the reciprocal race: observing an idle maintenance backend, reopening Health, then allowing an earlier maintenance reservation to issue SQL. Failure, controller replacement, lease expiry and partial validation do not reopen admission.

## 7. Maintenance issuers and enforceability

| Issuer | Required path / residual boundary |
|---|---|
| Application-issued DDL/maintenance | Runtime roles lack privileges; operations cannot pass the constrained application API |
| Direct Drizzle migration/push commands | Must use the maintenance execution service; no independent privileged credentials |
| Post-merge script | Currently calls db:migrate directly; must be covered before claiming enforcement |
| Phase-2 migration wrapper | Its advisory lock serializes participating migration runners, not Health; it is not a substitute for this authority |
| Human-admin REINDEX/VACUUM/ALTER/index operations | Only through authorized maintenance service, with audited break-glass rules |
| Deployment/CI schedulers | Their identities and commands must be inventoried and prevented from using an alternate privileged endpoint |
| Provider maintenance | Only fenceable if the provider exposes and honors sufficient scheduling/exclusion controls; none verified |
| Native autovacuum/autoanalyze | Does not request a permit from this controller; cannot be claimed covered by application IAM/network gating |
| Other PostgreSQL background/recovery/WAL/checkpoint activity | Outside application admission; no zero-wait guarantee claimed |

The disposable role was superuser-capable. Its ability to execute REINDEX directly is not evidence of a production least-privilege boundary.

Unrestricted DBA/provider superusers can bypass an application fence and alter the enforcement itself. A controlled break-glass procedure may manage this operationally, but it is not technical prevention against a malicious or uncoordinated superuser.

Disabling autovacuum, changing provider settings, or changing REINDEX flavor is not proposed as an automatic fix. Routine/autonomous maintenance requires separate behavior qualification and an explicitly approved residual runtime envelope.

## 8. Exact failure semantics

Known closed/closing admission:

```text
code = LOCK_UNAVAILABLE
conflictKind = MAINTENANCE_CONFLICT
reason = MAINTENANCE_FENCE_ACTIVE | MAINTENANCE_CLOSURE_PENDING
stage = ADMISSION
result = absent
automaticRetry = false
fallbackReuse = false
```

Ordinary application protection failure remains:

```text
code = LOCK_UNAVAILABLE
conflictKind = APPLICATION_CONCURRENCY_CONFLICT
stage = DEPENDENCY_ACQUISITION
```

Unverifiable control state: `ADMISSION_UNAVAILABLE`; no database start. Invalid/stale handle: explicit admission failure, not cached-result reuse.

BEGIN acknowledgment loss: `INFRASTRUCTURE_FAILURE`, `stage=TRANSACTION_START`, start outcome UNKNOWN; the durable permit remains unresolved. This is distinct from a confirmed fence denial.

COMMIT acknowledgment loss retains `INFRASTRUCTURE_FAILURE`, `stage=COMMIT`, `commitState=UNKNOWN`, absent result, no retry/fallback. Never report definite rollback from a transport failure alone.

No HTTP mapping is chosen. Known closed state must reject without queuing for reopening or submitting target SQL. A remote control service still has network/quorum latency: use a bounded fail-closed result on uncertainty, and do not call that literal zero-wait execution. The design does not claim nonblocking disk, network, WAL or replication internals.

## 9. Proposed adversarial evidence matrix — NOT RUN

Use disposable infrastructure with representative network boundaries, separate roles, at least two gateway processes and a durable authority. Known SQL barriers, backend protocol status, connection identity, transaction state, pg_locks and pg_blocking_pids must be correlated with the control log.

| ID | Schedule / required proof |
|---|---|
| AT-01 Direct SQL | API/worker credentials attempt direct connection via every exposed endpoint/socket; denied before business SQL |
| AT-02 Normal API | Exercise all four generation routes and earlier middleware; fenced request emits no new BEGIN |
| AT-03 Indirect reads | History, AI, passport and sale aliases; no bypass through secondary pool or composer |
| AT-04 Worker | Reserve/enqueue while OPEN; execute after D; start denied, no automatic replay |
| AT-05 Deferred grant | Pause after STARTING registration but before sending BEGIN; close intent commits; D must not commit until start settles or sender is conclusively fenced |
| AT-06 Concurrent start | Pause after backend BEGIN confirmation before ACTIVE promotion; D remains blocked by the durable STARTING record |
| AT-07 Two instances | One instance caches OPEN; another closes; stale instance cannot obtain a new permit |
| AT-08 Concurrent closures | Competing authorized controllers close/start maintenance; exactly one generation/owner governs execution |
| AT-09 Privileged role | Runtime attempts SET ROLE, DDL, unsafe functions and credential/connection bypass; deny. Separately classify unavoidable superuser authority |
| AT-10 Maintenance issuer | CLI/post-merge/CI/manual runner attempts maintenance in OPEN without authority; deny before maintenance SQL |
| AT-11 Restart during D | Replace controller/gateway with pending/active work; recover durable closed state without clearing unresolved permits |
| AT-12 Restart during M | Maintenance incomplete; replacement cannot reopen or accept Health starts |
| AT-13 Zombie gateway | Partition gateway after permit; let old process resume late. No expiry-only clearance; test actual network/session fencing |
| AT-14 Lost BEGIN ack | Preserve uncertainty and prevent D until outcome/sender is conclusively reconciled |
| AT-15 Lost COMMIT ack | Retain unresolved ending record; no premature drain or definite non-persistence claim |
| AT-16 Multiple transactions | Middleware transaction completes; closure occurs before later snapshot transaction; later start denied |
| AT-17 Protocol smuggling | Batched COMMIT/BEGIN, prepared execution, transaction-controlling procedures and handle replay cannot escape constrained operations |
| AT-18 Drain verification race | Inject new reservation/start after final observation before M; denied while existing finish remains possible |
| AT-19 Reopen failure | Partial migration/index validation failure, timeout, stale ownership or controller loss leaves admission closed |
| AT-20 Autonomous/provider activity | Exercise only controllable disposable analogues; identify provider/native behavior that cannot be represented or fenced |
| AT-21 Pending-close recovery | Lose grant/closure acknowledgments and restart while phase is OPEN with close intent; no phase-only admission or expiry-only permit deletion |
| AT-22 Maintenance late dispatch | Pause after maintenance registration before SQL; request reopening; OPEN must wait for completion or conclusive sender fencing |

Every claimed success needs a positive control plus bypass/fault controls. Record denied connection SQLSTATE where applicable, internal outcome, phase/generation, gateway incarnation, permit lifecycle, exact SQL/protocol messages, database session binding and cleanup evidence. Do not save authentication secrets.

No test in this matrix was executed for this read-only design. Earlier single-process prototype results cannot substitute for these proofs.

## 10. Qualification verdict and next gate

| Known bypass/gap | Missing control |
|---|---|
| Direct SQL during MAINTENANCE | Exclusive mediated access, network/auth restrictions and elimination of old sessions/credentials |
| REINDEX while OPEN | Separate enforced maintenance execution authority and removal of independent privileged paths |
| Reserved start after D | Durable STARTING record held through backend acknowledgment, plus safe handling of unknown/zombie senders |
| Multi-instance stale state | Linearizable authority and restart-safe state; no local OPEN authorization |
| Earlier middleware/indirect readers | Actual common access boundary and complete caller inventory |
| Unrestricted provider/superuser/native activity | Explicit operational trust/residual envelope; some classes cannot be technically fenced by this application design |

A conditional mechanism is specified, but there is no runtime proof that all stated assumptions can be enforced on the actual target infrastructure. Least privilege, durable recovery, issuer coverage and the expanded application-access boundary remain unqualified.

**Recommended next design gate:** infrastructure feasibility and enforcement-scope approval. Identify actual target connectivity, role ownership, operator/provider controls, durable authority placement and gateway-incarnation revocation capabilities; approve or reject the broader mediated-access scope and residual autonomous-maintenance boundary. Only then authorize the disposable adversarial matrix.

If provider/superuser activity cannot be brought under the approved boundary, retain that limitation explicitly. Do not claim transaction-wide fail-fast against all database activity.

No production code, schema/migration, protected Health file, V9, Option B, timestamp policy, UUID allocation, ON CONFLICT or existing lock design changed. No new runtime campaign, Stage 14 or production deployment occurred.

**BLOCKED / NOT QUALIFIED**