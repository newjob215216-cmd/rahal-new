# Health V9 leased-client recovery — review-only fix design

**Classification: REVIEW-ONLY DESIGN. Not implemented or qualified.**

The user selected review-only design after the native COMMIT acknowledgement
loss counterexample. This document proposes the smallest safe recovery boundary
and its verification requirements. It does not authorize implementation,
resume a campaign, change Main, activate migrations, qualify a provider, or close
Health/the broader task.

## 1. Current behavior and demonstrated failure

Paths below refer to candidate
`docs/health-v9-final-temporal-implementation/b/` unless stated otherwise.

- `artifacts/api-server/src/lib/healthPhaseExecutor.ts:141–158` attests the
  installed timestamp decoder and freezes request scope before awaits.
- Lines 159–201 track active/poisoned/released state, apply phase/acquisition/
  delivery budgets and discard late acquisitions.
- Lines 203–223 dispatch SQL through the same client, prohibit concurrent work,
  and retain native decoder/producer receipts.
- Lines 225–252 acquire, begin, set transaction-local settings, expose only fixed
  domain capabilities, check delivery and accept COMMIT acknowledgement.
- Lines 253–274 classify failures, optionally roll back and release/destroy.
  No leased-client error listener is installed.
- `healthPhaseActions.ts:19–23, 49–52, 65–69, 70–129, 131–145` owns once-only
  capabilities, authorization/delivery, protected capture/current/history and
  immutable winner selection. This design leaves those rules unchanged.

The failed native command is retained in
`extended-tail-attempt-5.log/json`. Current COMMIT acknowledgement loss rejected
with UNKNOWN, but a leased `pg` client also emitted an unhandled
`Connection terminated unexpectedly` event. A process-exit counterexample was
not separately run. Do not reinterpret this command as a passing qualification.

Installed driver evidence:

| Current dependency source | Material behavior |
|---|---|
| `pg@8.22.0/lib/client.js:198–224` | Unexpected connection end rejects queries, dispatches a client error, then schedules client `end`. |
| `pg@8.22.0/lib/client.js:411–417` | `_handleErrorEvent` rejects outstanding queries **and emits `error`**. Promise rejection alone does not own that event. |
| `pg-pool@3.14.0/index.js:335–344` | Checkout removes the pool's idle-client error listener. |
| `pg-pool@3.14.0/index.js:369–399` | Release is once-only; the idle listener is reattached before the client is retained or removed. |
| `pg-pool@3.14.0/index.js:52–65` | An idle error removes the client and emits a pool-level error. |
| `pg@8.22.0/lib/client.js:734–764` | Ending an active/non-queryable client destroys its stream; otherwise graceful ending is used. |

These are dependency facts for the inspected versions, not a portable promise
about every provider or future driver.

## 2. Proposed invariant and narrow ownership boundary

**Proposed invariant:** every client returned to an owned Health phase has an
explicit, non-throwing error owner while leased. A transport fault closes
capabilities and settles owned waits within existing budgets. Neither a late
driver callback nor a later lease may change an already settled phase.

Logical ownership:

    pool-owned acquisition
        → client delivered / Health observer attached
        → Health-leased BEGIN/settings/body/terminal/delivery
        → exactly one release decision
        → pool-owned idle client OR destroyed client

The observer belongs inside the executor, not in the public capability, caller,
route, calculator, source loader or test-only native wrapper.

### Private state proposed for the executor

- Lease-local identity/generation and lifecycle: delivered, active,
  finalizing/handoff, released, ending/ended.
- First transport fault, latched once. Later events must not replace the
  original cause or change settled results.
- One release claim, acquired before invoking release.
- Explicit acquisition/BEGIN/COMMIT dispatch and acknowledgement facts.
  Keep existing public outcome names and `HealthPhaseError` shape.
- A small fault-subscriber registry for currently owned waits. Remove each
  subscriber and timer on settlement; do not create an unattended rejecting
  promise or accumulate completed-query callbacks on a never-resolved signal.
- Named event-listener references, removed by exact identity at handoff/end.
  Never remove all listeners or alter the driver's private listeners.

These are proposed implementation facts, not additional identity members.
No owner, epoch, motorcycle, calculation input or SQL parameter becomes public.

### Acquisition attachment point

Attach the observer in the trusted acquisition-success continuation **before**
publishing the lease to the executor's bounded waiter and before any Health SQL.
A late acquired client must receive safe discard ownership before release(true).
Do not attach only after an outer `await`, leaving an avoidable delivered-lease
gap. Connecting-handshake errors before a client is returned remain the native
pool's acquisition responsibility.

No new checkout, retry, raw-query capability or transaction escape is permitted.
Arbitrary adapters that lease a client but hold it internally before returning
it are not thereby qualified; the late-acquisition fixture must identify that
test seam explicitly.

## 3. Fault handling and truthful outcome rules

### Non-throwing client observer

The proposed observer must perform only bounded synchronous state/signalling:

1. Confirm it still owns this lease; ignore stale phase-control callbacks.
2. Latch the first transport fault.
3. Set active=false and poisoned=true immediately.
4. Signal currently owned waits so a never-settling driver/body promise does not
   have to reject before the Health wait can terminate.
5. Claim destroy-disposal exactly once, preserving any synchronous disposal
   failure privately. Never throw or start async SQL from the event callback.

Signal rejection before performing cleanup that might cause reentrant events.
Keep rejection handlers attached to underlying promises after owned settlement,
so later driver rejections cannot themselves become unhandled.

Do not use `.once("error", ...)` as the whole policy: repeated errors can arrive
before handoff/end. Do not add an empty client listener, swallow all driver
errors, catch process-level exceptions globally, or downgrade failures to null.

### Proposed outcome table

| Evidence at owned settlement | Required outcome / behavior |
|---|---|
| Acquisition failed/timed out; no Health BEGIN dispatched | NOT_STARTED. Any later client is destroyed; no phase SQL may start. |
| Fault before definite BEGIN dispatch | NOT_STARTED only if dispatch absence is certain. Do not infer certainty merely from absence of a BEGIN acknowledgement. |
| BEGIN dispatched but acknowledgement missing | UNKNOWN; destroy, no rollback/retry speculation. |
| Settings/body fault and transport unusable | UNKNOWN unless an earlier terminal acknowledgement is already known. Do not attempt ROLLBACK on a poisoned connection. |
| Ordinary SQL/domain error, healthy connection, ROLLBACK acknowledged | ROLLED_BACK; preserve the original operation/cause and existing domain passthrough. |
| ROLLBACK dispatched; acknowledgement lost/late | UNKNOWN. Preserve the initiating body cause; retain the terminal transport fault in private diagnostics. |
| COMMIT dispatched; acknowledgement lost/late | UNKNOWN. Never return a successful DTO or claim rollback, even if later observation finds committed data. |
| COMMIT returns acknowledged ROLLBACK | ROLLED_BACK; no successful DTO. |
| Valid COMMIT acknowledgement accepted before owned wait closes; subsequent owned delivery fault | COMMITTED, but withhold DTO. Do not report UNKNOWN/ROLLED_BACK merely because delivery/disposal subsequently fails. |
| Valid ROLLBACK acknowledgement accepted before owned wait closes; later disposal fault | ROLLED_BACK plus failure; do not invent uncertainty about the acknowledged terminal result. |
| Phase successfully finalized and released; later idle-pool fault | Pool-owner responsibility. Do not retroactively change the old DTO/outcome or mutate a new lease. |

**Acknowledgement acceptance must be atomic with owned wait settlement.**
The executor should validate a native terminal result and record its terminal
fact before resolving the corresponding owned wait. This avoids a gap between
ack acceptance and a later await continuation setting outcome. An acknowledgement
that arrives only after fault/deadline closure must not upgrade a previously
returned UNKNOWN or yield success.

Do not count a server COMMIT frame held by the relay as an acknowledgement
delivered to Health. A fulfilled, valid native query result accepted within the
owned window is the relevant application boundary.

A client transport error is not automatically SQLSTATE 25P02. Continue to report
`abortedObserved` only from actual 25P02 evidence; retain recognized SQLSTATEs and
do not substitute application/transport error codes for PostgreSQL SQLSTATEs.

Existing subscription semantics must survive: acknowledged COMMIT followed by
expired delivery can remain COMMITTED while returning GARAGE_MOTORCYCLE_LOCKED
with private phase-failure metadata. No subscription/authority policy changes.

## 4. Disposal, handoff, late callbacks and the pool-policy limitation

### Exactly-once release

Acquire the release claim before calling release. Reentrant client errors,
timeouts, late callbacks and `finally` must not call release twice. A transport
fault must never return a poisoned client as healthy.

Keep the client observer through the release call. Close old phase-control
ownership at handoff, then remove only its own listener after successful
pool handoff. During handoff it must not start SQL, perform another release or
poison a different lease. Native pending-queue reuse and callback ordering must
be tested rather than assumed.

For destruction/late discard, retain a minimal detached error/end observer until
verified handoff/end; it must not retain the full phase, scope, canonical bytes,
receipts, body or pending timers. There must always be a known successor error
owner. Listener cleanup is not allowed to create an error-owner gap.

If release throws before handoff is confirmed, the phase fails at DISPOSE while
preserving any known COMMITTED/ROLLED_BACK result. No second release or private
driver-field mutation is allowed. A minimal client-only disposal guard may need
to survive until end; immediate removal would leave the next error unowned.
If end/disposal never completes, bounded request settlement is still required,
but actual resource destruction cannot be claimed. That remains a failed
provider qualification, not a reason to mask the fault or wait forever.

### Separate shared-pool boundary — not silently included

The inspected `lib/db/src/index.ts` constructs/exports the pool but installs no
pool error handler. The native DB adapter likewise constructs a pool. In
contrast, `terminal-relay.ts:57–58` currently installs a no-op pool error
listener, which says nothing about the production idle-pool policy.

A leased-client observer cannot prevent pg-pool's own idle listener from
emitting a pool-level error after handoff. It must not remove that listener,
silently alter the shared pool, or become a broad no-op pool listener.

**Design gate:** the native leased-client fix and the production idle-pool
policy are distinct. Qualification must record pool errors rather than allow
the relay's no-op to hide them. A production claim of complete handoff/disposal
recovery also requires an explicitly owned, reviewed pool-level policy.

If an eventual native client-only fix exposes an unhandled pool event, stop and
request a separately scoped shared-pool remedy. The candidate-only executor
proposal does not authorize changing the shared DB bootstrap or unrelated
services. Do not activate Health merely because the active-lease case passes.

### Deferred work

Late successful queries, late rejected queries, repeated errors, late acquired
clients and end events are cleanup/diagnostic events only after phase closure.
They cannot reopen capabilities, authorize a DTO, mutate outcome, recalculate a
snapshot or perform a new transaction. A closed fault subscriber must be removed.

## 5. Correct timing and native evidence design

The stop report retains the original approximately 4001.1 ms whole-request
measurement and its invalid three-second oracle. This review changes no test.

**Future correction proposed:**

- Use performance.now(), not frozen Date.now(), for monotonic transport timing.
- Record each owned phase's acquisition/dispatch/terminal/fault/settlement
  instants; keep T0/T1 calculation time independent.
- Measure acquisition against acquireMs and phase elapsed against phaseMs.
- Measure COMMIT acknowledgement waiting from actual trusted COMMIT dispatch,
  not from the start of capture+current or only from when the relay sees the
  server terminal frame.
- Bound delivery waits by min(deliveryMs, remaining phase time).
- Record the relay target-frame time separately as fault-injection evidence.
- Any scheduler/assertion allowance is diagnostic-only, explicit and measured;
  it never changes runtime budgets or certifies a provider.
- Capture+current are separate phases; do not invent a 3000 ms combined budget.
  A successful capture consumes its own phase budget before current begins.
- Server lock/statement settings do not themselves bound network delivery.
  Event-loop-blocking JavaScript is not preempted by timers; do not claim that
  these mechanisms interrupt arbitrary synchronous execution.

Proposed relay evidence must be persisted even on a failing body, before later
assertions/cleanup can discard it: selected terminal frame/ordinal, actual
dispatch/time, error-event timeline, query outcome, release count/destroy flag,
backend PID, post-fault rows/category counts, late delivery attempts, and cleanup
completion. No credentials, SQL parameters or private owner/source data.

Replace the future relay no-op pool handler with explicit recorded diagnostics,
not a test-only handler on the leased client that masks production behavior.
Inspect the complete raw runner for unhandled errors; top-level assertion JSON
does not enumerate that list in the retained run.

## 6. Required future tests — specified, not run

### Protocol/state-machine tests

These require realistic EventEmitter clients in the existing protocol fixture.
They remain protocol tests, never native qualification.

| ID | Scenario | Required oracle |
|---|---|---|
| P1 | Delivered client faults before BEGIN dispatch | No SQL, correct dispatch-aware NOT_STARTED, one destroy release. |
| P2 | Fault during never-settling BEGIN/settings/body | Owned wait promptly rejects, UNKNOWN where transaction certainty is absent; no later SQL, no unhandled promise. |
| P3 | Client event before/after query rejection | Same first cause/outcome; observer never throws; one release. |
| P4 | Duplicate/reentrant client errors | No double disposal or recursion, no loss of event ownership. |
| P5 | COMMIT event or deadline before accepted acknowledgement | UNKNOWN, no DTO/ROLLBACK/retry; late success cannot upgrade outcome. |
| P6 | Accepted COMMIT then fault before final delivery | COMMITTED failure, DTO withheld. |
| P7 | Accepted ROLLBACK then fault | ROLLED_BACK failure, initiating cause preserved. |
| P8 | Lost ROLLBACK acknowledgement after body error | UNKNOWN, operation BODY/original cause retained; terminal fault privately observable. |
| P9 | Acquisition timeout and late real lease delivery | NOT_STARTED; safe observer before one destroy release; no BEGIN. |
| P10 | Acquisition resolves after deadline before timer callback | Same as P9; no timer scheduling race admits work. |
| P11 | Release throws | DISPOSE failure, terminal truth retained; no second release and no event-owner gap. |
| P12 | Healthy release then same client reacquired | Old callbacks cannot alter new scope or outcome; no listener accumulation. |
| P13 | Actual known SQLSTATE/25P02 plus event race | Preserve actual SQLSTATE/aborted evidence; no fabricated 25P02. |
| P14 | Domain and subscription errors with acknowledged terminals | Existing error passthrough and COMMITTED-but-withheld rules unchanged. |
| P15 | Pending/unawaited/concurrent capability work | Existing closed/once-only guard remains, no SQL escape, one disposal. |
| P16 | Deferred query rejection, subscriber cleanup, repeated phases | No unhandled rejection or retained timers/subscribers/scope payloads. |

### Private native tests

Every native test uses a new disposable database and real protected operation.
No guard, FK, decoder, acknowledgement, statement result or schema bypass.

| ID | Scenario | Required native proof |
|---|---|---|
| N1 | Unfaulted relay control | Real full capture/current commit, exact DTO and one root/ten categories, no client/pool/runner unhandled errors. Record latency independently. |
| N2 | Current COMMIT ACK lost on wire | Selected second COMMIT frame; UNKNOWN/no DTO; no uncaught event; one poisoned release; observe committed root/ten categories via separate native observer and backend disappearance. No automatic retry. |
| N3 | Current COMMIT ACK delayed past owned deadline | UNKNOWN/no DTO; record dispatch deadline, late frame attempt and destroyed destination; no upgrade, no partial persistence claims. |
| N4 | Intentional history-body failure; ROLLBACK ACK lost | UNKNOWN/original BODY cause; real selected rollback frame; no retry/unhandled event; observe no Health writes/backend gone. |
| N5 | Late native acquisition | Real leased PID held at a disclosed seam; NOT_STARTED/no BEGIN/no writes; late client destroyed/backend gone; no event leak. |
| N6 | Native transport failure during active body query | Query promise and client event both owned; no dispatch after closure; observe transaction effects and backend independently. |
| N7 | Accepted COMMIT then pre-delivery expiry/fault | COMMITTED failure/no DTO, not UNKNOWN; committed rows intact; authorization expiry fixture remains separate from wire-loss fixture. |
| N8 | Release/handoff with pending native pool reuse | Next lease unaffected by old callbacks; listener ownership/timeline clean, no leakage or duplicate disposal. |
| N9 | Post-release idle error | Explicit pool diagnostics and reviewed pool owner, no retroactive phase mutation. A no-op pool handler is not production proof. |
| N10 | Repeated isolated native phases | No increasing observer/subscriber count, timers or checked-out clients after cleanup. |
| N11 | Existing native/guard/temporal regressions | Run coherent commands without adding counts across runs; preserve 51/50, freshness, contention, decoder, snapshot/history immutability and routing semantics. |

A subprocess control should additionally verify that owned transport faults do
not terminate a native API worker, without a catch-all process exception handler.
That is future private test work, not an already executed API process test.
Do not start it, population stages or provider tests under this design approval.

Backend observation polling is a separately bounded diagnostic, not a product
retry. Provider cancellation/socket-disposal guarantees still need their own
qualification; native local PID disappearance cannot certify production.

The earlier native insert-conflict arbitration limitation remains unresolved.
This recovery change must not manufacture that race by removing protections.

## 7. Exact proposed later-change map and acceptance gate

| Module | Proposed later change | Present status |
|---|---|---|
| Candidate `artifacts/api-server/src/lib/healthPhaseExecutor.ts` | Private lease error owner, fault signalling, atomic accepted terminal facts, exactly-once disposal and safe listener handoff. | Not changed. |
| Candidate `artifacts/api-server/src/lib/healthPhaseExecutor.test.ts` | EventEmitter-aware protocol fixture and P1–P16. Retain existing regressions. | Not changed. |
| `docs/health-v9-native-qualification/extended-native.test.ts` | Correct timing boundary, persist failing fault evidence, finish native cases without masking errors. | Not changed by this review. |
| `docs/health-v9-native-qualification/terminal-relay.ts` | Dispatch/fault/ack timing diagnostics and recorded pool events; preserve native protocol/SQL. | Not changed by this review. |
| Native qualification fixture/config | Only explicit test selection/measurement support if necessary; private target guards unchanged. | No change authorized here. |
| Shared `lib/db/src/index.ts` | Only if separately approved: explicit shared-pool idle-error ownership policy. | Outside the narrow candidate fix; not implemented. |

Do not modify `healthPhaseActions.ts`, `healthRuntime.ts`, Health routes/loaders,
the frozen calculator, canonical identity/admission, schema/migrations, category
formula, time bucket, historical interpretation, AI/subscription, UI or Main
as part of the proposed leased-client recovery. If a needed change reaches
those boundaries, stop and report the expanded scope before editing.

**Future acceptance requires all of:**

1. Separately approved exact candidate implementation scope.
2. Clean completed relevant protocol and native commands, with no runner-level
   unhandled events; preserve failures instead of recasting characterization.
3. Truthful terminal outcomes, no successful unknown/lost-ACK response, no
   automatic retry, complete immutable snapshots and real disposal evidence.
4. Exact unchanged calculator/identity/history semantics and a refreshed
   incremental candidate/integrity ledger.
5. Explicit disposition of the shared-pool handoff policy; no silent suppression.
6. Remaining broader Health gates still separately visible and open.

## 8. Review disposition

**Recommendation:** approve the design boundary first, then separately approve a
candidate-only leased-client implementation plus its disclosed test changes.
Treat the shared-pool idle-error owner as a separate decision; the leased-client
patch alone must not be advertised as complete production transport recovery.

This review ran no tests, SQL, migrations, provider operation, workflow restart
or production application. Only this design document and its derived delivery
assets are new. The existing failing suite, failed attempts, stop report,
original implementation manifests and candidate remain unchanged.

Health and the broader task remain open. No code-review approval, native PASS,
provider qualification, implementation approval or closure is implied.