---
name: Native acceptance gate
description: Scope boundary after the core ride and account stabilization was accepted.
---

The ride state machine, pause/resume, save, discard/Undo, RideAttempt,
username model, and account-creation contract are accepted for this phase.
Do not revise them to make a native build pass or because a device flow has
not yet been tested; change them only when a physical-device test identifies
a concrete defect.

**Why:** Automated checks and browser previews cannot establish the signed
iPhone or Android behavior. The next objective is to get correctly signed
development binaries onto real devices, not to expand or redesign the
accepted product behavior.

**How to apply:** Preserve Google-default and MapLibre-beta as separate
native profiles, keep credentials outside source control, and report build,
provisioning, and device-validation evidence separately. Investigate a
reproducible device failure before changing the accepted behavior.