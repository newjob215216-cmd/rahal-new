---
name: Expo web preview in Replit
description: Headless Expo startup and proxied-port behavior in this workspace
---

For Expo web previews in a headless Replit workflow, disable the CLI's browser auto-open and use CI mode.

**Why:** The default web startup launched `xdg-open` and exited when no graphical browser was available; the DevTools binary also logged a missing GLib library, but that warning did not prevent Metro from bundling once browser auto-open was disabled.

**How to apply:** When configuring an Expo web preview workflow, set `BROWSER=none` and `CI=1`. CI mode disables live reload; if editing requires watch mode, solve the browser-launch behavior separately rather than assuming the original startup command works.

On a nondefault external preview port, Replit may forward a portless `Host` header even when the browser sends an `Origin` with the port. Expo CLI then rejects browser font/asset requests despite serving the HTML and JS bundle successfully.

**Why:** The browser preview rendered only a font-loading error; its asset requests returned 500 from Expo's exact-origin middleware, while plain fetches of the same assets returned 200. Replacing the port-bearing origin with the portless host would point the browser callback at the API instead.

**How to apply:** Check the actual HTTPS browser origin and external port before configuring a web OAuth callback. For this preview, allow that one exact development origin through Expo Router's `extra.router.headOrigin`, and match it in the web callback and API CORS settings. Do not use a wildcard. Build local workspace Expo modules before starting Metro; run that build with `CI=1` in the workflow, or it may enter TypeScript watch mode and never open the preview port.