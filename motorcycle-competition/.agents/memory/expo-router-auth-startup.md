---
name: Expo Router auth startup
description: Signed-out startup navigation invariant for Expo Router and Clerk.
---

Keep the root navigator mounted while redirecting signed-out root traffic to the authentication route. Declaring only the auth screen does not prevent Expo Router from resolving another filesystem route at the current URL.

**Why:** Returning a redirect before the navigator mounted stalled Clerk during root startup, while removing the redirect exposed the automatically registered root tab route to signed-out users.

**How to apply:** At the root auth boundary, render the signed-out stack and its redirect together after Clerk has loaded. Do not replace this with a pre-navigator redirect or assume `Stack.Screen` declarations form an allowlist.