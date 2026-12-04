NATIVE ACK QUALIFICATION ONLY · NO ACTIVATION

# Transaction and disposition reconciliation

## HOLD/RELEASE

BEGIN=1, COMMIT=1, ROLLBACK=0. Callback returns once; server commit completes while ACK is held. Executor returns only after prepared release. Parent independently sees the marker and the same healthy backend idle outside a transaction.

Known caller success and known native commit agree. No transaction lifecycle completion was observed while the ACK remained held.

## DROP

Original backend: BEGIN=1, COMMIT=1, ROLLBACK=0. The callback returns once; the server commits. The caller loses its completion observation and receives COMMIT_UNKNOWN.

Destructive release occurs once on lease 1, followed by removal and old-backend absence. Replacement lease 2 belongs to another client/PID and returns 42. No client with unresolved ownership was observed returned as healthy.

The caller's operation uncertainty and the client's connection disposition are separate. Connection removal is known; caller commit confirmation remains unknown. The independently committed marker does not erase that API-level uncertainty.

The fixture returned normally after asserting its expected unknown outcome, and the child exited 0. That is successful fixture execution—not grounds for upgrading UNKNOWN to PASS.

No standalone N10-COMMIT qualification was performed. The SQL COMMIT commands above are explicitly disclosed implementation details of the authorized prepared ACK controls.
