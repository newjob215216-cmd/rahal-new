FIXTURE PREPARATION ONLY · NO NATIVE QUALIFICATION · NO ACTIVATION

# Public release-before-removal exception fixture

Installed pg-pool emits public release before removal/idle enqueue. The accounting listener is installed first. The targeted fault listener identifies the original PID, records entry and throws once from that public event. It does not patch release, pg-pool internals, driver status or options.

The clean variant uses an intentional callback rejection after a genuine query, letting the actual executor perform its normal acknowledged rollback. The destructive variant uses native backend termination inside the private callback, allowing the actual executor to select disposition. The fixture never forces a release argument.

Required observations: one callback; one targeted release event and thrown subscriber exception; terminal DISPOSITION_UNCONFIRMED; public ledger/counts and independent backend snapshot. The result is explicitly `UNRESOLVED_NOT_PASS`.

No next-borrower success is used to disguise this unresolved original ownership. No fallback normal release, destructive repair, callback replay or second attempt is performed. One-case composition prevents retry. Subsequent public release events are flagged.

Limit: a duplicate API call that throws before event emission is not directly countable without wrapping the method. The source-proven release-attempt latch remains complementary evidence; the fixture does not patch release to manufacture direct call-count proof.

This is a deliberately throwing application subscriber model, not a claim of a naturally occurring driver failure. It may strand a lease or leave removal ambiguous. A future run must STOP, persist that evidence and use private teardown only after capture. It cannot claim successful cleanup even if a later idle-error handler or cluster shutdown removes the backend.

Post-removal synchronous exceptions are not implemented. Asynchronous remove-listener errors are not substituted for them. No native release case ran.
