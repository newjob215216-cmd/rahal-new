# Executable completeness gate

Run:

```sh
node .qualification/phase4n24/contracts42/run.cjs
```

The production entry point of this **qualification gate** loads its own literal obligations from `requirements.cjs`. There is no CLI matrix override. The test registry is independently authored and rejects duplicate registrations.

For every required cell, the gate:

1. Rejects an empty list, wildcard, duplicate reference or wrong-ID reference.
2. Requires a registered executable function.
3. Executes that function.
4. Requires at least one assertion through the actual manifest entry point.
5. Distinguishes auxiliary equality/immutability assertions from manifest assertions.
6. Records the exact executed key and both assertion counts.

Missing functions produce **MISSING_COVERAGE**. Metadata-only entries and functions without manifest assertions produce **INVALID_TEST_REFERENCE**. Failing tests produce **BLOCKED**. Only an ID with no missing, invalid or failing cell produces **CLOSED**.

The full command returns nonzero unless every ID is CLOSED. Counts do not determine completeness.

## Machine-readable result

[`evidence/gate-result.json`](evidence/gate-result.json) contains the actual result, not manually entered statuses:

| ID | Gate status | Executed cells | Assertions |
|---|---|---:|---:|
| 01 | CLOSED | 548 | 576 |
| 02 | CLOSED | 1,011 | 1,067 |
| 03 | CLOSED | 359 | 387 |
| 04 | CLOSED | 350 | 378 |
| 05 | CLOSED | 471 | 527 |
| 06 | CLOSED | 381 | 440 |
| 07 | CLOSED | 581 | 682 |
| Total | CLOSED | **3,701** | **4,057** |

Each row has empty missing, invalid and failed lists. No manual override was used.

`gate-check.cjs` exercises empty lists, missing references, metadata-only tests, assertion-free functions, wildcards, duplicate references, failing code and nonmanifest-only assertions. `gate-integrity-check.cjs` separately removes or corrupts real field, attachment, type and authority cells in the full registry and requires the real gate to refuse closure.

Named lane runs use the same evaluator but do not adjudicate IDs. Non-attachment types are explicitly out of scope for the attachment/late lane rather than being closed by empty lists.
