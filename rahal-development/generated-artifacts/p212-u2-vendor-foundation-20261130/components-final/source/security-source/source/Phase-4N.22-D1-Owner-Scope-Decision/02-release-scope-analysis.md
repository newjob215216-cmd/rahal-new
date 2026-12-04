# RELEASE owner-scope analysis

IC-09 says mandatory accounting must be established and DISPOSITION_UNCONFIRMED must not be labeled acceptable qualification. IC-04/05 prohibit second release, cleanup inference and resumed work.

Required fact: the original client/lease is authoritatively in clean reusable ownership or positively established non-reuse/disposition, with native transaction/backend and pool accounting reconciled. Which valid disposition applies depends on terminal proof; destruction is not universally required for an already clean transaction.

R1 establishes rollback, one release-subscriber throw, pool total1/idle0/waiting0, original PID 7630 alive and idle, no removal, no replacement and DISPOSITION_UNCONFIRMED. It does not establish safe handoff or completed disposal.

The pool emits release before removal/idle enqueue. The listener throws; execution never reaches that branch. The executor's release-attempt latch prevents another call. A later shutdown is not original-request cleanup.

| Candidate | Classification | New fact exposed / limit | Must not change; semantic impact |
|---|---|---|---|
| Reconcile existing capture/source | FEASIBLE WITHOUT SCOPE CHANGE | Exact current UNKNOWN and interrupted ownership | Read-only; no execution or status upgrade |
| Additional independent passive pool/backend capture | FIXTURE-ONLY | More exact identity/event correlation if separately authorized | No pool mutation or transaction interference; cannot prove a transition that did not occur |
| Add production records at release entry, return and catch | OBSERVABILITY-ONLY PRODUCTION SCOPE CHANGE | Distinguish attempted call, successful return versus catch and recorded disposition | Candidate only: no extra release, catches, listener transfer, blocking or result changes; not sufficient for positive handoff |
| More logging inside the skipped pool handoff branch | NOT SUFFICIENT | No branch-entry record when the branch never runs | Cannot make absence become proof of safe disposal; vendor scope also unauthorized |
| Move the throw after return/removal | NOT SUFFICIENT | A different fault boundary, not R1 | Changes the case and cannot satisfy missing historical handoff |
| Suppress subscriber exception, change release callback semantics or continue pool finalization | PRODUCTION SEMANTIC CHANGE | Could change whether handoff/removal occurs | Alters fault propagation/ownership; not admissible as an observability-only option, not recommended or authorized |
| Compensating release, reset, close or recovery | PRODUCTION SEMANTIC CHANGE | Manufactures a later cleanup transition | Violates retained no-retry/no-recovery boundary; rejected, not a recommended candidate |
| Broader disposition-boundary design review | OWNER DECISION REQUIRED | Could determine whether a contract-preserving new scope exists | Must preserve old result and mandatory accounting; no particular repair presumed feasible |

No qualification-only observer can prove the missing positive fact without a genuinely different execution. Existing observability is sufficient to establish the current limit.

There is no demonstrated observability-only route through IC-09. An owner could request bounded design analysis of a wider boundary, but this would not authorize code or establish product correctness. Keeping the exact fault and unchanged implementation leaves closure unresolved.
