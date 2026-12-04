READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Activation implementability and qualification gaps

## Exact activation predicate remains fixed

The issued gate requires all five old callback implementations/entry paths to be admission-disabled, already-admitted contexts ended or unable to enter/resume DB work, and every affected old transaction authoritatively terminated with locks released. None may remain pending, queued for later start, UNKNOWN or capable of old re-entry while the new ordering is authoritative. All five new orders must be reviewed together, including raw/prefixed collisions and the actual legacy callback.

EX10 is not waived. This review does not build an admission controller, drain counter, version router, DB observer or deployment mechanism. It does not claim activation readiness.

## Predicate coverage and evidence classes

| Required coverage | SOURCE-PROVABLE | OPERATIONAL-EVIDENCE-REQUIRED | NOT CURRENTLY PROVABLE |
|---|---|---|---|
| All five entry paths | Registered handlers and current lock orders in sync/ride/garage | Inventory effective routes/alternate invocation paths in actual serving system; every path fenced | Effective live fence has not been evidenced here |
| Every serving instance | Source has no fleet enumeration proof | Full serving-version/instance inventory and admission status | No deployed-fleet assertion possible from local files |
| Delayed requests | Async work can occur before actual callback/tx | Old admitted contexts cannot later open/resume DB work | Request-context drain mechanism/evidence absent from current review |
| Legacy after preflight/before actual tx | `garage.ts:860–874` earlier committed access, then validation and actual BEGIN | All those admitted contexts ended or barred from DB entry | Earlier preflight commit alone cannot prove drain |
| Old I→O transaction | `sync.ts:181–194,541–545`; `garage.ts:300–313,875–888` | Backend transaction termination and released locks | Current source cannot certify live backend completion |
| Old raw I→P | `ride.ts:142–164` | No old raw backend remains/waits in target graph | A traffic version switch is insufficient |
| Raw/prefixed collision | Shared owner/op unique index; actual raw and maintenance/create/legacy key texts | Include these aliases in qualification and admission scope | Route-prefix-only fencing is not safe isolation |
| Connection-lost/UNKNOWN contexts | HTTP/source error is not authoritative backend status; wrapper has failure caveats | Definitive termination/disposition, including unseen server work and pool borrowers | Generic 400/503 or disconnected process does not prove it |
| Old version re-entry | Old code retains the conflicting order if readmitted | Persistent fence; no live rolling reversion while new work exists | No source-enforced version/re-entry gate established |

These are mixed classifications: resource edges can be proved from source; actual deployment facts require later operational evidence. “NOT CURRENTLY PROVABLE” here means **not established in this read-only review**, not inherently impossible and not missing source that warrants Outcome D.

Maintenance takes O/P before prefixed I (`routes/maintenance.ts:349–388`); old raw can form P↔I. Transfer confirmation locks sorted owners/target before claim (`routes/ownership.ts:34–37,428–464`) and connects cohort owner sets. The fleet-wide affected-path fence/drain requires no maintenance/transfer code redesign; narrower cohorts remain unproved. No Health U/I coordination or global lock may substitute for proof.

## Existing qualification plan coverage

The issued `D1-IMPLEMENTATION-GATE.md` §5 is a **proposed matrix**, not executed tests. The following traces cover every required brief scenario.

| Required item | Existing plan coverage | Review |
|---|---|---|
| Actual PostgreSQL uniqueness | Actual DB/driver prerequisites; same/different-body | Covered as native gate, not source pass |
| FK behavior | Actual DB/driver prerequisites; probe release; parent loss | Covered; verify actual FK effects/termination |
| Isolation | Actual DB/driver prerequisites and snapshots | Covered; no deployed READ COMMITTED assertion |
| Lock release after rollback | Probe new path, deliberate rollback/lock/FK release | Covered successful path; abnormal reuse gap below |
| Planned abort | Known failures/probe new path; identity-bound proof | Covered logical continuation, not complete pool borrower protection |
| Connection loss | Probe connection loss; final connection/commit loss | Covered logical UNKNOWN stop; needs explicit pool-disposition extension |
| Commit ACK loss | Final connection/commit loss | Covered, no automatic retry |
| Same-key same-body | Same-body same-key across all five | Covered |
| Same-key different-body | Different-body same-key | Covered |
| Pending INSERT | Implicit concurrent claims in same/different-body and probe cases | **Needs explicit waiter cases**: peer COMMIT and ROLLBACK, in probe and final, plus loss/cancellation while waiting |
| Deletion | Deletion including denial and rollback | Covered conditional eligibility |
| Redaction | Before late R, rollback, after R | Covered; no invalid matching-hit reread |
| Account recreation | Clean recreation actual insert/commit | Covered as approved fresh decision, no generation |
| A→B→A | Transfer scope | Covered |
| Raw/prefixed collisions | Raw/prefixed aliases | Covered all scope aliases |
| All five callbacks | Route-specific rows plus same-key scopes | Covered; qualification must actually execute every route, not sum unrelated results |
| Old/new overlap | Mixed activation; reversal/re-entry | Covered; no live safe-coexistence claim |
| Duplicate mileage | Ride state/domain; legacy insertion-only | Covered; additionally assert create's initial mileage event at `garage.ts:380–389` stays exactly once |
| Duplicate initial service | Motorcycle create scope | Covered final created-only service |
| createRideOnce | Legacy scope and insertion control | Covered |
| Exact response wrappers | Source mappings and route rows | Covered; JSON null/malformed path must stay non-fresh even on wrapper failure |
| Exact error mappings | Source mappings/all six prospective transitions | Covered; no blanket normalization |

## Blocking targeted gap: K-POOL-01

The matrix must explicitly distinguish **original request stops on failure** from **another borrower cannot reuse a client with unproven transaction termination**.

Report 03's installed sources show:

* successful awaited rollback precedes release and supports the private-abort continuation;
* rollback failure still reaches finally→release without an error argument;
* pool release does not inspect tracked transaction status;
* BEGIN failure occurs outside wrapper try/finally.

Generic “wrapper release/transport ambiguity” with expected “UNKNOWN stops” does not assert or test the second borrower's cleanup boundary or failed-BEGIN checkout accounting. Add the exact corrected prerequisite from report 03 and failure-disposition cases. If it fails in the actual supported driver/transport configuration, the current three-file/no-wrapper-change approach must stop; no vendor/pool redesign is authorized.

This is a **critical qualification-gate gap and targeted contract correction**, not runtime evidence of failure, a demand to change the wrapper now, or a semantic reapproval.

## Additive qualification detail, not implementation

Also make pending arbitration explicit:

1. Probe waiter on uncommitted peer k, peer commits h / h′.
2. Probe waiter on peer k, peer rolls back; NEW only from returned insertion row.
3. Final waiter on a remaining peer probe/claim, both peer termination classes.
4. Conflict followed by disappearance before R, original route mappings.
5. Waiting/lost connection never inferred as NEW or used for automatic retry.

These clarify required coverage already intended by source arbitration. Record successful runner completion and exact scope later; no runtime harness/test/SQL is created now.

## Review conclusion

Activation predicate covers every required old context and collision, but **operational proof is outstanding** and not claimed as a current feature. Qualification plan largely covers the protocol; it needs the narrow abnormal-pool disposition gate plus explicit pending arbitration coverage before claiming readiness for implementation authorization. No deployment infrastructure or D4 work is proposed.
