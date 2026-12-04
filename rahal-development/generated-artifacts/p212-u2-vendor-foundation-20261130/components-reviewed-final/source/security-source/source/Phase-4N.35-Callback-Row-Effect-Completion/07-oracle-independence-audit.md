# Oracle-independence audit

This is the requested fixture self-validation, not the prohibited later source-review gate.

## Confirmed separation

- Positive rows are literal fixtures in row-effect-check.cjs; they do not import recipe builders.
- Receipt expected keys are five explicit callback/key pairs. No validating key helper generates their expected keys.
- The test envelope helper assembles caller-authored literals; production recipe functions are not shared with it.
- Result assertions compare complete semantic classification objects, including expected operation and nativeProofVerified:false.
- Per-effect candidates are derived inside callback-specific recipes. Unknown callback/effect pairs have no fallback.
- Exact top-level field checks and JSON validation reject unknown, inherited, hidden and symbol properties.
- Object spreads in recipes start from explicitly checked projections. Profile patches use a five-field allowlist. This does not establish complete typing of every baseline value.
- Domain checks never accept transaction count, xid, source labels or a caller-supplied native resolver as proof.
- Existing native producer boundary and verified xid behavior remain untouched and blocked.

## Defects still preventing readiness

1. The new projection list is declared by the caller; the validator does not reconstruct all required effects from a complete callback input/baseline.
2. Publication headers abstract multiple physical rows and omit payload derivation. Treating them as complete Y effects would be a permissive shortcut.
3. Receipt response expected content is independent test input, not a callback-result oracle.
4. Many branch recipes lack independent positives and semantic negative tests.
5. Shape checks on selected before rows do not comprehensively type and relate every field.
6. Legacy domain-matrix expectations do not automatically use the new typed path.
7. Repeated envelope mutations are not substitutes for independent branch-level tests or operation-path fault injection.

Consequently, generator independence for the literal tests is **not** sufficient to approve whole-callback oracle completeness.
