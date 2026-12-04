NATIVE F1 QUALIFICATION ONLY · NO ACTIVATION

# Independent accounting reconciliation

| Source | Reconciled observation |
|---|---|
| Public pool ledger | Client 1/lease 1/PID 6207 removed; replacement 2/2/6209 |
| Relay command counts | Original BEGIN 1, COMMIT 0, ROLLBACK 0; advisory query once |
| Native log | One target BEGIN, advisory execution, exact wait, one validation, one termination |
| Diagnostic journal | One native readiness and one precise validation |
| Pre-injection capture | Original still leased, zero release events |
| Fatal-barrier capture | Callback pending, original still unreleased |
| Fixture post-fatal observer | Original backend absent, old locks empty |
| Parent PID 6175 observer | Original absent, replacement idle outside a transaction, old locks empty |
| Replacement probe | New backend returns 42 |

The parent is separate from the fixture observer/holder and executor connection. Its before-teardown snapshot corroborates actual native state rather than relying on the fixture's own assertions.

The complete fixture journal contains 109 events. No callback retry, second acquisition of the original client, second validation or second termination occurred. The independent offline adjudication checks source ordering and counts directly against raw artifacts; it does not run another native case.

## Teardown

Parent persisted its independent state before permitting child exit. Child persisted child-teardown.json and closed the diagnostic adapter after evidence. The private pg_ctl fast-stop operation exited 0; the foreground server exited 0, native log confirms shutdown, and postmaster.pid was absent.

Teardown-integrity.json ended at `2026-10-07T14:05:12.951Z`. Private shutdown is environment cleanup only: removal and backend absence were already proven beforehand.

## Immutable evidence

manifest.json contains case ID, all fixture hashes, binding/executor/bootstrap hashes, versions, native identity and invocation hash. Additional records preserve effective configuration, live feed probe, holder identity, raw diagnostic chunks/lines, validation, pre-injection accounting, full case capture, parent observation and exits.

adjudication.json is a separate final PASS record; the original candidate-result capture is not overwritten. captured-evidence-hashes.json records all captured files at adjudication. No historical N10/N12/N13/N14 artifact was altered.
