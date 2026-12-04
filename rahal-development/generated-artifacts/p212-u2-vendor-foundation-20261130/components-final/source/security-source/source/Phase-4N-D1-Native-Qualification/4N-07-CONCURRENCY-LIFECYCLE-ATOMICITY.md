NATIVE QUALIFICATION · NO ACTIVATION

# Concurrency, replay, lifecycle and atomicity

## Concurrency/isolation

Native private PostgreSQL reported READ COMMITTED, effective UNIQUE(owner_id,operation_id) and owner FKs. These are **PASS — fixture facts only**, not whole-deployment constraint/isolation qualification.

| Mandatory concurrency schedule | Result |
|---|---|
| Concurrent same operation/same hash | BLOCKED |
| Concurrent same operation/different hash | BLOCKED |
| O contention/failed final O | BLOCKED |
| I contention/pending waiters | BLOCKED |
| Rollback winner/commit winner | BLOCKED |
| Multiple waiters/fairness-independent outcome | BLOCKED |
| Raw/prefixed collision | BLOCKED |
| Old/new choreography in safe private fixture | BLOCKED |

The production callback's control order O completion→final I was genuinely observed, but no second owner-lock/receipt claimant held a competing lock. Therefore final's blocked-I-before-O schedules, contention, native uniqueness under concurrency and EX10 are not proven.

## Raw/prefixed key collisions

All required raw key versus contextual prefix, same owner/key uniqueness, equal/different hash and maintenance-prefixed alias cases are **BLOCKED**. Native sequential n4n-control reclaim does not cover cross-callback prefix collisions. Key/hash semantics were not modified.

## A1 replay

| Required replay case | Result |
|---|---|
| REPLAY-01 committed match terminal replay | BLOCKED |
| REPLAY-02 original probe replay without new O | BLOCKED |
| REPLAY-03 no current motorcycle ownership requirement | BLOCKED |
| REPLAY-04 no current motorcycle/session authority gate | BLOCKED |
| REPLAY-05 no fresh effects | BLOCKED |
| REPLAY-06 historical replay across approved state changes | BLOCKED |

No historical matching receipt was seeded. No replay envelope, null/malformed payload or no-current-target response was qualified. Source review remains A but is not native replay evidence. Final-match replay after final O is distinct from original-hit replay and is also BLOCKED.

## Delete/recreate/ABA

| Approved lifecycle schedule | Result |
|---|---|
| Probe→delete | BLOCKED |
| Probe→delete rollback | BLOCKED |
| Probe→delete→clean recreate | BLOCKED |
| A→B→A ownership | BLOCKED |
| Retained receipt deletion/redaction | BLOCKED |
| Clean insertion-defined C2/C3 account boundary | BLOCKED |
| No silent receipt/history/ownership restoration | BLOCKED |

No account/history cloning or restoration mechanism was added. Same synthetic user/key across two test transactions is not lifecycle continuity evidence or a C2/C3 account-recreation test.

## Response/domain/receipt atomicity

Required successful/failing-partial-domain atomicity is **BLOCKED for all five callbacks**.

| Forbidden duplicate/partial result | Result |
|---|---|
| Duplicate mileage | BLOCKED |
| Duplicate createRideOnce | BLOCKED |
| Duplicate initial service | BLOCKED |
| Duplicate motorcycle creation | BLOCKED |
| Committed receipt without authoritative domain result | BLOCKED as full domain case |
| Committed domain without authoritative receipt | BLOCKED |

The minimal control returned an ordinary epoch error **before** domain work; native observer afterward found receipt/owner-state counts 0/0. This is **PASS — that failed-boundary cleanup observation**, not failure-after-partial-domain or fresh-success atomicity. Neither initial service, motorcycles, official rides, sessions nor Y tables were populated, so no zero-duplicate product PASS is claimed from their absence.

## Connection/COMMIT UNKNOWN

| Required supported fault | Result |
|---|---|
| Final COMMIT acknowledgment loss | BLOCKED |
| Transaction connection loss | BLOCKED |
| Rollback acknowledgment loss | BLOCKED |
| No automatic retry/new receipt/fresh effects after actual UNKNOWN | BLOCKED as full UNKNOWN matrix |

Known nonfatal rollback rejection did stop the original request, but its pool failure is report 04. It does not cover lost ACK, ambiguous COMMIT, duplicate-on-retry or delayed/fatal completion.

## Stop/activation boundary

**Concurrency/lifecycle/atomicity qualification = BLOCKED / INCOMPLETE.** No qualification schedule was silently skipped into PASS or falsely declared STRUCTURALLY UNREACHABLE. No continued campaign, test fixture reset to conceal failure, automatic product retry, source correction or pooled-client repair followed the stopping counterexample.

EX10 activation drain remains **OPEN**. Isolated ordering observations cannot prove old-request drain/no-old-reentry or mixed deployment safety.

Activation = NOT AUTHORIZED
