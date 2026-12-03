---
name: Expo physical-device API origin
description: Replit development host boundary for native Expo API traffic.
---

Native Expo clients must send API requests to the shared Replit development origin, never the sibling hostname containing `.expo.`. If the generic injected domain unexpectedly contains `.expo.`, normalize it to the shared sibling origin before configuring the API client.

**Why:** A physical iPhone could load its JavaScript bundle from the Expo packager but could not upload multipart audio to that host, producing `ApiNetworkError` before the API server saw a request.

**How to apply:** Keep the packager proxy on the Expo-specific host while injecting the non-Expo development domain as the API URL. Clear Metro when changing inlined public environment values.

EAS development builds use the EAS development environment, which is separate from Replit workspace secrets and shell variables. Development clients also receive their JavaScript configuration from the Metro instance they open, so repairing EAS build variables alone does not repair an already-running Metro bundle.

**Why:** A physical Android development client launched successfully while reporting both public configuration values missing, even though they existed in the Replit workspace; the EAS development environment had neither variable.

**How to apply:** Verify build variables in EAS without displaying their values, and launch Metro through the project script that injects the current shared API origin and Clerk publishable key. Do not infer physical-device success from config validation alone.