# Scope and authorization

Controlling brief: `attached_assets/Pasted-MODE-BUILD-THINKING-MAX-PHASE-4N-42-TASK-COMPLETE-IDS-0_1791431618902.txt`.

This is qualification-only implementation for frozen IDs **01–07**. It is not another reporting-only pass. New executable files are confined to `.qualification/phase4n24/contracts42/`; reports and execution evidence are confined to this directory.

No production, Health, schema, dependency, authentication, executor or transaction implementation was changed. No PostgreSQL, DB, native qualification, HTTP or Clerk operation was run. No merge resolution or work on IDs 08–59 was performed.

The retained Phase 4N.40/41 fixtures and reports remain unchanged. The frozen inventory remains byte-identical:

`7a9ef774603199ccd16f70f44d511a664395142feebaddbb5d07016ef69da016`

## Bounded manifest extension

The existing child manifest remains the only calculator of child/Y/publication/receipt relationships. `staged-manifest.cjs` delegates to it rather than implementing another row calculator. The extension addresses concrete qualification defects:

1. The retained manifest cannot represent a failure after a successful domain write. A typed EXPECTED execution envelope now distinguishes statement progress and transaction termination.
2. Full upload-claim rows previously had an exact field set but insufficient physical type/constraint validation.
3. Text containing NUL could be accepted as persisted text. The extension rejects that outcome and permits the corresponding storage-failure manifest only after the retained pre-domain checks have reached the branch boundary.

Earlier authority or revision denials are not replaced by the encoding-failure rule.

**Milestone:** the full executable gate independently returns CLOSED for each ID. This is pure fixture closure, not native proof, source-review readiness or overall readiness. Native ingestion and verified native xid remain blocked.
