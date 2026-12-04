# Smallest later implementation boundary

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

This is a **candidate boundary**, not permission to implement it. No new helper, API, schema or locking framework is invented to make the graph appear closed.

## Four application files, six callbacks

| Later boundary | Permitted purpose if separately approved | Must remain unchanged |
|---|---|---|
| `routes/sync.ts:69–102,181–198,540–575` | Exact claim/replay handling and fresh O/I choreography for mutate and clear | Raw IDs/hashes, schema-generation support, immutable/evidence checks, replay-only checks, clearEpoch placement and NULL selection semantics |
| `routes/ride.ts:140–164` | Exact state-command replay/fresh ordering | State machine, P-before-existing-S, timestamps, mileage authority, saved ride behavior, final atomic receipt |
| `routes/garage.ts:299–315,874–893` | Both actual create callbacks, not just preflight | Optional no-I behavior, identity/capacity/catalog, clientRequestId dedup, original response wrappers and mileage guards |
| `routes/account.ts:96–117` | New insertion versus existing continuation under L; lost-parent failure D2 | Trusted email/auth, username/no-op/cooldown, database uniqueness, new-account defaults, atomic U/O creation |

No receipt retirement/redaction edit is presently justified: `account.ts:580–591` and `ride.ts:586–597` are compatibility constraints, not convenient places to weaken privacy. No broad change to `lockGarageOwner` or sorted transfer helper is proposed.

No B1 implementation change is required in username mutation or availability. Do not add prevalidation, participant locking or retry to make native uniqueness look acyclic. No account deletion reorder is approved.

## Required-change accounting

| ID | Status | Exact cost |
|---|---|---|
| D1 released-probe replay interval | Unresolved source-level design; not silently accepted | Could change winner opportunity, late replay/mismatch versus O error, and response observation point. Need complete route-specific bound before surgical code is defensible |
| D2 existing-bootstrap parent lost | Proposed necessary explicit failure within L | Zero-row continuation cannot become successful empty profile; use existing storage-failure contract, no reinsert/retry. This differs from the lock protection of current UPSERT |
| D3 post-delete actual insertion | Approved by C2/C3 | Clean account under same external principal may exist after deletion; no prior history/authority restoration. No longer an owner-policy gap |
| D4 Health no-U proof | Unresolved design compatibility | Older H4 parent fencing cannot be imported. Deleting U locks without replacement proof leaves new owner P/BIL and implicit initializer dependencies unaccounted |

The owner's permission to document necessary precedence changes is recognized; D1 is not rejected merely because it is a change. It is withheld because the complete protocol and dependency proof are not established. No new product choice is being requested here.

## Health boundary — no hidden expansion

H4 step 1 explicitly locks U, step 6 preclaims its relation and step 7 upgrades U; later steps rely on that protection. Latest owner instruction prohibits these coordination resources. Current `healthIntelligence.ts:186` calls an insert-first owner helper; when a new O is actually inserted its declared U FK also needs analysis.

A bounded next design question is whether already-admitted owner protection and proven application-writer participation can protect the full access predicate without U, while handling missing O without a hidden parent dependency. This is **not** a selected replacement protocol. Requiring existing O or rejecting missing O changes availability and must be explicitly justified; broad table/global locking is not authorized as a shortcut.

Future affected Health boundary would be only protected capture/current admission/history access coordination and its access predicate, not calculation, canonical serialization or immutable snapshot interpretation. No production Health change is proposed until that independent proof exists. H5 remains unauthorized.

## Later verification specification — not executed or authorized now

* Reproduce real serializers and route hashes for all eight I issuer families, including raw IDs equal to constructed keys.
* Exercise committed/missing/pending I, deletion commit/rollback, redaction commit/rollback, late claim, mismatching body, missing O/U, target transfer and A→B→A.
* Verify exact response/wrapper/error precedence and zero duplicate domain/mileage/service effects after rollback and lost ACK.
* Exercise new/existing U, no O, concurrent bootstrap/delete and second bootstrap; assert clean creation restores no historical/private authority.
* Qualify B1 username reciprocal transition, same-free-key collision, email conditional schedules, cooldown/no-op and direct/wrapped errors. Record native outcomes; do not convert expected failure into a retry.
* Check complete mixed old/new deployment schedules; deployment cutover is not automatically safe because final order is safe.
* Independently prove no-U Health protection for owner population/billing insertion and access changes, canonical C0/C*, retained history and terminal UNKNOWN.

Native qualification can test a settled source design. It cannot supply the missing product contract (already fixed), justify a prohibited Health U gate, or make an unproved D1 choreography complete.
