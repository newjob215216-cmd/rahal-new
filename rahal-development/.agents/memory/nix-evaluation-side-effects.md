---
name: Nix evaluation side effects
description: Why offline Nix evaluation is not a guaranteed non-mutating capability probe in this workspace.
---

Do not classify an offline Nix evaluation command as non-mutating merely
because the expression is pure or it does not install a package.

**Why:** The available Nix binary attempted an automatic internal store-schema
migration before evaluating a version expression, then failed creating its
store directory with Permission denied. The failed evaluation did not prove
whether any internal store initialization had already occurred.

**How to apply:** For preservation-sensitive work, use existing file metadata
and the binary's version output first. Do not retry the failed store operation,
change permissions or initialize another store to bypass the boundary. If Nix
execution is separately authorized, account for internal store writes as well
as project configuration and workflow side effects. Keep the failed raw result;
do not claim read-only success from the command's intended purpose.
