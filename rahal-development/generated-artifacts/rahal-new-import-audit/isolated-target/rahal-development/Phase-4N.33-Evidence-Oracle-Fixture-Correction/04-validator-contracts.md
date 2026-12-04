# Validator contract changes

## Preparation versus observation

Descriptors/records and domain expectations require dataClass EXPECTED or SYNTHETIC and observed=false. Caller evidenceSource is forbidden. nativeProofVerified=true is forbidden. Plain own data properties are required at validated boundaries; inherited/accessor case identity cannot become authority through cloning.

`resolveNativeEvidence(reference)` returns UNPROVEN, nativeProofVerified=false, reason NATIVE_EVIDENCE_RESOLVER_UNAVAILABLE. It neither reads a caller path nor invokes a caller resolver. This deliberately has **no successful native admission case** and is not a completed authoritative evidence path.

The ledger retains original evidence/context fields and NOT_ADJUDICATED. A synthetic event named native-wait remains synthetic/unobserved. It cannot be counted as an observed wait edge.

## PI

Every descriptor now carries a matching oracle.caseId, fixed primitive, case-specific primitiveOutcome/databaseTruth/insertOwnership, explicit observationTypes, allowedProofStates, disposition obligation and holder/waiter witness structure. Required fields cannot be replaced by arbitrary prose. Existing evidence/stop lists remain retained as supplementary obligations.

PI-05 waiters must describe pending INSERT, PENDING DB truth and UNKNOWN caller. PI-08 permits the already documented legitimate primitive committer as well as route committer; another actual-route waiter is still required by the descriptor validator.

These are **expected requirements**, not verification that a wait happened, a claimant owns a returned row, or a retained commit exists. R-03 is consequently not fully closed.

## Accounting

Outcome dimensions remain supplied independently. No inferred caller truth, DB truth, disposition or pool ownership is added. Terminal caller/DB states cannot reverse; removed disposition cannot reverse. Cross-actor transaction identity compares xid plus transactionEpoch; backend compares PID plus backendEpoch.

Initially null synthetic xid can become known; known xid cannot change. This does not confer a verified native identity. Commands are reserved only after collision checks pass, so a rejected correlation does not poison later valid input.

## Domains

Selectors are closed per callback. Duplicate expectations must remain unchanged; replay/rollback remain unchanged; fresh clear epoch remains exactly +1. Mileage mutation requires a recognized branch, explicit scope and matching expectedDistance.

Complex row effects are **not implemented** and fail explicitly. Thus identity, owner/epoch, Passport, service, configuration, history, generated fields, Y/receipt correctness is not fully established merely by rejecting suspicious selector strings.
