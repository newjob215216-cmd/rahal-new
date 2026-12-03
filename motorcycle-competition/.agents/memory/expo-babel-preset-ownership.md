---
name: Expo Babel preset ownership
description: Why the Expo app must own the Babel preset it names in its config.
---

With pnpm isolation, the Expo app must directly declare the Babel preset named by its Babel config. Expo carrying the preset transitively is not enough to make it resolvable from the app workspace in a clean EAS release bundling task.

**Why:** A local release export succeeded while a clean standalone Android EAS build failed to construct the transformer with `MODULE_NOT_FOUND`. The app-level resolver could not find the preset before it was explicitly declared, even though Expo had installed a compatible copy transitively.

**How to apply:** Match the preset version required by the installed Expo SDK, make it a direct app workspace build dependency, update the pnpm lockfile, and verify with a frozen install, app-scoped resolution, and release-mode JS export before another cloud build. Do not change map or native profile selection to work around a Babel dependency failure.