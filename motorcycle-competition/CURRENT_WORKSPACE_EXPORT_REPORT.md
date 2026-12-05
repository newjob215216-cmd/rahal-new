# Current RAHAL Motorcycle Companion workspace export

## Source and branch
- Actual live source: `/home/runner/workspace`; app package `@workspace/rahal`, configuration `artifacts/rahal/app.config.js` and `artifacts/rahal/app.json`.
- Original branch: `main`.
- Original HEAD: `fc53453729eea0ebcfc9372c0026cfb0576ae8e1`.
- Original working-tree status (preserved verbatim):
```
D attached_assets/IMG_1462_1789950657728.png
 D attached_assets/image_1789830552234.png
 D attached_assets/image_1789951454024.png
 D attached_assets/image_1789951463031.png
```
- Snapshot observation: 2026-12-04T21:03:22.243602+00:00.
- Repository: https://github.com/newjob215216-cmd/rahal-new.
- Export branch: `sync/rahal-motorcycle-companion-current-2026-12-04`.
- Base: `origin/integration/full-app` at `8fed650ab1b41c67ac333ba6a88064f9b5d34208`.
- Source bytes were read directly from the live workspace, not an old commit, archive, or sibling clone.
- `clean-export/` is retained only as a legitimate subdirectory present in the live source; it was not used as the source of application files.

## File-level accounting
- Eligible current workspace files: 2722.
- Current files new to the destination: 1.
- Current files changed from the destination: 0.
- Current files identical to the destination: 2721.
- Old-only files preserved unchanged: 7.
- New export metadata files: 3.
- Complete destination file count after export: 2732.
- Manifest checksum records: 2731; the manifest excludes itself.
- Current files from ignored paths: 62.
- Current nonignored untracked files: 0.
- All paths, byte sizes, SHA-256 checksums, file modes, change classifications, old-only preservation, and exclusion reasons are in `CURRENT_WORKSPACE_EXPORT_INVENTORY.json`.
- Full destination checksums, including old-only files and export documentation, are in `CURRENT_WORKSPACE_MANIFEST.sha256`.
- Previous `SOURCE_MANIFEST.sha256`, `IMPORT_REPORT.md`, and `IMPORT_EXCLUSIONS.json` are retained historical import evidence, not rewritten as current-workspace attestations.

## Source coverage (file presence and byte verification, not runtime testing)
{
  "mobileScreensAndNavigation": 32,
  "mobileComponents": 18,
  "mobileInternalServices": 117,
  "mobileContexts": 9,
  "mobileHooks": 5,
  "mobileAssets": 6,
  "androidInputs": 36,
  "iosInputs": 22,
  "backendSource": 116,
  "apiClient": 6,
  "apiValidators": 464,
  "schemaAndMigrations": 84,
  "attachmentsAndMedia": 170,
  "buttonBearingSourceFiles": 61
}

## Exclusions and security
- Individually listed excluded source/project files: 62.
- Recursively excluded subtree boundaries: 31.
- Excluded: Git internals, installed dependencies, caches/local tooling/authentication settings, disposable compiled outputs, generated native binaries, incremental state, signing credentials, a runtime-log upload, and empty probe placeholders.
- Safe ignored Android/iOS source inputs, assets/media, documentation, package/configuration files, generated API contracts, and checked-in config-plugin build inputs were included.
- No environment templates were present in the inspected eligible source; real environment/signing files were excluded.
- Targeted secret patterns cover provider keys/tokens, private keys, credential-bearing database URLs, JWTs, and assigned literal credentials.
- Zero unreviewed credential findings. Exact-path/value-hash allowlisting applies only to two previously reviewed synthetic Maps test literals.
- This is a targeted credential screen, not an exhaustive security certification or visual privacy review of every media asset.

## Preservation and verification
- Four images absent from the live source remain present unchanged in the destination. No source image was restored or deleted.
- No destination-only file was deleted; no file outside `motorcycle-competition/` was changed.
- All original source paths/bytes/modes and Git state are checked again before commit and after independent remote verification.
- Entire non-Competition repository tree, including `rahal-development/`, is compared with the base tree.
- Staging is limited to `motorcycle-competition/`.
- Only the named sync branch is pushed, without force. Main, integration/full-app, original import branches, and Development synchronization branches are not updated.
- Final verification uses a fresh independent remote fetch/clone and reads Git blobs to verify the full tree, manifest, all current source bytes, and preserved old-only bytes.
- Exact commit SHA and manifest SHA-256 are reported externally after commit/publication; self-referential hashes are not embedded here.
- No application code changes, refactoring, tests, database operations, dependency upgrades, or deployment.
