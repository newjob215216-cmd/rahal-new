---
name: Expo web stale browser context
description: Distinguishing an outdated browser execution context from the current Expo development bundle
---

When a browser check of the Expo web app disagrees with the current source after a Metro restart, compare the script served by the Expo development origin against the expected feature before treating the old UI as a code regression. A fresh browser context can load the current code when a reused context still shows old components despite a hard reload.

**Why:** A reused test context showed the previous Garage Edit textbox and missing image even after hard reload, while the live development bundle contained the new picker and image view. A fresh context rendered both correctly.

**How to apply:** Use the development origin's HTML script URL to inspect the actual served bundle, then verify the changed flow in a fresh browser context. Do not infer an uploaded photo solely from seeing a motorcycle image; distinguish the fallback from an active owner photo using the photo-removal control or authoritative state.