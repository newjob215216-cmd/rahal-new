# RAHAL Development source import

## Source and target

- Original workspace: `/home/runner/workspace`
- Original branch: `chore/dev-workspace-auth-hardening`
- Original HEAD: `ebb02547b711f38f827d9d4b3d219adad399765e`
- Original HEAD tree: `24ebf1f517fbd998bf83204041fc4a97ffab5f27`
- Original working-tree status: clean; no staged, unstaged, or nonignored
  untracked changes at the captured baseline.
- Target: `https://github.com/newjob215216-cmd/rahal-new`
- Target visibility: public.
- Import branch: `import/rahal-development`
- Imported directory: `rahal-development/`
- Target baseline commit: `5aaf7662f7215b4f5516ea128a13e4356ce33783`

The empty target was initialized with only a neutral root README and minimal
`.gitignore`, as explicitly authorized by the import directive. Existing RAHAL
repository remotes and history were not changed. Motorcycle Competition source
is not included.

## File counts and manifest

This import preserves **4,911 original source/configuration files**, totaling
**258,082,757 bytes**, plus two generated import metadata files:
`SOURCE_MANIFEST.sha256` and this report. Total imported files: **4,913**.

The source set comprises 4,908 tracked files and three reviewed, legitimate
ignored configuration files: `.replit`, `.replitignore`, and
`artifacts/rahal/expo-env.d.ts`. It includes the eight canonical skills.
Current workspace bytes were copied; no historical archive or remote commit
was substituted for live source.

`SOURCE_MANIFEST.sha256` contains the source-relative path, byte size and SHA-256
for every one of the 4,911 original source files. Generated import metadata is
not recursively self-enumerated.

Manifest SHA-256:
`d23511b6492adf449d43127b464359f26ee96e6a3e9e0592dc4eeb8d309d418f`

No modules, imports, dependencies, lockfiles, application behavior, schemas,
migrations, or qualification state were changed.

## Exclusions

The inventory recorded **887,335 excluded files**, with these categories:

| Category and reason | Count |
| --- | ---: |
| Installed dependencies, not original application source | 665,989 |
| Platform tools, browser state, caches and local configuration | 111,311 |
| Generated qualification/build reports and delivery packages | 108,470 |
| Generated build outputs and caches | 1,375 |
| Uploaded historical archives/directives, not application source | 170 |
| Private agent memory and temporary state | 19 |
| Generated native probe binary distribution archive | 1 |

The tracked generated archive excluded from the source set is
`.rahal-transfer/rahal-probe-only-linux-x64.tar.gz`.
Git internals are excluded categorically and are not included in these counts.
Full per-file exclusion reasons are retained in the external import audit.
Historical evidence, uploads and excluded local files remain in the original
workspace; nothing was deleted to create this import.

## Security review

Pinned Gitleaks 8.26.0 inspected the candidate. The original scan reported
2,689 matches: 2,130 narrow integrity-metadata classifications and 559 findings
requiring source-level review.

All 559 were reviewed against exact source bytes:

| Source-bound disposition | Findings |
| --- | ---: |
| Non-bearer credential row identifiers | 318 |
| Structured executable test-case names | 163 |
| Integrity metadata and documented evidence digests | 58 |
| Natural-language prose | 7 |
| Explicit synthetic test credentials | 5 |
| C assignments or public signing-key/checksum filenames | 4 |
| Redaction-test PEM sentinels with no private-key body | 3 |
| Evidence property name | 1 |

Credential record IDs were not presumed harmless merely because they are
UUIDs: actual production issuance and confirmation code distinguishes the
record ID from a separate bearer secret, and the proof-producing source records
the IDs rather than that secret.

The original failed raw scan is preserved separately from the supplemental,
source-bound review. No raw receipt was rewritten as PASS. No scanner policy
or repository allowlist was changed. No matched secret value is included in
this report, and no credential was tested against a service. These checks are
not a guarantee that every possible security or privacy issue has been found.

## Owner-approved whitespace exception

The complete new-directory import has **403 pre-existing whitespace
diagnostics across 66 files**: 391 trailing-whitespace diagnostics, six new
blank lines at EOF, and six spaces before tabs in indentation.

The Owner explicitly selected **Preserve exact bytes** after reviewing this
conflict. These exact historical diagnostics are therefore an approved import
exception. The failure receipt and locations are retained. No whitespace was
changed and no passing import whitespace check is claimed.

The original workspace's own working-diff check passed because its source
working tree was unchanged; that is a separate check.

## Commit identity and external completion receipt

The import commit is the Git commit containing this report. An immutable file
cannot embed the hash of its own containing commit without a self-reference.
Resolve the exact import commit with:

```sh
git log -1 --format=%H -- rahal-development/IMPORT_REPORT.md
```

The external final import receipt records that exact SHA, its parent, manifest
verification, imported tree counts, remote branch verification, and original
workspace preservation. This report is not itself proof of a successful push;
remote verification is required before reporting completion.

## Operational boundaries

This is a source-only import, not a refactor, dependency upgrade, migration,
deployment, release, production activation or qualification. No application
suite, Guardian/Owner session, live database, provider operation or R2 call was
needed. Original GitHub Main remains protected. U2 remains OPEN, and U3/U4
remain inactive.
