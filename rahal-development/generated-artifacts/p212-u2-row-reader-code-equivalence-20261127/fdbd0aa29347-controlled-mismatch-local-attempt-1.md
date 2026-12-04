# Controlled mismatch negative-control triage

Format: rahal-triage-v1. Local attempt 1; not a GitHub Actions run.
Workflow/run/job identifiers: NOT APPLICABLE.

## Bound identity and original evidence

- Branch: chore/dev-workspace-auth-hardening.
- HEAD: fdbd0aa29347743799cd35a64f2d7a1436de7869.
- Parent: 2eaba46f2f4fa3f1623f4d558dc0b8041a41d207.
- Tree: 3783dea17f8bd2f77d1567c16f5557335bc0e465.
- Exact index/input hashes, commands and output hashes are in
  `broad-primary-mutant-compile.json` and `broad-primary-mutant-negative.json`.
- Original first raw logs: corresponding `.stdout` and `.stderr` files.
- Compiler and tested executable identities were measured, not inferred from pins.
- Mutated source retained separately as `broad-primary-mutant.c`.

## Finding

- Symptom: assertion at maintained fixture line 158 detects missing sticky
  `SQLITE_IOERR_WRITE` after controlled step READ / finalize WRITE.
- Exit: -6 / SIGABRT. Duration UNKNOWN (not measured).
- Machine classification: automatic classifier NOT RUN.
- Reviewed classification: CONFIRMED EXPECTED NEGATIVE CONTROL.
- Proven cause: the generated copy deliberately restores only low-eight-bit
  comparison, treating distinct extended errors as one evaluation error.
  The unchanged new assertion directly detects that mutation.
- Provisional hypotheses: none needed for this bounded mutant.
- Missing evidence: actual SQLite runtime mismatch behavior NOT VERIFIED; no
  natural occurrence of this error pair is inferred.
- Reproducibility: UNVERIFIED beyond this one authorized control execution.
- Smallest next diagnostic: none needed for this control.
- Retry authority: no retry or repair performed or required.
- No live concurrency, race, provider or allocation-leak conclusion is drawn.

## Passed commands and disposition

All maintained C/JS tests, native compilation, scoped TypeScript, diff and
manifest checks passed before this deliberately faulty source copy was tested.
The mutant compiled successfully, and its execution failed as intended.
First output preserved by exclusive-create collector. No assertion, budget or
safeguard weakened. The result establishes classification-detector sensitivity,
not U2 closure or native qualification.
