# Auxiliary untracked-file whitespace collector failure — local attempt 1

Format: rahal-triage-v1. Same HEAD/tree/index as ending.json.
No hosted run. Existing diff and canonical manifest checks already passed.

Observed tool output from supplement.py:

```
Traceback (most recent call last):
  File "/home/runner/workspace/generated-artifacts/p212-u2-guard-owner-review-20261127/supplement.py", line 48, in <module>
    assert r.returncode==0 and not r.stdout and not r.stderr
           ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
AssertionError
```

This excerpt is a transcription of the first shell-tool output, not an invented
raw subprocess log. The first auxiliary Git subprocess's stdout/stderr were
not persisted before that assertion. Its exact return/output therefore remain
UNKNOWN from that first attempt; do not silently fill them from a later run.
The attempted command is recorded in supplement.py: no-index --check against
/dev/null for the first newly added source file. Intermediate successful evidence
writes and original script are preserved by exclusive-create handling.

Initial reviewed classification: PROVISIONAL Evidence Failure in the auxiliary
collector's assumption about no-index exit semantics. A nonzero exit alone is
not proof of whitespace failure. A no-index comparison may signal file
differences separately from its whitespace diagnostics.

Next authorized diagnostic: use a fresh receipt to capture actual command,
exit code and raw stdout/stderr, without changing source, Git or assertions.
Do not rerun supplement.py over its existing exclusive outputs. If diagnosis
confirms ordinary no-index difference status, classify it separately from
nonempty whitespace/error diagnostics. No maintained test, budget or tool
safeguard will be weakened. Reproducibility of the original failure UNVERIFIED.
