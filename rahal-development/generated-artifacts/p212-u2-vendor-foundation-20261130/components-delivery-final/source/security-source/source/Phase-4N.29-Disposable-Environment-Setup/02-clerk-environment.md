# Clerk environment — not created

Public documentation and integration-catalog metadata were inspected before any creation.

| Requirement | Finding |
|---|---|
| Dedicated development instance | Clerk documents that creating an application provisions a Development instance |
| Controlled application creation/deletion | Platform API documentation lists POST /platform/applications and DELETE /platform/applications/{applicationID} |
| Available management authority | **Not established.** The documented Platform API is private beta and requires a Platform API access token. No supported authenticated management path is available in the inspected connection view |
| Catalog integration | `connector_catalog:clerk`, requires setup; advertises user/session/client operations, not verified application lifecycle control. Not proposed, configured or attached |
| Session revocation | Official revokeSession documentation confirms the API capability |
| Dedicated secret delivery | No established mechanism linking newly issued provider secrets to a separate disposable child with safe erasure; generic secret storage alone does not prove isolation |
| Production/workspace isolation | Not established sufficiently to create anything. Existing authentication resources/configuration were not queried |

The Replit documentation lookup describes management of the project's dedicated tenant and a replacement flow that deletes the managed app. That is **not** a demonstrated side-by-side disposable provisioning path and was not used. No conclusion that such a platform capability can never exist is implied.

Environment/issuer identifiers: **none**. Publishable/secret configuration: **not issued, accessed or installed**.

## Public sources

- https://clerk.com/docs/guides/dashboard/overview — development instance behavior.
- https://clerk.com/docs/reference/platform-api — private-beta access and management authentication.
- https://clerk.com/docs/reference/platform-api/tag/Applications — create/delete application operations.
- https://clerk.com/docs/reference/backend/sessions/revoke-session — revocation capability.
- https://docs.replit.com/features/auth-and-identity/clerk-auth — official documentation lookup for managed tenant behavior.

These were documentation reads, not calls to authenticated resource APIs.
