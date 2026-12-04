# Preserved negative-control failure — before running the corrected source

The first execution deliberately projected the immutable before-image of
`storeOwnership.node.ts` into the existing maintained test's source reader.
No live source was replaced. The command, complete stdout/stderr, exit status
and source bindings are in `baseline-negative-control.*`.

Observed: exit 1; seven selected new regressions executed, zero passed, seven
failed. All seven failures were assertions that registered cleanup/completion
should have occurred once, but actually occurred zero times.

Proven source cause: the original `lstatSync` is outside `withOwnedStaging`'s
try/catch, after the native creation callback. Therefore the injected first
stat failure cannot reach its existing cleanup path. These are controlled
callbacks over actual extracted declarations, not a native filesystem,
Guardian-process, SQLite, provider, or real lease-release witness.

This was an intentional baseline negative control, not a current-source
acceptance failure or a reason to alter assertions/budgets. Preserve this
receipt unchanged. Next, execute the corrected live declarations once with
the existing mock-only boundary and no baseline overlay. No test weakening,
runtime change, pin change or provider operation is needed.
