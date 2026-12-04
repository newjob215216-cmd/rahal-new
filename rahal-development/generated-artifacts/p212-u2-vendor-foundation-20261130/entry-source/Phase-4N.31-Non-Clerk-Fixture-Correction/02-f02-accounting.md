# F-02 — independent validated accounting

`accounting-schema.cjs` defines explicit enum sets:

- callerKnowledge: UNKNOWN / KNOWN_SUCCESS / KNOWN_FAILURE.
- databaseTruth: UNKNOWN / COMMITTED / ROLLED_BACK / PENDING.
- connectionDisposition: UNKNOWN / REMOVED / CLEAN_REUSABLE / LEASED.
- poolOwnership: UNKNOWN / ACTOR / POOL / NONE.
- command: BEGIN / INSERT / SELECT / COMMIT / ROLLBACK.
- commandOutcome: UNKNOWN / PENDING / CONFIRMED / FAILED.
- actorRole: HOLDER / WAITER; stage: holder / probe / final.

Required identities: account, motorcycle, operation, receipt, ownership epoch, client, lease, command ID, callback, actor, invocation, backend PID/epoch, transaction ID/epoch. An unassigned transaction ID must be explicit null with a nonempty reason; missing is rejected. No identity field is derived from another outcome.

Confirmed COMMIT requires COMMITTED truth; confirmed ROLLBACK requires ROLLED_BACK truth. A removed connection cannot simultaneously belong to the pool/actor; a leased connection cannot claim pool/no ownership. These are explicit semantic contradictions, not liveness inference.

`evidence.cjs` validates every correlated record and subsequent event; it binds identities to descriptor actors, forbids identity drift, and checks command-ID ownership/type. Capture retains four-dimensional outcomes independently, labels missing actors, and stays NOT_ADJUDICATED.

Pure checks accept all required distinctions:

1. UNKNOWN caller / COMMITTED DB.
2. UNKNOWN caller / ROLLED_BACK DB.
3. ROLLBACK CONFIRMED / UNKNOWN disposition.
4. COMMITTED DB / REMOVED connection.
5. UNKNOWN pool ownership.
6. KNOWN_FAILURE caller / UNKNOWN DB.

Contradictions and omitted required fields are rejected. These are schema acceptance/rejection results, not claims about a real transaction.

The ledger stores supplied observations; it does not authenticate evidence, derive caller knowledge from DB truth, infer DB truth from connection state or infer pool ownership from liveness. Runtime event wiring and command/backend evidence verification require later review and authorized execution.
