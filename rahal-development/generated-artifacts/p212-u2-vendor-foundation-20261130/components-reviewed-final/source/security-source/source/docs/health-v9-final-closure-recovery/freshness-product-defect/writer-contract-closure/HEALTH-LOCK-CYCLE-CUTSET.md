# H4 — cut-set and remaining graph

Source-level semantics only; runtime schedules executed = 0. Use the contract roster, not a fresh full FK/index catalog.

## Full contracted acquisition-family graph

Arrows below are branch-qualified acquisition families; they are not simultaneous SQL locks on every table in a file. I is `(owner_id,operation_id)` uniqueness, not a generic motorcycle index.

```text
Health active: O insert[unique→U FK] → O row → access P → X unique→P FK → C unique→X FK
Health proposed: U KEY SHARE → G_O → O insert/row → G_X(C then X) → G_K
                 → source relation preclaims → U UPDATE → all owner P
                 → target E/all M/all H/user billing → C* → X/C output → COMMIT

Maintenance: O insert/row → access → workshop/QR → P → I → M → audit/sync
Ride:        I → P → session → ride → P mileage
Sync live:   I → O insert/row → dispatched P/M/rides/clear
Garage/import/billing/helpers: O → owner access/P/billing/M/E → optional I/sync
Transfer:    sorted O owners → credential → P/E → I → private/component cleanup → P
History:     O → P → correction H → H INSERT
OCR:         O → proposal → scanner access → P → M/credits
Retention:   P → outbox/AI → C → X → scoped children/E/P delete
Account:     O → dependent outputs/catalog/access/source deletions
Catalog:     config/source/version/fact/conflict DML → unique/FK parents (linked source can need P)
Workshop:    workshop → QR
Credit job:  O → credits → proposal
```

Pure nonmutating dependency actors remain in this graph where they can hold a resource an A writer later requests. They are not thereby independent canonical mutators.

## Gate set

| Gate/resource and position | Mode, scope, conflicting actors | Cycle cut and remaining risk | Throughput |
|---|---|---|---|
| G_O steps 1–3: U key + O relation + O row | KEY SHARE NOWAIT; SHARE ROW EXCLUSIVE NOWAIT; O FOR UPDATE NOWAIT. Relation gate is all owners; rows one owner | Removes Health U-exclusive→O uniqueness against O reservation→U FK. Tuple-only O lockers fail final NOWAIT. Does not remove I→O versus O→I between other writers | Relation-wide O DML serialization during short protected phase; unrelated owner traffic can reject Health |
| G_X step 4: categories then snapshots | SHARE ROW EXCLUSIVE NOWAIT, relation-wide | Removes Health P→X uniqueness against X reservation→P FK. Cuts purge P→outputs inversion by Health's later P NOWAIT. Does not exclude tuple-only readers; X row NOWAIT still required | All output DML serialized; concurrent Health admissions commonly reject, even different motorcycles |
| G_K step 5: five predicate relations | SHARE NOWAIT, relation-wide | Excludes membership/activation DML before source rows; preexisting catalog DML rejects. Linked-source parent edge cannot make Health wait because P request is NOWAIT | Catalog import/admin write contention; harmless reads compatible |
| Relation preclaims step 6 | ROW EXCLUSIVE NOWAIT, relation-wide metadata protection | Avoids explicit waiting on incompatible relation access; **not a source DML gate**. Unrestricted index/DDL maintenance outside claim | Generally compatible with ordinary DML |
| G_U + G_ROWS steps 7–9 | FOR UPDATE NOWAIT; owner user/all owner P/target E,M,H/all user billing | Existing source edit cut + immediate FK insertion/reparenting fence; prevents source changes after completed protection. Each failed row request rejects Health before C* output | Row-scoped but all owner bikes and entire target history/maintenance populations; contention/memory cost grows with history |
| Final action + identity try arbitration | Single retained tx, exact equality before try advisory/lookup; no waiting advisory | C0 changes before protection rejected; G_X, owned P/X parents remove implicit output writer waits. Not a coordination mechanism for unrelated I/proposal/credit operations | Calculation detached; locks only during fixed capture/admission/history actions |

Each gate family has a distinct necessary purpose under this design: omit G_O and initialization can wait; omit G_X and output uniqueness can wait; omit catalog predicate protection and new matching facts can enter; omit parent locks and inserts can enter; omit child rows and existing edits survive. This is a **sufficient candidate Health-relative set**, not a mathematical proof of the globally smallest set over every possible implementation. Lower-throughput alternative identities/scoring/gateways are not proposed.

## Graph after cuts

```text
FULL IN-CONTRACT GRAPH
  → G_O/G_X/G_K + complete parent/row NOWAIT protection + exact C0/C* action
  → no ordinary-application waiting edge from protected Health to another writer
  → hence no cycle containing protected Health (under supported native semantics)
  → BUT writer-to-writer residual R1 remains:

      maintenance holds O(owner) [+P]
        → waits I(owner, "maintenance-complete:<bike>:<op>")
      sync holds I(owner, same accepted string)
        → waits O(owner)

  → NOT an acyclic FULL IN-CONTRACT graph.
```

R1 is now concrete, rather than “operation namespaces might overlap”:

- `routes/maintenance.ts:349,379–386`: owner lock precedes receipt INSERT with `maintenance-complete:${bike.id}:${operationId}`.
- `routes/sync.ts:140–144`: live operationId accepts any nonempty string up to 256, no reserved-prefix exclusion.
- `routes/sync.ts:69–91,181–193`: claim uses that raw string before owner initialization/FOR UPDATE.
- Choose ordinary short bike/operation IDs so the constructed receipt fits 256; same authenticated owner, valid sync envelope and current clearEpoch. Sync can reserve the receipt before dispatch would reject a body or hash; that later validation does not prevent the wait edge.
- Existing committed O is sufficient. Maintenance locks O, sync inserts I and then waits O, maintenance next attempts I and waits sync's uncommitted claim. Either participant can be deadlock victim. No runtime execution here.

Ride's raw operation ID (`routes/ride.ts:117–145`) has the same namespace capability and P dependency. It is not safe to fix only sync while asserting every raw-receipt issuer is owner-first.

R1 **does not by itself demonstrate stale output by the proposed protected Health action**: Health never waits for I and C0/C* remains intact. It does defeat the brief's stronger requested *full contracted acyclic remaining graph*. These are deliberately separate conclusions; do not attribute an existing writer-only cycle to a Health implicit wait.

## Narrow next candidate, not authorized or proved complete

Move owner acquisition before raw I claim in live sync mutate/clear and ride command, retaining deny/validation precedence and receipt identity/replay semantics. Then same-owner I claimants serialize through existing O row, matching maintenance/garage/transfer/component receipt callers; no new universal lock manager.

Exact affected source: `routes/sync.ts` transaction callbacks at 152 and 540; `routes/ride.ts` command transaction at 140. Verify complete receipt issuer coverage and cross-owner cleanup/transfer branches before declaring the **writer-only** remaining graph acyclic. Adding only Health's gates cannot cut R1 when no Health transaction exists.

This is why result is B, not C: a small writer-specific change remains plausible. It is also why three local gates alone cannot justify A. No implementation, numerical timeout, namespace rewrite or universal gateway is authorized.
