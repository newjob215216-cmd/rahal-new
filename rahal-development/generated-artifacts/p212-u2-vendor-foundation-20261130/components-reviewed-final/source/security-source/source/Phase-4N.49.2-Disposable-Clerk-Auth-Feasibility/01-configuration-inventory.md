# 01 — Configuration inventory and scope

Read-only feasibility; no credentials, provider resources, PostgreSQL, callbacks or native qualification were created/executed.

Classification labels refer to the finding, not campaign approval. An installed ordinary application path is not an approved qualification lifecycle.

| Finding | Classification | Source / limitation |
|---|---|---|
| Server Clerk middleware and getAuth identity | PRODUCTION | `artifacts/api-server/src/app.ts:181–219`; `lib/authenticatedUser.ts` under the same src tree; normal auth also used in development |
| Genuine Clerk client provider/token cache | EXISTING AND APPROVED | Existing application path, `artifacts/rahal/app/_layout.tsx:228–235,359–425`; not an approved qualification launcher |
| Server SDK profile lookup | PRODUCTION | `routes/account.ts:42–50`, clerkClient.users.getUser |
| Signed PHASE1 test identity | TEST-ONLY | authenticatedUser.ts; rejected for this campaign |
| Fixed development mock identity | DEVELOPMENT-ONLY | lib/developmentMockAuth.ts; skips genuine Clerk; rejected |
| Reduced five-route HMAC adapter | EXISTING BUT UNAPPROVED | `.qualification/phase4n24/README.md:50–55` |
| Clerk environment, email delivery and provider sessions | EXTERNAL DEPENDENCY | Repository calls provider; does not own its operational availability |
| Approved disposable lifecycle supervisor | MISSING | No provisioning/cleanup ledger and verified recovery protocol found in inspected qualification infrastructure |

Declared SDK ranges: API `@clerk/express ^2.1.64`, mobile `@clerk/expo ^4.6.8`. These are package declarations, not observed runtime versions.

Required configuration names include server CLERK_PUBLISHABLE_KEY/CLERK_SECRET_KEY and DATABASE_URL; client EXPO_PUBLIC_APP_ENV, EXPO_PUBLIC_API_URL, EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY and optional EXPO_PUBLIC_CLERK_PROXY_URL (`artifacts/rahal/lib/runtimeConfig.ts:122–152`, app.config.ts). Host/proxy and key/environment pairing must agree.

Prior read-only management metadata reported managed Clerk. Available secret names do not establish whether their current values are suitable nonproduction credentials or authorize their use. No secret values or external Clerk APIs were accessed in this phase.

Existing production startup checks require live Clerk key prefixes (`app.ts:19–30`); do not run that configuration for qualification. Existing development client checks require development keys. Neither check proves this campaign has suitable credentials.
