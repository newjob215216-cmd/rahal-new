NATIVE F1 QUALIFICATION ONLY · NO ACTIVATION

# Disposition, removal and replacement

Exact executor terminal record:

```text
terminal: REJECTED
name: D1TransactionInfrastructureError
outcome: ACTIVE
disposition: REMOVAL_REQUESTED
callbackOutcome: REJECTED
callbackState: CALLBACK_FAILED
command: COMMAND_UNKNOWN
```

These labels are preserved verbatim. The retained launch helper labels every rejection COMMAND_UNKNOWN; this is not a newly observed ambiguous COMMIT. No COMMIT was attempted. ACTIVE is the reported infrastructure-error outcome, not a claim that the terminated backend remained usable.

F1's relevant disposition is independently established:

* Event 59: original client 1/lease 1/PID 6207 released destructively exactly once.
* Event 60: original client removed; pool count drops to zero.
* Event 61: executor rejects, never returns success.
* Fixture and separate parent observations find old PID 6207 absent and its lock list empty before environmental teardown.

Replacement evidence:

* Client 2, lease 2, PID 6209—not the affected client or backend.
* `SELECT 42 AS fixture_borrower_probe` returns 42.
* Protocol reports ReadyForQuery(I).
* Parent finds replacement idle, xact_start null.
* Final pool count: total 1, idle 1, waiting 0.

The ledger calls the healthy replacement's release event RELEASE_EVENT_NOT_HANDOFF_PROOF. We preserve that label and corroborate idle ownership with pool counts, ready status and native state; a release event alone is not used as proof.

No unknown F1 terminal disposition remains. No UNKNOWN COMMIT is converted to PASS: the PASS is for the declared fatal-connection safety contract, not successful transaction execution.
