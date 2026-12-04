# Executable completeness matrix

The literal requirement matrix is `contracts43/requirements.cjs`. The expanded executed matrix is [`evidence/coverage-matrix.json`](evidence/coverage-matrix.json); every entry includes its exact executable key, category, test assertion count and manifest assertion count.

| ID | Executed cells | Assertions | Gate |
|---|---:|---:|---|
| 08 | 85 | 97 | CLOSED |
| 09 | 29 | 41 | CLOSED |
| 10 | 29 | 41 | CLOSED |
| 11 | 65 | 77 | CLOSED |
| 12 | 39 | 56 | CLOSED |
| 13 | 31 | 43 | CLOSED |
| 14 | 36 | 48 | CLOSED |
| Total | 314 | 403 | All seven CLOSED |

Coverage is not determined by these totals. `gate(registry)` loads its own hardwired obligations. A missing cell produces MISSING_COVERAGE; an invalid reference, metadata-only function, assertion-free function, helper-only function or wildcard produces INVALID_TEST_REFERENCE; a failed assertion produces BLOCKED. Empty cell lists and empty required-effect lists cannot pass. Only independently executed CLOSED results map to closed ID status.

Branch cells are individually named: ride finalization and deletion, stable-key exclusion/bypasses, numeric/date/nested duplicate comparison, creation mileage presence and identity collisions, each editable audit field, privacy selection/no-cascade controls, and classification/capacity paths.

Representative executable cells:

- `08/branch/update-finalize`, `08/physical/delete/createdAt`
- `09/branch/same-owner-other-bike`, `09/branch/no-competing-write`
- `10/branch/numeric`, `10/branch/date`, `10/branch/prior`
- `11/branch/public-insert-collision`, `11/branch/private-foreign`
- `12/audit/vin`, `12/branch/null-empty`, `12/branch/revision-divergence`
- `13/branch/no-unlink`, `13/branch/clock-separation`
- `14/branch/canceled-valid`, `14/branch/capacity-full`

Every ID also has sixteen named authority/substitution attacks and five reference-independence cells. The public gate does not accept submitted pass counts or manual status overrides. `evaluate` exists for negative gate controls, not production closure decisions.
