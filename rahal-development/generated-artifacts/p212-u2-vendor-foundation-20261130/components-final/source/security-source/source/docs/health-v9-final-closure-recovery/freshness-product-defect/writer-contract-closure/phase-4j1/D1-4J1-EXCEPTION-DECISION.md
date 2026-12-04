READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Outcome B — exact product exception for adjudication

No exception is approved by this report. The design is sufficiently specified to hand the bounded decision to the owner; implementation remains unauthorized.

## Why B, rather than A or C

The released fresh probe is not a committed success or existing historical hit. Fully rolling it back loses its real provisional reservation. Nothing in source proves that actual winner/error changes should be regarded as neutral simply because first-arrival fairness or priority after rollback was never promised.

Conversely, release does not require duplicate effects, silent mismatch-as-fresh, a new current-motorcycle-ownership replay gate, committed placeholders or automatic UNKNOWN retry. Initial historical C/R can remain unchanged. These fixed invariants therefore do not force rejection under A1. They do require the exclusions below.

The extra O surface in raw ride and exposure to clean-account ABA make this a product decision, not merely internal transaction refactoring. Retained-owner deletion denial remains effective; not all hypothetical deletion schedules can complete.

## Proposed owner approval language — NOT APPROVED

> **Bounded D1 released-probe exception to the A1 baseline**
>
> 1. I permit only sync mutate, sync clear, raw ride state, motorcycle creation with operationId, and the actual legacy ride-create transaction with operationId to relinquish a newly inserted provisional receipt through a deliberate, confirmed full rollback before any domain mutation. The original request preconditions and original claim/read operation must run first. A committed matching result observed by that probe remains terminal historical replay; mismatch and actual failure remain terminal. No already selected replay is sent through a new owner gate.
>
> 2. After that confirmed new-probe rollback, I accept loss of provisional claim priority. Another request with the same owner/op text may win with the same or a different body/hash. The original request may later return that route's historical replay or mismatch rather than retain its original fresh opportunity. The final unchanged unique key/hash—not arrival time or the abandoned probe—controls which request may perform fresh work.
>
> 3. I accept owner-resource acquisition inside the final transaction **before** the final receipt arbitration, including the new O prerequisite for raw ride. If this acquisition waits or definitively fails, a route-specific owner/storage/contention result may occur before the original request discovers a late matching result or mismatch. I do not require a new lookup to repair that precedence. This changes only the released-new-probe path, not initial historical hits, and adds no current-motorcycle-ownership gate to historical replay.
>
> 4. I accept that eligible account deletion, rollback of deletion, ownership/state changes, or clean same-ID account recreation under fixed C2/C3 may occur during the released interval. Only an actual successful new-user insertion whose commit defines the clean account may recreate it, through the separately authorized account lifecycle; this writer must not bootstrap it. The already-running request may attempt the unchanged final fresh suffix against the now-existing account, subject to all original fresh route checks; it has no entitlement to succeed or proof of old epoch/account continuity. Deleted receipts, ownership, history, private responses and prior Health authority must not be restored. Reuse of ownerId or operation text does not restore once-only identity across account destruction. A requirement to reject every old in-flight request solely because of account generation is **not** created by this exception.
>
> 5. I accept the final original claim/read statement as the observation point for a late committed result. An intervening committed redaction may change its payload; rolled-back redaction does not remove the original committed image. No cached probe response, latest-at-delivery privacy guarantee, delivery-time authorization or response equivalence across statement times is promised. Historical replay preserves its original response wrappers and replay-specific checks.
>
> 6. I require final new I/domain/response atomicity and original route-specific error mappings. Matching committed receipt never executes a second suffix; mismatch never becomes fresh. Probe placeholders must never commit. Lost/failed/UNKNOWN probe or final outcomes must never automatically continue or retry. Known intentional probe rollback is the only continuation entry.
>
> 7. This exception cannot waive the exact activation gate in D1-4J1-MIXED-ACTIVATION.md. All five affected old writer request contexts and transactions must be drained and fenced from re-entry before the new order becomes authoritative. Raw/prefixed collision scope and the actual legacy callback are included. B1, C2/C3, Health isolation and all other fixed policies remain unchanged.
>
> 8. Approval of these semantics is not implementation, deployment, runtime qualification, Health closure, D4 work or H5 authorization. Those remain separate gates.

Clause 4 is an explicit choice: clean recreation can make the original request eligible for a **new fresh decision**, not restoration of the old decision. No generation marker, hidden stale-account fence or guaranteed old-account detection is implied. If the owner requires generation-based rejection instead, this language is not approved and the current bounded design cannot be treated as complete under that additional requirement.

## Five-callback consequence

| Callback | Can accept now? | Route semantics unchanged? | Shared activation condition? | Specific exception |
|---|---|---|---|---|
| Sync mutate | No; conditionally admissible after explicit exception and gates | Initial checks/replay/suffix kept, but winner, O-error and later observation differ | Yes, entire old callback fleet must drain | Late matched replay must run maintenance/document evidence guards; clearEpoch equality remains **fresh-only**. Recreation may reset epoch, not prove continuity |
| Sync clear | No; same conditional admission | Original full-body hash, selection, NULL treatment, privacy and one epoch increment retained; release timing differs | Yes | No new epoch equality gate; known peer success replays without second clear. Unknown clear completion never automatically clears again |
| Raw ride | No; exception must expressly include this route | RecordedAt precheck, P-before-existing-S and state/mileage rules kept; O is genuinely new | Yes | New O contention/failure can surface before late receipt, through current 400 fallback. Cannot describe this as unchanged route semantics |
| Motorcycle create | No; same conditional admission | Original input/evidence/capacity/identity/initial-service and wrappers retained; fresh potential 201 may become replay 200 | Yes | Optional opId split only; no-I path is not given a new probe. No repeated initial-service effect; clean recreation grants no restoration |
| Actual legacy ride | No; same conditional admission | Original committed preflight and normalization once, target/access/clientRequestId/mileage/Y rules kept; late precedence differs | Yes | Preflight must not be confused with actual transaction or silently retried. Generic absent-receipt failure and original hash message remain; no-opId domain dedup stays |

One owner decision may expressly cover all five with these distinctions. Approval for one cannot certify the deployment while another retains the old inversion.

## Scope exclusions

No source, database, schema, migration, tests, native PostgreSQL, runtime qualification, Health, D4 or deployment machinery changes. No retry, key rewrite, generation field, global table lock or universal writer gateway. Health = OPEN; H5 = NOT AUTHORIZED.
