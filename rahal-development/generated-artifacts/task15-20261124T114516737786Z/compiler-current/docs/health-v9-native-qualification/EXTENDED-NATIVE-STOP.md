# TEST / PRIVATE NATIVE QUALIFICATION — STOP REPORT

**Status: STOPPED on an unhandled native leased-client transport error.**
**Health and the broader task remain open. No additional product fix was made.**

This is the latest execution record for the approved missing private native
tests. It does not supersede or regenerate the original implementation package.
The earlier completed 42-case native campaign remains its own historical result;
the new campaign did not complete successfully. Passing bodies from failed runs
are observations, not a combined or completed passing campaign.

## 1. Scope and unchanged boundaries

Only qualification files under `docs/health-v9-native-qualification/` were added
or changed. The new helper, suite and TCP relay are separate from the candidate
and Main. The selector now accepts `HEALTH_NATIVE_DIAGNOSTIC=extended`.

The candidate remains at the previous approved state: three catalog-name casts,
two occurrence-boundary expressions, and the previously disclosed test fixes.
No new production implementation, calculator, canonical identity, schema,
migration SQL, subscription, AI, UI, odometer or Main change was made.
Staged migrations executed only in explicitly disposable fixture databases.
No workspace database connection/secret was read, workflow restarted, production
activation performed, population campaign run or historical row recalculated.

See `extended-stop-manifest.json` for fresh exact hashes and runner-status
counts. No earlier manifest/report was silently updated.

Fresh verification found all **1,775 protected Main hashes unchanged**, no
additional changes against the approved candidate ledger, and no changes in
inherited candidate files against their accepted review/Main baselines.
The frozen calculator SHA-256 remains:

    38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b

## 2. Actual native observations

These assertions passed in individual bodies within failed commands:

| Witness | Actual scope established |
|---|---|
| 51/50 evidence-age threshold | Document-verified maintenance evidence produced service-history confidence 51 at T0=`2026-10-06T10:06:59.999Z`, and 50 at T1=T0+1 ms. Same UTC bucket; T0 STORED, T1 LIVE_ONLY. One root/ten categories; original rows/history unchanged. |
| HTTP timestamp | Actual GET returned the exact T0 ISO string with `.999Z`, result kind STORED and confidence 51. No timestamp defect was established. |
| Overlapping requests | Two runtime requests, not simultaneous HTTP requests. First real checkout was held before BEGIN; T1 completed before T0 resumed. Distinct promises and instants; T1 STORED/50, T0 LIVE_ONLY/51; one root/ten categories. |
| Competing current clients | First client held before its actual snapshot INSERT, while protections remained active. A distinct native backend contended and failed with 55P03/ROLLED_BACK. |
| Subsequent eligible-winner reads | Separate explicit operations, not automatic retries: same instant selected STORED/51; different instant selected LIVE_ONLY/50. Existing root/categories remained unchanged. |
| LEGACY compatibility | Synthetic LEGACY row with the actual canonical digest and identical instant was not reused as canonical. Legacy root/categories remained unchanged; a separate canonical root was created. Public DTO did not expose snapshot IDs/fingerprints. This is not an archive/population qualification. |
| Profile and bucket edge | Nickname/generic revision did not invalidate the same-instant result. Advancing across a UTC 15-minute boundary created a separate stored fingerprint. Original rows/categories stayed unchanged. |
| Real component replacement | Actual create→activate→replace routes passed. Old component became REMOVED, successor CURRENT with explicit OWNER_REPORTED fitment provenance. Original Health rows and current numerical categories stayed unchanged. Fingerprint invariance was not assumed. |

**Not established:** a native `ON CONFLICT DO NOTHING` winner-race branch. The
actual protected contender was rejected earlier by the required parent lock.
No protection, FK, trigger or guard was bypassed to manufacture that branch.
This remains an explicit arbitration limitation, not a covered case.

## 3. Stop-triggering native transport counterexample

**HIGH — a leased PostgreSQL client's error event escapes the owned phase.**

In `extended-tail-attempt-5.log`, the native current-COMMIT DROP case:

1. Used a real `pg` pool through a private TCP relay. All SQL, native driver
   results and timestamp decoders remained real and unmodified.
2. Selected a server `CommandComplete(COMMIT)` frame, ordinal two: capture
   COMMIT passed, current COMMIT acknowledgement was withheld and the sockets
   closed. See `terminal-relay.ts:25–47`.
3. Rejected the request with `{phase:"current", operation:"COMMIT",
   outcome:"UNKNOWN"}`; that assertion passed.
4. Also emitted **`Error: Connection terminated unexpectedly`** as a Vitest
   **Uncaught Exception / Unhandled Errors**. The whole runner exited 1.

Source-grounded cause:

- Candidate `healthPhaseExecutor.ts:175–201, 203–223, 225–274` owns query waits,
  outcomes and disposal, but installs no error listener on the leased client.
- Installed `pg@8.22.0`, `lib/client.js:198–217`, routes unexpected connection
  end through `_handleErrorEvent`; lines 411–417 reject active queries **and**
  emit `error` on the client.
- Installed `pg-pool@3.14.0`, `index.js:335–344`, removes the pool's idle-client
  listener on checkout. A pool-level error listener does not cover this event
  while the client is leased.

Consequently a correctly classified rejected promise is not sufficient native
transport recovery. The client-level event can escape that boundary and can
terminate a service without a separate process handler. A standalone API process
exit was not tested; the actual observation is the unhandled native event and
failed runner. This is local native evidence, not provider qualification.

The test stopped before its later post-fault row-count/backend-disappearance
assertions. Do not claim those assertions passed or that every disposal
guarantee was verified.

## 4. Separate fixture/oracle failures retained

| Attempt | Completed command result | Classification |
|---|---|---|
| Extended 1 | Exit 1; 1 failed, 9 pending | `Date.parse(Date)` coerced the runtime Date through text and lost milliseconds in the test. Production DTO retained the Date; JSON serialization preserved exact ISO time. |
| Extended 2 | Exit 1; 5 passed, 1 failed, 4 pending | Test demanded a private fingerprint on the public DTO. Comparison moved to real persisted rows; privacy was not changed. |
| Focused tail 3 | Exit 1; 1 passed, 1 failed, 4 pending, 5 skipped | Fixture tried replacement while component was STAGED. Actual replacement requires CURRENT. Activation was added to the fixture. |
| Focused tail 4 | Exit 1; 1 failed, 4 pending, 6 skipped | Fixture declared UNKNOWN but expected OWNER_REPORTED. Fixture now explicitly declares OWNER_REPORTED; no authority promotion was added. |
| Focused tail 5 | Exit 1; 1 passed, 1 failed, 3 pending, 6 skipped; one unhandled error in raw log | Actual component replacement body passed. Native COMMIT DROP produced the unhandled event above, and a separate over-restrictive whole-request duration oracle failed. Campaign stopped. |

The final timing assertion measured about **4001.1 ms** for the entire
capture+current request against 3000 ms. The installed fixture contract is
**5000 ms per owned phase**, with acquisition 1000 ms, delivery 2000 ms,
statement 500 ms and lock 50 ms. The three-second whole-request assertion is not
that contract. No phase-budget violation is established by that assertion.
The relay can add transport latency; it is not a provider performance control.

This timing issue has **not** been corrected or rerun after the genuine
unhandled-event blocker. A future timing oracle must measure the intended
phase/delivery boundary. Correcting the timing oracle must not silence or hide
the native client event.

No threshold, frozen calculator, identity member, timestamp parser, privacy
contract or component state machine was altered to make these tests pass.

## 5. Unrun and still-open requirements

- Native delayed COMMIT ACK and late acknowledgement disposition.
- Native lost ROLLBACK ACK and bounded backend disposal.
- Late actual client acquisition, NOT_STARTED and late-client destruction.
- Completed all-green extended campaign; none exists.
- Native insert-conflict arbitration beyond early protected contention.
- Concurrent HTTP/client/generated-cache coverage beyond the runtime witness.
- Actual provider transport/cancellation/disposal qualification and budgets.
- Full ordinary API/mobile build and signed-in UI verification.
- Main application, production activation and population stages: not authorized.

Prior 42-case native, 11-case native guard and 37-case focused results remain
separate historical executions. They are not summed with the observations above.

## 6. Safest next action — proposal only

Before another fault campaign, review a narrowly scoped candidate
`healthPhaseExecutor.ts` recovery change:

- Own the real leased client's error event as well as its query promise.
- Attach before phase SQL; preserve handler ownership through terminal disposal.
- On transport failure, close capabilities, poison/dispose the client and settle
  the owned wait within the existing policy; avoid double release and retries.
- Preserve truthful COMMITTED/ROLLED_BACK/UNKNOWN/NOT_STARTED classification.
  Never turn a lost current COMMIT ACK into success or claim rollback certainty.
- Prove no process-level unhandled event, no successful DTO, safe late callback
  behaviour and actual backend disappearance under native faults.
- Correct the fixture timing boundary separately; do not add a test-only client
  listener that masks the production gap, or increase budgets to obtain a PASS.

**Not implemented.** Approval is required for any candidate production change.
No patch is applied to Main and no closure/completion is claimed.

## 7. Package and reproduction boundary

New qualification sources:

- `extended-fixture.ts`
- `extended-native.test.ts`
- `terminal-relay.ts`
- the extended selector in `native.vitest.config.ts`

Evidence: `extended-attempt-1/2.log/json`,
`extended-tail-attempt-3/4/5.log/json`,
`extended-tail-attempt-5-evidence.json`, and `extended-stop-manifest.json`.
Logs retain failures and the unhandled error; JSON assertion statuses define
passed/failed/pending/skipped counts. The runner JSON does not independently
enumerate the uncaught-error list, so raw runner output is essential.

Reproduction command, **recorded only; do not automatically resume**:

    HEALTH_NATIVE_DIAGNOSTIC=extended bash docs/health-v9-native-qualification/run-native.sh

All private PostgreSQL clusters and relay servers were stopped by cleanup.
The final process check found no private cluster running. No background work
is pending. This gate is blocked on the native client-event recovery decision.