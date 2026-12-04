SCOPE DECISION · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Minimum safe design — proposal only

## Recommended scope

Authorize later review of a **D1-specific application-owned lease/transaction executor**, located at proposed `lib/db/src/transactionDisposition.ts`, exported through `lib/db/src/index.ts`, and explicitly called by the five local transaction closures in the three D1 route files. No implementation is authorized now.

The executor owns the PoolClient from checkout until clean release or unsafe disposition. The callback receives only its client-bound query/transaction surface, not connect/release/end authority. It must preserve all SQL/helper behavior required by the current callbacks. A client-bound Drizzle query adapter is feasible without replacing pg or the pool; do not invoke the current Pool-backed `db.transaction` inside it and recreate the original hidden lease.

The future literal design must choose and demonstrate the exact typed adapter. It must neither assume that a Drizzle database object is interchangeable with every transaction API nor expose nested/savepoint behavior the five callbacks do not require. No callback/helper/domain refactor is authorized by this report.

## Required state transitions

1. **Acquire.** Before acquisition succeeds there is no owned lease to release. Once returned, immediately enter the protection boundary, including adapter construction and BEGIN. Establish a single disposition owner and active-lease error handling; never depend solely on the idle pool listener.
2. **BEGIN pending.** Termination proof is invalid. Await the real command result under the supported driver contract. On rejection/ambiguity, do not invoke the callback. Remove the unsafe lease and stop; do not leak the checkout or retry BEGIN.
3. **Active callback.** Use one client, serial awaited operations, existing isolation/configuration. No fire-and-forget query, escaped client or second borrower. No new O/I/Health ordering.
4. **Normal completion.** Await COMMIT. Clean release requires the expected command acknowledgement and the corresponding ReadyForQuery I, not merely the callback value. COMMIT uncertainty is terminal UNKNOWN; later cleanup cannot turn it into retry permission or a business success.
5. **Callback error / planned abort.** Await full ROLLBACK, not a savepoint rollback. Only a successful expected rollback command completing at ReadyForQuery I can establish clean termination. Preserve the original error identity after proven cleanup.
6. **Rollback rejection or uncertainty.** Invalidate any prior idle sample. Do not propagate the planned-abort identity as if rollback succeeded. Dispose of the affected lease through the supported removal path. The original request stops; final never starts. Queryability, E, T, null/unknown status, pending exchange or missing ACK cannot qualify for clean release.
7. **Clean release.** Release once, after proof, with no queued or active owned work. Any disposition exception stops outward success/planned-final continuation; do not issue an uncoordinated second release.
8. **Unsafe disposition.** Use pg-pool's error-bearing release/removal capability, not plain release. No reset query, rollback retry, automatic fresh continuation or pool-wide flush. Require that the unsafe client cannot enter the idle set and that accounting reaches a documented terminal outcome.

The installed pg public `getTransactionStatus()` is useful corroboration, **not a standalone freshness certificate**: G:368–390 updates last status on ReadyForQuery; G:730–732 returns that sample. Q:136–149 resolves successful query completion at ReadyForQuery. Pair the expected terminal command's fulfilled operation with its idle state under exclusive serialized ownership. An error can reject before ReadyForQuery (G:421–433; Q:122–133); it cannot borrow an older I as proof.

## Disposal and finalization limits

In the supported installed pool, `release(error)` reaches removal without idle enqueue; P:172–187 removes the client from accounting before ending its socket, and P:392–397 chooses that branch. The future design must demonstrate exact-once accounting, removal, backend cleanup and waiter progress. Socket shutdown is not a new business attempt and is not a transaction retry.

A release call throwing is not proof of either release or non-release. P:389 emits a release event before removal, so a throwing listener can interrupt removal. The current shared bootstrap registers only the nonthrowing idle-error diagnostic, not a release hook. The supported integration contract must prohibit unowned/throwing lifecycle hooks and double release; enforce that contract at design review rather than assuming arbitrary listeners are harmless.

For any finalization exception still possible in that supported contract: retain terminal uncertainty, never plain-release a suspect lease, never blindly call release twice, establish whether the lease was removed or remains owned, and close an owned unsafe connection through its supported API where ownership is certain. Do not close a client that may already belong to another borrower. **Closing a socket alone is not sufficient accounting proof.** If public APIs cannot establish non-reuse plus accounting for a required state, W2 is not qualified and a new pool-layer scope decision is required. No private `_clients`/`_idle` edits, listener monkey patches or global pool shutdown are authorized.

The scope recommendation is supported by the ordinary error/removal API and the observed missing disposition decision. It is not an assertion of immunity to arbitrary exceptions inside vendor removal code.

## No-signal and delayed-message cases

If rollback remains pending with no completion/error/cancellation signal, keep the lease unavailable. That enforces non-reuse but may exhaust capacity or leave the caller pending. Do not call it bounded UNKNOWN or full K-POOL-01 PASS. Qualify the actual supported runtime's terminal signals and any actually configured client timeout separately; no number or timer is selected here.

If the application has already terminated as UNKNOWN, a later idle message or completed socket close must not resume the callback or start final. If an error precedes a delayed ReadyForQuery, the clean-release decision must not race that message. Unsafe eviction avoids requiring recovery of that protocol stream for reuse.

## Normal behavior and error precedence

Successful replay/final results, receipt keys/hashes, callback order, transaction isolation, and fresh suffix remain unchanged. A clean planned rollback still permits the single separately started final transaction. Ordinary business errors with proven rollback retain their original value/mapping and may clean-release; errors that prevent proven termination are terminal, not the private planned abort.

A known commit followed by release trouble must not cause automatic replay/fresh execution. Preserve knowledge of the commit separately from the disposition failure; do not misreport rollback or erase outcome evidence. Existing outward error envelopes need an explicit future preservation check, not an invented UNKNOWN wire response in this phase.

## Later proof obligations — not execution authorization

Qualification would need the same actual five callbacks, independent next-borrower/backend observations, every K-POOL state A–I, pool total/idle/waiting accounting, and PI-01–PI-10 after the blocking gate permits continuation. Include genuine ACK, rollback rejection/E, missing/delayed ACK, fatal loss, supported timeout, failed BEGIN, release failure before/after relevant disposition points, ambiguous COMMIT and no-signal liveness limits. Verify no duplicate release, leak, queued message inherited by another borrower, or original-request restart after later cleanup.

No such case was run in this phase. No test or qualification fixture was changed.
