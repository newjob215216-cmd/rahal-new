# Adversarial and oracle-independence results

All final registered negative and false-evidence vectors pass. Exact per-ID counts appear in Report 07 and per-cell counts in `evidence/final-gate-result.json`.

## Independent expectations

Expected rows, responses, privacy transitions, overlap payloads, and timestamps are authored independently of source inputs and validator output. Hash expectations use the retained independent hash oracle, not the manifest's hash implementation. Repeated nested values are instantiated separately.

The field runner traverses independently authored expected manifests to exercise each represented property; it never asks the validator to generate an expectation. A mutation equal to a canonical null, false, or zero is counted as a positive, not as a fabricated negative.

The matrix covers canonical values, missing properties, null, wrong strings/numbers/booleans, objects, arrays, malformed values, empty/whitespace/coercible values, inherited properties, and extra candidate fields. These are checks of the exact qualification manifest; they do not introduce undocumented limits or new coercion rules for application commands.

Shared-reference checks first validate a literal baseline, then mutate the source without mutating the expectation. Deliberately aliasing source and expected nested objects is rejected explicitly. The response wrapper validates plain JSON before destructuring, preventing inherited-property substitution from becoming an apparently valid own-property copy.

## Separation attacks

Attacks include forged domain effects, receipts, publications, Y, tombstones, missing/duplicate effects, wrong operation/callback/owner, epoch or motorcycle substitution, and receipt/domain/publication substitution. History-shaped writes cannot satisfy history rejection. A clear receipt cannot replace a missing clear write. A raw-ride tombstone cannot establish an official Ride row.

Overlap tests exchange the first and second change payloads and reject the substitution. Privacy tests distinguish SQL revocation time from application deletion time and preserve earlier nonnull revocation dates.

## Verification corrections retained in the record

- An initial projection of the no-row ride deadline was corrected to the source's seven days before successful final verification; clear remains thirty days.
- The first complete control collector timed out at 280 seconds because it reran all unrelated IDs for each mutation. Controls were restricted to the complete target-ID registry; the restored all-ID gate was run separately.
- The collector timeout did not prove successful command completion. Commands lacking retained exit records were rerun with per-command exit JSON. Only `final-runs.json` is the final execution index.
- Source comparison identified six missing eligibility-denial fields in a retained helper; Phase 44 added them locally without editing retained evidence.
- The service and nonservice denial order are tested separately. In particular, nonservice odometer denial is not replaced by evidence denial.

Earlier logs are preserved as intermediate evidence, not counted as final passing verification.
