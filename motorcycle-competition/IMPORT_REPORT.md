# Motorcycle Competition source import

## Provenance and destination
- Source workspace: `/home/runner/workspace`
- Source branch: `main`
- Source HEAD: `fc53453729eea0ebcfc9372c0026cfb0576ae8e1`
- Source working-tree status: clean (no staged, unstaged, or nonignored untracked files).
- Ignored native source/configuration files were inventoried and included where safe.
- Target: https://github.com/newjob215216-cmd/rahal-new
- Import branch: `import/motorcycle-competition`
- Parent/base commit: `43eb2de59cbb8a10e3105dcbdbe6d36c19c660cf` (`import/rahal-development`).
- Initialized main observed at: `5aaf7662f7215b4f5516ea128a13e4356ce33783`.
- The Development import is not in main; this branch therefore starts at the Development import to preserve its full tree.
- Commit SHA: the enclosing commit is identified by `git log -1 --format=%H -- motorcycle-competition/IMPORT_REPORT.md`; its exact SHA is reported in the independently verified delivery report. A commit cannot embed its own SHA.

## Snapshot and exclusions
- Original source files imported byte-for-byte: 2725.
- Generated import documentation: 2 files (this report and `IMPORT_EXCLUSIONS.json`).
- Checksummed files: 2727; includes source plus the two import documents.
- Manifest file: `SOURCE_MANIFEST.sha256`, excluded from its own checksum list.
- Total imported files including manifest: 2728.
- Individually excluded project files: 62.
- Recursively excluded directory boundaries: 31. Internal dependency/cache/Git file counts are not claimed as individually inventoried project files.
- Full exclusion paths, subtree scopes, and reasons: `IMPORT_EXCLUSIONS.json`.
- Every tracked source path is accounted for by an imported checksum or an individual exclusion entry; cache/dependency/Git subtree contents are recursively excluded by boundary.
- Individual exclusion reason totals: {"Agent asset metadata; project documentation retained": 1, "Empty historical probe/archive placeholder; no source bytes": 2, "Generated build output, dependency output, or temporary cache": 8, "Generated build output; checked-in config-plugin build inputs retained separately": 36, "Generated native prebuild binaries": 2, "Generated state, runtime log, or packaged build": 11, "Private key, signing credential, or certificate": 1, "Uploaded runtime log; excluded for private-data safety": 1}.

## Integrity and security
- Every copied source file was SHA-256 compared against the current original workspace.
- Package manifests/lockfile, application source, tests, fixtures, schemas/migrations, configuration, source assets, documentation, and safe ignored native project inputs were retained.
- Intentionally checked-in generated API contracts and config-plugin build inputs were retained; ordinary compiled output was excluded.
- Historical clean-export source remains in its original directory; no old commit was substituted for current source.
- No source edits, refactoring, import rewrites, dependency upgrades, tests, migrations, database access, or deployment.
- Source exclusions include credentials/signing material, runtime logs, dependency installs, caches, ordinary build output, and empty probe archive placeholders.
- Secret scan: purpose-built patterns for Google/GitHub/AWS/Stripe/OpenAI/Clerk secrets, private keys, database credential URLs, JWTs, and assigned literal credentials; zero unreviewed findings. Two identical synthetic test literals in the Maps configuration tests were reviewed and allowlisted by exact value hash and file path. This is not a claim of exhaustive security assurance.
- Before commit: verify manifest, source preservation, Development subtree, staged paths, and `git diff --check`.
- `git diff --cached --check`: FAIL (exit 2), inherited unchanged source whitespace: 58307 diagnostics in 240 files. No whitespace edits or check suppression were performed; byte preservation takes precedence over normalization in this source-only import.
- After push: independently fetch remote objects and verify commit, parent, entire recursive tree, all file counts/hashes, and unchanged remote main/Development refs.

## Limitations
- Dependency installs, compiled outputs, private configuration, and signing material are intentionally not portable in the snapshot; restore them through normal trusted provisioning/build steps.
- Existing application behavior and build/test success are not newly qualified by this source-only import.
- The manifest's own SHA-256 and final commit SHA are supplied in the final external verification record, avoiding self-reference.
