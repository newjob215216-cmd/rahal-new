---
name: Ride Trash and offline recovery
description: Retention and account-bound recovery decisions for discarded and unsynced local Rides.
---

Ride Trash is visible for seven days after discard, following the existing ten-second Undo period. A restore intent durably recorded offline during those seven days may arrive later: accept it only within a further bounded, server-anchored seven-day replay grace, while keeping expired Trash invisible. Device event time is not trusted proof of when a rider acted.

**Why:** A hard server-receipt cutoff strands a legitimately restored offline Ride and any later Save behind a permanently rejected command. An unlimited client-timestamp exception would permit indefinite resurrection by backdating.

**How to apply:** Keep visible retention separate from delivery grace. Bind retries to the exact owner, Ride, and operation, preserve the original deletion deadline, and never increment mileage until the subsequent Save is accepted. Treat a restore beyond the grace as a recoverable local conflict, not permission to erase its route.

Retain unsynced Ride recovery data under its original account scope across logout or account switching, even while other account caches are cleared. Clear the global current-Ride pointer so another account cannot adopt it. Purge expired Trash routes when cleaning or listing.

**Why:** If the server never received an offline Save or discard, deleting the sole local route at logout makes recovery impossible. The tradeoff is that private GPS data remains in device storage after logout, potentially indefinitely while synchronization is pending; account scoping is not encryption at rest.

**How to apply:** Keep normal account UI and reads scoped to the authenticated identity, do not expose previous-account data to a later login, and preserve pending journal/outbox material until confirmed or explicitly resolved. Account privacy policy should acknowledge the on-device retention tradeoff.

Saved-Ride deletion needs a seven-day visible Trash window and a further bounded seven-day offline replay grace. After that grace, keep a route-free scoped tombstone until deletion is confirmed; scrub duplicate Garage history caches as well as the canonical local archive. A late owner-authorized deletion can be anchored to server receipt rather than permanently rejected because its device timestamp is old.

**Why:** A day-eight offline DELETE rejected at the head of FIFO left the server Ride visible forever. Removing the archive route on day fifteen without filtering/scrubbing cached history made a deleted Ride reappear offline and exposed its route again.

**How to apply:** Keep the deletion command retryable and the same client Ride ID reserved without retaining the full route indefinitely. Reject stale server/cache adoption by scoped tombstone, hide expired Trash, and preserve exact ordering for an offline DELETE followed by RESTORE. Distinguish the seven-day user-visible window from the bounded server replay/retention grace.