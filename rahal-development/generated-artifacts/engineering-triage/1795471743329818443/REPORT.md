# Seventh canonical skill and first-run failure triage

## Scope and baseline

Implemented locally for Owner review; no commit, push or CI trigger.

- Branch: `chore/dev-workspace-auth-hardening`.
- HEAD: `6de302dafe3882e29c2c60bd48b659d00cd3b58e`.
- HEAD tree: `c3da1f1a884eb9b406a1b15b226ebc801d5063f6`.
- Index SHA-256: `138463818b5853c7c35cd0d1495c1ef50f288237616cef7c1ad7ebe23d2fda28`.
- Entry was clean. Branch, HEAD, tree and index remain identical.
- 23 content-changed files: 17 tracked modifications and six untracked additions.
- Working tree is intentionally not clean; nothing is staged.

## Implementation

Added test-failure-triage as the seventh canonical procedure and exact generated mirror. Integrated four existing canonical procedures and their generated mirrors. Extended the existing sync/validator/tests and precise .gitignore exception; unrelated agent data remains ignored. Generator now avoids rewriting byte-identical files. No second sync system.

Nine classifications, explicit dispositions, preserved machine labels, independent review, facts vs hypotheses and direct concurrency evidence for any race claim are defined in the canonical skill. No automatic race assignment. Timeout, HTTP 500, slowness or intermittent behavior is insufficient.

The existing evidence action calls the same finish collector; it now adds allowlisted triage-packet.json and triage-report.md, without workflow/action YAML changes, new permissions, services, secrets, models or application execution. Derivation failure is explicit and retains original log export. Symlink/overwrite and arbitrary-file-export refusals are covered by tooling tests.

Fingerprints bind workflow, job, normalized command/signature and measured relevant toolchain; source commit/run references remain separate. Repeated fingerprints mean repeated symptoms, not proven shared causes. No database/service is used.

## Validation

- Seven canonical skills and seven exact mirrors verified.
- 36 tooling unit tests passed (delivery-tooling-tests.log). Includes recorder fixture exit 7/no retry, taxonomy, race refusal, redaction, fingerprints, immutable inputs, blocked/missing evidence, digest mismatch, mirror drift/missing/extra files and safe exports. These are not application tests.
- YAML/metadata validation passed: five workflows, two composite actions, 30 command references; parser 2.9.0.
- JavaScript syntax and six changed Python AST parses passed.
- git diff --check passed.
- Fresh delivery-source-manifest.json: 2,021 scoped files; verification added=0, removed=0, changed=0. Includes all seven canonical skills and mirrors. This is a scoped source snapshot, not the full repository file count or qualification.
- All validation commands/results and current-input source hashes are included. Earlier intermediate local validation logs are retained separately; delivery-prefixed logs bind final source.

## Original first-run retrospective (no reruns)

| Workflow | Run | Attempt | Reviewed outcome |
|---|---:|---:|---|
| Fast | 45271860050 | 1 | Type errors: Production Defect/PROVISIONAL; missing eslint: Dependency Failure/CONFIRMED immediate mechanism; invalid response mappings: Production Defect/PROVISIONAL; generated-output mismatch: Evidence Failure/CONFIRMED sequence |
| Component | 45271860015 | 1 | Selected storage checks historically passed; native coverage explicitly BLOCKED, not executed |
| Integration | 45271859921 | 1 | Eight failing suites: Unknown / Insufficient Evidence / UNKNOWN; old Timing or Race Condition labels retained separately; no race proven |

Complete reviewed Markdown/JSON reports, deterministic packets, supplemented input contexts and original receipts/log references are included under final-retrospective/. Full original first-attempt log/artifact ZIPs are included under original-evidence/. All seven historical archive hashes were reverified unchanged; the seventh is the prior combined delivery, referenced by hash without duplicating it.

Reproducibility remains UNVERIFIED. Redacted server exceptions prevent a proven Integration root cause. No source/test/environment fix is authorized by the diagnosis. No native gate has been qualified or closed.

## Exact content-changed files

- `.agents/skills/baseline-and-git-integrity/SKILL.md` — M
- `.agents/skills/ci-test-orchestration/SKILL.md` — M
- `.agents/skills/independent-verification/SKILL.md` — M
- `.agents/skills/owner-authority/SKILL.md` — M
- `.agents/skills/test-failure-triage/SKILL.md` — A (untracked)
- `.github/copilot-instructions.md` — M
- `.github/skills/baseline-and-git-integrity/SKILL.md` — M
- `.github/skills/ci-test-orchestration/SKILL.md` — M
- `.github/skills/independent-verification/SKILL.md` — M
- `.github/skills/owner-authority/SKILL.md` — M
- `.github/skills/test-failure-triage/SKILL.md` — A (untracked)
- `.gitignore` — M
- `docs/engineering/CONTINUOUS_TESTING.md` — M
- `docs/engineering/README.md` — M
- `docs/engineering/TEST_FAILURE_TRIAGE_RETROSPECTIVE.md` — A (untracked)
- `docs/engineering/TEST_FAILURE_TRIAGE_TEMPLATE.md` — A (untracked)
- `scripts/ci/evidence.py` — M
- `scripts/ci/run.py` — M
- `scripts/ci/sync_skills.py` — M
- `scripts/ci/test_tooling.py` — M
- `scripts/ci/test_triage.py` — A (untracked)
- `scripts/ci/triage.py` — A (untracked)
- `scripts/ci/validate.mjs` — M

## Preservation and exact Git reporting

Application, Health, database/schema/migrations, package/dependency declarations, runtime/deployment configuration, P2.12 gate implementation, workflows/actions and protected canonical gate/native procedures have zero content diff. No application suite, native harness, API/Guardian/Owner startup, SQLite open, live DB/R2/provider call, migration, deployment, API restart, Main promotion or Git-history operation was performed. U2 remains OPEN; later units are not activated.

Two byte-identical regenerated mirrors (gate-slicer and p212-u2-sqlite-native) appear as stat-only candidates in raw read-only git diff --name-status, but not as content patches. Entry hashes, HEAD blobs and current bytes match. The index was not refreshed to hide those flags. Exact raw name/status, stat, working status and content inventory are all included; do not confuse candidate stat flags with source edits. The generator now preserves unchanged-file timestamps.

Before-images are supplied for every tracked content modification. Most were captured before editing; CONTINUOUS_TESTING.md was recovered from the immutable verified-clean entry HEAD blob, not restored into the workspace. New files were absent at entry and have explicit null before hashes, not fabricated empty before-images. All seven canonical procedures/mirrors are supplied; four unchanged gate/native reference files are identified separately.

## Limits and next action

The installed change is local only, not yet in GitHub. Suggestions are not human-proven diagnoses. Unknown fields remain explicit; the prospective collector does not fetch unavailable exact job-step/artifact/service metadata. Signature sampling is marked when over 128 KiB; original bounded logs remain authoritative. A fingerprint match never proves a shared cause.

Owner review of the local diff and reports is the next step. Any repair, application rerun or Git synchronization needs separate authorization. No unsupported PASS, acceptance or CLOSED claim is made.
