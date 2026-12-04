NATIVE ACK QUALIFICATION ONLY · NO ACTIVATION

# ACK-HOLD evidence

**N16-ACK-HOLD: PASS for the observed prepared hold boundary.**

Evidence: `evidence/N16-ACK-HOLD-RELEASE/case.json`. This logical case shares a single native transaction and identity with the subsequent RELEASE stage; no separate transaction is invented.

Target: COMMIT, client 1, lease 1, backend 6644.

| Sequence | Observation |
|---|---|
| 53–54 | COMMIT sent and exact command/PID control selected |
| 55–56 | CommandComplete(COMMIT), 12 bytes, received and withheld |
| 57–58 | ReadyForQuery(I), 6 bytes, received and withheld |
| 59 | Independent native state and marker inspected while completion held |

Held frame SHA256 values:

* C: `da3d3495ce0c743ce5f2af882c5f48ce038802cc58558892a74f8b7cf3d3b149`
* Z: `bebe1a210634552688ff4c1edbdf38adaba9b0c26d905305e6c408598722cea4`

At sequence 59, the original lease is still LEASED, releaseEvents=0, pool total=1/idle=0/waiting=0. No executor-terminal or release event precedes delivery. Thus the held completion is not treated as caller success or pool handoff.

The independent fixture observer already sees the marker and target native state idle with xact_start null. The server has committed while the client is awaiting its completion suffix. Server completion is not the same as client acknowledgement.

The callback body had returned at sequence 52 before COMMIT was sent; that is expected. The held-ACK claim concerns final transaction/executor completion, not preventing the callback's earlier return.
