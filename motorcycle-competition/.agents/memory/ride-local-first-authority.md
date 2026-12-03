---
name: Ride local-first authority
description: Why durable Ride controls and native tracking effects must remain separate from synchronization and recovery.
---

The persistent local Ride journal owns Start, Pause, Resume, Stop, Save review, and Reset controls. Server commands and native location effects are side effects, not prerequisites for showing or accepting those controls. Retain a complete locally saved Ride even after server acknowledgement; synchronization status is not a Ride control state.

**Why:** A real Android test found a server-reconciliation state that removed controls across Reset and restart. A stalled or late native call can reproduce the same failure if it holds the local action queue, and a late GPS start after sign-out can continue tracking without a separate cleanup intent.

**How to apply:** Hydrate and reset from the local journal without server reads. Commit actions locally before initiating network or native work. Bound native effects, compare their Ride identity to the current journal after asynchronous boundaries, and retain retryable native teardown separately from the GPS-point ownership pointer after sign-out. Never let a prior Ride's sync response or native completion change a newer Ride's controls.