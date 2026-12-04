# 02 — Route/auth gate and source inspection

## Reviewed repository boundaries

| Boundary | Source evidence | Disposition |
|---|---|---|
| Retained executor binding | `.qualification/phase4n9/bind-production.ts:1–8` exports pool, sql and runD1Transaction; no routers | Cannot execute any of the five HTTP callbacks |
| Retained native invocation | `Phase-4N.17-N10-COMMIT-Native-Qualification/evidence/invocation.cjs:23–38` imports the executor bundle and attaches its transport fixture | Earlier native transaction evidence does not establish route traversal |
| Older route runner | `.qualification/phase4n/runner.cjs:123–136` uses reduced Express/router composition and signed test headers | Not an approved replacement for the required route/auth boundary |
| Adapted older runner | `.qualification/phase4n7/runner.cjs:14,48–54` retains reduced app and HMAC test headers | Same limitation; not used |
| Five-route adapter | `.qualification/phase4n24/bind-production.ts:22–41` mounts routers and exposes signed test headers | Explicitly unapproved |
| Binding adjudication | `.qualification/phase4n24/README.md:50–55`; `static-binding.cjs:3–18` | Authenticated traversal remains blocked; static ordering is not approval |

The phase4n24 README's old blanket execution prohibition is superseded only by the new brief's bounded authorization. Its identified adapter defect is expressly preserved by that same brief.

All five endpoints exist in source, but source existence is not an admissible executable route/auth binding. No alternative approved callback-capable runner was identified among the retained runner/binding paths inspected.

**All five stop at BLOCKED — UNAPPROVED ROUTE BOUNDARY.** No fake credentials, new authentication mechanism, or direct-callback bypass was introduced.
