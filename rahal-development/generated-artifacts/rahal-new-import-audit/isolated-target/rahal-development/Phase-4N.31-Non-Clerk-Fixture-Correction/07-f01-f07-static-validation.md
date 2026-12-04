# F-01 static preparation, F-07 safety and pure validation

## F-01

`static-binding.cjs` contains metadata only and imports no production code. It states the intended contract:

Clerk → authentication → production authorization → garage access → actual router → callback.

It separately records the actual app composition markers: Clerk invocation, development-account provisioner, sensitive rate limiter, garage guard and `/api` router. These are checked in source order using text reads. Static checks also locate Clerk getAuth identity resolution and identity-before-owner-lock in the garage guard.

The conceptual six-step contract is **not** falsely represented as six separate Express registrations: authorization also occurs within guards/handlers. Metadata preserves that distinction. The old reduced runtime binding is explicitly unsafe for qualification and remains untouched. No replacement app, HMAC path, fake auth state, production import or authenticated traversal was created.

**Authenticated traversal remains BLOCKED.**

## F-07

`prepareCase` uses Object.hasOwn for PI lookup. Complete otherwise-valid inputs using toString, constructor, valueOf and __proto__ are rejected. Only the ten own PI IDs are accepted.

## Validation evidence

- `node .qualification/phase4n24/self-check.cjs`: exit 0, completion footer, **77 pure checks**, including 50 synthetic descriptor combinations.
- `node --check` for each fixture `.cjs`: success; parsing only, no evaluation.
- `git diff --check`: success.
- Pure import-cache check confirms only the eight named pure fixture modules were evaluated.

The suite covers all 15 requested adversarial categories, including the six independent-state distinctions, JSON fidelity, inherited IDs, actor separation, identity/role/status mismatches, wrong matrix/domain assignment and duplicate accounting context.

No full application build, TypeScript runtime import, DB/native/PI/callback execution or middleware request occurred. Logs are in evidence/pure-checks.log and evidence/syntax-checks.log. These checks are not the separate mandatory source review.
