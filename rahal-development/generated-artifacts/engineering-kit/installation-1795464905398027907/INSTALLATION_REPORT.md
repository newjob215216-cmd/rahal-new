# Engineering kit installation report

## Scope and authority
Owner approved “Adapt and install” after the read-only compatibility review.
Only instructions, templates, the manifest utility and tooling tests were installed.
The original uploaded kit and all preexisting tracked files were preserved.

## Adaptations
- Direct-Main workflow retained; no task branch, worktree or PR requirement.
- Six canonical project skills; six GitHub navigation references, no duplicated procedure bodies.
- Historical continuity updated to A40.22, explicitly requiring live reconciliation.
- CI remains unconfigured and unauthorized by this installation.
- Manifest uses optional-write-suppressed Git; no remote contact.
- Exclusive new outputs, ignored-path requirement, branch/HEAD/tree/index identity,
  redacted remotes, file mode/kind/content comparison and explicit exclusions.
- Canonical skills remain Git-ignored under the existing policy, without changing it.
  Their actual contents are included in this package and scoped snapshot.

## Checks
- Final tooling-only regression suite: 16 passed.
- Actual installed-kit snapshot: 21 files; verify exit 0, exact scoped match.
- Git diff --check and per-new-file no-index whitespace checks: no findings.
- Skill metadata and every GitHub canonical-reference target validated.
- Branch, HEAD, tree and index SHA-256 match entry; no preexisting tracked changes.
- Fifteen new files visible to Git; six canonical skills ignored, as documented.
- Earlier unscoped collection refused the 256 MiB budget; that log is retained.
  The successful scoped collection is explicitly kit-only, not application qualification.

## Unrun / unchanged boundaries
No application tests, SQLite opens, Guardian/Owner launch, provider/R2/network calls,
full API typecheck, qualification, API restart, configuration/lockfile changes,
commits, pushes, migration, deployment or Main promotion were performed.
U2 closure was not assessed or advanced. Last reported U2 OPEN and U3/U4 inactive
remain historical continuity, not a newly issued acceptance receipt.

## Archive contents
Actual installed sources, full additions-only diff, per-file hashes, ABSENT
before-image records, command logs including the budget refusal, scoped manifest,
entry/ending identities and preservation checks. No application snapshot or secrets.

## Known limits
This is a quiescent scoped working snapshot, not an atomic filesystem snapshot.
Credential filename exclusions cannot identify arbitrary secrets stored under
unrecognized source names. The source budget is enforced, not silently expanded.
