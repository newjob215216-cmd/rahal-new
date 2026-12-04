# Failure classification and test provenance

No executed Wave 2 check failed. Original 66-case and 6-case intermediate
receipts remain unchanged. After source-review hardening and additional
coverage, the final source has 96 pure lifecycle and 6 static wiring cases.
Do not sum intermediate cases into the final count.

Source gaps addressed: metadata was limited to five bootstrap objects; R39
issuance/quarantine/destruction had no shared metadata lifecycle binding;
phase aggregate maxima alone did not constrain current-phase requests; the
per-term reserve did not independently require a complete source envelope;
bootstrap category ceiling overflow needed rejection before physical creation.
These are source-contract findings, not claims of a reproduced live incident.

Pure cases model missing authority, four separate capacity dimensions,
overflow, wrong epoch/namespace/generation/source token, duplicate settlement
and destruction, partial creation checkpoints, failed durable cleanup,
quarantine/recovery, concurrent retained references, provider release absence,
expired authority, and SHM local retirement. Their fixture ceilings/verifier
and callbacks are NOT provider receipts or production maxima.

No physical file creation/copy/write/fsync/close/rename/unlink fault injection,
native process death, crash/reopen or physical SQLite qualification occurred.
Native acceptance for these remains NOT RUN, never PASS.
