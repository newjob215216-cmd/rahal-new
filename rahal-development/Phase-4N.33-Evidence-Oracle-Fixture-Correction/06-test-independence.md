# Test/oracle independence

- Unmodified original suite ran before edits: **77 checks**, successful completion.
- Adapted original suite ran after edits: **77 checks**, successful completion. New required preparation/oracle fields were supplied; this is not a claim that the old source ran unchanged afterward.
- New adversarial/control suite: **61 checks**, successful completion.
- Syntax checks passed for the eleven changed/added `.cjs` implementation/test files. `git diff --check` passed.

The new PI-01 fixture is authored in the test, not obtained from a production oracle helper. Its receipt key is a literal. Required outcome strings are literal expectations, not returned by the validator. Mutations independently remove witness/ownership fields, change PI outcomes or change input identity types. Positive assertions inspect returned/captured state, exact unproven resolver output, independence and exception atomicity.

Most negative tests match named rejection reasons. Existing Node assertion-based collision/hash checks use message patterns because those paths do not expose stable error codes. Static mutation tests first assert their source target exists, so missing mutation targets cannot produce vacuous success.

Limitations:

- The adapted original 50 positive case/callback combinations remain mostly structural coverage. Their receiptFor helper remains shared with validation; they are not independent receipt-key oracles.
- Hand-authored requirement literals are independent test inputs but can still share a mistaken specification. They do not substitute for native evidence.
- Only PI-01/PI-05 have explicit new wrong-result attacks; every case has structure but not a complete observed reconciliation test matrix.
- Complex domain row positives remain absent because those contracts are not implemented.
- No successful verified native refinement/admission test exists, and synthetic positives are not represented as such.

Passing counts do not establish source-review readiness while those gaps remain.
