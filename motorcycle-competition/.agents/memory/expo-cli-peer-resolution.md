---
name: Expo CLI peer resolution
description: Distinguish an isolated CLI module-resolution failure from an Expo Router version mismatch.
---

For an Expo Router module-not-found error seen only during tunnel startup,
verify the subpath from the installed router server's resolution context and
launch the project-local Expo CLI before changing versions. A temporary CLI
installation may not see the project's peer dependencies. An external
failure report by itself does not establish that this was the exact cause.

**Why:** The reported missing Router subpath existed, loaded from the
project's router server context, and the installed CLI maintained a healthy
tunnel. Upgrading Expo packages without a reproduced version mismatch would
have risked the frozen mobile dependency set.

**How to apply:** Prefer the project's installed CLI for tunnel runs, check
the required peer import from the server's own directory, and distinguish
an observed healthy tunnel from any unverified physical-device behavior.