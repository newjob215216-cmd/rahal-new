---
name: Standalone artifact builds
description: Difference between managed workflow environments and ad hoc shell builds
---

An ad hoc shell build does not necessarily inherit the environment injected into an artifact's managed development workflow. Supply required non-secret service configuration explicitly when invoking a build outside its workflow, and distinguish missing build configuration from a source-code failure.

**Why:** A standalone web build failed twice on missing configuration even though the development preview was running; the same unchanged source built successfully once the service's required environment was supplied.

**How to apply:** Before diagnosing a standalone build failure, check the artifact's run configuration for mandatory build-time variables and set only the non-secret values needed for that command. Never copy or print secrets into shell output.