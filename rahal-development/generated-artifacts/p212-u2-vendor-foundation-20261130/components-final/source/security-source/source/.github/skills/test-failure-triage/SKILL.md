---
name: test-failure-triage
description: Investigate failed RAHAL CI checks using original run logs, artifacts and exact source/toolchain identity; separate symptoms, proven causes, hypotheses and missing evidence without automatic reruns or fixes.
---

# Test failure triage

Read `replit.md`, `owner-authority` and the current Owner directive. Diagnosis
does not authorize source changes, execution, retries, commits or pushes.
Use `ci-test-orchestration` to discover commands, not to invent a replacement test.

## Preserve and bind first

1. Follow `baseline-and-git-integrity` for read-only branch/HEAD/tree/index/status.
   Record the failing run's source commit/tree separately from today's workspace.
   Never investigate a newer checkout as though it were the failed run's source.
2. Identify the original repository, branch, workflow/run ID, attempt, job/step,
   exact command, exit code, duration and measured toolchain/environment.
   Missing data stays UNKNOWN; a configured runtime is not a measured runtime.
3. Retain original logs, artifacts and hashes unchanged. Never rewrite a receipt,
   discard the first failure, rerun automatically or weaken an assertion.
   Do not put credentials, private environment values or signed download URLs
   into the report. Do not dump environment variables or private test records.
4. Use `docs/engineering/TEST_FAILURE_TRIAGE_TEMPLATE.md`. Name new reports
   `<commit12>-<workflow>-<run>-attempt-<n>.md` inside a fresh ignored engineering
   evidence directory. Include their actual contents in the delivery package.

## Nine classifications

| Classification | Evidence needed; common misclassification |
|---|---|
| Production Defect | Source/behavior violates an accepted contract; distinguish type errors from a proven underlying dependency cause. |
| Test Defect | Test logic/oracle is demonstrably wrong; a red assertion alone is not proof. |
| Dependency Failure | Missing/incompatible dependency or executable is directly observed. |
| Runtime Failure | Runtime/ABI/native loading/capability failure or an explicit unmet runtime prerequisite. |
| Configuration Failure | A specific invalid/missing configuration is observed; do not invent private values to satisfy it. |
| Infrastructure or Service Failure | Evidence identifies an unavailable/failing service or runner, rather than an application assertion alone. |
| Race Condition | Direct concurrency/ordering evidence links an observed ordering violation to the failure. Timeout, HTTP 500, slowness or intermittency alone never suffices. |
| Evidence Failure | Missing/corrupt/mismatched source bindings, logs, artifacts or evidence-harness output. |
| Unknown / Insufficient Evidence | The available evidence cannot responsibly distinguish these possibilities. |

Every classification has a disposition: CONFIRMED, PROVISIONAL, UNKNOWN, BLOCKED
or NOT RUN. A deterministic suggestion remains PROVISIONAL/UNKNOWN. CONFIRMED
means the reviewer can cite raw evidence for the claim's exact scope, not merely
that a script matched a word. Keep the original machine classification alongside
the reviewed classification, including obsolete taxonomy labels.

## Reasoning and independent review

For each finding distinguish **observed symptom**, **proven technical cause**,
**provisional hypotheses**, **missing evidence** and **smallest next diagnostic**.
An exit code proves failure, not why it happened. Report reproducibility as
UNVERIFIED unless actual separately authorized repetitions establish it.
Do not call it flaky or a race because a command contains `--testTimeout`.
Fixture setup, environment, generated-output cleanup and evidence harnesses can
fail independently of product code; preserve that uncertainty.

Ask `independent-verification` to check conclusions against the original source
and raw evidence; that procedure does not itself authorize another agent.
For a race claim cite an ordering trace/concurrent witness, required ordering,
observed violation and causal link. Reject unsupported race classifications.
Diagnosis and a recommended next action are not Owner permission to perform it.

## Fingerprints and existing CI integration

`scripts/ci/triage.py` defines versioned SHA-256 fingerprints from workflow, job,
normalized command/error signature and relevant measured toolchain identity.
Timestamps, ephemeral runner paths/IDs, source commit and run identifiers are not
fingerprint keys. Source/run provenance remains attached separately.
Matching fingerprints indicate repeated **symptoms**, never a shared proven cause.
Use local packet comparison to avoid duplicate investigations; do not create a
database, service or external AI integration.

The existing `rahal-evidence` action calls `scripts/ci/evidence.py finish`, which
adds allowlisted `triage-packet.json` and `triage-report.md` from existing receipts.
They are deterministic evidence, not completed human root-cause review.
Missing fields/logs or bounded signature sampling must be disclosed.
Original logs remain authoritative. No automatic application execution or repair.
