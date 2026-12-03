---
name: Clerk Expo web logout
description: Reliable logout behavior for an Expo web client using Replit-managed Clerk.
---

On Expo web, pass an absolute same-origin `/auth` URL through Clerk’s `signOut` `redirectUrl` option. On native, await `signOut` and then use the app router.

**Why:** Multiple browser checks showed that client-side navigation during or immediately after Clerk sign-out could leave the auth route in Clerk’s loading state until timeout, despite successful Clerk network responses. A Clerk-owned full redirect completed logout and reinitialized the signed-out client reliably.

**How to apply:** Preserve the platform boundary whenever changing logout. Do not replace the web redirect with only `router.replace`, and do not force a browser redirect in native runtimes.