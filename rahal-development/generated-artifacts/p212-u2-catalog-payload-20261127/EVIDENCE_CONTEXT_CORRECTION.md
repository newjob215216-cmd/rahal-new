# Evidence-harness context correction

No maintained check failed. Source review of the ignored receipt collector
identified that its tooling environment allowlist also applied to the first
`git diff --check` and source-manifest creation. Both exited zero, but canonical
Git inspection must use the ordinary inherited workspace context, preserving
write guards; tooling/native environment isolation is not interchangeable.

Classification: **Evidence Failure / CONFIRMED** for that harness-context
choice, not a product/test/runtime failure. Relevant live identity is bound in
`before.json`; no Git writes occurred. The ordinary-context baseline/state
collector itself was already correct and unchanged.

The original `diff-check.*`, `scoped-manifest-create.*` and first manifest are
preserved unchanged as historical instrumentation receipts. They are not the
final canonical Git-context evidence. The ignored collector was corrected to
inherit the ordinary environment for Git and the canonical manifest tool, and
will issue fresh `workspace-*` receipts and a separate manifest. This is within
the current permission to perform scoped diff/source verification; no new test,
runtime, provider or Git-write authority is inferred.

Maintained source/tests are unchanged by this correction. Their successful
results remain valid and are not rerun. Final report uses only the corrected
workspace-context Git/manifest receipts.
