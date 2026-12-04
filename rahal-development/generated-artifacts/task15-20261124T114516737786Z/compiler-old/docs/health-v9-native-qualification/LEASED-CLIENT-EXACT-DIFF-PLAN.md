# Exact candidate diff plan — leased-client recovery

**DESIGN APPROVED — IMPLEMENTATION NOT YET AUTHORIZED**

This is a prospective file/hunk plan, not an implementation patch. No code or
test change has been made and no test/SQL/migration campaign is authorized or
started by this document.

## 1. Exact implementation file allowlist

Only these **four existing files** are planned for a later, separately authorized
diff. No additional tracked runtime, helper, schema, configuration or package
file is planned.

| Class | Exact workspace-relative path |
|---|---|
| Candidate production — sole production file | `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthPhaseExecutor.ts` |
| Candidate protocol tests | `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthPhaseExecutor.test.ts` |
| Private native tests/timing evidence | `docs/health-v9-native-qualification/extended-native.test.ts` |
| Private native relay diagnostics | `docs/health-v9-native-qualification/terminal-relay.ts` |

Plan/report/incremental evidence assets are documents, not additional runtime
scope. Any implementation need for a fifth tracked source/configuration file
requires stopping and returning a revised plan before editing it.

## 2. Production diff hunks

All ranges refer to the inspected baseline and will shift after a future edit.
Changes stay within `ownedHealthPhase`; small private helpers may remain in
the same file. No new public export, capability method or error-result contract.

| Baseline region | Exact intended edit | Preserve unchanged |
|---|---|---|
| Lines 159–174: state/dispose | Add lease-local lifecycle/error ownership, first-fault state, one disposal claim, named listener references and dispatch/accepted-terminal facts. Replace direct disposal with the same once-only release decision plus safe listener handoff/end cleanup. | Frozen scope, existing outcome enum/error shape, receipts, connection ownership and policy values. |
| Lines 175–202: bounded waits | Add a removable fault subscription before dispatch; first settlement cancels timer/subscription. Keep observers of the underlying promise after timeout/fault so late rejections are handled. Late acquisition enters safe discard ownership and cannot reopen the phase. | `min(requested budget, remaining phase time)`, bounded acquisition/delivery/body waits; no retries, extra checkout or budget increase. |
| Lines 203–223: query execution | Connect owned query waits to the fault signal and record definite dispatch. For the executor's fixed terminal SQL only, validate/accept a native terminal result atomically before resolving its wait. Retain actual 25P02 observation. | Same client, same SQL/parameters, concurrency prohibition, native timestamp/numeric parsers, producer OIDs and receipt format. |
| Line 227: acquisition | Attach the client's named non-throwing observer in the trusted acquisition-success continuation, before publishing the lease or dispatching Health SQL. Apply the same safe ownership to a late discarded client. | Actual pool acquisition; no mock client fallback or changes to pool construction. |
| Lines 228–252: phase/terminal flow | Use the recorded dispatch/accepted-ACK facts without a continuation gap; preserve delivery checks and prevent a closed phase returning a DTO. | Exact BEGIN/settings/COMMIT statements and transaction-local settings; domain body/capabilities. |
| Lines 253–274: error/finalization | Preserve known COMMITTED/ROLLED_BACK, otherwise use UNKNOWN when terminal certainty is absent. Do not roll back a poisoned connection. Preserve initiating operation/cause, domain passthrough and subscription-expiry behavior. Finalize exactly once; disposal failure is DISPOSE, not a fictitious rollback. | Public `HealthPhaseError` shape, SQLSTATE rules, no fabricated 25P02, no successful unknown/lost-ACK response, no history writes or reinterpretation. |

The client observer will latch/signal/poison/dispose without throwing, awaiting
SQL or releasing twice. It will not use an empty listener, a one-shot listener
as the entire policy, `removeAllListeners`, driver-private mutation, or a
catch-all process exception handler.

After healthy handoff, stale callbacks cannot control another lease or revise
the old result. After destruction/late discard, only a minimal detached cleanup
observer may remain until verified handoff/end; full scope/receipts/body cannot
be retained. Unproven disposal/end remains an explicit qualification failure.

## 3. Protocol-test diff

`healthPhaseExecutor.test.ts`:

- Imports: add the standard Node EventEmitter only; no package changes.
- Lines 13–31: give the existing simulated driver real event-listener lifecycle
  behavior and controls for event ordering/reentrancy/end/release faults.
  Keep SQL-result simulation labeled **protocol-only**, never native evidence.
- Lines 70–90: update late-acquisition fixtures to return event-capable simulated
  clients rather than release-only objects.
- Append the approved design's P1–P16 cases: pre-BEGIN dispatch certainty,
  never-settling work plus event faults, event/query rejection ordering,
  duplicate/reentrant faults, lost/late and accepted terminal ACK races,
  late acquisition, release failures, lease reuse, actual SQLSTATE/25P02,
  domain/subscription semantics, capability guards and cleanup leaks.
- Retain all existing cases and expectations; do not weaken their oracles.

## 4. Native-test and timing diff

`extended-native.test.ts`:

- Keep current 51/50, HTTP timestamp, runtime overlap, protected contention,
  eligible-winner, LEGACY, profile/bucket and actual replacement cases intact.
- Lines 157–175: replace the invalid 3000 ms capture+current aggregate assertion
  with phase/acquisition/COMMIT-dispatch-to-settlement measurements under the
  existing policy. Record target-server-frame time separately; no normalization
  of outcomes or budget increase.
- Lines 157–205 and new cases: persist fault evidence even when later assertions
  fail; preserve UNKNOWN/no-DTO assertions, exact release/destruction observations,
  independent backend/row/category checks and original BODY cause.
- Add the disclosed native control and active-lease/handoff/late-callback tests
  N1–N11 within this existing suite. Post-release pool observations are separately
  classified; no production shared-pool PASS can be inferred from test handlers.
- Keep any disclosed standalone native subprocess control in this test file,
  with disposable test-generated worker/loader assets only. No Main output,
  extra tracked worker/helper, new dependency, decoder replacement or global
  exception handler. If original package-local resolution and target isolation
  cannot be preserved within this allowlist, stop and revise the plan rather
  than add files or substitute a weaker control.

Use monotonic performance.now() for transport intervals and keep fixed Health
T0/T1 time separate. Actual COMMIT dispatch, not merely the server frame observed
by the relay, starts the delivery measurement. Scheduler tolerance, if needed,
must be explicitly diagnostic-only and cannot modify the policy contract.

## 5. Private relay diagnostic diff

`terminal-relay.ts`:

- Lines 13–14: extend test evidence with monotonic checkout/query-dispatch/
  target-frame/error/release/end timestamps and explicit pool error records.
- Lines 25–47: record the selected actual native terminal frame/time while
  keeping exact DROP/DELAY behavior and forwarding all other bytes unchanged.
- Line 58: replace the existing test-only no-op pool observer with recorded
  diagnostics, not a new production policy and not a blanket success assertion.
  Nonempty/unowned pool faults must be reported as a separate blocker.
- Lines 59–67: observe native query invocation/release without replacing SQL,
  results, decoding or acknowledgements. Do not attach a test-only leased-client
  error handler that masks the candidate fix.
- Lines 69–74: preserve bounded fixture cleanup and record completion.

Private target validation, loopback PostgreSQL 55444, disposable database-name
checks, actual driver/package resolution and fixture-only migration boundary
remain unchanged.

## 6. Explicit no-expansion confirmation

**No scope expansion is planned.**

The following are excluded from the four-file diff:

- Shared-pool idle-error policy, pool construction and `lib/db/src/index.ts`.
- Main or production application/activation.
- Schema, migrations/journal, global PostgreSQL settings.
- Calculator/version/formulas/weights and canonical identity/buckets/admission.
- Health routes/loaders, `healthPhaseActions.ts`, `healthRuntime.ts`.
- History semantics, old snapshot recalculation/bridging or mutation.
- AI, subscription policy, odometer authority, UI/client/cache implementation.
- Population or provider campaigns.
- Native fixture/config/runner edits, new packages or tracked runtime helpers.

Private relay recording of pool events is **test evidence only**. It does not
implement or approve the excluded shared-pool policy. If a client-only patch
exposes a pool-level fault or needs any excluded module, stop, retain the
failure and request a revised scope. Do not silently consume it or claim full
transport/Health closure.

Test creation and test execution are separate actions. This approval authorizes
neither implementation nor a rerun; no validation command has run for this plan.

## 7. Exact current baseline

Fresh read-only verification: 1,775 protected Main hashes unchanged; all 23
approved candidate ledger entries unchanged; inherited candidate files match
their accepted review/Main baselines; existing qualification sources unchanged.

| Planned file | SHA-256 before any future implementation |
|---|---|
| Candidate `healthPhaseExecutor.ts` | `e8b2ec588d0696fa05d0c50ef38e7168139d9b24f6d298cb8fd33a7f038a267b` |
| Candidate `healthPhaseExecutor.test.ts` | `ec3f50c3e37e035d90a7fc8fdb975353ed4aa7e7bba139c1edd6c2e93acb3384` |
| Private `extended-native.test.ts` | `90458f627158845ce529ef349c578c3ff35f3b95a28cb3dedfb7f93f86ae9539` |
| Private `terminal-relay.ts` | `23e248f21a0e876aa6db0a8ef33a5a0f442eec640ce15bc51033f01dc834cfb0` |

Before any separately authorized implementation, recheck these hashes. Any drift
requires reconciliation, not automatic reapplication. Preserve earlier failed
attempts and approved historical manifests; a later diff receives its own
incremental ledger, not a regenerated original package.

**Disposition: DESIGN APPROVED — IMPLEMENTATION NOT YET AUTHORIZED.**
No implementation/test changes, test executions, SQL, migrations, workflow
restart, Main application or production operation occurred. Health and the
broader task remain open.