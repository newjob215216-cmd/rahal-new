---
name: pnpm cold-install script policy
description: Why EAS dependency-script approval must be checked with a cold install.
---

A warm pnpm install may say the lockfile is current while a clean EAS build
fails on lifecycle scripts. Review the actual postinstall bodies and test
the script policy with a forced clean installation before concluding the
cloud install is fixed. Informational postinstall banners need not run merely
because their packages are runtime dependencies.

**Why:** A warm workspace skipped dependency installation entirely, while a
fresh install revealed blocked transitive scripts. Explicit denials remained
blocked on the pnpm version in use but still produced warnings; forcing
strict dependency-build errors also rejected those deliberately denied
scripts.

**How to apply:** Match the pnpm version used locally and in EAS. Allow only
reviewed build-critical scripts, explicitly deny unnecessary ones, preserve
the frozen lockfile, and distinguish a warning for a denied script from an
error or an executed script. Do not turn on blanket script execution.