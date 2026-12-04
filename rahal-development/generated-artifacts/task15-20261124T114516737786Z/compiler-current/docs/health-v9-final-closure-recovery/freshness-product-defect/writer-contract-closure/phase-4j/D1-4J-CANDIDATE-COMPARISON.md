READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Candidates and proof limits

| Candidate | Replay/fresh authority | Verdict |
|---|---|---|
| A ordinary committed read→final BEGIN/O/I/domain | Early SELECT for replay; final unique I arbitrates mutation and commit publishes it | Fails exact old claim/read behavior during pending deletion; absence misses pending INSERT. Not accepted A1 exception |
| B old probe→confirmed full rollback on new I→final BEGIN/O/I/domain | Old hit path retained; final I alone authorizes fresh mutation | Strongest bounded candidate, but relinquishes reservation and changes late-result/error precedence; owner-visible delta unresolved |
| C savepoint probe→ROLLBACK TO on new I→O/I in outer transaction | Old hit point; final I governs mutation | Same release interval as B. Requires defined isolation, no relevant locks before savepoint, distinguished expected rollback versus failure |
| D transfer-style ordinary read→O→reread/claim | Existing source ownership.ts:415–464 is route-specific | Current credential/epoch checks not interchangeable with raw historical replay. No superior source-derived general protocol established |

## Savepoint proof obligations

Assuming PostgreSQL ordinary transactional locks: rollback to savepoint releases locks acquired after it and undoes its inserted row/unique reservation/FK row-lock effects; pre-savepoint locks remain. RELEASE SAVEPOINT retains locks to outer transaction end. Waiting already experienced cannot be undone. An exception rolled back to savepoint can restore the surrounding transaction's usable state, but connection loss/failed rollback cannot.

At READ COMMITTED later statements take new snapshots; ROLLBACK TO does not rewind world visibility or erase responses already read into application memory. At transaction-snapshot isolation, the older snapshot can survive savepoint rollback; no equivalent current-read proof is supplied. Current callbacks do not configure isolation, and no deployed isolation was queried.

A newly claimed probe must raise/handle a distinguished **planned rollback outcome**, never catch arbitrary database failures as permission to continue. Installed nested wrapper normal return RELEASEs instead of rolling back; its catch rethrows. C therefore requires explicit choreography not present today, and offers no removal of B's T2–T7 interval.

## Adversarial cross-candidate matrix

| Case | A | B | C | D |
|---|---|---|---|---|
| Identical fresh requests | Final I needed; one effect while receipt retained | Probe has no effect; final I same guarantee | Same if savepoint release correct | Reread alone insufficient |
| Different bodies/same key | Immediate or late mismatch, after O on miss | Original hit mismatch; new claimant may win after rollback | Same release delta | Transfer-specific hash gates |
| Pending I | Ordinary miss cannot tell pending from absent | Old arbitration waits/resolves before branch | Same, no snapshot rewind | Ordinary miss problem |
| Committed replay | New plain observation point | Original checks/read retained on hit | Same if exact probe | Earlier transfer discovery differs |
| Late claimant | Wins before final I | Wins after released probe | Same | Reread cannot reserve |
| O unavailable | Can preempt late replay/mismatch | Newly possible after release | Same | No generic compatibility |
| Delete/clean recreation | No auto-bootstrap; old receipt may disappear | Deleted receipt/lifetime is not restored by final claim | Same; old outer snapshot additional concern | No lifecycle fix |
| Redaction | Early old image can be returned where old arbitration differs | Old hit timing preserved; released branch later observation can differ | Same | No delivery revocation |
| A→B and A→B→A | Historical replay distinct from fresh authority | Original ownership/epoch gates for actual domain still required | Same | Transfer gates cannot be imported |
| Lost ACK/connection | UNKNOWN, no continuation | Probe UNKNOWN cannot reach final transaction; final UNKNOWN cannot retry | Rollback-to UNKNOWN cannot continue | Same |
| Raw/prefixed collision | Final uniqueness shares actual owner/op namespace | Same; hash mismatch after wait does not cut cycle | Same | Separate prefixes not isolation |
| Mixed deployment | Old I→O vs new O→I cycle | Same | Same | No fix |

Duplicate **delivery** is permitted replay, not duplicate mutation. No permanent exactly-once guarantee spans receipt deletion/account recreation; legacy no-op-ID branches rely on existing domain dedup, not I. A final transaction commits effects and response together or rolls them back; a failed domain command may later be independently submitted, but the server adds no retry.
