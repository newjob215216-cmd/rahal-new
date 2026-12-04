# A40.7 source and changed-path evidence — U2 remains OPEN

**This is not the requested complete P2.12 delivery. SOURCE COMPLETE=false.
Only U1 is closed (25%); U3/U4 remain inactive.**

## Baseline
Preserved live descendant `30711add363297fd1da7f76860d9a716ce73d331` on `chore/dev-workspace-auth-hardening`.
Its 281-file source matched A40.5 `626d00f27706564125be2d0eb722f58cac78a76a0f360e0acce12d1d2ec94ddb` exactly.
Final source: `4e37d629169a6c99d5d8daa3be925371e1df09faad0f842bf5b53f9f639b3bdb` (291 files).
All 21 changed/new files are included; changes are uncommitted.

## Implemented production changes
- Removed null-host VFS registration and kept Reader loading separate from host authority.
- Separated object reservations from operation tickets and SHM grants from MAIN.
- Added per-connection reference deltas, monotone SHM extent, flag propagation,
  reacquisition after verified unmap, and uncertain-close slot retention.
- Corrected C truth-value handling and verified ordinary SQLite lock contention.
- Added same-transaction preflight of all 86 catalog projections before observation output.
- Fixed capture workspace lifetime across all UDFs; one bounded native workspace, no state heap fallback.
- Bound a single exact SQLite API table without later concurrent pointer reassignment.
- Preserved permanent-load success when installing the retained cleanup UDF.
- Bound new native catalog headers in production build manifests.
- Added the explicitly authorized one-shot user-mode-only COW route, without device fallback.
- Expanded the production allocation inventory's missing SQLite/N-API creator coverage.

## Evidence and limitations
The final focused receipt and raw logs are included. Real same-engine file-backed
WAL exercised the production VFS wrapper, but its host grants were explicitly
synthetic test callbacks, NOT installed production Guardian/provider authority.
The actual physical observation binary, comparison, source identities, compiler
stack-usage output and original/current allocation-site reconciliation are included.
Resource matrices retain UNKNOWN rather than invented maxima.

The distinct user-mode-only UFFD attempt returned EPERM. It was not repeated.
The absent device was not retried. This provides no COW proof.
Full U2 acceptance was not run because source is incomplete.
No provider request or support submission was made.

## Unfinished requirements
Authenticated Guardian VFS transport/selection, positive metadata reserve/verify,
all ten actual storage lifecycles, full Guard Catalog and useful trusted Scratch
Inspector integration, all-site semantic finite accounting, all actors/loaders/
mapping/COW, and final mandatory acceptance remain incomplete.
The full canonical LOCKSTEP and Owner Decision Register were not located.
No claim is made that all remaining work is external or that independent work is exhausted.

## Preserved boundaries
Protected 4256, Health 113,
historical 8293, and retained A40.3
103 pins all match.
No commits, pushes, branch/HEAD changes, Main promotion, configuration/dependency/
secret changes, API/workflow restarts, deployment, migrations, live databases or R2.
The preserved file/VMA device mismatch is not normalized or waived.

## Prior failed checks retained
The first baseline lookup used the wrong ZIP member prefix and was corrected before
source edits. A new real-WAL check initially failed; raw failures and native debug
receipts remain included. They are not acceptance receipts. The final focused
receipt must be read separately from those failed development checks.
