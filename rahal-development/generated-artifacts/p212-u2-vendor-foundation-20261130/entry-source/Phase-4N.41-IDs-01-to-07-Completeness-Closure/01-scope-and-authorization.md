# Scope and authorization

Phase 4N.41 continues only frozen IDs 01–07. The manifests were not redesigned or modified. New tests invoke `contracts40/child-manifest.cjs` directly.

Only qualification tests and these reports were added. No production, Health, schema, dependencies, retained evidence, transaction/executor semantics, authentication infrastructure or merge changes were made. No DB, PostgreSQL, native execution, HTTP or Clerk operation ran.

The frozen inventory remains unchanged with SHA-256 `7a9ef774603199ccd16f70f44d511a664395142feebaddbb5d07016ef69da016`.

**This phase is incomplete.** New separation/reference-independence and selected authority-precedence cases do not complete the required field/type, attachment or late-failure matrices. Those omissions are pure fixture defects, not native-authority blockers.
