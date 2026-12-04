# Delivery index

Current source / verification:

- `source/`: full current changed files and local source dependencies.
- `before-images/`: original entry bytes; the new serializer was absent.
- `complete.diff`: all four paths, including the new untracked module.
- `source-inventory.json`, `workspace-source-manifest.json`: current hashes.
- `final-tests.*`: authoritative 119/119 result.
- `final-types.*`: authoritative scoped compiler result, zero diagnostics.
- `model.*`, `readiness-model.json`: current additive proof and A22 refusal.
- `accepted-model-preservation.json`: full previous model equality.
- `before.json`, `preservation.json`: exact before/after Git identities.
- `TECHNICAL_REPORT.md`: contracts, caller/consumer trace, bounds, role scopes,
  explicit engine-private unknowns, required-test matrix and remaining gates.

First failed checks are retained unchanged as `tests.*` and `types.*`.
Read `FIRST_FAILURE_TRIAGE.md` before comparing those initial receipts with
`final-*`. They are distinct bound input revisions, not erased failures.
Neither receipt is a CI run or a qualification claim.

`SHA256SUMS.json` covers actual ZIP entry bytes; all listed digests and ZIP CRC
are checked before delivery. No dependencies or compiled native artifacts are
installed or bundled here. Reproduction requires the recorded checkout/tool
environment and dependency context, not an arbitrary machine.

The new readiness proof explicitly distinguishes CURRENT Process/serializer
identities from the exact HISTORICAL Process projection retained for accepted
accounting. Old numerical/model fields are not silently relabeled as current
physical evidence.

U2 OPEN. U3/U4 inactive. Application admission CLOSED; capacity NOT_RESERVED;
native materialization REFUSED; accounting incomplete. This package authorizes
no runtime launch, Git operation, provider action, Main promotion or closure.
