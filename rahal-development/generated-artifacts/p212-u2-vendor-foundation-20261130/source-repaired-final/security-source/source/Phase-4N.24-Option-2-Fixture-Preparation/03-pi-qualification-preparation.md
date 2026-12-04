# PI preparation

Authority: K1-03 PI-01–10, cross-claim obligations and native/actual-route distinction. No PI execution occurred.

Every prepared specification records:

* Named actors and explicit actual-route/native-primitive kind.
* Exact owner/motorcycle/operation/receipt/hash inputs, without rewriting keys.
* Probe/final stage, equal/different/mixed hashes, compatibility branch and reachability statement.
* Effective unique/FK/isolation prerequisites and native holder/waiter PID/epoch/lock evidence.
* Route-specific callback oracle, transaction/result/domain accounting and old-client/backend disposition.
* No retries/recovery and stop on missing correlation, unsafe ownership or unexpected outcomes.

| PI | Prepared actors/property |
|---|---|
| 01 | Matching holder commits; waiter has no insertion evidence and reads authoritative matching response |
| 02 | Matching holder rolls back; waiter's own INSERT/R determines NEW or winning-peer result |
| 03 | Different-hash holder commits; original mismatch, no fresh suffix |
| 04 | Different-hash holder rolls back; aborted hash is not mismatch authority |
| 05 | Actual probe waiting; no O/domain/response before resolution; full rollback only for confirmed NEW |
| 06 | Actual final after granted O; independent final INSERT/R, no cached probe priority |
| 07 | Multiple equal/different-h waiters; every outcome independently recorded, no fairness |
| 08 | Legitimate final/native-primitive waiter commits; survivors use retained response, never committed probe placeholder |
| 09 | Waiter rollback; sequential new claims independently evidenced, at most one retained fresh commit |
| 10 | Explicit loss actor during pending INSERT; affected terminal uncertainty and every survivor accounted |

`prepareCase` rejects unknown cases, duplicate actor labels, incompatible stage/hash variants, insufficient multiwaiters and unspecified loss actor. It validates preparation metadata, not native truth.

Future identities must come from the actual production hash helper/request bytes. Pure self-check synthetic inputs are not valid native qualification evidence.

The native-primitive holder is explicitly separate from production reachability. Same-owner finals serialize on O. Source-proven reachable actual-route schedules and appropriately authorized primitive evidence must be combined, never substituted.

PI stage coverage can share a real outcome trace only when all relevant properties are actually recorded. No database-per-PI rule is invented. Unknown transactions/ownership prevent environment reuse; no cleanup is called success.

Public wait snapshots are deferred, not timer/poll-driven. A future authorized controller must establish native blockers/locks before resolving a holder. No schedule is run or claimed.
