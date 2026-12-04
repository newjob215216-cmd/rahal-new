# Adversarial and oracle-independence results

Expected literals are authored in `vectors.cjs`, `create-vectors.cjs` and explicit registry variants, independently of the manifest projection. No expected row is obtained by invoking a validator. Test-only formatting, immutable primitive constants, and the retained independent hash formatter are shared; this sharing is disclosed rather than described as entirely separate implementations.

Input and expected objects are independently constructed. Publication, Y, response and receipt payloads are separately materialized. Mutating input, nested command payload, owner declaration or generated-value declarations cannot mutate the expected graph. Expected graphs are recursively frozen and attempted array mutation must throw. Each independence cell also executes the complete manifest. Cross-dimension child/substitution attacks explicitly assert that publication remains untouched.

| ID | Positive cells | Negative cells | Authority cells | False-evidence cells | Independence cells |
|---|---:|---:|---:|---:|---:|
| 08 | 11 | 5 | 6 | 58 | 5 |
| 09 | 4 | 4 | 6 | 10 | 5 |
| 10 | 6 | 2 | 6 | 10 | 5 |
| 11 | 11 | 10 | 6 | 33 | 5 |
| 12 | 13 | 5 | 6 | 10 | 5 |
| 13 | 7 | 0 | 6 | 13 | 5 |
| 14 | 9 | 5 | 6 | 11 | 5 |

These are mutually exclusive registration categories, not claims that a negative cell has no authority implications. A cell can contain additional assertions; for example each editable audit-field positive also rejects a mismatched audit field.

Gate controls: **64 controls / 64 outer assertions / 24,145 nested assertion attempts**. Each ID is tested against missing, invalid, metadata-only, assertion-free, helper-only, failing, empty-effect, empty-cell and wildcard controls. One further control exercises the public hardwired gate with an empty registry. These nested executions overlap the complete suite and are not added to the unique-cell total.

Isolation: **11 checks / 11 assertions**. Static literal import traversal is compared with the actual loaded module cache. Network, child-process, DB, Clerk and production module imports are rejected. No module-loader hooks or runtime instrumentation are used.

A development identity attack for ID 09 initially changed entityId while leaving a valid stable clientRequestId unchanged. That correctly preserved exclusion rather than rejecting the candidate. The attack was corrected to change the authoritative stable identity. This did not change the source contract or retained IDs.

The evidence collector initially rejected successful retained commands that report JSON/COUNTS rather than a COMPLETE footer. Only collection parsing was corrected; raw execution logs were preserved. See `evidence/collection-note.txt`.
