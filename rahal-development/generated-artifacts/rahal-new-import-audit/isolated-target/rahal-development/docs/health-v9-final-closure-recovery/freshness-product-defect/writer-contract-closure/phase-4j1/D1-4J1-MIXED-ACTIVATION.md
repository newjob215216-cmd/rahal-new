READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Mixed-deployment activation: exact gate

This is a release contract, not deployment implementation. No traffic control, gateway, version router, database inspection, shutdown, process restart, drain counter or SQL is implemented or run.

## Source-derived conflict graph

Affected old fresh branches:

* Sync mutate/clear: I→O (`routes/sync.ts:181–196,541–545`).
* Raw ride: I→P, then existing S (`routes/ride.ts:142–164`); raw state has no current O.
* Motorcycle create with opId: I→O→domain (`routes/garage.ts:300–315`).
* **Actual** legacy ride with opId: I→O→target/domain (`garage.ts:875–914`). Earlier owned/access transaction (`45–65,860`) already ended and is not a fence for this actual callback.

Proposed final fresh order is O→I→unchanged suffix. Its probe may arbitrate I but must never request O/P/domain while retaining a new I; all probe effects end before final starts. Existing committed probe replay remains terminal. Maintenance already takes O and locks/validates P before prefixed I (`maintenance.ts:349–388`); optional workshop resources remain in their original order, not part of a D1 rewrite.

The index is (ownerId, operationId text), not route/body (`lib/db/src/schema/rahal.ts:262–271`). Raw caller can submit `maintenance-complete:<bike>:<op>`, `motorcycle-create:<op>` or `ride-create:<op>`. Same-key bodies need not match: arbitration waits before hash comparison.

Two concrete cycles:

1. Old holds I(a,k)→waits O(a); new final holds O(a)→waits I(a,k). Identical and different bodies both suffice.
2. Old raw holds colliding I(a,k)→waits P(bike); maintenance holds O(a)/P(bike)→waits I(a,k). Body mismatch or maintenance current-ownership gate does not remove the resource cycle.

Converting only a legacy preflight, one instance or one callback does not remove these edges. B1 supplies atomic uniqueness, not nonblocking acquisition or an acyclicity proof. Existing deadlock victim abort is not certification that overlap is safe.

## Five allowed activation classes

“Source support” below separates actual writer lock order from operational admission/drain facilities. Application source does not establish a mechanically authoritative rollout mechanism.

| Class | Source support / new infrastructure | Excludes conflicting old/new overlap? | Collision, maintenance, legacy and transfer consequences |
|---|---|---|---|
| 1. Unrestricted rolling coexistence | Old/new orders characterized; no protective version boundary in existing callbacks. Ordinary rolling traffic is not a source-proven safety mechanism | **No**: cycles above possible until last conflicting old work ends | Prefix/body routing cannot fence raw collisions. Maintenance already conflicts with old raw. Legacy actual branch remains live. Transfer can move shared resources across purported owner cohorts |
| 2. Quiescence/drain of affected old writers | Contract viable; source alone provides no admission stop/drain guarantee. “Quiet lately” requires no infrastructure but is insufficient. Reliable enforcement/evidence may use independently approved existing operations; none assumed here | **Yes only** if quiescence forbids future old entry and authoritative drain establishes zero old work | Must cover all five callback paths, every old instance and deferred request, raw/prefixed collisions, and actual legacy callback. Maintenance need not be rewritten; old requests must drain despite its existing interactions. Transfers matter if quiescence is narrowed by cohort |
| 3. Admission stop then transaction drain | Exact sufficient class for gate below. No new application infrastructure is prescribed; capability must be demonstrated later, not inferred from source | **Yes**, after old requests incapable of later transaction entry and all old transactions definitively ended | Stop by callback/fleet, not by op prefix. Count live requests past legacy preflight, queued/resumable work and late transaction starts, not only currently visible I holders. Existing maintenance/transfer orders remain unchanged |
| 4. Single-version cutover | Binary uniformity can be checked operationally, but source offers no draining guarantee. Replacing routing/process version alone is insufficient | **Not by itself**: old in-flight DB work can survive new version admission. Sufficient only with gate's fence/drain | All five implementations must be uniform. Prefix collisions and actual legacy callback included. Transfer unchanged but cohort routing cannot be assumed |
| 5. Bounded deployment cohorts | No source-enforced version/owner/key/target cohort separation. New routing/coordinator machinery is out of scope | **Not certified**. Conditional only with a full conflict-closure proof and per-cohort fence/drain; none available in current source | Must include all receipt text aliases, owner O, target P, maintenance and both sides of transfer. Simple per-route/key-prefix cohorts fail; same-key affinity misses O/P sharing. Owner cohorts are not independently stable under two-owner transfer |

Transfer confirmation locks sorted owners and target before final receipt (`ownership.ts:34–37,428–464`) and changes ownership/epoch (`466–528`). For a **fleet-wide affected-path fence/drain**, it need not be changed, converted, or forced through a new gate; there is no remaining old affected transaction after drain with which its resource participation could resurrect the removed old edge. This is only a D1 overlap conclusion, not proof that every other transfer/application edge is acyclic. For **bounded cohorts**, transfer must participate in the conflict-closure proof; without that proof, the cohort option cannot be certified.

Maintenance may remain on its current O/P/I path. If it prevents an old request from terminating while drain is attempted, activation must wait for authoritative resolution. Deadlock/timeout/disconnection is not a reason to declare the drain complete without confirming transaction termination. No automatic retry is proposed.

## Exact mechanically reviewable activation precondition

> **Activation is permitted only after admission to every old implementation of sync mutate, sync clear, raw ride state, motorcycle creation and the actual legacy ride-create callback has been disabled across every serving instance and request-entry path; every already-admitted old request context capable of starting or resuming an affected transaction has definitively ended or has been prevented from any further database entry; and every affected old database transaction has authoritatively COMMITted or ROLLBACKed/terminated with all its locks released. At activation, no affected old transaction may remain in flight, pending, queued for later start, or of UNKNOWN termination, and no old request/instance may re-enter these callbacks while the new ordering is authoritative. All five new callbacks must satisfy the specified probe-termination and final-O-before-I order together, including raw/prefixed receipt collisions and the legacy actual callback, not just its preflight.**

This is a conservative **source-certifiable sufficient realization** of the minimal logical condition: no overlapping old I→O/I→P holder/waiter and newly ordered conflicting work in the entire affected resource graph. The minimal condition need not forbid provably disjoint overlap, but current source supplies no such cohort isolation proof. Therefore the fleet-wide affected-path gate is the implementable contract handed off for later operational review, without inventing a cohort facility.

## Review evidence needed later, not obtained here

1. Enumeration of old serving versions/entry paths for all five, including delayed legacy requests after preflight.
2. Evidence the admission fence is effective and remains effective; request/worker contexts cannot open a late old transaction.
3. Evidence each already started affected transaction ended, including backend continuation after client loss. Empty HTTP request count or no visible current I row alone is not sufficient.
4. Review that each new implementation has no probe-I/FK hold across O, no incomplete old fresh branch, and preserves optional-no-I behavior.
5. Evidence no rollback/re-admission of an old implementation can overlap new work; reversing to old order requires an analogous new-work fence/drain, not a live mixed rollback.

This specifies predicates, not tools or counters; the source does not implement them. Unavailable operational proof means the future activation gate remains shut, not that current read-only D1 adjudication is blocked by missing source.

## No global instantaneous binary replacement required

Admission stop → complete drain → activate only new affected callbacks can satisfy the gate without simultaneous global binary replacement or stopping unrelated application functions. Old binaries may still exist if unable to admit or resume these callbacks. Old database work may not remain active merely because an old process is off the load balancer.

If a future deployment cannot meet the predicates, the protocol cannot be activated. Do not substitute “minimize overlap,” a global relation lock, a universal gateway, Health U/I coordination or automatic conflict retries.
