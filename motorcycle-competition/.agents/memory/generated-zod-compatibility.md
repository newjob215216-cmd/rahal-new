---
name: Generated Zod compatibility
description: Non-obvious validator repair required after API client generation in this workspace.
---

After regenerating API clients, inspect generated Zod validators for Zod 4-only primitive helpers and convert them to their Zod 3 equivalents before running the library build.

**Why:** The generator currently emits helpers such as top-level email and integer validators, while the installed workspace version is Zod 3. Regeneration silently restores incompatible output and breaks the shared-library typecheck.

**How to apply:** Any time the OpenAPI specification is regenerated, run the shared-library typecheck and repair only the generated incompatible primitive expressions before continuing.