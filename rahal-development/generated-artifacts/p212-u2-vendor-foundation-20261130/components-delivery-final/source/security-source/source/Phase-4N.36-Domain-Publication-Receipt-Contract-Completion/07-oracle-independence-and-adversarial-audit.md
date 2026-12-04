# Oracle independence and adversarial audit

## Independent expected results

Positive expected row/effect sets and receipt keys are authored in test files, not obtained from contract builders or shared receipt/identity generators. Critical mileage/revision/deadline/key values are literal.

The requested self-audit caught an aliasing issue: structuredClone preserves shared references. Tests reusing a literal payload in domain and Y could mutate both while claiming to change only domain. The affected attack setup now uses JSON materialization to separate references and asserts unchanged receipt/publications before checking rejection.

Tests mutate expected projections, not application operations. No operation-path/native qualification is claimed.

## False-positive limitations

- Role descriptors supply branch facts/counts; they are not fully derived required-effect manifests.
- The dimensions primitive compares a supplied required plan; it is not safe to promote it into source validation by itself.
- Admitted child schemas exceed independently tested branch coverage.
- Saved-trash output contains publication/receipt requirement flags, not physical records.
- Fixed canonical date/numeric fixtures do not establish all source codecs/timing behavior.
- Context ownershipEpoch is expected scope, not observed ownership authority.
- Hash inputs and generated IDs remain expected declarations, not native issuance evidence.
- No empty-list success is treated as universal callback validation. Legitimate no-write duplicate/replay branches still need complete branch-specific coverage.

## Isolation

The previous isolation correction and all five old suites are unchanged. New isolation explicitly permits only:

- contracts36/isolation-check.cjs
- contracts36/saved-trash.cjs
- contracts36/sync-child.cjs
- contracts36/dimensions.cjs
- contracts36/clear-selection.cjs
- contracts36/identity-reservation.cjs
- contracts36/legacy-relations.cjs
- contracts36/garage-classification.cjs
- contracts36/required-effects.cjs
- rows/core.cjs
- proof-boundary.cjs

It rejects an unrelated /tmp module, application sync route, database entry and pg package path. None was loaded. Node built-ins are used; no application/native dependency is imported.

## Execution provenance

Entry suites reproduced separately: **77, 61, 58, 141, 966**. Raw entry logs are in evidence/before-*.log. Final command counts, exit statuses and completion footers for old and new suites are in evidence/final-runs.json. Counts are not substituted for semantic coverage.

Final old-suite counts: **77, 61, 58, 141, 966**, all exit 0. New suites completed separately:

| Suite | Checks |
|---|---:|
| clear-selection-check | 9 |
| garage-classification-check | 7 |
| identity-reservation-check | 12 |
| isolation-check | 5 (one module graph and four rejected paths) |
| legacy-relations-check | 16 |
| required-effects-check | 43 |
| saved-trash-check | 35 |
| sync-child-check | 33 |
| sync-update-check | 31 |

The arithmetic sum is 191 new assertions across nine separate commands, **not** one executed 191-test suite. All completed with successful exits. The suites affected by the final child-marker and ride-route corrections were rerun; unchanged suites retain their successful results.

The audit also corrected an invalid legacy positive: source validation rejects an explicitly null route. Literal positives now use an empty array. Full geometry, codec, microsecond and numeric semantic-hash compatibility remain unqualified; the current direct duplicate-field comparison does not implement source one-decimal numeric normalization.

Remaining unsupported/unqualified branches are explicitly enumerated in report 03. Native ingestion, xid, RELEASE and F2 remain separately blocked.
