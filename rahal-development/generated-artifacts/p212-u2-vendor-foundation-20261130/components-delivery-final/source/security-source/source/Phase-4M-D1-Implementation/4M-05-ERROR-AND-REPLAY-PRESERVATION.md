IMPLEMENTATION PHASE · NO RUNTIME QUALIFICATION · NO ACTIVATION

# Error precedence and replay preservation

## Original matching probe result remains terminal

Every existing matching probe branch returns stored response using original replay-specific checks and presentation handling. It completes its normal existing-result transaction; it does not throw the planned NEW identity or start final. No new O/current-motorcycle/session/epoch/fresh-domain gate follows that hit.

Legacy's existing earlier owned/access preflight remains an earlier effect/gate, not a retained lock across the actual receipt transaction and not a newly added replay gate. A private request clone does not replace trusted authentication or validation.

Matching JSON null/malformed responses remain existing results: a later wrapper failure cannot be caught as the private planned Symbol and cannot cause fresh execution.

## Route mappings unchanged

| Callback | Original mappings/presentation retained |
|---|---|
| Sync mutate | 200 entity/configuration/evidence response; authority 403; hash 409; identity/capacity/conflict branches unchanged; garage lock 423; generic storage 503 |
| Sync clear | Original JSON response; mismatch 409 “Operation ID hash mismatch”; generic storage 503 |
| Raw ride state | Original 200 odometer annotations; NOT_FOUND 404; trash expiry 410; conflict/invalid transition 409; unclassified error ordinarily 400 |
| Motorcycle create | Created 201, non-created/historical replay 200; configuration wrapper; original unsupported/configuration/hash/capacity/identity/storage handling |
| Actual legacy ride | Duplicate/historical replay 200, inserted 201; marker stripped, row odometer annotation; original authority 403, garage 423, hash 409 including literal “hash”, validation 400, generic storage 503; earlier preflight no-owned 404 remains separate |

The original outer catch and response blocks were not rewritten. No public UNKNOWN enum/error, blanket contention status, shared error normalization or malformed-history repair was added.

## Approved prospective changes preserved

Only a confirmed NEW/domain-free probe can release its provisional claim via planned full rollback. That can lose priority. Final O may wait or fail before a potential late same-h replay or h′ mismatch. A peer may commit during the interval; final independently sees its authoritative row and returns original replay/mismatch handling.

These are already-approved prospective transitions: abandoned FRESH→REPLAY/MISMATCH, potential late REPLAY/MISMATCH→O failure/contention. They do not replace an already-observed terminal initial hit or committed success. Raw's newly added final O retains its original ordinarily-400 unclassified mapping rather than sync's 503.

Final current statement-time receipt observation remains authoritative; no pre-redaction payload cache, historical recalculation, current ownership gate or latest-at-delivery authorization is added.

## Terminal failures and UNKNOWN

Mismatch, missing-after-conflict, replay-check denial and ordinary errors escape the probe without matching its private Symbol. BEGIN/rollback/release errors are not created as that Symbol. Final error/COMMIT ambiguity exits the single final attempt through the original outer catch.

No automatic retry, fallback INSERT, error-repair read or account bootstrap. Waiting is not fabricated NEW/terminal contention; the actual INSERT is awaited. A lost HTTP response or generic error does not establish a new insertion or clean termination.

## Account/history/Health invariants

C2/C3 clean account recreation remains an external actual-new-U insertion/commit boundary, not D1 recovery. Equal ownerId/epoch does not restore old account continuity. No old receipt/history/ownership/private data/username claim/Health authority is recreated. No account lifecycle, transfer or redaction worker is changed.

B1 DB-authoritative uniqueness is untouched and not claimed as acyclicity proof. Fixed authority/verified-email/username behavior is not modified.

Health remains separate: no U/I/other forbidden resources/global lock/writer integration or snapshot/calculation changes. D4/H5 remain outside scope.

## Evidence limit

Preservation findings are based on complete diff/source inspection, including exact unchanged fresh-suffix comparison. No actual HTTP, replay, concurrency, rollback, deletion/recreation, redaction, mileage, service or native outcome was exercised in this phase.

K-POOL-01 = NOT QUALIFIED

PI-01–PI-10 = NOT RUN

Activation = NOT AUTHORIZED
