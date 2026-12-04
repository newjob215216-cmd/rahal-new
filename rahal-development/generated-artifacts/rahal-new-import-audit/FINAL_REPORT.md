# RAHAL Development import — completed and remotely verified

## Final identities

| Item | Result |
| --- | --- |
| Original workspace | `/home/runner/workspace` |
| Original branch | `chore/dev-workspace-auth-hardening` |
| Original HEAD, unchanged | `ebb02547b711f38f827d9d4b3d219adad399765e` |
| Target repository | `https://github.com/newjob215216-cmd/rahal-new` |
| Imported directory | `rahal-development/` |
| Exact pushed branch | `import/rahal-development` |
| Import commit | `43eb2de59cbb8a10e3105dcbdbe6d36c19c660cf` |
| Parent / neutral target baseline | `5aaf7662f7215b4f5516ea128a13e4356ce33783` |
| Import commit tree | `281baafc122a51aa5028d7bc8caa6b8d559dd570` |
| Imported original source files | 4,911 |
| Generated import metadata files | 2 |
| Total files under imported directory | 4,913 |
| Excluded files at initial inventory | 887,335 |
| Remaining import blockers | None |

Commit message: `Import current RAHAL Development source snapshot`

The target was completely empty. The directive's explicit initialization
exception was used to create its neutral `main` with only `README.md` and
`.gitignore`. RAHAL source was pushed only to the import branch, not to target
`main`. The original RAHAL repository's Main branch was never changed.

## Manifest

The imported manifest contains source-relative path, size, and SHA-256 for all
4,911 original source files. The generated manifest and import report do not
recursively enumerate themselves.

Manifest SHA-256:

`d23511b6492adf449d43127b464359f26ee96e6a3e9e0592dc4eeb8d309d418f`

The committed `IMPORT_REPORT.md` identifies its containing Git commit by a
reproducible Git query. A commit cannot contain its own final SHA as file
content without a self-reference. This external receipt supplies the exact
verified final SHA above.

## Exclusions

| Reason | File count |
| --- | ---: |
| Installed third-party dependencies | 665,989 |
| Platform tools, browser state, caches and local configuration | 111,311 |
| Generated qualification/build reports and delivery packages | 108,470 |
| Generated build outputs and caches | 1,375 |
| Uploaded historical archives and directives | 170 |
| Private agent memory and temporary state | 19 |
| Generated native probe binary distribution archive | 1 |

Git directories were categorically excluded. Every enumerated exclusion has
a reason in `EXCLUSIONS.json`. Original excluded files and historical evidence
were preserved, not deleted.

The import includes the reviewed ignored configuration files `.replit`,
`.replitignore`, and `artifacts/rahal/expo-env.d.ts`, and all eight canonical
skills. No original source, dependency, lockfile, schema, migration, test,
configuration, filename, or module import was rewritten.

## Security and accepted whitespace exception

The final pre-commit Gitleaks 8.26.0 scan included the completed import metadata
and found 2,689 matches: 2,130 narrowly classified integrity-metadata matches
and the same 559 previously reviewed findings. The new import report introduced
no findings.

All 559 matched their exact source-bound dispositions, leaving zero unresolved
findings in that scan set. Whole-file hashes were verified before using those
dispositions. The original raw scanner exit 1 is preserved separately; it has
not been relabeled as a scanner PASS. No scanner policy, original source, or
repository allowlist was changed. No matched secret values were included in
the audit reports or tested against external services.

The staged new-directory whitespace check returned 2, with exactly the same
403 historical diagnostics across 66 files as the initial candidate.
The Owner explicitly approved preserving the exact bytes and recording these
diagnostics as an import exception. No clean whitespace result is claimed.

## Remote verification

Authenticated GitHub API responses independently verified:

- Target import branch points to
  `43eb2de59cbb8a10e3105dcbdbe6d36c19c660cf`.
- The commit has exactly one parent:
  `5aaf7662f7215b4f5516ea128a13e4356ce33783`.
- The complete, untruncated remote tree matches every local committed blob
  identity and Git file mode.
- Remote repository has 4,915 files: 4,913 under `rahal-development/`, plus
  the two neutral root files.
- Target `main` still points to the neutral baseline.
- Original RAHAL GitHub `main` remains at
  `f53eabb3c6a552b603d9d169a146281a765d2f86`.

No force push, history rewrite, PR creation, release, application deployment,
production migration, hosted-CI dispatch, live-database/R2 operation, or
production configuration change occurred.

## Original workspace preservation

After push and remote verification, all 4,911 original source files were
rehashed with zero mismatches. Original HEAD, branch, tree, raw index checksum,
refs checksum, staged diff checksum, and Git status match the original baseline.
The original workspace remains clean, and its working-diff check passed.

Raw original index SHA-256 remains:

`49e7cf5503d09919b8f4bedfcef561ceaf9b6dcc7f5475eff78a3a4f35ea8ec9`

All Git writes were confined to the explicitly authorized isolated target clone.
Only ignored audit/staging outputs were added under `generated-artifacts/`
in the original workspace.

No application suites, service restart, qualification or production activation
was performed. U2 remains OPEN; U3/U4 remain inactive.

## Earlier reports

Earlier blocked and continuation reports remain unchanged as historical
receipts. This final report and `FINAL_IMPORT_RECEIPT.json` supersede their
publication status. Their failed scanner and whitespace receipts remain valid
historical observations with the dispositions and Owner exception above.
