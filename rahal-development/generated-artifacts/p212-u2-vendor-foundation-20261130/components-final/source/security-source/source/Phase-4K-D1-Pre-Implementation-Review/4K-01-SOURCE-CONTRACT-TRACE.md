READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Source-to-contract trace

## Authority and classification

Review at HEAD `affef6a32138bca15d71d6d18938b47da263943b`. Authoritative contract/gate: `docs/health-v9-final-closure-recovery/freshness-product-defect/writer-contract-closure/d1-approved-contract/D1-APPROVED-IMPLEMENTATION-CONTRACT.md` and `D1-IMPLEMENTATION-GATE.md`. The attached owner decision and approved semantic exception remain fixed. This review changes neither contract nor source.

API citations below are relative to `artifacts/api-server/src/`. Vendor/schema paths are repository-relative. Classifications:

* **SOURCE-CONFIRMED**: actual current code/control flow.
* **SOURCE-CONDITIONAL**: specified future transformation is source-feasible; not implemented.
* **RUNTIME-QUALIFICATION-REQUIRED**: effective DB/transport/operational premise, not proved by reading code.
* **CONTRACT-DEFECT**: implementation-critical gap requiring a targeted contract/gate correction.

Final verdict is **B**, specifically the abnormal transaction/pool-disposition qualification gap explained in report 03. Successful intentional probe rollback is feasible. Neither semantic approval nor the protocol itself is rejected.

## Contract sections mapped to source

| Contract requirement / section | Current evidence | Classification / review |
|---|---|---|
| §1 authority/status and §2 approved bounds | Owner decision explicitly approves only semantics; §1 withholds implementation/runtime/activation | SOURCE-CONFIRMED as documentary authority, not implemented behavior |
| §2/§3 same owner/op index, no new namespace | `lib/db/src/schema/rahal.ts:262–271` declares users FK, response and owner/op unique index | SOURCE-CONFIRMED declaration; effective deployed FK/index behavior RUNTIME-QUALIFICATION-REQUIRED |
| §3 request hashes | `lib/syncPrimitives.ts:5–12`; sync `151,539`; ride `141`; garage `300–301,875–876` | SOURCE-CONFIRMED current representations; freeze once is SOURCE-CONDITIONAL |
| §4 original route prechecks | Sync `15–18,135–180`; ride `114–138`; garage `286–296,856–873` | SOURCE-CONFIRMED; retain order SOURCE-CONDITIONAL |
| §4 existing historical hit terminates | Sync `181–189,541–542`; ride `145–149`; garage `305–310,880–885` | SOURCE-CONFIRMED for intended existing-hit branches; sync payload-null ambiguity requires explicit future insertion outcome already required by §5 |
| §4/§5 new-probe insertion proof | Sync `78–91` raw RETURNING; ride `142–145` raw RETURNING; garage `303–305,878–880` ORM returning | SOURCE-CONFIRMED available before callback finishes; tagged outcome SOURCE-CONDITIONAL; actual pending/FK resolution RUNTIME-QUALIFICATION-REQUIRED |
| §4 probe domain-free | Fresh suffix starts sync `191`, clear `543`, ride `151`, create `313`, legacy `888` | SOURCE-CONDITIONAL cut points before these lines; sync mandatory preclaim SELECTs remain, not fresh row/domain work |
| §5 private abort/full rollback | Installed Drizzle node-postgres `session.js:185–194` awaits rollback then rethrows callback error | SOURCE-CONFIRMED successful-path mechanics; invocation-private identity SOURCE-CONDITIONAL; runtime acknowledged termination RUNTIME-QUALIFICATION-REQUIRED |
| §5 failure cannot continue | Rollback SQL errors are distinct thrown failures; callback sentinel does not traverse query wrapper | SOURCE-CONDITIONAL exact identity guard; no broad catch. Commit error cannot authorize final |
| §5 abnormal pool lifetime | `session.js:184,193` BEGIN outside try/finally, release without error in finally; pg-pool release checks queryability, not transaction status | CONTRACT-DEFECT: no explicit dirty-reuse/failed-BEGIN disposition acceptance test in gate. This is separate from safe sentinel continuation |
| §4 final BEGIN→O→I | Current callbacks already contain O and suffix; raw can import existing `lockGarageOwner` in its own route file | SOURCE-CONDITIONAL within three files, no standalone O transaction. Actual lock lifetime RUNTIME-QUALIFICATION-REQUIRED |
| §4 matching/mismatch skips suffix | Current branch returns/errors before source fresh suffix | SOURCE-CONDITIONAL preserve these branches in final; missing-row differences SOURCE-CONFIRMED |
| §4 domain/response atomicity | Sync `510–517,568–577`; ride `438–477`; garage `398–424,901–925`, each inside actual transaction | SOURCE-CONFIRMED transaction grouping; native durability/commit ACK RUNTIME-QUALIFICATION-REQUIRED |
| §6.1 configuration/authority precedence | Sync `15–18,142–180`; replay-only evidence `185–187`; fresh epoch `195–196` | SOURCE-CONFIRMED; preserve repeated replay-only checks on final hit SOURCE-CONDITIONAL |
| §6.2 clear selection/epoch | Sync `546–550` SQL `<>` and owner selection; `573–575` one increment/new response | SOURCE-CONFIRMED; no new equality gate. Null-selection/replay effects RUNTIME-QUALIFICATION-REQUIRED |
| §6.3 recordedAt/P/S | Ride `132–138` once before transaction; `151–164` fresh now, target P then existing S | SOURCE-CONFIRMED; new final O SOURCE-CONDITIONAL and approved, not reconstructed current behavior |
| §6.4 create/no-I/service | Garage `294–304` optional op; `313–318` O/capacity/new ID; `325–396` catalog/identity/initial mileage/profile; `400–418` service only when created | SOURCE-CONFIRMED; preserve no-I branch and final-only service SOURCE-CONDITIONAL |
| §6.5 legacy preflight/generated ID | Garage `45–65,860–861`: separate transaction commits before normalization/generated ID and actual transaction `874` | SOURCE-CONFIRMED; run once and freeze generated legacy ID SOURCE-CONDITIONAL |
| §6.5 createRideOnce/mileage | `lib/privateHistory.ts:171–179`; garage `901–914,920–925` | SOURCE-CONFIRMED successful insertion controls mileage/Y; actual duplicate concurrency RUNTIME-QUALIFICATION-REQUIRED |
| §6/§7 wrappers/errors | Sync `518–529,578–579`; ride `479–487`; garage `426–427,927–929,963–968` | SOURCE-CONFIRMED current mappings, no normalized terminal API; prospective approved transitions SOURCE-CONDITIONAL |
| §7 UNKNOWN | Drizzle rollback/rethrow cannot certify a COMMIT that lost its ACK; source HTTP error is not a DB outcome proof | RUNTIME-QUALIFICATION-REQUIRED with SOURCE-CONDITIONAL terminal stop; no automatic retry |
| §8 deletion/recreation | Account `95–117` upsert/O, `516–523` retained-ownership denial, `578–593` I/O/U cleanup | SOURCE-CONFIRMED current paths; fixed C2/C3 actual-new-insertion boundary is product authority, not proved by an upsert update; schedule qualification required |
| §8 transfer/redaction | Ownership `428–528` new ownership/private cleanup; ride `580–602` bounded receipt redaction | SOURCE-CONFIRMED bounded source behavior; interleavings RUNTIME-QUALIFICATION-REQUIRED |
| §9 three-file boundary | All five receipt/domain callbacks are in sync/ride/garage; existing O/hash/privateHistory/DB facilities reusable without editing them | SOURCE-CONDITIONAL successful implementation; abnormal pool qualification may invalidate that boundary and must fail closed |
| §10 activation / gate G6 | Existing I→O/I→P and maintenance O/P→I paths support the stated conflict graph | SOURCE-CONFIRMED graph; operational fence/drain RUNTIME-QUALIFICATION-REQUIRED, not current activation readiness |

## Current transaction boundaries, explicitly

Sync mutate and clear each have one actual transaction containing new I→O→suffix→response. Raw ride has one I→discovery/P/S→suffix→response transaction, no current O. Motorcycle create has one optional-I→O→suffix transaction. Legacy ride has an earlier independently committed owned/access transaction, then a distinct optional-I→O→ride suffix transaction. Optional no-opId garage requests never enter receipt arbitration.

The issued target splits only confirmed fresh receipt probes, not all requests, not earlier preflights and not all database activity. No source statement proves the deployed isolation level or a safe live cutover.

## Scope and minimum correction

The source supports explicit insertion evidence, successful intentional full rollback and final O/I/domain grouping without new schema, namespace, generation, manager or vendor patch. The outstanding correction is to make **abnormal client disposition** a named blocking prerequisite: successful rollback continuation proof must not be described as proving safe pool handling when rollback or BEGIN fails. Add precise failure-disposition evidence and stop conditions to the gate, not a new semantic approval request.
