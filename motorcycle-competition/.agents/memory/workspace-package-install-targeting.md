---
name: Workspace package install targeting
description: Distinguish a workspace targeting failure in Replit package installation from actual package incompatibility.
---

An observed JavaScript package-install callback attempted `pnpm add` from the monorepo root and was rejected by pnpm's workspace-root guard. Passing a filter flag as a package token was rejected by callback validation. A subsequent ordinary pnpm workspace-filtered install succeeded without bypassing the root guard or changing the workspace layout. The original callback failure did not test native library compatibility.

**Why:** Treating the workspace-targeting error as a native SDK incompatibility would cause misleading status reports or unnecessary alternative designs.

**How to apply:** Inspect the installation failure cause before evaluating a library; target the intended package with pnpm's workspace filter rather than forcing a root install. Never claim native integration is built or tested from a successful package install alone.