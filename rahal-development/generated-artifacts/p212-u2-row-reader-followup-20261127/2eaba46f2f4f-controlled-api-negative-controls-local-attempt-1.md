# Negative controls — local controlled API, attempt 1

Format: rahal-triage-v1. These are deliberate mutation witnesses, not CI runs.
Original workflow/run/job IDs: NOT APPLICABLE. No GitHub Actions were invoked.

## Identity

Branch: chore/dev-workspace-auth-hardening.
HEAD: 2eaba46f2f4fa3f1623f4d558dc0b8041a41d207.
Tree: 7784423e4323f0bb23e949ad947875b8141ba344.
Index and exact maintained input hashes are bound in each receipt.
Mutation source bytes are retained separately from maintained production source.
Compiler identity is measured in each compile receipt; the produced executable
identity is measured in its execution receipt. No SQLite engine is linked/opened.

## Finding 1: duplicate evaluation error

- Raw command, executable/source identity, output hashes: 
  `duplicate-evaluation-error-negative.json`, plus `.stdout` / `.stderr`.
- Generated mutation: remove only expected-evaluation-error suppression.
- Observed symptom: assertion at maintained C test line 130 rejects a nonzero
  finalizeError for the matching evaluation/finalization error.
- Exit: -6 (SIGABRT); duration UNKNOWN (not measured).
- Machine classification: no automatic classifier run.
- Reviewed disposition: CONFIRMED EXPECTED NEGATIVE CONTROL.
- Proven cause: deliberate duplicate-error classification sets finalizeError;
  the unchanged assertion directly detects it.
- Hypotheses: none required for this controlled mutation.
- Missing evidence: actual SQLite runtime behavior remains NOT VERIFIED.
- Reproducibility: UNVERIFIED; one intentionally bounded execution only.
- Next diagnostic: none required; no retry or repair performed.

## Finding 2: missing postcheck

- Raw command, executable/source identity, output hashes:
  `missing-postcheck-negative.json`, plus `.stdout` / `.stderr`.
- Generated mutation: omit only normal-cleanup post-callback state validation.
- Observed symptom: assertion at maintained C test line 200 fails because
  normal cleanup reports success after the controlled profile callback's abort
  irreversibly marks the Reader failed.
- Exit: -6 (SIGABRT); duration UNKNOWN (not measured).
- Machine classification: no automatic classifier run.
- Reviewed disposition: CONFIRMED EXPECTED NEGATIVE CONTROL.
- Proven cause: the deliberate removal allows result_int(1) after invalidation.
- Hypotheses: none required for this controlled mutation.
- Missing evidence: valid completed state cannot own a statement under the
  preserved guard; do not mislabel this profile callback as finalize reentry.
- Reproducibility: UNVERIFIED; one intentionally bounded execution only.
- Next diagnostic: none required; no retry or repair performed.

## Disposition

Both control compile commands exited zero. Both mutation executions failed their
intended assertions. All maintained tests/compilations passed before these controls.
First outputs were preserved by exclusive-create receipt handling. No assertions,
budgets or safeguards were weakened. These results establish detector sensitivity
to the particular injected mutations, not runtime qualification or U2 closure.
