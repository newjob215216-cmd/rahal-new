# 4G — Three-dimensional policy matrix

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

No combination is selected. “Compatible” below means not logically contradictory at the product-contract level, **not** implementation feasibility or graph closure.

## Coverage of all 27 combinations by factors

Each row covers the three explicit C columns; A3 is conditional on its exact safety set being ratified. No incompatible combination is silently discarded.

| Replay × uniqueness | C1 delete-wins | C2 bootstrap-wins | C3 insertion boundary |
|---|---|---|---|
| A1 × B1 | Logical compatibility; current replay plus new overlap-failure contract; C1 feasibility unresolved; native uniqueness cycles retained | Closest existing broad semantics; replay and R3/uniqueness design still unresolved | Historical replay compatible; lifetime boundary needs precise approval; native uniqueness cycles retained |
| A1 × B2 | Adds occupied-key early rejection and C1 overlap enforcement gap | Historical receipt behavior plus release-race rejection and clean recreation | Same plus explicit committed-insertion lifetime boundary |
| A1 × B3 | Both participant discovery and overlap enforcement unproved | Conditional participant proof; no current complete protocol | Conditional participant proof; conceptual lifetime not a discovery mechanism |
| A2 × B1 | Current-access replay changes raw history delivery; C1 unproved; uniqueness cycles retained | Current access must not interpret same recreated U ID as restored bike authority | Current access must distinguish target authority from conceptual generation |
| A2 × B2 | Two changed denial boundaries plus C1 gap | Explicit current-access denial, occupied-key rejection and recreation semantics | Same plus insertion-boundary semantics |
| A2 × B3 | Current replay dependencies plus unresolved participant and lifetime proofs | Conditional; discovery cannot expand Health locks | Conditional; no generation-based locking implied |
| A3 × B1 | Exact safety set plus C1 enforcement unresolved; native uniqueness cycles retained | Minimum safety permits historical content, not restoration after deletion | Same; policy lifetime label alone cannot filter old incarnations |
| A3 × B2 | Two safety/rejection decision points plus C1 proof gap | Potentially bounded policy surface, but no surgical proof | Same; explicit insertion definition required |
| A3 × B3 | Safety set, complete participant set and C1 proof all unresolved | Conditional, not a complete option ready for implementation | Conditional; generation label cannot fix missing participants |

## Explicit contradictions and unavailable guarantees

* C1 and C2 cannot both govern the **same overlapping successful deletion/post-delete insertion**: one demands failure, the other permits clean creation.
* C1 plus C3's unqualified “every committed insertion defines an admitted new account” contradicts C1 when insertion follows an overlapping delete. A scoped exception would be a new owner decision, not implicit reconciliation.
* C2 and C3 can be combined as permission plus event definition, but only if the owner explicitly accepts both meanings; they are alternatives on the sheet until then.
* B1 with a promise of “always immediate USERNAME_TAKEN, never native contention failure” contradicts B1.
* B2 with a promise to preserve all release-race success opportunities contradicts its occupied-observation rejection.
* B3 with incomplete participants is not B3. Falling back to database arbitration would be a hybrid requiring approval.
* A1 with universally current motorcycle authorization contradicts historically earlier raw replay. A3 plus universal ownership checks converges toward A2, not the minimum A3.
* Any A option promising revocation of an already delivered response is impossible. A2/A3 “before delivery” means a defined last server decision, not authority extending through network delivery.
* Any option that restores deleted history, assigns old ownership automatically, or uses same external user ID as proof of past access violates the retained product constraints.

## Architecture, schema and global locking

| Combination family | Existing architecture / surgical prospects | Schema or global-lock implications |
|---|---|---|
| A1/B1/C2 (or C3 with no persisted generation claim) | Closest to current authority boundaries; **not** a solved lock-order design | No schema inherently required; unresolved replay/R3/R4 remain |
| Any A2 | Adds current access to historical raw replay; multiple route boundaries | No schema inherently required; additional application dependencies need proof |
| Any A3 | Potentially limited if safety set is narrow | No schema inherently required; lifecycle/redaction consistency unproved |
| Any B2 | Potentially local policy change; explicit changed rejection semantics | No schema inherently required; does not remove final DB uniqueness |
| Any B3 | Complete-participant protocol not established | Global locking cannot be assumed. If required to make discovery complete, option is inadmissible under current constraints |
| Any C1 | Request-overlap enforcement not established by present U/O state | May require durable lifetime/coordination capabilities absent today; **no schema-free proof and no schema authorization** |
| Any claim of persisted C3 generation separation | Beyond conceptual insertion boundary | Would require a separately established mechanism; a new generation/tombstone column is prohibited here |

Every combination is compatible with the **unchanged H4 isolation requirement only if application writers remain separate from Health**. No combination requires Health dependencies by policy definition. A later design adding Health I/proposal/credit/workshop/outbox locks would be rejected, not counted as a compatible implementation.

## Smallest sufficient owner decision set

Three selections are necessary but bare A/B/C labels are insufficient:

1. Replay option **plus** its observation/decision event, precise safety/authority scope, mismatch-versus-deletion precedence and handling of targetless clear/create replay.
2. Uniqueness option **plus** acceptance of release-race rejection or native failures, cooldown/no-op precedence, advisory availability and infeasibility handling for B3.
3. Lifecycle option **plus** overlap definition, admission of post-delete insertion, definition of continuation/new creation and lifetime/error treatment without automatic retries.

These decisions make intended product outcomes determinate. They do not make an implementation mechanically determined or remove the need to prove a feasible surgical design. If owner requirements demand currently unavailable guarantees, return to the owner rather than silently weaken them.
