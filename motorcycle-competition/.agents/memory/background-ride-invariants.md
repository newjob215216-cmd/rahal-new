---
name: Background ride invariants
description: Durable Phase 17 rules for native background tracking, recovery isolation, offline replay, and exactly-once mileage.
---

An active ride has one durable account-and-motorcycle-scoped journal. Foreground
and background location callbacks must use the same serialized ingestion path and
the same GPS quality, drift, speed, and duplicate filters.

**Why:** Component state disappears during lifecycle transitions, and independent
foreground/background collectors can otherwise count the same movement twice.

**How to apply:** Register the native location task at module scope. Persist each
accepted point before updating UI. Treat UI as a guarded projection of the
journal, not the authority.

Every asynchronous recovery result must be bound to the account/motorcycle scope
and generation that requested it. Start and destructive actions stay disabled
until hydration resolves, and stopped-unsaved journals are never replaced
implicitly.

**Why:** A stale read completing after an account or motorcycle switch can expose
one rider's precise route in another scope or apply Stop/Save/Discard to the wrong
journal.

**How to apply:** Reset scope-sensitive UI immediately on scope change, capture a
generation and scope for every async read or mutation, and discard stale results
before they touch UI or persistence.

Stop is an idempotent durable journal commit. Offline submission reuses stable
operation and client request IDs. A completed Ride may release the single live
journal before server acknowledgement only after its full finalized route and
immutable Save identity are durably copied to an account/motorcycle/Ride-scoped
pending recovery record, with its existing ordered command retained.

**Why:** Network retries, rapid taps, and crashes between Stop and Save must not
create duplicate rides, lose recovery state, or increment mileage twice.

**How to apply:** Copy before deleting the stopped journal; repeat the handoff
idempotently after a crash. Do not deliver a queued Save until its matching
recovery copy is durable. Keep exactly one live Ride while allowing multiple
completed Rides to await confirmation. Server mileage changes only on the
first finalized insert or first active-to-finalized transition inside the
owner-scoped transaction.

A successful SAVE response and local recovery cleanup are not atomic. Reconcile
the exact owner, motorcycle, and Ride ID against server terminal SAVED before
removing that Ride's pending recovery copy. A server-confirmed queued Save may
be retired by its exact immutable operation without skipping unrelated FIFO work.

**Why:** A crash after the outbox consumes a successful response may leave no
replayable operation, while a lost response may leave a completed Save at the
head of the FIFO. Neither case should lose a route or permanently block later
Rides.

**How to apply:** Keep durable per-Ride recovery through refresh errors and
restarts, and make terminal reconciliation account-scoped. Retire only a
server-confirmed Ride's exact queued Save, then clear only its recovery copy.
If a legacy marker survives without its Save command, verify exact server
state before removing the stopped journal; remain recoverably blocked offline.
Refresh local history without inserting a second official ride.

Discard and Undo share a single server-owned ten-second deadline. Persist the
full command body (including event time) across retries; never accept Save
while a discard or Undo is unresolved. An offline Undo delivered after expiry
must report its failure and wait for authoritative terminal reconciliation
before retiring the rejected command and allowing a new Start.

**Why:** Starting a local countdown before sending DISCARD created two
sequential windows, while regenerating timestamps broke operation replay.
An expired queued Undo could block the outbox forever, and Save behind a
pending discard could silently lose the ride.

**How to apply:** Anchor the deadline to the durable discard event, reconcile
with the server's actual expiry, retain ordered, immutable outbox commands,
and gate Save/new Start on the confirmed session state rather than optimistic
local countdown or queued intent.

Platform background surfaces must not expose ride action buttons unless the
action can reach the same scoped durable journal when the UI is not mounted.
Expo Location owns Android's ongoing foreground-service notification, which
offers text/color but not application action buttons; a second notification
is not a safe substitute for service-owned controls. iOS Live Activities
require an ActivityKit widget extension and native bridge, not just Expo
location-task JavaScript.

**Why:** A background Pause or Stop button that silently fails or mutates a
separate state would misrepresent tracking and could lose route or mileage.

**How to apply:** Keep the existing location task as the sole GPS collector.
Before offering native controls, build a platform adapter that invokes the
same serialized ride commands, handles duplicate taps, and validate its
service/extension lifecycle in signed physical-device builds.

Lifecycle actions must commit their immutable intent in the scoped journal
before handing it to the existing outbox. Retain accepted intent identities
through subsequent transitions, including Discard followed by Undo, and
serialize action acceptance across scopes when rebinding the single native
location task.

**Why:** A crash between status change and enqueue loses the server command;
a delayed Pause or Discard callback can otherwise apply a second transition
after Resume or Undo. A second account's Start must not redirect the first
account's GPS task by replacing its global scope pointer.

**How to apply:** Keep a recoverable journal-to-outbox marker with the exact
command body and replay receipts for the journal's lifetime. Require native
adapters to supply a stable ID per external intent and the live authenticated
account/motorcycle scope. Never treat queued delivery as server acknowledgement.