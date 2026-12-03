---
name: Expo prebuild manifest rewrite
description: Preserve the workspace manifest when validating native config-plugin changes.
---

Expo prebuild with `--no-install` can still rewrite package.json by moving
existing Expo, React, and React Native entries from devDependencies to
dependencies. `--no-install` does not mean "leave the manifest untouched."

**Why:** A clean Android prebuild validation made unrelated manifest edits
that would have broken the existing frozen lockfile and expanded a targeted
native configuration fix.

**How to apply:** After running clean prebuild for validation, inspect the
tracked diff immediately and remove only its unrelated manifest changes
before running a frozen install. Do not mistake generated Android changes
for persistent source; keep the config plugin as the source of truth.