# 03 — Disposable identity, verification and bootstrap

| Property | Required? | Source-grounded rule |
|---|---|---|
| Qualification-only email | Yes for selected existing flow | Genuine signup/email-code flow in `artifacts/rahal/app/auth.tsx:380–477` |
| Verified primary email | Yes before genuine bootstrap succeeds | Server `routes/account.ts:42–90` calls provider user lookup and requires primary address verification |
| Password | Yes for selected signup.password flow | Existing signup validates minimum 15 characters; later email-code sign-in does not require reusing it |
| OTP/email code | Yes for selected genuine verification/sign-in | Provider-delivered code, never invented or fixed by fixture |
| Specific Clerk metadata | No source requirement | Optional if provider supports it for scoped recovery; not authorization |
| Application account bootstrap | Yes | Real POST `/api/account/bootstrap` |
| Ownership/access state | Yes, callback-specific | Real database/account/configuration/entitlement state, not claims or bypass fields |

A controlled disposable verification channel is required for this selected flow. No mailbox was created/accessed. A provider-supported testing mechanism may exist externally, but none is established as approved by repository evidence; it cannot replace genuine verification by assumption. External email capability is therefore required unless a supported alternative is separately demonstrated and approved.

**Important distinction:** bootstrap requires the provider's verified primary email outside test/mock exceptions. The five write callbacks do not independently recheck primary-email verification on every request; they require authenticated identity and source-defined ownership/access/state. Do not invent a new middleware email gate or assume all existing-account route admission implies current email verification.

Transition: genuine Clerk subject → provider-verified bootstrap → local users upsert and sync_owner_state insertion (`account.ts:93–119`) → supported motorcycle creation/classification/ownership → required ride or sync state.

Bootstrap is an upsert, not proof of new creation. Independently establish run-owned fresh subject and local prior absence. Caller-supplied owner IDs and restored old-account authority are forbidden.

Legacy ride preserves global garage guard + separate ownedMotorcycle pre-preparation transaction + current access check inside create transaction (`routes/garage.ts:45–67,865–909`). Preserve replay/error ordering and every other callback's distinct authorization rules.
