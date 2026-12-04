PLAN / SCOPE FREEZE · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Implementation contract for a later authorized engineer

This is a normative design contract, not executable code or implementation authorization.

## Deliverable envelope

Implement only the five production files in report 04 after explicit permission. Export `runD1Transaction`; keep global `db`, pool construction/options and existing idle-error diagnostics untouched. No vendor/package changes. Any required sixth production file is a stop-and-review event.

### IC-01 — construction and acquisition

The new module imports schema/types without importing the shared index. Its factory receives the existing pool/schema. No global mutable lease registry, retries or second pool. Protect immediately after `connect()` succeeds, including adapter/type-capability failures. Before success there is no lease to release.

### IC-02 — trusted callback surface

Build Drizzle on the actual leased PoolClient with the existing schema. Provide only the five bound methods in report 04, preserving overloads/results. Do not return the underlying DB or `$client`. No nesting of Pool-backed transaction wrappers, savepoint substitute, escaped asynchronous query or new domain validation.

### IC-03 — terminal proof

Execute exactly one BEGIN before the callback. Require expected BEGIN/T before invocation. Successful callback executes exactly one COMMIT; rejected callback executes at most one full ROLLBACK unless an already-terminal transport signal forbids further commands. Expected command tag plus awaited native completion plus public status and absence of a fatal latch determine proof; not message strings, status sampled before completion or private flags.

A rejected/ambiguous COMMIT is terminal; do not implement a second rollback as generic recovery. This differs from the old wrapper's commit-error catch only at an unproven infrastructure boundary, not in successful D1 semantics. Do not infer non-commit from the error.

### IC-04 — disposition

Once clean proof exists, release with no argument exactly once. Without it, use `release(true)` exactly once. Set a local release-attempted latch **before** invoking the method. No catch/finally may invoke a second release. Do not put unconditional plain release in a generic finally.

Return callback value or rethrow its exact error only after clean release returns and no terminal failure was observed. Any release exception is terminal infrastructure failure. The API returns void: successful call completion proves the installed removal branch ran, not independently observed backend shutdown.

### IC-05 — ambiguity

Represent execution phase, known outcome, and disposition independently. Minimum internal outcomes: callback value/error; commit confirmed; commit unknown; rollback confirmed; termination unproven; clean released; removal requested; disposition unconfirmed.

Do not export a “cleaned up” result for the last two states. No callback replay, final transaction, reset SQL, release retry, pool shutdown, private-array mutation or silent fallback is allowed. Error messages should be fixed and non-sensitive; retain structured phase/outcome internally without serializing credentials/SQL/receipt content.

### IC-06 — events and pending operations

The executor installs an active-lease error handler before transaction work, handles fatal events as terminal signals, and observes completion/rejection of any in-flight operation. Transfer observation responsibly to existing pool listeners at disposition; do not remove listeners owned by the pool. No handler throws to the process or launches recovery SQL.

A pending command without a terminal signal retains the lease. No timeout is introduced. Existing supported timeout/error signals invalidate clean proof. The implementation must not claim finite completion for a silent indefinitely open connection.

### IC-07 — route bindings

Replace only `t.db.transaction` with `t.runD1Transaction` at the five named D1 closures. Keep callback bodies, isProbe closures, private Symbols, awaited outer calls, catches and final invocation unchanged. Do not replace every occurrence of `db.transaction` in a file.

### IC-08 — API/version contract

Support the reviewed PostgreSQL/pg/pg-pool/Drizzle behavior, not an undocumented platform quirk. Installed versions are PostgreSQL 16.10 in retained native evidence, pg 8.22.0, pg-pool 3.14.0, Drizzle 0.45.2. Runtime public-method refinement addresses older type declarations locally; missing capability fails closed. No `_queryable`, `_txStatus`, `_idle`, `_clients`, protocol listener patch or private pool surgery.

### IC-09 — scope violation and fail-closed stop

If supported native finalization can return an unsafe client despite the destructive branch, or mandatory accounting cannot be established, stop. Preserve the counterexample and request exact lower-layer scope. Do not weaken the fault model, retry until green, hide leaks, or label DISPOSITION_UNCONFIRMED as acceptable qualification.

This stop condition does not leave an engineering choice to improvise recovery: the prescribed implementation action is terminal failure with no continuation. Gate closure remains withheld.

## Required later acceptance evidence — not authorized now

| Case family | Required evidence |
|---|---|
| Ordinary commit and replay | Expected terminal command/I; exact original result; no extra owner gate; clean next borrower |
| Planned full probe rollback | Exact Symbol only after rollback/I and completed disposition; no placeholder commit; final independently inserts after O |
| Queryable aborted rollback failure | Native rejection, terminal original request, destructive branch, no unsafe same-client borrower, accounting/observer evidence |
| Delayed/lost ACK and late cleanup | No early clean release; no final on uncertainty; late completion cannot restart |
| Failed BEGIN/setup/capability | Callback absent; lease accounted for or explicit blocking counterexample |
| Fatal connection loss and supported timeouts | Active error owner; no detached rejection; no reset/retry; non-reuse/accounting |
| Commit ambiguity / COMMIT with ROLLBACK tag | No success misclassification or duplicate domain attempt |
| Release exceptions before/after disposition | No double release or damage to another borrower's client; explicit accounting state; unresolved case blocks gate |
| Five callbacks / lifecycle / PI | Frozen A1/C2/C3/D1 semantics, exact drain requirements and complete PI matrix only after K-POOL permits continuation |

No tests, native runner, SQL, build or migration are executed by this contract document.
