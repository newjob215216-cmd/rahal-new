READ-ONLY AUTHORIZATION REVIEW · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Qualification and activation preconditions

## Permission ledger at this review

| Gate | Current status | Required separate next evidence/action |
|---|---|---|
| G0 owner semantics | APPROVED — fixed | No reapproval of A1/B1/C2/C3/released-probe decision |
| G1 written contract | ISSUED WITH OPERATIVE 4K.1 ADDENDA | Read original and corrections together |
| G2 production implementation permission | CLOSED — NOT AUTHORIZED | Owner may separately authorize exactly three files/five callbacks based on this recommendation |
| G3 actual source conformance | NOT IMPLEMENTED / NOT QUALIFIED | Later actual source reviewed against independent insertion, private full abort, final O→I, request freeze and compatibility |
| G4 tests/native/runtime permission | CLOSED — NOT AUTHORIZED | Separate explicit environment/fixture/harness/native/functional scope |
| G5 qualification result | NOT RUN; K-POOL-01 UNPROVEN; PI-01–PI-10 NOT RUN | Successful actual runner completion and full required evidence |
| G6 EX10 activation predicate | UNPROVEN — CLOSED | Exact admission fence/request/backend drain/no-re-entry proof |
| G7 production activation permission | CLOSED — NOT AUTHORIZED | Separate approval after all required conformance/qualification/drain evidence |

The base gate expressly separates permission to write code from permission/results to test it. Outcome A here does not certify source conformance or require already-implemented-code results before an implementation recommendation. It also does not relax any later gate.

## Mandatory future qualification coverage — no execution now

| Area | Required later evidence |
|---|---|
| Actual environment | Supported driver/pool/transport identity, effective unique owner/op constraint, U FK and isolation/statement behavior; no assumption from local schema |
| Planned new probe | Actual awaited insertion; no O/P/S/domain/Y/response-success; deliberate private throw; full clean rollback with lock/FK release before final |
| Existing probe hit | All five original matching replays terminal; original replay-specific checks; no post-hit O/current-state gate; earlier legacy preflight preserved |
| Four outcomes | NEW/MATCH/MISMATCH/UNKNOWN independent of payload; JSON null/empty/malformed/missing-field traps; original conflict-row-disappearance behavior |
| K-POOL-01 | All nine states A–I, separately recording caller result and next-borrower clean reuse/proven non-reuse; failed-BEGIN checkout accounting; delayed protocol/error and release disposition |
| Pending INSERT | PI-01–PI-10 below for both stages, each actual raw/ORM claim and both sync operation_hash compatibility branches |
| Keys/competition | Same/different h and raw/prefixed aliases, peer wins after released probe, actual O/parent contention and route-specific late precedence |
| Final atomicity/loss | O held before I through domain/response/Y completion; independent final NEW; COMMIT/ACK loss and errors terminal, no retries or duplicate effects |
| Mutate/clear | Middleware/authority/immutable/evidence denial precedence; clearEpoch live equality only where original; clear SQL NULL/subscription filters; one clear increment, replay zero |
| Raw state | Once-only recordedAt/window/default; fresh now, P-before-existing-S and all command branches; state/trash/restore/save/mileage/annotations/errors |
| Motorcycle create | Optional opId/no-I/supplied ID; capacity/catalog/configuration/permanent identity; created-only initial mileage/profile/service/Y; 200/201 and original errors |
| Actual legacy callback | Once-only preflight/generated ID/prepared dates; pause after preflight; final live access/tombstone; createRideOnce/clientRequestId hash/insertion-only mileage; markers/status/no-I |
| Lifecycle/authority | Eligible deletion vs retained-ownership denial, deletion rollback, actual clean new-U recreation, equal numeric epoch, A→B→A, no old state/authority restoration |
| Receipt privacy | Peer commit then redaction before final R, rolled-back redaction, redaction after R; actual statement-time image, no cached fallback/latest-at-delivery guarantee |
| Compatibility | Exact error/status/message/wrapper and six approved prospective outcome substitutions per callback; no homogenized contention/UNKNOWN API |
| Isolation | No Health/D4/H5/shared-module/vendor/global/schema/key/generation/retry/scope expansion |
| EX10 | Old/new cycle counterexamples excluded; all five callbacks, raw/prefixed aliases, delayed legacy contexts, lost/UNKNOWN backends, interrupted drain and reversal/re-entry |

Original broader qualifications in the unchanged base gate §5 and operative 4K.1 gate §§3–7 remain mandatory; this table does not replace them.

## PI-01–PI-10 exact obligation register

| Case | Requirement in each applicable stage |
|---|---|
| PI-01 | A pending same-key/same-h holder commits; B must not become NEW from conflict; matching retained R is MATCH |
| PI-02 | Holder rolls back; B may become NEW only from B's own actual returned insertion row, not rollback itself |
| PI-03 | Pending same-key/different-h holder commits; retained authoritative row produces original mismatch, not NEW |
| PI-04 | Different-h holder rolls back; B may legitimately insert; aborted h′ is not permanent mismatch authority |
| PI-05 | Probe-stage pending INSERT; no pre-resolution newness/O/suffix; only confirmed NEW and qualified clean private rollback permits final |
| PI-06 | Final-stage pending INSERT after O; final evidence independent of discarded probe |
| PI-07 | Multiple waiters; each actual outcome separately, no assumed fairness; sequential NEW probes roll back, not multiple retained winners |
| PI-08 | One legitimate committing actor while another waits; later retained conflict MATCH/MISMATCH, not NEW |
| PI-09 | One inserter rolls back while multiple waiters remain; actual later insertion/arbitration decides each |
| PI-10 | Holder/waiter connection loss/ambiguous outcome; affected request UNKNOWN where unestablished, no continuation/retry; other borrowers still require K-POOL-01 |

Use the full normative schedule matrix in `../Phase-4K.1-D1-Contract-Correction/4K1-03-PENDING-INSERT-ARBITRATION.md`. Same-owner finals serialize at O. A final can wait on an O-free new probe that must roll back, not commit. Holder-commit primitive fixtures, if necessary and separately authorized, must be distinguished from reachable production routes. Never commit NEW probe placeholders or waive old/new drain to manufacture PI evidence.

## Exact EX10 activation boundary

Before any new ordering becomes authoritative:

1. Admission to **every old implementation** of all five callbacks is disabled across every serving instance/entry path.
2. All already-admitted old contexts have definitively ended or are incapable of new/resumed DB entry, including those between legacy preflight and actual receipt callback.
3. Every affected old DB transaction is authoritatively COMMITted/ROLLBACKed/terminated and its locks released.
4. No old in-flight, pending, queued, UNKNOWN or re-entering context remains.
5. All five new callbacks conform together, including raw/prefixed key collisions and the actual legacy callback.
6. No old version re-entry while new ordering is authoritative; reversal needs equivalent fencing/draining of conflicting new work.

Stopped processes, disconnected HTTP, latest build, empty receipts or prior preflight commit do not prove this predicate. No drain/controller/deployment/SQL-observer machinery is built or authorized now.

## Non-waivable stops

Stop implementation if its actual source cannot retain independent evidence/private-abort/full rollback/final ordering or compatibility within three files. Stop immediately if supported-runtime evidence shows necessary wrapper/pool/driver/fourth-file/global/schema/retry/recovery expansion. Do not work around the blocker.

Qualification stays closed without clean-disposition/accounting evidence, even if caller stop is correct. Activation stays closed without full qualification and EX10. No future test result is inferred from this read-only review or from isolated test bodies without successful runner completion.
