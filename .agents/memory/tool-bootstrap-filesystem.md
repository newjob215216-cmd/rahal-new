---
name: Tool bootstrap filesystem boundary
description: Avoiding cross-filesystem rename failures in temporary tool downloads.
---

Use an existing ignored workspace temporary directory when a tool bootstrap
renames a downloaded executable into workspace cache.

**Why:** The isolated runtime can mount `/tmp` separately from the workspace;
an otherwise verified download then fails with `EXDEV` during rename.

**How to apply:** Set `TMPDIR` for that bounded bootstrap to workspace-local
scratch before starting Node. Do not bypass checksum validation or patch
preserved source merely to accommodate the temporary filesystem boundary.
