# Adversarial counterexamples and before/after

Before-correction evidence:

- Original unchanged suite reproduced: 77 checks, exit 0.
- Retained Phase 4N.32 `evidence/adversarial-probes.json` documents prior accepted defects. It was not modified or represented as a fresh native run.

After-correction evidence: `evidence/adversarial-checks.log`, 61 checks, exit 0. This includes positive controls and independently authored negatives; it is not 61 native scenarios.

| Prior defect / required attack | Post-correction disposition |
|---|---|
| Fake positive/native backend PID | Native dataClass rejected, regardless of PID; positive synthetic PID accepted only as unobserved synthetic state |
| evidenceSource=NATIVE / synthetic labeled native | CALLER_PROVENANCE_FORBIDDEN |
| expected=true with observed=true | PREPARATION_IS_NOT_OBSERVED |
| Fabricated retained reference | Resolver returns UNPROVEN/false/unavailable |
| PROVEN with unresolved ref / false or true proof flag | Rejected; no contradictory PROVEN/false descriptor returned |
| Array/object/number/boolean/boxed and prototype-string IDs | CANONICAL_CASE_ID_REQUIRED |
| Inherited identity | PLAIN_RECORD_REQUIRED |
| Different hash under PI-01 | Rejected by same-case equality requirement |
| PI-01 mismatched primitive outcome | ORACLE_OUTCOME |
| PI-05 confirmed probe COMMIT | PROBE_MUST_BE_PENDING_INSERT |
| Missing wait witness / INSERT ownership / observation types | Explicit OWN_FIELD_REQUIRED rejection |
| Duplicate legacy mileage +99 | DUPLICATE_MUST_NOT_WRITE |
| Invented history effect under valid resource label | SOURCE_SELECTOR_FORBIDDEN |
| Cross-callback motorcycle identity / owner epoch / Health / Passport / initial service / receipt selectors | SOURCE_SELECTOR_FORBIDDEN |
| Cross-actor xid+epoch alias | TRANSACTION_ID_ALIAS |
| Terminal truth reversal | TERMINAL_REVERSAL:databaseTruth |
| Isolated client/lease/invocation/command/backend collisions | Rejected, each tested separately |
| Null synthetic xid→assigned synthetic xid | Accepted; exact captured value checked; observed remains false |
| Rejected correlation poisoning | Capture unchanged after rejection; subsequent valid correlation succeeds |
| Missing identity / commented middleware / missing parser-error registration / missing router mount / wrong legacy path | STATIC_BINDING_FAIL |

The earlier PI-01 arbitrary expected outcome acceptance is not fully closed by these structural changes: there is still no independently observed MATCH/result reconciliation. Inherited standalone accounting records now fail plain-record validation. JSON null/object/array controls remain in the preserved 77-check suite.

Unsupported complex row effects are a known missing positive capability, not a passing correction test. Full pre/post semantic coverage is therefore incomplete.
