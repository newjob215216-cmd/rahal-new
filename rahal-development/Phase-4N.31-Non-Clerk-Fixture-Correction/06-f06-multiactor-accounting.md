# F-06 — independent actor preparation

The pure ledger now owns a map of actor-specific validated records rather than selecting a single primary lease. Every actor retains operation/receipt/account/motorcycle/ownership, client/lease/backend/transaction, command/callback identity and independent outcome dimensions.

Across concurrent actors, duplicate client ID, lease ID, invocation ID, command ID or backend PID+epoch is rejected. Within an actor, immutable identity fields cannot drift. A command ID cannot be rebound to a different actor or command.

Capture exposes missing actors. `assertCompleteAccounting()` rejects incomplete participant coverage; success means supplied-record completeness only, not true/native observations.

Pure tests:

- First actor correlated independently.
- Second actor attempting the first actor's context rejected.
- Second actor with distinct context accepted.
- Updating second actor DB truth does not alter the first actor's UNKNOWN truth.
- Missing third actor rejected by completeness check, then accepted after separate correlation.
- Duplicate begin and incomplete event record rejected.

No live pool, native client, event emitter or driver was constructed. The retained `pool-accounting.cjs` wrapper remains unchanged and **is not** the multi-actor oracle. Its single-lease runtime helper cannot be used to claim concurrent actor qualification. This limitation is prominent in README; actual adapter wiring and backend evidence remain later source-review/native dependencies.
