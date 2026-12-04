# Phase 4D — sync and clear semantics

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Narrow transformation only

Current mutate (`routes/sync.ts:135–198`) is:

```text
authentication/envelope/hash
→ in-tx authority/immutable/evidence preclaim checks
→ raw I claim/replay
→ O initialization/lock/read
→ NEW-command clearEpoch equality
→ original entity/access/revision/authority validation and dispatch
→ physical write/Y/I response → COMMIT
```

Proposed fresh-command order:

```text
same preclaim checks → O initialization/lock/read → same raw I claim/replay
→ only if NEW: same clearEpoch equality → unchanged dispatch/output → COMMIT
```

Remove the old duplicate owner-initialization block; do not add two independently timed owner reads. No new access reconciliation, evidence trust, hash normalization or receipt namespace is allowed. Replay must still occur before the new-command epoch/target gates.

### Preservation and incompatibility ledger

| Semantic | Source / required treatment |
|---|---|
| Forbidden authority before parsing/replay | Lines 139–179: health eligibility, odometer/measurement and evidence guards; existing Phase 7 maintenance immutable denial can precede authority denial. Keep these checks before moved O, not just before I |
| Live maintenance/document precedence | Lines 237–243: immutable existing-service check before evidence authority on fresh write. Do not move all evidence validation to a generic early validator |
| Replay evidence check | Lines 181–189: old maintenance/document receipts still reject formerly ignored evidence authority. Preserve that branch separately |
| Receipt identity/hash | Raw operationId and full-body canonical requestHash unchanged. Schema-generation probe/helper unchanged. A same key/different body is still mismatch; a cross-route equal raw key is not valid replay merely because text matches |
| clearEpoch | Fresh mutate equality remains **after replay**. Moving equality before receipt would reject a previously accepted retry after clear |
| Replay side effects | Current committed replay can return without O (`181–189`). Unconditional moved O can **create a missing owner-state row** or acquire/wait on O where replay currently does neither. A strict no-owner-side-effect replay guarantee is not preserved by a literal block move; requires separately reviewed existing-receipt path/initialization design |
| Denial/storage precedence | Domain checks can retain order on healthy storage, but moved O can fail/block before old replay/mismatch checks. Do not claim identical errors/availability under lock/FK failure without a defined design. No new retry/timeout policy authorized |
| Mileage | Child ride authority guards, state-API exclusivity (`227–234`) and physical child/write then official P mileage (`303–329`) remain. Do not reorder or relax official-versus-observation logic |
| Idempotency/rollback | Claim, entity writes, sync state and response remain one tx. Failure rolls back newly inserted I; pending claims are not successful replay receipts |
| Privacy | Fresh command ownership/access remains required; committed raw sync replay currently precedes target reauthorization. Preserve, do not silently “repair” that historical behavior here |

## Clear is not ordinary mutation

There is **one mounted `/sync/clear`**. It validates raw nonempty ≤256 operationId and hashes the **whole body** (`533–540`). It **does not require or compare a caller clearEpoch**. Do not invent such a requirement.

Current:

```text
I → matching replay RETURN
→ O INSERT/lock/read
→ select nondeleted bikes garageAccessType <> SUBSCRIPTION_ONLY
→ select subscription-only IDs and filter active sync entities
→ tombstone selected P; revoke shares/Q, archive active listings,
  delete private component evidence links; retain component facts
→ record motorcycle deletes at old epoch+1
→ tombstone selected entities and append changes
→ save I response → O clearEpoch+1 → COMMIT
```

Proposed:

```text
O INSERT/lock/read → same I → matching replay RETURN
→ exact same selection/mutations/response/one epoch increment → COMMIT
```

Evidence: `sync.ts:541–576`. The SQL `<> 'SUBSCRIPTION_ONLY'` also **excludes NULL** by SQL comparison semantics; do not silently change it to “all unlocked bikes” or promote NULL classifications in clear. `deleted` is `bikes.length + entities.length`, not a distinct-motorcycle count. Component facts/history remain for restore, but private evidence links are removed. I receipts are retained, not cleared.

## Every clear-related path and concurrency case

| Case/path | Actual behavior and owner-first requirement |
|---|---|
| Fresh clear, body contains clearEpoch or extra fields | Only operationId validation is shown; body extras affect hash, not epoch admission. Preserve exact whole-body identity |
| Duplicate clear, same ID/body | Matching I response returns original result; **no new increment**, even if another clear has subsequently advanced O. Never compare current epoch before replay |
| Duplicate clear, changed body | Helper mismatch; original response/epoch unchanged. Do not normalize away body differences |
| Concurrent identical clear | AFTER O serialization before I removes raw-claim/owner inversion among these two; loser sees committed receipt and returns it. Failed first transaction rolls its I/epoch/tombstones back |
| Concurrent different clear | AFTER O serializes; two newly successful IDs increment twice. Later selection sees already tombstoned rows, but empty clear still increments once |
| Pending mutate then clear | AFTER O determines order before receipt. Mutate first commits its accepted old-epoch changes, clear then tombstones selected rows. Clear first increments epoch; a later **fresh** old-epoch mutate rejects and rolls back claim |
| Existing mutate receipt after clear | Replay still precedes fresh clearEpoch check; old result can be returned. This is not permission to reapply physical mutations |
| Stale fresh client | `/sync/mutate` rejects clearEpoch mismatch at 195–196. `/sync/clear` does not implement the same client-epoch gate |
| Sync pull | `sync.ts:104–128`: tx O before state/change collection. Keep it on same owner boundary; does not claim I |
| Live account import | `account.ts:233–237`: O then requires stored epoch zero. It cannot be treated as a fresh command at any new epoch |
| Garage delete/restore | `garage.ts:715–769`: owner tx and state clearEpoch used for sync changes; motorcycle tombstone/restore is not `/sync/clear` and does not establish that every delete increments O |
| Transfer | `ownership.ts:428–469,526–529`: sorted both O protects target owner changes; **ownership E and owner clearEpoch are different**. Transfer uses each existing owner's clearEpoch for sync publication, not a new clear |
| Transfer then old owner clear | Selection uses current P owner, so moved motorcycle is not selected. Prior I response under old owner can still replay. Old receipt does not migrate to recipient |
| Clear then transfer | Clear tombstones selected P/revokes active Q under O. Transfer rechecks credential/target after both owners; do not permit partial transfer cleanup across commits |
| Clear vs background purge | Motorcycle purge has no O and obtains P first; after waiting, current row predicates still govern. Owner-first alone is not a global cleanup lock. H4 Health output/source gates are unchanged |
| Clear vs compatibility garage create | **Residual R2**: legacy/motorcycle create can hold matching prefixed I then wait O while proposed clear holds O and waits same raw I. Owner-first in clear alone is insufficient |

## Design disposition

The domain suffix can remain intact for fresh commands. Literal unconditional movement changes replay's O initialization/availability footprint. No acceptance is granted for silently changing that behavior, authority-denial precedence or timed error outcomes. Review a narrow committed-receipt fast-path/initialization choreography if strict replay side-effect compatibility is required; do not invent it as already implemented.

R1-BEFORE-AFTER-GRAPH.md identifies two omitted receipt issuers and a non-I initializer/deleter cycle. Fixing only clear cannot close the graph. Qualification cases are proposals only: lost ACK, pending insert rollback, equal ID/different whole body, two different empty clears, stale epoch replay versus fresh mutation, NULL/subscription-only selection, transfer and both omitted garage issuers.
