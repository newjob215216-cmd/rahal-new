READ-ONLY DOCUMENTATION CORRECTION · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Corrected D1 qualification-gate addendum

## 1. Operative integration

This supplements the unchanged `d1-approved-contract/D1-IMPLEMENTATION-GATE.md` under `docs/health-v9-final-closure-recovery/freshness-product-defect/writer-contract-closure/`.

Add the K-POOL-01 prerequisite, disposition matrix and PI-01–PI-10 to original gate §5. Add their failure/scope stop conditions to §6. Preserve all original route, lifecycle, privacy, constraint, wrapper and activation rows; this addendum does not replace them with a narrower pool-only test.

Report 01 is the operative contract correction; reports 02–04 give normative acceptance cases. No previous file is rewritten. This addendum fixes the Phase 4K written-gate gap but does **not** claim qualification is complete.

## 2. Current ledger — permissions remain separate

| Gate | Corrected current status | Required later evidence/action |
|---|---|---|
| G0 semantic exception | APPROVED — unchanged | Fixed owner decisions; no reapproval requested |
| G1 written implementation contract | ISSUED WITH THIS TARGETED CORRECTION | Read original plus operative addenda; no source implementation implied |
| G2 permission to modify production source | CLOSED — NOT AUTHORIZED | Separate owner implementation-authorization review for exactly three files/five callbacks |
| G3 source conformance | NOT IMPLEMENTED / NOT REVIEWED | Later actual source must satisfy corrected insertion/rollback/final rules, not just written clauses |
| G4 permission for tests/native/runtime qualification | CLOSED — NOT AUTHORIZED | Separately authorized exact test/native/functional target scope; no instrumentation selected now |
| G5 qualification result | NOT RUN; K-POOL-01 UNPROVEN; PI cases NOT RUN | Completed actual scope/runner evidence; both caller stop and next-borrower safety |
| G6 activation predicate | UNPROVEN — CLOSED | Original exact fence/request/backend drain and no old re-entry, all five callbacks/aliases |
| G7 production activation | CLOSED — NOT AUTHORIZED | Separate approval after source, native/functional and drain evidence |

The next step may be **owner review of implementation authorization**, not automatic implementation. This correction does not require already-implemented-code test results before that review; it makes later prerequisites explicit. Failure of qualification or demonstrated boundary expansion stops further implementation and activation.

## 3. Mandatory K-POOL-01 evidence packet

For every applicable report-02 state A–I, record:

* actual supported runtime/driver/pool/transport identity and effective fault applicability, without secret values;
* checkout/client and server transaction correlation sufficient to distinguish original caller from later borrower;
* original INSERT and transaction state/outcome, ACK/ReadyForQuery/error/release ordering, lock/FK release or outstanding ambiguity;
* caller's continuation/no-continuation and original HTTP wrapper/error mapping;
* disposition/accounting: clean reusable client, or positively proved non-reuse/removal; failed-BEGIN checkout must be accounted for;
* whether a later borrower could inherit an unproven transaction or delayed operation;
* supported native mechanism actually evidenced, not an invented reset/retry;
* any required outside-boundary production change, which triggers stop and new scope.

Observe acknowledged rollback separately from queryable rollback failure, lost rollback ACK, delayed messages, fatal loss, actually-present supported client timeout, BEGIN-after-checkout failure, release/finalization failure and general unproven termination.

If timeout is absent/unsupported, retain a documented applicability basis; do not silently drop its row or add timeout configuration. Source flags/HTTP error alone cannot establish native safety. Missing correlation or inability to demonstrate safe next-borrower disposition keeps G5 closed.

No specific recovery/observer/qualification implementation is authorized. Existing capabilities may be evaluated only under later G4 scope. A need for new production instrumentation is itself a boundary question, not implied permission.

## 4. Mandatory pending-INSERT evidence packet

Every PI-01–PI-10 in report 03 is required, including equal/different h, holder commit/rollback, probe/final, multiwaiters and ambiguous loss.

| Dimension | Required later scope |
|---|---|
| Five claim implementations | Mutate, clear, raw state, opId motorcycle create, opId actual legacy create; actual raw/mapped return rows |
| Both stages | Probe independent outcome/clean deliberate rollback; final O held before actual I, fresh suffix only on independent final NEW |
| Arbitration | Await pending resolution; distinguish NEW/MATCH/MISMATCH/UNKNOWN for each waiter |
| Real order versus primitive fixtures | Same-owner finals serialize on O; report reachable route schedules separately from labeled native primitive evidence. Never permit probe placeholder commit or old/new overlap to manufacture a case |
| Key/hash representation | Original raw keys and existing contextual prefixes/hashes; raw/prefixed aliases; sync operation_hash schema compatibility |
| Payload traps | Matching JSON null/empty/malformed/missing expected response field never NEW; conflict row disappearance retains source-specific known failure |
| Domain atomicity | Response/domain/Y commit together; no duplicate mileage, initial service or legacy ride effect |
| Presentation | Original 200/201 replay/create distinctions, odometer/configuration/evidence wrappers, markers removed, route-specific errors |
| Completion | Exact native/functional scope, successful runner completion, applicable cases and exclusions explained; no inferred combined pass |

Record primitive PostgreSQL evidence and source/functional conformance separately. Tests that exercise synthetic fixture arbitration cannot alone prove the five production handlers obey the contract.

## 5. Original broader qualifications remain mandatory

Retain actual uniqueness/FK/isolation verification; lock release; planned abort; connection/COMMIT-ACK loss; same/different-body same-key; raw/prefixed aliases; O/parent contention; epoch/clear; raw state/mileage/time windows; motorcycle capacity/catalog/identity/service/no-I; legacy preflight/generated-ID/createRideOnce/no-I; eligible deletion and deletion rollback; clean actual-new-U recreation; A→B→A; redaction timing; exact wrappers/errors; old/new activation overlap and reversal/re-entry; Health/D4/scope isolation.

No qualification result is inferred from source feasibility or the owner's accepted semantic timing.

## 6. Corrected non-waivable stops

In addition to all original stops:

1. Unproven/failed rollback or BEGIN, ordinary error, connection ambiguity or failed wrapper finalization must not authorize final.
2. Any unproven client handed silently to a next borrower fails K-POOL-01, even if original caller stopped.
3. Failed-BEGIN checkout accounting/disposition cannot be assumed from finally; lack of proof keeps gate closed.
4. No pending waiter becomes NEW from payload, peer rollback alone, HTTP silence or generic error; require its returned insertion evidence.
5. A probe NEW must never commit a placeholder to satisfy PI cases.
6. Any demonstrated need for wrapper/pool/driver/fourth-file/global/schema/retry changes stops implementation and returns for a new scope decision.
7. No retry, cleanup reset, timeout addition, private-driver production guard or new shared manager is approved by this gate.

## 7. Activation remains exact and unwaived

Original §4 predicate still covers every old callback/entry path/serving instance; delayed admitted contexts, including after legacy preflight; old I→O and raw I→P; raw/prefixed aliases; lost/UNKNOWN backends; no old version re-entry. Every affected old transaction must authoritatively terminate and release locks before new order is authoritative.

K-POOL-01 adds next-borrower safety; it is **not** an alternative to EX10 drain. Generic HTTP failure, stopped process, newest build or invisible receipt does not prove either gate.

**No qualification, activation or infrastructure is implemented or executed in this phase.**
