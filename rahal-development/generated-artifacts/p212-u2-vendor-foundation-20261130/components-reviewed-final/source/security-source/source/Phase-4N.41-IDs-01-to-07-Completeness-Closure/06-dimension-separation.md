# Child/Y/publication/receipt separation

`contracts41/separation-check.cjs` runs these exact named tests for every ID 01–07:

- `correct independent frozen dimensions`
- `correct child wrong Y`
- `correct child wrong publication`
- `correct child wrong receipt`
- `correct Y missing child`
- `correct publication missing child`
- `correct receipt missing child`
- `valid-shaped dimensions from different operations`
- `input mutation cannot change constructed expected state`
- `nested input/candidate and payload reference independence`

Every test constructs fresh input and candidate objects. They are recursively frozen before validation. Candidate changes used to construct a negative case occur before freezing and are not reused across tests.

The input-mutation test constructs and freezes the expected state first, changes the input afterward, asserts that the expected serialized state is unchanged, and verifies rejection by the actual manifest.

The reference test explicitly rejects shared nested domain/Y/publication/receipt references and input-to-expected aliasing.

Executed result: **70 checks, 114 test assertions**. This establishes the named separation controls for the selected insert fixtures, not every branch/type/late-failure combination.
