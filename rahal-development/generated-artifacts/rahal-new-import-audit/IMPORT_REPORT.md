# RAHAL source import — BLOCKED, NOT PUBLISHED

## Authority and destination

The Owner requested a source-only import into
`https://github.com/newjob215216-cmd/rahal-new`, under `rahal-development/`,
using `import/rahal-development`. No refactoring, dependency changes,
deployment, release, or original-repository Git writes were performed.

Authenticated GitHub inspection returned HTTP 200. The target repository ID is
1481958967, its visibility is public, and the connected account has push access.
Its default branch setting is `main`, but its branch listing is empty.
An independent final branch listing also returned HTTP 200 and no branches.
The original origin is the distinct repository
`https://github.replit.internal/newjob215216-cmd/rahal.git`.

## Original live baseline

- Workspace: `/home/runner/workspace`
- Branch: `chore/dev-workspace-auth-hardening`
- HEAD: `ebb02547b711f38f827d9d4b3d219adad399765e`
- HEAD tree: `24ebf1f517fbd998bf83204041fc4a97ffab5f27`
- Working tree: clean; no staged, unstaged, or untracked nonignored changes.
- Tracked files: 4,909.
- Raw index SHA-256:
  `49e7cf5503d09919b8f4bedfcef561ceaf9b6dcc7f5475eff78a3a4f35ea8ec9`

The snapshot used current workspace bytes, not an older remote commit or archive.

## Isolated candidate snapshot

Temporary staging: `/tmp/rahal-new-import-pxra1vu0/rahal-development/`.
This is a separate ordinary directory, not a clone or a replacement worktree.
No Git initialization, staging, commit, remote update, or push was attempted.

Prepared source files: **4,911**, totaling **258,082,757 bytes**.
This comprises 4,908 tracked source files and three legitimate ignored files:
`.replit`, `.replitignore`, and `artifacts/rahal/expo-env.d.ts`.
All eight canonical skills are included. Existing directory hierarchy,
filenames, package manifests, lockfiles, tests, schemas, migrations, assets,
documentation, and configuration are preserved.

One tracked generated native-probe distribution archive was excluded:
`.rahal-transfer/rahal-probe-only-linux-x64.tar.gz`.
It is a generated binary distribution, not application source.

The manifest contains source-relative paths, byte sizes, and SHA-256 hashes for
all 4,911 prepared files. Generated import metadata is not self-enumerated:
neither the manifest nor this report is counted as original source.

`SOURCE_MANIFEST.sha256` SHA-256:
`d23511b6492adf449d43127b464359f26ee96e6a3e9e0592dc4eeb8d309d418f`

## Exclusions

887,335 enumerated files were excluded, with file-by-file reasons in
`EXCLUSIONS.json`:

| Category | Count |
| --- | ---: |
| Installed third-party dependencies | 665,989 |
| Platform tools, browser state, caches, local configuration | 111,311 |
| Generated qualification/build reports and delivery packages | 108,470 |
| Generated build outputs and caches | 1,375 |
| Uploaded historical archives and directives | 170 |
| Private agent memory and temporary state | 19 |
| Tracked generated native probe archive | 1 |

Original historical evidence and uploads were not deleted or rewritten.
Git internals were not traversed into the candidate. No unresolved ignored-file
classification remained in this inventory. No production environment files,
private signing credentials, database dumps, or installed dependency trees were
selected by filename. Filename policy is not a substitute for the content scan.

## Integrity and preservation

All 4,911 source files were independently rehashed in both the original
workspace and the staged candidate: **zero mismatches**.

Before/after branch, HEAD, tree, raw index checksum, refs checksum, staged diff
checksum, and Git status are identical. Source workspace `git diff --check`
returned 0. The original source, configurations, remotes, index, refs, and
history were not modified.

Only this ignored generated audit output is added to the original workspace
for delivery. It is outside the imported source inventory and Git scope.
No application tests, application startup, hosted CI, deployment, migration,
live database, R2, Guardian, or Owner launch was performed.

## Security — FAILED / publication blocked

Pinned Gitleaks 8.26.0 scanned the isolated candidate, including the three
additional ignored configuration files.

- Raw candidates: 2,689.
- Existing narrow integrity-metadata classifications: 2,130.
- **Unreviewed findings: 559.**
- Scan exit code: **1**.
- Rule breakdown: 551 generic API key, five quoted credential, two private-key
  boundary, and one private-key candidate.

Unreviewed candidates are not all confirmed secrets, but cannot be assumed safe.
Metadata-only locations and classifications are in `SECRET_SCAN.json`; actual
matched values are not included. No credential was printed, uploaded, tested
against a provider, redacted from original source, or broadly allowlisted.
The public destination makes clearance necessary before publication.

## Imported-content whitespace check — FAILED

Checking the candidate as a new directory against an empty directory using
`git diff --no-index --check` returned 3 and identified **403 existing whitespace
diagnostics across 66 files**:

- 391 trailing-whitespace diagnostics.
- Six new-blank-line-at-EOF diagnostics.
- Six space-before-tab-in-indent diagnostics.

Locations and diagnostic types, without source lines, are retained in
`WHITESPACE_DIAGNOSTICS.json`. The original working-tree diff check passing
does not establish that the complete new-directory import passes.
No whitespace was silently changed, since this is a byte-preserving source
import, not a cleanup task.

## Remote result and blockers

- Remote imported files: **0**.
- Local prepared source files: **4,911**.
- Import commit SHA: **NOT CREATED**.
- Pushed branch: **NONE**; intended branch remains `import/rahal-development`.
- Push confirmation: **NOT ATTEMPTED**.
- Target baseline/main: not created or changed.
- Original RAHAL repository: untouched.

Remaining dependencies:

1. Review and safely disposition the 559 content-scan candidates before any
   source is uploaded. Do not silently remove legitimate source or assume a
   private repository would clear the findings.
2. Resolve the byte-preservation versus imported-content whitespace-check
   conflict explicitly before editing any source bytes.
3. Only after safety clearance, initialize the empty target as authorized,
   create a nonconflicting import branch, stage only `rahal-development/`,
   commit, push that branch, and independently verify its remote commit.

No import success, clean secret scan, hosted-CI success, qualification, R3/R4/R5
acceptance, U2 closure, or U3/U4 activation is claimed.
