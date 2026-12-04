# Oracle independence and pure verification

## Completed runs

- Prior Phase 4N.33 self-check suite: 77 checks reproduced before changes.
- Prior Phase 4N.33 adversarial suite: 61 checks reproduced before changes.
- Updated self-check suite: 77 checks pass.
- Existing adversarial suite: 61 checks pass.
- New continuation suite: 58 checks pass.
- New PI expectation/boundary suite: 141 checks pass.

All have successful process exit and completion footers. The new suites sum to 199 checks; that is **two separate runs**, not a single combined execution.

Syntax checks and git diff whitespace checks passed. Static binding remains STATIC_BINDING_PASS, authenticatedTraversal=BLOCKED, runtimeAuthorized=false.

## Independence changes

The self-check descriptor builder no longer calls production receiptFor. All five expected receipt keys are independently authored literals.

New privacy after rows are authored explicitly in tests, not produced by the privacy validator. Mutations change only one contract fact. PI test requirements are a separate literal table and do not import the rule table, receipt helper or production descriptor generator.

Accounting attack fixtures are plain test inputs, never used to synthesize expected authority. Exact blocked outputs and unchanged contexts are checked. Negative row/property assertions check named reasons where available.

## Limits and remaining forms

The old 50 positive case/callback combinations remain predominantly structural; replacing receipt generation fixes shared-key construction, not all semantic coverage. New PI positives also describe expectations, not observations.

All prior tested invalid forms still reject or remain explicitly UNPROVEN, as shown by the 61-check run. This is not a claim that every possible invalid semantic form has been eliminated. There is no completed observed reconciliation path to test.

Previously accepted arbitrary unchanged complex row shapes now reject. New unsupported contracts and missing native positives are listed in reports 02–05. No synthetic values, test count or static result is claimed as native proof.
