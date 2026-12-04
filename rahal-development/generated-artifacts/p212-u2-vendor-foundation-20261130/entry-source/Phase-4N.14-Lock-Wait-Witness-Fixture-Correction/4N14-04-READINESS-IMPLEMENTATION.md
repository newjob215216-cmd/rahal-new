# Readiness-gate implementation

`lockWitness(stream, evidencePath, deadlineMs)` consumes a live private-server Readable and opens a new exclusive-create evidence file. It records each chunk losslessly as base64 and each complete raw line; writes are appended and fsynced before readiness is delivered.

The stream listeners exist before arming or target execution. Target identity is captured after BEGIN but before the advisory operation. The gate accepts only the matching native still-waiting diagnostic. Wrong PID/database/key events do not open it. Malformed advisory-wait records, stream error/end/close, persistence failures, oversized buffering and deadline expiry fail closed.

One arm, one matching readiness event and one observer invocation are allowed. Duplicate messages cannot authorize twice. The observer consumes its single-use guard before awaiting the event, preventing concurrent duplicate invocations.

The resource deadline is a positive integer at most 60,000 ms, explicitly chosen by a future caller. It rejects with BLOCKED only; it cannot manufacture readiness. Tests invoke a controlled clock callback directly, never sleep.

## Future invocation interface

Create the adapter using the actual private PostgreSQL stderr stream and a new case-specific evidence pathname. Pass it as the third argument to `prepareTransport(admin, expectedPrivateIdentity, nativeWitness)`. Keep capture alive through validation/injection; call `closeAfterEvidence()` during environmental teardown, after saving case evidence.

No native launcher is added or executed here. Old invocations lacking a live witness now stop before acquiring the F1 lock rather than silently reverting to the unsafe boundary. Replaying an old diagnostic log is not a valid invocation contract.

The current holder key is restricted to 4121001. The holder is never released for synchronization. The same single pg_terminate_backend query remains the injection mechanism.
