NATIVE ACK QUALIFICATION ONLY · NO ACTIVATION

# Command, client, lease and backend reconciliation

| Execution | Command identity | Transaction identity | Subsequent borrower |
|---|---|---|---|
| HOLD/RELEASE | One COMMIT for marker N16-ACK-HOLD-RELEASE | Client 1 / lease 1 / PID 6644 | Same client/PID, lease 2 |
| DROP | One COMMIT for marker N16-ACK-DROP | Client 1 / lease 1 / PID 6719 | Client 2 / lease 2 / PID 6720 |

Client identifiers restart per isolated fixture; “client 1” does not refer to one shared client across environments. Database names are equal but private clusters/data directories/ports differ.

The controls arm the exact COMMIT command on the observed target PID. No unrelated operation is substituted. Both captured completion suffixes are C(COMMIT) followed by Z(I), with identical type/length/hash evidence. DROP contains no forwarded completion action.

The binding SHA256 in both manifests is:

`18e0bb0378ae3e9173182e4f802715830fe9c5d5b809878eef6a0d0240b8f632`

Every retained fixture module hash, compiled-binding hash, executor/bootstrap hash and invocation hash is recorded in each manifest. The same unchanged invocation code ran with two different explicit actions.

The public ledger stores the latest lease per client, so the HOLD/RELEASE final ledger shows lease 2. Earlier lease 1 is reconciled through the append-only event journal, not discarded or conflated with the probe lease.
