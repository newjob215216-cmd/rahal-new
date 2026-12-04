NATIVE QUALIFICATION · NO ACTIVATION

# Insertion evidence results

## Executed scope

Actual `artifacts/api-server/src/routes/sync.ts:135–547` callback invoked over private HTTP twice: an acknowledged-rollback/ordinary-final-epoch-error control, then a nonfatal rollback-failure fault. Actual claim at `69–102` and both actual probe/final paths were used; no extracted imitation.

The native receipt table had the real key uniqueness/FK/JSONB semantics specified in report 01. No pending peer or historical receipt was seeded.

## Native insertion evidence independent of payload

PID 5390, relay backend messages and PostgreSQL statement log agree:

| Invocation/transaction | Native RETURNING | Native CommandComplete | Logical claim |
|---|---|---|---|
| n4n-control / probe | One DataRow | INSERT 0 1 | PASS — NEW_INSERT_CONFIRMED |
| n4n-control / final | One DataRow | INSERT 0 1 | PASS — independently NEW_INSERT_CONFIRMED after actual rollback |
| n4n-fault / probe | One DataRow | INSERT 0 1 | PASS — NEW_INSERT_CONFIRMED before injected rollback failure |

All three inserts carried the original provisional `{}` JSON response. Payload was never the observed newness oracle. The control's second insertion independently reclaimed the same unique key after first full rollback; no DELETE or other intervening receipt repair occurred.

Actual SQL recorded by PostgreSQL:

```sql
insert into sync_operations (owner_id, operation_id, request_hash, status, response)
values ($1, $2, $3, 'applied', '{}'::jsonb)
on conflict (owner_id, operation_id) do nothing
returning operation_id
```

Parameters: synthetic owner native-owner-4n; control key n4n-control and hash `8896d22a813fead4388e5a00a0b8be2a001678764661f229cf095152be78cb7f` in both control transactions; fault key n4n-fault and hash `feed2b821b964b24169746761cb6e070fc0738e9281dc352ce4d5dffecdac75b`.

**This is a bounded claim result, not a fresh-domain-success or full insertion gate PASS.**

## Four-state matrix for actual callbacks

BLOCKED means not executed after mandatory K-POOL-01 STOP, not an expected result.

| Callback | NEW insertion | EXISTING_MATCH | EXISTING_MISMATCH | Connection/transaction UNKNOWN |
|---|---|---|---|---|
| Sync mutate | PASS — three actual native claim observations above | BLOCKED | BLOCKED | BLOCKED |
| Sync clear | BLOCKED | BLOCKED | BLOCKED | BLOCKED |
| Raw ride | BLOCKED | BLOCKED | BLOCKED | BLOCKED |
| Motorcycle create | BLOCKED | BLOCKED | BLOCKED | BLOCKED |
| Actual legacy ride create | BLOCKED | BLOCKED | BLOCKED | BLOCKED |

The injected nonfatal rejection is a known error/unclean client-state witness, **not** evidence that COMMIT/transport ambiguity or absorbing UNKNOWN has been qualified.

## Mandatory key/payload/ambiguity cases

| Case | Native result |
|---|---|
| Newly inserted row | PASS, sync mutate claim only |
| Same key/same hash retained replay | BLOCKED — no committed receipt control |
| Same key/different hash mismatch | BLOCKED |
| JSON null historical response | BLOCKED — schema permits JSON null; not silently excluded by NOT NULL |
| Empty/malformed/scalar historical response | BLOCKED — no such state tested |
| SQL NULL response | NOT REQUIRED in this fixture — JSONB column is SQL NOT NULL |
| Connection/transaction ambiguity | BLOCKED |
| operation_hash-present compatibility branch | BLOCKED — absent in private fixture |
| Peer rollback/commit and final independent outcome under contention | BLOCKED — sequential self-reclaim is not PI evidence |

Current schema facts/source conformance do not qualify an unrun payload, mismatch, replay, other callback or ambiguity case.

**Insertion-evidence gate = BLOCKED / INCOMPLETE after blocking pool failure.**
