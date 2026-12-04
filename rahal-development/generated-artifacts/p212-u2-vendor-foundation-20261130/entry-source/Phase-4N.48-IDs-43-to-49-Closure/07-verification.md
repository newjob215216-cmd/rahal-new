# Verification

## Current continuation verification

All seven IDs are CLOSED; exact counts are in Report 05.

| ID | Executed coverage |
|---|---|
| 43 | Decimal representations/rounding/limits/errors, Date/numeric/string/PG/microsecond decoding, text/default paths, complete default and non-null rows, independent semantic Date/route/numeric strings |
| 44 | Preflight → one preparation → probe/final attempts, caller/generated prepared ID, historical replay ID, full wire/persisted fields, validation and late-stage failures |
| 45 | Full insertion, active/finalized mileage decision, exact decimal addition, claims and completed receipt, ride/bike Y, optional returned bike, duplicate historical identity, unresolved/mismatched duplicate and late failures |
| 46 | Receipt-free insert/duplicate/errors, ignored non-string/empty operation IDs, explicit empty claim ledger/null receipt, full field assertions and false-receipt attacks |
| 47 | Preflight and inner classification, subscription statuses, expiry/equality, purchased promotion, locking/capacity, ownership/deletion, prior owner/foreign Y and distinct clearEpoch values |
| 48 | Contextual raw-body hash including ignored fields and Date input, early/late historical wire, hash mismatch/missing receipt, probe/final claim fields and clocks, final owner acquisition before replay, termination |
| 49 | Full private creation/replay expectations, caller/generated distinction, empty caller ID, unused capture, generated-capture substitution, existing rows, reservation/insertion retries, exhaustion, guarded failure |

All full-sequence outputs are checked against independent expectations; field deletion, wrong result, wrong capture and fabricated receipt/native-proof/commitment claims are rejected. Canonical row projections do not claim native driver observations or transaction commitment.

`evidence/continuation/adjudicated-runs.json` records **14 commands, all exit zero**: three retained regressions, combined gate, controls, isolation, source binding and seven per-ID gates. The separate trace writer and link check passed (`adjudicated-trace-validation.json`).

Retained regressions: 43 semantic-input controls; 29 semantic-duplicate cells/41 assertions; ten generated-value checks. None is counted as newly added coverage or added to the combined 9624 assertion total.

## Original blocked verification (historical)

| ID | Cells | Assertions | Missing | Status |
|---|---:|---:|---:|---|
| 43 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |
| 44 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |
| 45 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |
| 46 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |
| 47 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |
| 48 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |
| 49 | 5 | 6 | 2 | BLOCKED — FIXTURE DEFECT |

Combined candidate execution: 35 cells/42 assertions. Input, field, state, generated-value, response, authority/identity/epoch, receipt/publication and late-failure coverage are partial for every ID. Complete compositions and independent oracles for all mandatory paths remain missing.

Thirty completeness controls, eight isolation assertions and eight source-binding assertions passed. Three retained regressions passed: 43 semantic-input controls, 29 semantic-duplicate cells/41 assertions, and ten generated-value checks.

`evidence/adjudicated-runs.json` records the final 14 commands: six exit zero; the combined and seven per-ID completeness gates exit one for missing obligations. The original command index and failed attempt to invoke a nonexistent codec-check filename remain preserved in `final-runs.json` and `02.log`. The corrected command uses the existing retained semantic-duplicate scope; it does not reopen that scope or claim full codec closure.

Per-ID runs and nested control/isolation runs overlap; their counts are not added to the combined total. No native transaction qualification is performed.
