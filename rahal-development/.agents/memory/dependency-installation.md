---
name: Dependency installation preservation
description: pnpm reinstalls can remove existing tools before discovering incomplete offline inputs.
---

Do not assume an offline pnpm reinstall preserves the existing installation if it fails.

**Why:** A frozen offline install recreated node_modules before discovering an uncached tarball, leaving command executables unavailable until a separately logged online installation completed.

**How to apply:** Establish dependency/cache readiness before dependent checks. Stop the check batch on installation failure; retain that failure as dependency evidence rather than treating subsequent missing-command failures as application results. Review transitive peer bindings as well as direct versions when changing a workspace dependency.

Treat even a prefetch command as potentially destructive to the current modules
directory; do not assume its name guarantees read-only preparation.

**Why:** pnpm fetch requested removal of the existing modules directory before
prefetch could complete.

**How to apply:** Prefetch into a fresh ignored modules/virtual-store directory
while using the existing content-addressed store. Only replace the live modules
links after the required inputs are cached. Do not force the original removal
prompt merely to prepare that cache.

Do not use an unconstrained workspace dependency re-resolution to expose an already-locked type dependency.

**Why:** A package-manager add can rewrite unrelated compiler peer bindings before failing to fetch an uncached package, even when the requested version is already installed.

**How to apply:** Preserve the exact pre-operation lockfile, inspect the entire resulting diff, reject unrelated peer changes, and validate the minimal importer change with a frozen installation. If the installed store differs from the active default, use the existing store for that command only; do not change global configuration or recreate the installation to accommodate the default.
