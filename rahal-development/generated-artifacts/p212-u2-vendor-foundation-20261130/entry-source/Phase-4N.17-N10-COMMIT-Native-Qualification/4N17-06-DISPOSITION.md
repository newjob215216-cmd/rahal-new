# C3 — Connection disposition and replacement

**COMMIT disposition: PASS.** Logical case ID: N17-C3-DISPOSITION, evidenced by the C2 journal; no third transaction was executed.

C2 original client 1 / lease 1 / PID 7214:

* Sequence 65: destructive release, once.
* Sequence 66: removal; pool count drops to zero.
* Sequence 67: terminal REMOVAL_REQUESTED, corroborated by actual removal.
* Both fixture and separate parent observation find old backend absent and old lock list empty before teardown.

Replacement client 2 / lease 2 / PID 7215:

* Acquired at sequence 102.
* SELECT 42 succeeds at 112.
* Normal probe-lease release at 113.
* Parent finds it idle with xact_start null.

Final pool: total=1, idle=1, waiting=0. No unresolved original client was reacquired or returned as healthy.

The replacement only runs a read-only health probe. It does not reissue the ambiguous operation or acquire a new acknowledgement for it.

C1 correctly retains its healthy original client/backend and lends it under a new lease after known completion.

Public RELEASE_EVENT_NOT_HANDOFF_PROOF labels are preserved; safe state is established by combined ledger, protocol, borrower and native observations, not release events alone.
