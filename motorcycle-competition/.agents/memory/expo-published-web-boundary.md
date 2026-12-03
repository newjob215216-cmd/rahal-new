---
name: Expo published web boundary
description: Why RAHAL production builds must include both native Expo bundles and a browser web export.
---

RAHAL’s published mobile artifact must build native iOS/Android Expo bundles and a web export in the same production output. Browser root and app deep links must resolve to the web application, while native Expo manifest requests remain available by platform header.

**Why:** A native-only Expo bundle can publish successfully and support Expo clients while the public browser URL still shows an artifact 404 or an install landing page. Preview web rendering does not prove the production output contains browser assets.

**How to apply:** After changing production build or routing, verify the production static server directly: `/status`, `/`, a generated web JavaScript asset, and representative deep links such as `/m/...` and `/history/...`; separately verify iOS and Android bundle exports.