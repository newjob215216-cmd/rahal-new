# COMMIT adjudication

Sources: Phase 4N.17 reports 02–08 and both immutable execution directories.

| Item | Status |
|---|---|
| COMMIT-known | PASS |
| COMMIT-unknown caller | UNKNOWN |
| COMMIT disposition | PASS |
| N10-COMMIT declared contract | PASS |

C1: client 1/lease 1/backend 7152 issues COMMIT once, receives released completion, and returns COMMAND_CONFIRMED. Independent marker visibility confirms COMMITTED. Subsequent lease 2 is healthy.

C2: client 1/lease 1/backend 7214 issues COMMIT once; intended completion is dropped. Caller receives COMMIT_UNKNOWN / REMOVAL_REQUESTED. Separate observers establish COMMITTED. Ledger/removal and backend absence establish destruction; replacement backend 7215 returns 42.

Proven: caller uncertainty is retained, database committed, unsafe connection removed, no replay/retry. Not proven: caller success for C2. Existing evidence cannot manufacture its missing ACK.

The C2 uncertainty is **not an additional blocker to the explicitly declared COMMIT contract**, which requires preserving it. No new native execution is needed to satisfy that already accepted contract. A new execution would not cure the old caller uncertainty and would require separate authorization in any event.

PASS applies to that contract's behavior, not to the UNKNOWN caller. It neither changes historical ACK-DROP nor permits overall ACK PASS. No closed COMMIT gate is reopened.
