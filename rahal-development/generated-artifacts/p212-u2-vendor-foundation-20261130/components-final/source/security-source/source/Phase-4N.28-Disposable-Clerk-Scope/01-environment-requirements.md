# Minimum disposable environment

**ADDITIONAL OWNER AUTHORIZATION REQUIRED**

This is a resource boundary proposal, not provisioning or qualification approval.

| Resource | Minimum scope and source basis |
|---|---|
| Isolated Clerk development instance | One dedicated disposable issuer for one separately authorized campaign. Not the production or workspace instance. The installed middleware consumes genuine Clerk configuration; the repository has no supported local issuer |
| Publishable configuration | Genuine development publishable configuration belonging to that instance. app.ts:181–186 and installed shared keys.js:49–54 use the development fallback directly; host-derived configuration is not a substitute issuer |
| Secret configuration | Genuine instance secret. Installed backend 3.16.13 index.js:7484–7498 requires it for the unchanged acceptsToken="any" path, even before no-token processing |
| User and session | One disposable user/session is the minimum positive authenticated-owner path. Recommend an initial ceiling of two users/two sessions to include a genuine other-owner denial control; additional lifecycle identities require enumerated approval |
| Organization/custom metadata | None demonstrated necessary by authenticatedUser.ts, garageAccess middleware/lib, or the five callback handlers. Do not provision organizations, roles, metadata or custom JWT claims merely for fixture convenience |
| Host | Pinned disposable app Host, no uncontrolled forwarded host; genuine instance configuration. No production hostname, custom-domain/DNS change or satellite setup is demonstrated necessary |
| Connectivity | Dedicated instance session issuance/management and any required official SDK API/JWK service. Exact endpoints and provider setup mechanism must be confirmed before provisioning; do not assume all requests are offline |
| Local database | Separate future disposable database with real schema and matching owner IDs. It is not created by external-auth authorization and is not accessed in this phase |
| Lifecycle | Time-bounded ownership, credential handling, revocation and destruction authority must be approved together before creating resources |

The existing integration provides the software path, not evidence that a disposable environment/account is available. Provider account eligibility, supported setup/deletion operations, session issuance method, retention and possible cost remain unverified. No new permanent operator account, paid commitment or permanent RAHAL integration is implied.

For the initial boundary, prefer nonsatellite operation, bearer session presentation and no inherited cookies. These are proposed simplifications supported by the existing middleware, not altered production authentication.

Sources: artifacts/api-server/src/app.ts:20–42,142–160,181–219; authenticatedUser.ts:11–24; clerkProxyMiddleware.ts:7–16; installed dependency trace retained in Phase 27 report 02. No current credentials or external configuration were inspected.
