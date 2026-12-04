SCOPE DECISION · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Fault model adjudication

## Authority and evidence

This phase follows the complete 402-line owner brief in `attached_assets/Pasted-PHASE-4N-1-K-POOL-01-SCOPE-DECISION-AND-BOUNDARY-ADJUDI_1791367620267.txt`. It authorizes eight scope reports, not implementation, SQL, runtime qualification or changes to prior reports. Current source and installed libraries were read as text only.

**Classification: ROLLBACK_FAILURE_QUERYABLE_ABORTED_CLIENT.**

The native evidence is `Phase-4N-D1-Native-Qualification/4N-04-K-POOL-01.md:9–105`. A relay replaced exactly one outgoing Simple Query ROLLBACK frame with `SELECT 1/0`. PostgreSQL, not the fixture, produced 22012 and ReadyForQuery E. The original request returned 503 without starting final. The pool then handed the same backend, PID 5390, to a distinct borrower; its query returned 25P02. An independent observer found `idle in transaction (aborted)`. No retained receipt/owner-state rows and no observed locks did not make this transaction block reusable.

This is **native counterexample evidence under an injected transport fault**, not merely documentary evidence. It is **not** evidence of spontaneous failure of an ordinary intact PostgreSQL ROLLBACK, an observed production incident, or a measured production failure rate. A successful recording-command exit asserted the counterexample; it was not qualification PASS. The minimal gate schema and single exercised callback do not establish the full application matrix (`4N-01:70–99`, `4N-08:17–28`).

## Six adjudication questions

| Question | Determination |
|---|---|
| Is this supported and must production tolerate it safely? | Under the current K-POOL-01 contract, **yes**: unproven termination cannot yield a reusable client. “Tolerate safely” means stop/dispose, not complete the business operation or retry. No narrower contract has been approved. |
| Is this a possible transport/driver/provider failure boundary? | The relay proves a concrete transport-input model and the stack's reaction. It does not prove a named provider causes SQL substitution. Independently, error/ACK-loss/pending-message outcomes are transaction-boundary risks the application must treat conservatively. The obligation can be stated in terms of observable uncertainty, without claiming this exact SQL corruption naturally occurs. |
| Can it safely be excluded by documenting supported runtimes? | The **exact arbitrary SQL-rewriting mechanism** might be excluded from an authenticated, integrity-preserving supported path. That does not exclude every queryable rollback rejection, ACK loss or unproven termination. No existing evidence establishes a sufficiently broad exclusion to restore the three-file scope. |
| What would legitimate exclusion require? | A precise fault-class definition; all supported direct/proxy/provider topologies and versions; transport-integrity/trust assumptions; documented driver/query/cancellation and pool contracts; analysis of every path to rejection before idle acknowledgement; independently obtained evidence for remaining failure families; deployment enforcement and drift detection; explicit owner reliability acceptance. A TLS claim, successful ordinary rollback or lack of production incidents alone is insufficient. This phase collects none of that new runtime evidence. |
| Would exclusion preserve reliability? | Only if it demonstrably excludes the mechanism without allowing any supported unproven state to be released as clean. UNKNOWN must remain terminal; late cleanup is not retry permission. Excluding all inconvenient nonfatal errors would violate the existing principle. |
| Would exclusion merely avoid qualification? | On the present record, using exclusion to mark the gate PASS or waive its remaining states **would** avoid qualification. Do not do it. A later justified narrower model must retain this historical FAIL and qualify the newly scoped contract separately. |

## Contract kept intact

A client whose transaction termination is unproven MUST NOT be silently reusable by another borrower. The next borrower must inherit none of: active/aborted transaction, outstanding protocol exchange, delayed ReadyForQuery, locks or transaction-local effects. The invariant applies before returning a lease, not eventually after another borrower has used it.

An error is not a rollback acknowledgement. A queryable socket is not an idle transaction. Last-observed idle status is not evidence for a newer unfinished command. Eventual removal, cleanup or disconnect cannot authorize the original request to retry.

The production obligation is narrower than arbitrary Byzantine-stack tolerance: it relies on an explicit supported driver/pool/transport contract. It must nevertheless fail closed on detectable error or uncertainty rather than assuming rollback succeeded.

## Disposition of alternatives

Keep the fault in the current support obligation. Contract clarification alone cannot undo the observed unsafe handoff. A policy exclusion has not been justified; broader vendor changes have not been proven necessary. A specific lease-owning transaction boundary can use existing native APIs to prevent the demonstrated reuse; reports 02–05 specify its scope and proof obligations.

No fault is reclassified as natural incidence. No gate is upgraded. K-POOL-01 = FAIL; PI-01–PI-10 = BLOCKED; D1 qualification = INCOMPLETE.
