# Disposable options

“Supported” below distinguishes existing source support from an actually provisioned disposable environment.

| Option | Middleware/order | Production semantics | External infrastructure / credentials | Repository support / feasibility | Required proof |
|---|---|---|---|---|---|
| A: local documented disposable Clerk configuration | Would need unchanged full app | Must remain unchanged | No demonstrated local issuer; cannot assume credential-free | NOT CURRENTLY FEASIBLE: no local documented mechanism found; HMAC route tests are not Clerk | Exact supported issuer/configuration contract and native-free auth evidence without invented keys |
| B: fixture-only bootstrap supplying supported context | Full app can preserve order | No production edits; signed HMAC identity is an existing test branch, but is not Clerk-derived ownership | Still needs legitimate Clerk configuration; not self-contained | Existing HMAC support is partial only. Passing signed-out Clerk then HMAC auth is not proof of the requested unsubstituted authenticated chain | Show actual Clerk-created state, downstream identity provenance and explicit scope approval for any test-only identity branch |
| C: dedicated disposable Clerk development environment | Full app and real Clerk ordering can be retained | No production semantics change if test identity override is absent | Requires dedicated external instance, genuine configuration, disposable users/session issuance and lifecycle control | Generic actual Clerk integration exists; dedicated disposable tenant/bootstrap not found in repository/configuration. Conditional feasible design, not an available capability | Genuine dedicated issuer, isolated user/session, matching DB ownership, actual middleware/access path, no workspace data/credentials and controlled service traffic |
| D: middleware bypass | No | Changes tested path/security boundary | Irrelevant | REJECTED | Cannot qualify fidelity |
| E: fake credentials or workspace credential reuse | Superficial execution is not legitimate fidelity | Invalid evidence or violated isolation | Forbidden credentials/substitutes | REJECTED | Cannot qualify isolation |

## Smallest defensible recommendation

Use C with a later qualification-only bootstrap for the unchanged app, a nonsatellite dedicated development instance, actual disposable session identity and PHASE1_TEST_AUTH_SECRET absent. This avoids production changes, custom issuers, fabricated req.auth and host-generated dummy-key tricks.

It is larger than merely getting Clerk to return signed-out, but supplies the full authenticated owner chain required by the brief. No external resource is created, selected or authorized now. If no dedicated legitimate environment is obtainable, classify the path NOT CURRENTLY FEASIBLE rather than changing production authentication.
