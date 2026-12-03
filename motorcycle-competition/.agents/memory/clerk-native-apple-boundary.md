---
name: Clerk native Apple sign-in boundary
description: iOS Apple sign-in requires Clerk's native ID-token flow, distinct from web OAuth.
---

On iOS, the custom Apple button must use Clerk Expo's native Apple authentication hook. Keep Google on its existing SSO path and use Apple OAuth only on non-iOS platforms.

**Why:** Sending Apple through the generic SSO strategy on iPhone produced “Apple does not match one of the allowed values of parameter strategy” before the Apple authentication sheet opened. The supported iOS hook obtains an Apple ID token and exchanges it using Clerk's native strategy. Code/build checks cannot prove the provider is enabled or that a real device completes the session.

**How to apply:** When modifying social login, preserve the platform split, native entitlement/plugin, and active-session handoff. Check Clerk's iOS application and Apple connection configuration separately, then validate session, bearer bootstrap, sign-out, and restoration on a native device before claiming Apple sign-in works.