# C1 — Known COMMIT

**COMMIT-known: PASS. Caller: KNOWN SUCCESS. Database: COMMITTED.**

Evidence: `evidence/N17-C1-KNOWN-COMMIT/`.

One private transaction ran on client 1, lease 1, backend 7152. It inserted marker N17-C1-KNOWN-COMMIT and issued COMMIT once.

The complete journal establishes:

1. COMMIT sent at sequence 53 and exact command/PID selected at 54.
2. Native CommandComplete(COMMIT) and ReadyForQuery(I) received and withheld at 55–58.
3. Independent observer confirms marker visibility at 59, with original client still leased and releaseEvents=0.
4. Prepared completion delivery at 60.
5. Normal transaction-lease release at 61 and executor RETURNED / COMMAND_CONFIRMED at 62.
6. Same healthy client/backend checked out under lease 2, returns SELECT 42, and is released.

Forwarding alone is not claimed as caller acknowledgement: executor success follows actual completion delivery. Parent observer independently confirms the marker and idle backend with xact_start null.

BEGIN=1, COMMIT=1, ROLLBACK=0. Callback count=1. No duplicate transaction or retry. C1 was independently adjudicated PASS before C2 began.
