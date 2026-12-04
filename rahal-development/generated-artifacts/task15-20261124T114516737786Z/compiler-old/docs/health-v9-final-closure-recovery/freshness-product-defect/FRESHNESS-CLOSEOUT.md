# Freshness defect — design delivery, not defect closure

**CURRENT ARCHITECTURE INSUFFICIENT.**

The active operation calculates before its persistence transaction and never reconstructs C* before reuse/insertion. Final access/epoch checking alone cannot prove canonical freshness. The retained isolated mileage witness remains a **PRODUCT DEFECT — PERSISTENCE FRESHNESS**.

## Delivered scope

Only these five documents are added in this directory:

1. `FRESHNESS-DEFECT-ANALYSIS.md` — source boundaries, fifteen determinations, exact current/adopted material and mutations, candidate/current distinction.
2. `FRESHNESS-REMEDIATION-OPTIONS.md` — three evidence-grounded options with guarantees, residual races, assumptions, failures, surfaces and proof requirements.
3. `FRESHNESS-ADVERSARIAL-REVIEW.md` — all A–V attacks, none executed.
4. `FRESHNESS-IMPLEMENTATION-GATE.md` — smallest proposed boundary plan, separate approval and proof gates.
5. `FRESHNESS-CLOSEOUT.md` — findings, preservation/accounting and retained status.

Recommended direction is protected immutable capture, detached unchanged calculation, and fresh protected canonical reconstruction before any persistence/winner decision. It is conditional: final reread alone is insufficient; existing candidate protection, producer fidelity, schema compatibility and terminal behavior are not promoted into production guarantees.

**Precise invariant:** A Health result may be persisted only if the canonical inputs used to calculate it are proven equivalent to the canonical inputs admitted at the final persistence boundary, and current authorization/ownership/epoch remain valid.

If equality fails: no persistence, result reuse, hidden retry, success conversion or partial categories. No LIVE_ONLY fallback on rejection. UNKNOWN terminal outcomes remain UNKNOWN. No unrestricted direct-SQL/provider-autonomous protection is claimed.

## Preservation and documentary checks

Baseline captured at **2026-10-06T15:59:12.619036+00:00**: 2,646 pre-existing tracked/document files; SHA256 inventory retained for comparison. Starting HEAD `ff0783fcda90829f358bfcf3a6ceb1fafd0174f0` is an observed identifier, not a commit created here.

Verification is filesystem/documentary only: exact five additions, required determinations/options/A–V/statuses, existing reference paths, whitespace and byte preservation of pre-existing files/HEAD. No application import, compilation, test, screenshot/server startup, SQL, qualification or provider interaction is part of that check.

**Verified documentary result:** exactly the five requested files were added; all 2,646 pre-existing inventoried files remain SHA256-identical and HEAD is unchanged. The fifteen determinations, all 22 A–V attack rows, three options with all ten required assessment dimensions, final status blocks, reference existence and whitespace checks were verified. This is document integrity evidence, not runtime correctness or defect closure.

No extra memory/profile files are edited: the owner's scope and preserved architectural decisions are recorded in these authorized deliverables. Retained qualification evidence, H4/provider shortlist, G11/G49 and all previous source/candidate/schema artifacts remain outside the editing scope.

## Strict accounting for this design task

| Operation | Count |
|---|---:|
| Production files changed / added / deleted | 0 / 0 / 0 |
| Test files changed / tests executed | 0 / 0 |
| Schema/migration files changed / migrations executed | 0 / 0 |
| Database connections | 0 |
| SQL executed | 0 |
| Provider access | 0 |
| Provisioning | 0 |
| Commits | 0 |
| Main apply | 0 |
| Health execution | 0 |
| Qualification / population / catalog / final adversarial execution | 0 / 0 / 0 / 0 |
| Credentials or environment values accessed | 0 |
| Application/workflow starts, restarts or configuration changes | 0 |
| Requested documents added | 5 |

Reading SQL text in source is not executing SQL. Retained historical probe observations are not activity in this task. Project bookkeeping completion means delivery of this read-only design only; Health itself remains OPEN and IN_PROGRESS.

## Exact next decision

Review and approve or reject the surgical plan in `FRESHNESS-IMPLEMENTATION-GATE.md`, especially source-time/canonical admission, complete protection, schema-contract compatibility and acknowledged terminal behavior. Approval of architecture must not silently authorize implementation, migration, tests, native acquisition or Main application. Those require their own explicit scope.

No PASS is claimed. No defect/Health closure is claimed. No campaign is resumed.

```text
Health V9 = OPEN
Freshness defect = OPEN
Population campaign = STOPPED
Catalog campaign = NOT STARTED
Final adversarial = NOT STARTED
H5 = NOT STARTED
Cloud SQL = CANDIDATE
RDS = CANDIDATE
Provider selection = NOT FINAL
Provisioning = NOT AUTHORIZED
```
