---
name: Expo-domain HTML ownership
description: Why production first-paint HTML for Expo-domain artifacts must be changed at the Expo CLI template boundary.
---

For an Expo-domain artifact, do not patch Expo or Expo Router packages to alter generated HTML. Keep the dependency graph standard and treat the actual published response as authoritative.

**Why:** Published checks showed fresh application bundles while the live document continued to use the exporter's default empty-root template.

**How to apply:** Use application-owned startup states and supported build output, then verify first paint and route behavior directly on the newly published origin.