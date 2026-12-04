READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# A1 verdict and migration constraint

| Candidate | Direct A1 verdict |
|---|---|
| D1-A | Not established: ordinary early SELECT changes historical arbitration/read semantics under deletion and pending insertion; final atomic mutation safety alone is insufficient |
| D1-B | Existing-hit A1 can be retained; released fresh branch needs the explicit unaccepted winner/owner-error exception. Not presently A1-compatible as a whole |
| D1-C | Same semantic exception as B plus exact savepoint/isolation/error handling obligations. No advantage on the release interval |
| D1-D | Transfer-derived discovery/current checks are route-specific; no superior universally applicable source protocol established |

All may preserve domain atomicity with a final unique claim, but none earns compatibility merely because returned domain fields match. No committed placeholder, delivery authority, automatic retry or receipt namespace change is allowed.

## Mixed deployment counterexamples

1. New raw command holds O, requests k. Old sync/clear or garage creator holds k, requests O: O↔I.
2. Maintenance holds O/P, requests raw-colliding prefixed k. Old raw ride holds k and requests P: P↔I.
3. Old actual legacy ride or motorcycle create remains I→O despite an earlier committed access preflight: a partially migrated fleet still has R2.
4. Concurrent same-key/different-body requests wait before hash comparison. Hash difference does not avoid these cycles.
5. Identical requests do not avoid them either; idempotency eventual outcome is not a nonblocking protocol.

Therefore no cycle-free rolling coexistence proof exists for these candidates with arbitrary traffic. The exact migration constraint is **no overlapping in-flight old I→O/I→P transactions and conflicting newly ordered commands at activation**, across all five callbacks and any old instances serving them. In-flight old transactions must reach authoritative termination before claiming the final ordering is universal.

This is a logical cutover precondition, not deployment machinery or permission for a global gateway. A coordinated quiescence/drain might satisfy it operationally, but no such facility is assumed or created. Merely changing one file or routing identical operation IDs does not suffice because raw keys can collide with other route prefixes.

A globally instantaneous binary replacement is not proved mathematically necessary: stopping admission to the affected old paths, letting their transactions terminate, and only then activating the new order could satisfy the precondition without simultaneous replacement. The current source supplies no such rollout guarantee. Any narrower owner/cohort segregation would need proof against transfer and all raw/prefixed collisions; it is not assumed as an existing deployment capability. Ordinary rolling coexistence under unrestricted traffic is not safe to certify.

Maintenance stays O→P→I. No maintenance replay gates are moved to make deployment easier. Health must never acquire I/U to arbitrate any of these races; D4 is unchanged and not investigated here.
