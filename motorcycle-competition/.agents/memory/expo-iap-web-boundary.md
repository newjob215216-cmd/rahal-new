---
name: Expo IAP web boundary
description: Runtime constraint when navigating to a native purchase screen from Expo web.
---

A Garage capacity action may render correctly on Expo web while its linked plan screen fails before displaying account capacity: an eager native in-app-purchase import can throw `Cannot find native module 'ExpoIap'`.

**Why:** A successful web export and a visible navigation heading do not prove that a native-dependent destination is usable in the browser; the module can fail at runtime even without starting checkout.

**How to apply:** When a new web action links to a native-capability screen, exercise the destination at runtime. Keep purchase authority unchanged; isolate native imports behind a web-specific module rather than trusting a runtime platform guard inside the native hook. After adding a new `.web` sibling to an already-running Expo app, clear/restart Metro and reload a browser still connected to its old module graph before interpreting the retest; an export can be correct while the old client still crashes.