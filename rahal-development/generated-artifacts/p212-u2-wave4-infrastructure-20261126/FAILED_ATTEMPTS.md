# Preserved construction and check failures

1. The first multi-file source patch applied its metadata header hunk but
   refused the marker header hunk because its surrounding context differed.
   Inspection also caught an ambiguous insertion in the quarantine function.
   The follow-up patch placed the guard at terminal eligibility and retained
   quarantine handling unchanged. No compiler/test command ran on that
   intermediate source. No historical file or receipt was overwritten.
2. Current-input check attempt1 compiled the two affected production native
   roots successfully, then failed the pure model build with
   `-Werror=sign-compare`: the new `writes` snapshot was unsigned whereas
   maintained `checkpoints` is int. The exact command, source/check input
   hashes, stdout/stderr and exit1 receipt are retained in checks-attempt1.
   This is a confirmed test-source compile defect, not production behavior,
   infrastructure or native qualification failure.
   Correction: use int for the snapshot, without changing the assertion.
   The source-binding catalog includes test source hashes, so this correction
   changes the generated binding header consumed by native compilation.
   Attempt2 therefore binds the corrected final input set; it does not erase
   or relabel attempt1. No application test batch or live operation is run.
