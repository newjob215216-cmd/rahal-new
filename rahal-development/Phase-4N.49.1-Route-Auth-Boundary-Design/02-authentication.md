# 02 — Real authentication and mechanism classification

`app.ts:181–211` invokes Clerk middleware with publishable-key resolution using the request/proxy host. `authenticatedUser.ts:10–26` returns the authenticated Clerk subject except for explicit development mock and signed-test branches. Missing identity produces route-level 401 responses.

The client already uses Clerk `useAuth().getToken()` and installs that token getter (`artifacts/rahal/app/_layout.tsx:359–425`). The proposed campaign uses a genuine provider-issued session bearer through that existing authentication mechanism. Do not mint JWTs, assign `req.auth`, fake sessions, replace getAuth, or mock provider verification. Provider issuer/signature/session validity and request-host expectations remain the SDK's responsibility; no custom JWT claim contract is invented here.

Read-only management metadata reports **managed**. This identifies management, not approved disposable users, valid sessions, access to provisioning, or successful runtime verification. No credential values were read. Official documentation consulted confirms separate Development and Production user/session stores; this does not authorize using an arbitrary existing development user.

| Mechanism | Classification | Selection |
|---|---|---|
| Existing genuine Clerk production authentication implementation | EXISTING AND APPROVED | Preserve its source semantics; this is not approval of a qualification harness |
| Reduced signed-HMAC route adapter | EXISTING BUT UNAPPROVED | Rejected |
| Repository development mock bearer/provisioner | EXISTING BUT UNAPPROVED | Rejected for qualification; skips Clerk and provisions a fixed mock account |
| Import unchanged full app behind a private disposable launcher | FIXTURE-ONLY EXTENSION | Proposed after auth readiness and import-side-effect review |
| Genuine disposable users/sessions in an authorized nonproduction Clerk environment | EXTERNAL AUTH INFRASTRUCTURE REQUIRED | Required dependency; existing managed Development infrastructure may suffice, but provisioning/cleanup permission and method are unestablished |
| Hand-built token, injected identity or mocked Clerk session | NOT FEASIBLE | Violates this brief |
| Modify production auth to add qualification credentials | PRODUCTION CHANGE REQUIRED | Excluded and unnecessary for the proposed path |

No unapproved mechanism is selected as executable. Existing platform infrastructure is not the same as an approved disposable identity lifecycle.

Request contract for the proposed caller: genuine provider session in `Authorization: Bearer <session-token>`, JSON body with the real route's fields, and a host/origin accepted by the unchanged application. No custom ownership or epoch claim is an authentication credential. Do not transmit the signed-test headers or mock bearer. Exact provider token verification/network/host readiness remains a later feasibility check, not a result of this source inspection. See `app.ts:142–160,181–219` and `authenticatedUser.ts:11–24`.

The managed-status observation above is retained prior evidence, not a management query repeated in this refresh. The existing implementation's approval does not extend to any particular account, session, launcher or execution.
