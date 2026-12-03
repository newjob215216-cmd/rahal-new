---
name: Clerk bootstrap bearer boundary
description: Authentication-sensitive account bootstrap during Expo provider startup
---

Account bootstrap must use a fresh token from the active Clerk session, supplied explicitly to that request. A missing token or 401 is an authentication failure, not an offline-data fallback; never let an account-scoped cache mark bootstrap ready in that case.

**Why:** A live preview repeatedly returned 401 for bootstrap while other account requests succeeded. Safe server diagnostics established that bootstrap arrived without a bearer header; supplying the current Clerk bearer made the same server endpoint return 200 without relaxing verification. Startup provider remounts and shared client state make implicit transport ownership too fragile for this boundary.

**How to apply:** For other account initialization requests, verify the bearer is attached at the request boundary. Log only presence/absence when diagnosing failures, never token contents. Preserve server-side identity checks and explicit reauthentication on rejected or unavailable sessions.

The account email must come from Clerk's verified primary address resolved by
the server, not from client input or optional session-token email claims. A
Unicode display name is separate presentation data: persist its pending
handoff after signup verification but before session activation, then consume
it during the first account bootstrap, not only on an account screen.

**Why:** Default Clerk session tokens need not contain email-verification
claims, and Expo can unmount the signup screen before a post-activation name
effect runs. Either assumption can block bootstrap or silently lose the name.

**How to apply:** Fail closed if server-side identity verification is
unavailable. Scope and expire pending signup presentation data, pass it to the
first bearer-authenticated bootstrap, and clear it only after successful
handoff; never log the verified address or bound SQL parameters.