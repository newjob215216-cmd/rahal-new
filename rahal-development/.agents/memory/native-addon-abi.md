---
name: Native addon ABI qualification
description: Qualifying Nix-built shared addons against the frozen official Node runtime without changing its approved libraries.
---

Native shared addons must actually load under the approved official executable and command-scoped support library; successful compilation alone is not qualification.

**Why:** The Nix GCC 16 toolchain emitted GNU2 TLS references requiring `GLIBC_ABI_GNU2_TLS`, which the official Node process's libc did not provide. The addon built successfully but failed at `dlopen`. This was separate from the approved GCC 12.2 libatomic identity and did not justify replacing either Node or its libraries.

**How to apply:** For the x86-64 TLS-using inspection addon, select the traditional GNU TLS dialect in its build command (`-mtls-dialect=gnu`). Check ELF version requirements and perform real N-API loading with the frozen executable and only its approved command-scoped `LD_LIBRARY_PATH`. Do not silently change runtime/global environments or introduce replacement libraries to make a compile-only check look successful.

The retained approved Node runtime's `--check` path parses TypeScript source
without stripping its type syntax.

**Why:** A changed-wrapper syntax check rejected an existing `type` import;
the exact retained runtime source confirmed that check_syntax reads and parses
the raw file.

**How to apply:** For syntax-only checks use the already-installed TypeScript
compiler's syntactic diagnostics without executing the application. Label
transpilation/syntax checks separately from actual typechecks.
