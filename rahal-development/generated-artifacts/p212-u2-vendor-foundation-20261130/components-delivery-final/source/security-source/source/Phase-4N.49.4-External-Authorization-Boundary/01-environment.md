# 01 — Environment requirement and evidence

Read-only authorization design. No external calls, credentials, resources, native execution or implementation in this phase.

The configured API workflow in `.replit` sets NODE_ENV=development. Mobile preview specifies EXPO_PUBLIC_APP_ENV=development. This establishes intended development mode, not a verified Clerk tenant identity or permission to use its users.

`artifacts/rahal/lib/runtimeConfig.ts:18–22,76–93,118–152` derives client environment and validates Clerk/API/proxy configuration. `artifacts/rahal/app.config.js` performs build-profile and development-key checks. The actual file is **app.config.js**, not the app.config.ts shorthand in prior reports; prior evidence is not edited.

`artifacts/api-server/src/app.ts:19–30` requires DATABASE_URL, CLERK_SECRET_KEY and CLERK_PUBLISHABLE_KEY plus live key prefixes in production. Genuine middleware (`:181–219`) derives publishable-key context from host/proxy and configuration. Server `routes/account.ts:42–50` uses the Clerk server API to obtain the primary email.

Future boundary: matching nonproduction provider environment, public client key, server credential and permitted private origin/proxy configuration. A public key is not administrative cleanup authority. Neither available secret names nor development mode proves that configured values meet this boundary.

Prior read-only metadata reported managed Clerk; previously consulted official documentation describes separate Development/Production user/session stores. Those facts do not identify a dedicated campaign-only instance, prove its operational availability, or authorize any identity lifecycle.

**Environment identity:** exact qualification tenant/instance designation UNKNOWN. **Dedicated nonproduction campaign environment:** not established. **Existing managed development environment:** candidate only. A new tenant is not proven necessary. Owner approval and independently checkable nonproduction designation are required before use; no actual credential values were inspected.
