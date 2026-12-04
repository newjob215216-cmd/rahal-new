FIXTURE PREPARATION ONLY · NO NATIVE QUALIFICATION · NO ACTIVATION

# ACK / COMMIT fixture

AckControl arms one BEGIN, COMMIT or ROLLBACK for one known backend. The relay parses real native frontend/backend frames. It starts holding at native CommandComplete or ErrorResponse and retains the contiguous suffix through ReadyForQuery. It records original type, byte length and SHA256.

One explicit controller decision forwards the exact retained bytes once or discards them and disconnects both relay sides. No synthetic server response, driver method replacement, timeout, arbitrary sleep or retry is introduced. Parser frame size and completion-buffer size are bounded; unexpected overlapping commands or oversized suffixes stop the fixture.

The prepared COMMIT case inserts a unique marker in the separately prepared disposable qualification_markers table. After the relay holds completion, the independent observer must see the committed marker while the original lease has no release event. This separates observer-known database COMMIT from caller knowledge.

* **Delay:** controller releases genuine bytes; actual executor must return, then a native borrower probe must succeed.
* **Drop/disconnect:** caller must reject with COMMIT_UNKNOWN; native client fatal event, actual pool removal, old backend absence and different healthy borrower are required.
* **Callback failure:** callback settlement is separately recorded as CALLBACK_FAILED, not inferred from an HTTP result.
* **Connection loss:** cut request and actual socket-close/native error events remain separate observations.

COMMAND_CONFIRMED means actual executor success in the prepared successful case; merely forwarding a frame is logged explicitly as not client confirmation. COMMAND_UNKNOWN, COMMIT_UNKNOWN, CONNECTION_LOST and callback state remain separate dimensions.

Silent indefinite ACK loss with a live connection is not a prepared terminal-PASS scenario. No timer is invented to complete it. Loss before server outcome is known remains a separate future scope, not covered by the observer-known COMMIT case. Generic BEGIN/ROLLBACK controls are prepared primitives, not an executed scenario matrix.

The marker table is future private fixture data only. No DDL or native query ran in this phase.
