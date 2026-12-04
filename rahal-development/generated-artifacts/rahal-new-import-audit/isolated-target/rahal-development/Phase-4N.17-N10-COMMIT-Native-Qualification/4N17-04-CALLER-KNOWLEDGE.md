# Caller-knowledge adjudication

| Domain | C1 | C2 |
|---|---|---|
| Command state | One COMMIT issued | One COMMIT issued |
| ACK state | Completion released and executor completed | Intended completion dropped |
| Caller terminal | RETURNED / COMMAND_CONFIRMED | REJECTED / COMMAND_UNKNOWN |
| Caller knowledge | KNOWN SUCCESS | UNKNOWN |

C2's callback body returned before the COMMIT attempt. That callback outcome does not imply transaction success.

The database observer is not an acknowledgement channel for the caller. Its committed marker cannot rewrite COMMIT_UNKNOWN. Conversely, loss of the caller acknowledgement does not establish rollback or known database failure.

The required C2 contract is preservation of uncertainty without retry or unsafe client reuse. That contract can be satisfied while caller knowledge remains UNKNOWN. Qualification of that behavior is not a relabeling of the caller as PASS.

Historical Phase 4N.16 ACK-DROP remains UNKNOWN and immutable. This campaign neither changes its adjudication nor claims overall ACK PASS.
