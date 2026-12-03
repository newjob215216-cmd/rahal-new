# F-05 / F-06 — callback domains and concurrent accounting

## Five distinct callback definitions retained

`domain-matrix.cjs:5–67` declares separate maps for all five callbacks. Each explicitly lists success, callback failure, rollback, known COMMIT, unknown COMMIT, disposition, ownership and accounting as applicable. This is reasonable at the broad transaction-family level, but booleans do not define branch-specific evidence.

Optional-no-operation-ID is false for sync mutate/clear/raw ride and true for both create callbacks. Global scoped garage transaction is true only for legacy ride creation. These non-applicable cells are explicit and rejected by validateCell; no common cell array drives callbackMatrix anymore. The old exported `plan.cjs:23–28` cells list still exists but is not consumed by the corrected matrix; consumers must not treat it as a second authoritative matrix.

| Callback | Source-grounded effects reviewed | Limitation |
|---|---|---|
| Sync mutate | `routes/sync.ts:205–244` selects child definitions, rejects history-event at :219, preserves maintenance authority boundaries; entity/mileage branches and sync changes are conditional | No events domain is advertised, correctly. Free-form resource-state still does not bind a selector to permitted entity effects |
| Sync clear | `sync.ts:568–613`: excluded locked bikes, tombstones, revocation/archive/unlink privacy effects, one fresh epoch increment | Epoch arithmetic enforced; other effects remain descriptive, without typed row scopes |
| Raw ride | `ride.ts:444–470`: successful SAVE creates official ride/increments mileage/sets SAVED, other commands alter session state; :502–509 discard audit; sync updates occur in other branches | Broad resource/events labels do not enforce command-specific applicability or selectors |
| Motorcycle create | `garage.ts:377–425`: initial mileage event, optional configuration profile, optional authoritative initial service, motorcycle sync change and receipt; identity/ownership via creation helper | Conditional service/configuration/identity/time requirements are text, not guarded by supplied branch data |
| Legacy ride create | `garage.ts:914–947`: createRideOnce insertion/duplicate, eligible insertion-only mileage and nonduplicate ride/motorcycle sync changes | Validator admits duplicate mileage increment despite source contract |

## R-05 — HIGH: expected-state oracle can encode impossible effects

`validateDomainExpectation:79–100` checks domain label, observed=false, relation arithmetic and some replay/rollback/clear rules. Condition, selector and source are arbitrary strings; EXACT places no callback-specific restriction on before/after.

Pure probes accepted:

1. Legacy ride DUPLICATE with current_mileage 100→199 and delta=99.
2. Raw ride resource-state with selector motorcycle_history_events and an invented history-event row.

The first contradicts insertion-only mileage; the second disguises an unrelated effect under an allowed label. No actual effect occurred. Retaining observed=false is correct, but an invalid expected-state oracle can still misjudge later observations.

Domain N/A is currently often omission/rejection, not an explicit complete applicability table. Services/events/official state/configuration/generated IDs/Y-resource obligations should be branch-typed and source-bound, including absence requirements. Proposed remedy only; no assertions added.

## F-06 and R-06 — mixed result

`evidence.cjs:22–26` rejects duplicate concurrent client, lease, invocation, command and backend PID+epoch. A fresh isolated lease-collision probe confirms rejection. Actor outcome objects remain separately cloned.

However, two actors with different clients/PIDs may share identical transactionId AND transactionEpoch; completeness still passes. Unknown→assigned xid progression within an actor fails, while COMMITTED→ROLLED_BACK reversal passes. Transaction identity and lifecycle correlation remain incomplete.

The **same account/operation/receipt key across PI contenders is required**, not a collision defect: uniqueness contention depends on it. Callback identity can likewise legitimately match. What must not collapse is each actor's provenance, command/lease/transaction and independent outcome context.

The old `pool-accounting.cjs:3–11` still returns the retained single-lease helper. README:11–16 explicitly excludes it as the multi-actor oracle; the pure suite does not import it. No accidental live reuse was observed, but no runtime adapter integration proof exists either.
