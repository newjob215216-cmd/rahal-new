READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Terminal state contract

Logical terminal labels below are a design model, not new HTTP enums or implemented error codes.

| Class | Only valid basis |
|---|---|
| REPLAY | Existing committed matching response observed through approved route choreography, all historical prechecks fulfilled; no new domain mutation |
| FRESH_SUCCESS | Final new claim, original domain effects and response durably committed together |
| FRESH_DOMAIN_FAILURE | Final command validation/domain operation failed with known rollback; no new committed receipt/effect |
| RECEIPT_MISMATCH | Route's actual claim/read mismatch rule, including its own absent-row treatment |
| OWNER_FAILURE | Owner acquisition/initialization or necessary parent state prevents final progress; no silent bootstrap |
| CONFLICT/CONTENTION | Definitively aborted conflicting attempt; mere waiting is not a terminal result |
| UNKNOWN | Authoritative outcome/termination cannot be established; no automatic continuation/retry |

E0/E1 request rejection precedes this transaction state machine and retains source HTTP response. A read-only replay commit transport failure need not imply domain mutation, but it cannot silently become a fresh execution attempt.

## Replacement legality

Original FRESH_SUCCESS/FRESH_DOMAIN_FAILURE may become late REPLAY or RECEIPT_MISMATCH when another claimant wins after release. Original potential REPLAY/MISMATCH can be preempted by OWNER_FAILURE or definite contention at O. These are **proposed replacements, not approved equivalences**.

Deletion after release can produce OWNER_FAILURE; recreation can make final claim possible, but does not authorize restoring old history or bypassing fresh target/epoch rules. Redaction changes observed payload, not automatically terminal class. No owner-error recovery lookup is specified as a silent precedence repair.

No class may replace UNKNOWN with fresh execution. Connection loss after final claim but before confirmed rollback/commit remains UNKNOWN when the outcome cannot be determined. If authoritative rollback is established, classify the actual known failure instead. A generic 400/503 response in current source is not proof of transaction outcome.

## Existing HTTP mapping is not homogenized

* Sync mutate: authority 403; mismatch 409; garage lock 423; capacity/identity/domain conflict branches; fallback 503 (`sync.ts:520–529`).
* Clear: its own mismatch 409 wording, fallback 503 (`sync.ts:582–585`).
* Ride: NOT_FOUND 404, trash-expired 410, conflict/invalid transition 409, otherwise 400 (`ride.ts:484–489`).
* Motorcycle create: original authority/capacity/config/identity/mismatch branches and fallback 503 (`garage.ts:425–428`).
* Legacy create: original resource/authority/hash/validation/garage handling (`garage.ts:963–970`); no new blanket storage mapping.

Native error wrapping remains a later qualification matter. No timeout, automatic retry or result-cache repair is introduced.
