# Exact approved historical correction: provenance and fresh validation

## Authority

The Owner explicitly authorized only removal of the obsolete pg annotation,
preservation of original bytes and failed receipts, fresh historical compiler
validation, emitted-code equivalence and an updated source/provenance manifest.
No Native Qualification or U2 closure was authorized.

Existing procedures used: owner-authority, baseline-and-git-integrity,
rahal-dev-loop and independent-verification. No additional agents or tasks.

## Live reconciliation and exact source delta

At the beginning of this batch the working tree was clean. The live HEAD was
already `e6002e950e4198171741820c1535d6b6e2f4fd0a`, parent
`53614a1da17d39da4a08932929c8499043fb9c61`, on branch
`chore/dev-workspace-auth-hardening`.

That existing commit contains exactly the one approved fixture-line removal.
Its subject refers to an unused import, but the actual inspected diff removes
only the annotation; the pg import is retained. The commit and all newer live
source were preserved. No duplicate source edit or commit was made.

Original frozen SHA-256:
`d674ae486065b363aefa02b4e6b210611608d3394bfb8947df2282c93d2bf83a`

Approved maintained descendant SHA-256:
`503f5407e31a263b0df5784efad6e8cbfcc6a9181c693c5872ae19e4d1752006`

The independent byte comparison requires that the annotation occur exactly
once in the original and that removing precisely those bytes produces the
entire current file. Both Git parent/current blobs match the preserved
original/current bytes. The resulting unified diff is EXACT_APPROVED_SOURCE.diff.

## Documentation and source manifest

Only these two repository paths changed in this batch:

- `docs/engineering/HISTORICAL_HEALTH_COMPILATION.md`: replaced the obsolete
  unresolved-blocker section with original-versus-descendant provenance,
  explicit exception, hashes, validation meaning and preserved evidence policy.
- `docs/engineering/HISTORICAL_HEALTH_SOURCE_PROVENANCE.json`: new versioned
  manifest binding source identities, original archive, compiler inputs,
  the observed existing commit, authority, equivalence and gate limits.

No additional line in the fixture changed. Historical source manifests were
not overwritten. Fresh before/after manifests bind the current descendant.
The full working change diff includes the newly added manifest separately
from the historical original-to-descendant source diff.

## Commands and exact results

- `pnpm --filter @workspace/api-server run typecheck:historical-health`
  — exit 0; `[historical] 2 root files; 0 diagnostics`.
- `node generated-artifacts/historical-provenance-20261125/verify-source.mjs`
  — exit 0. Exact one-line diff and unchanged other fixture bytes verified.
  Actual TypeScript version 5.9.3. Compiler script, API config, qualification
  DB declaration and pnpm lockfile hashes all match the previously verified
  evidence. No compiler hooks, virtual source replacement, diagnostic filtering,
  exclusions or new suppressions were installed.
- Comment-free emitted JavaScript — byte-identical under the same
  ES2022/ESNext/removeComments/no-source-map comparison as the prior study.
  SHA-256:
  `b89074368047727cb22bd9b6ca258630513d87c3eee1e489549b6f19189380ef`.
- `python3 -B generated-artifacts/historical-provenance-20261125/record.py after`
  — exit 0. Compared 4,734 before and 4,735 after eligible source entries:
  only the two provenance documentation paths differed. Checked all 1,538
  files in the three prior evidence directories; their SHA-256 values were
  unchanged, including original failed receipts and delivery archives.
- `git --no-optional-locks -c core.fsmonitor=false -c core.untrackedCache=false -c diff.autoRefreshIndex=false diff --check`
  — exit 0, no output. New JSON manifest parses in the source verifier.
- Independent system `sha256sum` results recorded in source-sha256sum.log.

TS2578 is resolved in the actual historical program without suppressing any
other compiler diagnostics. This check executes no fixture, SQL or application.
The new results apply to the maintained descendant only. Original failed
receipts remain original failures and have not been relabeled.

## Preservation and evidence limits

The original historical before-image and archived evidence remain unchanged.
An additional checksum-bound original copy and checksum file were sealed
read-only (0444). The new delivery ZIP is also read-only and independently
checksum-bound. This is append-only historical preservation within the
workspace; hardware-enforced WORM/immutable storage is not available or claimed.

HEAD, branch, tree, local refs, index checksum, staged contents and staged diff
were unchanged throughout this batch. No staging, commit, push, fetch, reset,
restore or history rewrite. Remote refs were not queried; no new GitHub
synchronization claim is made.

No Health calculation, SQL, database behavior, lock, retry, migration, canonical
history, application or qualification code changed. No database/provider
operation, service restart, deployment, test suite or native qualification.
Only the requested compile-only checks were executed.

Status: source delta verified, historical compilation PASS, equivalence PASS,
provenance updated, original receipts preserved. U2 OPEN; U3/U4 NOT ACTIVATED.
There is no remaining blocker for this exact correction. No broader application,
account-deletion completion, native acceptance or unit-closure claim is made.
