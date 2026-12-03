---
name: Android Ride service lifecycle
description: Why the Android Ride notification requires a single-service, journal-gated native lifecycle.
---

The accepted approach is an opt-in, version-pinned Expo Location extension: PAUSED retains the same registered task and foreground service but removes the GPS subscription; STOP unregisters it. Never add a second service, location task, notification, Ride journal, or outbox to keep paused controls visible. Any process-restored subscription must wait for the scoped Ride journal; unknown state stays GPS-off.

**Why:** Upstream Expo Location unregisters the location task and destroys its foreground notification on Pause. A button-only patch cannot preserve paused controls, and native registration can precede JS journal rehydration after process death.

**How to apply:** When changing Android tracking or adding future notification controls, keep one location pipeline and route lifecycle decisions through the shared coordinator. Treat headless restoration and physical-device validation as release gates; source review and JS tests alone cannot prove OS recreation.