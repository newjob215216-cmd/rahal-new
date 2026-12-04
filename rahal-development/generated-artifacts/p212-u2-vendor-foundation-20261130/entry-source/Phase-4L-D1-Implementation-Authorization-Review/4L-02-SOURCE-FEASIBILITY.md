READ-ONLY AUTHORIZATION REVIEW · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Current-source feasibility and three-file boundary

## Evidence convention and present state

Reviewed against HEAD `5637f4ee5936fabaa8d9f65d93c9af96a3840df4`, with a clean entry tree. `S`, `R`, `G` below mean `artifacts/api-server/src/routes/sync.ts`, `ride.ts`, `garage.ts`. Other API library citations are relative to `artifacts/api-server/src/`; DB and installed-package paths are repository-relative. These are source observations, not executed behavior.

The five callbacks remain **pre-D1 implementation**:

| Callback | Current claim and subsequent work | D1 split present? |
|---|---|---|
| Mutate | S:181–193 claims/replays I, then initializes/locks O for fresh work | No |
| Clear | S:541–545 claims/replays I, then initializes/locks O | No |
| Raw state | R:140–164 claims/replays I, then discovers session and locks target before existing session; no O acquisition in this callback | No |
| Motorcycle create | G:299–315 optional prefixed I before O/capacity | No |
| Actual legacy ride create | G:874–901 optional prefixed I before actual O/target/createRideOnce; G:860 earlier preflight is separate | No |

The missing target code is exactly what a future implementation authorization would permit. Its absence is not proof that the transformation needs a fourth file.

## Source boundary test A–G

| Test from owner brief | Answer | Exact evidence and bounded inference |
|---|---|---|
| A. Entire approved choreography inside three files? | **YES — source-feasible, runtime-conditional** | All receipt calls and route success/error closures reside in S/R/G; new-probe cut points S:191,543; R:151; G:313,888. Each full transaction promise can be awaited and split locally without moving domain work into the probe |
| B. Required request-derived values frozen there? | **YES** | S:137–151,535–539; R:116–138; G:288–295,860–876. Route scope already owns bodies/IDs/prepared value/recordedAt. Hashes currently computed inside R/G callbacks can instead be retained in the same route scope, using the same original representations. No new normalization or request mutation is needed |
| C. Independent insertion evidence captured there? | **YES** | S:78–101 raw RETURNING is available before local helper discards newness into null; R:142–149 raw returned rows; G:303–310,878–885 ORM returned rows. See report 03 |
| D. Deliberate full rollback without wrapper edit? | **YES — source mechanics; clean native completion unqualified** | Installed Drizzle `node-postgres/session.js:180–194` awaits full rollback and rethrows the direct callback identity. A per-invocation planned throw can be recognized outside the awaited full transaction. No normal return or nested savepoint. See report 04 |
| E. Final O before final I? | **YES** | S:191–194,543–545 already contains O initializer/lock; G:82–84 delegates to existing `garageAccess.ts:178–182`, used at G:313,888. R can import that existing exported helper inside its authorized file, without editing the helper module. O stays inside final until completion |
| F. All five consistently changed there? | **YES** | Both S routes, raw R callback, and both actual G callbacks have separable claim/hit/fresh branches and local route wrappers. Optional-no-I G paths and prior legacy preflight are explicitly excluded from receipt splitting |
| G. Any required behavior forces fourth production file? | **NO — not demonstrated by current source** | Local outcome, request preparation and orchestration fit existing route files. No shared helper, schema, pool or driver edit is needed for the successful path. This is not a finding that every abnormal pool condition can qualify unchanged |

## Owner lock lifetime and original suffix

Mutate's existing initializer captures `ownerState` at S:191–192, locks at 193 and reads `lockedOwner` at 194. Clear does the analogous work at 543–545. Moving these existing statements into final before I is possible without changing their semantics; retain both objects where the original suffix needs them. Do not discard the original variables and accidentally replace Y/clearEpoch behavior with a different loader.

G's `lockSyncOwner` delegates to `lockGarageOwner`; that helper inserts sync owner state and takes `FOR UPDATE` inside its caller's transaction (`lib/garageAccess.ts:178–182`). It does not insert/recreate U. R may reuse the same helper, rather than modifying a shared file or initializing O in a committed pretransaction. Raw's new O failure surface is already owner-approved.

Original suffix blocks remain final-only after NEW: S:195–516 and clear 546–576; R:151–477; G:314–424 and 889–925. They contain live epoch/target/access/configuration/session/domain checks; this review is not permission to replace them with simplified logic.

## Explicit limits and possible blockers

The installed wrapper does **not** expose a universal clean-client status API: BEGIN is outside try/finally, rollback failure still reaches release without an error argument. The pool does not test transaction status before reuse. That is the already-corrected **conditional K-POOL-01 risk**, not newly available evidence proving the boundary impossible.

No runtime fault, timeout, deployed constraint or native arbitration result was obtained. Accordingly, “D is YES” means the approved successful planned-abort choreography is implementable at source level; it does not mean abnormal disposition qualifies. “G is NO” means no unavoidable fourth-file dependency has been demonstrated, not that scope expansion can never be needed.

If later evidence establishes unavoidable wrapper/pool/driver/shared-module/fourth-file/global/schema/retry changes, this recommendation does not survive for that scope: **STOP for a new scope decision**. No local workaround is recommended.

## Feasibility conclusion

A–F are YES within their stated source/qualification distinction; G is NO on present source evidence. The written boundary is sufficiently precise for the owner to authorize a separate bounded implementation phase. Actual conformance and runtime safety remain future gates, not passing results.
