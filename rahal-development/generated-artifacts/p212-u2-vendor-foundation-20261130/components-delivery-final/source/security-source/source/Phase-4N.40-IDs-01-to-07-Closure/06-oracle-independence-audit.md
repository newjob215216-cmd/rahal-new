# Oracle-independence audit

## Established properties

- `cases.cjs` does not import validator definitions or row projection functions.
- Each baseline branch has an authored request, before row, branch/revision expectation and separate D/P/R literal payloads.
- `child-manifest.cjs` does not import the test harness or case file.
- The harness does not call `projection`, `definition`, `validateClassification` or the retained `bodyHash` to produce expected results.
- Tests compare typed validator results, not only “does not throw.”
- Positive tests assert that validation did not mutate input or candidate.
- Dedicated attacks assert distinct domain/publication/Y/receipt object identities and that untouched dimensions remain unchanged after mutation.
- Native-looking strings and flags do not become native evidence.
- A separate module-isolation process rejects production, DB, authentication and network module loading before it occurs.

## Shared construction still present

The test-only `manifest` formatter is shared across branches. It constructs receipt/Y/publication wrappers from case literals and a separate token-based hash implementation. The same standard Node SHA-256 primitive is used by both hash implementations.

Additional variation tests modify independent baseline candidates to author variant expectations. Attachment tests reuse a test-only literal claim witness. Y and publication both parse the independently authored P string, but receive separate objects; domain and receipt use separate D/R strings.

These are explicitly disclosed dependencies, not a claim that every expected byte is an individually handwritten literal. The validator shares neither the test formatter nor its independent hash routine.

## Audit result

The previous **84** checks establish retained component behavior only. They are not counted as ID closure evidence.

The new integration and substitution checks establish useful specific relationships, but do not resolve the remaining independent vectors in Report 05. No full oracle-completeness PASS is asserted.

No native issuance, authenticated owner context or actual concurrent traversal is proven. Source-shaped EXPECTED captures remain expected, even when internally consistent.
