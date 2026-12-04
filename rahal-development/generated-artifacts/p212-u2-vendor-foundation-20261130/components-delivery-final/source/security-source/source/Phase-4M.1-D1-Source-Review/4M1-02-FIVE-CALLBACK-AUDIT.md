READ-ONLY SOURCE REVIEW · NO RUNTIME QUALIFICATION · NO ACTIVATION

# Actual five-callback inventory and individual audit

All abbreviated route paths mean `artifacts/api-server/src/routes/`. Old citations are at pre-implementation HEAD in report 01; current citations are at review entry HEAD.

## Transaction map

| Actual callback | Old sequence | Actual new source |
|---|---|---|
| Sync mutate | `sync.ts:152–198`: prechecks→I/R→match or O initializer/lock/read→epoch→domain | `153–200`: full probe skips O; original prechecks→I/R→terminal replay/error or private NEW throw; `524–533`: await wrapper then one final; final O at `156–160`, independent I at 190, original fresh suffix `201–521` |
| Sync clear | `sync.ts:540–545`: I/R→hit or O initializer/lock/read | `558–567`: conditional O skipped by probe; I/R→hit or NEW throw; `600–606`: exact-identity final; final O `560–563`→I 565→suffix `568–597` |
| Raw state | `ride.ts:140–154`: I/R→hit or now/session discovery; no O | `143–154`: conditional final-only O helper 144→raw I/R `145–152`→NEW throw; `483–489` full-wrapper completion then final; original suffix `155–481` |
| Motorcycle create | `garage.ts:299–314`: optional prefixed I/R→hit or O→owner-state/capacity | `302–315`: final-only O 303→optional I/R `305–312`→NEW-probe throw 314; entry `428–434` uses receiptId; suffix `316–426` unchanged |
| Actual legacy ride create | `garage.ts:874–889`: optional prefixed I/R→hit or O→live target | Actual callback `890–903`, not preflight: final-only O 891→optional I/R `893–900`→NEW throw 902; entry `942–948`; original suffix `904–940` |

**PASS — SOURCE-CONFORMANT** for each source map. BEGIN/rollback/COMMIT are provided by unmodified installed `node-postgres/session.js:180–194`, not implicit standalone O transactions. Native termination remains OPEN, not qualified.

## Sync mutate

Identity and private body/op are at `sync.ts:136–138`; envelope/Health-authority exception remains `139–147`. Original pre-receipt denial precedence is retained at `164–189`; matching maintenance/document replay still asserts evidence authority at `194–197`.

Actual insertion-confirmed NEW probe exits at 200, before epoch equality 201. Final O maintains both ownerState and lockedOwner bindings, then independently claims. Final match returns at 198 before current epoch/target gates. Fresh clearEpoch equality, entity/revision/access/authority/immutable/configuration/mileage/Y logic remains in the unchanged suffix.

Mutate does not newly increment clearEpoch; historical replay never reaches fresh epoch equality/Y/domain code. Response transform `534–537` and original catch/status branches `538–545` remain.

**PASS — SOURCE-CONFORMANT.** A live preclaim immutable-service read for a forbidden-authority command is an original denial check, not a newly imposed current-target replay gate; do not remove it as an A1 “repair.”

## Sync clear

Whole original request body cloned at `554`, hashed at 556; operation validation remains `551–552`. No selected-field/default hash rewrite or new caller-epoch equality is present.

Fresh selection `568–572` retains SQL `garageAccessType <> 'SUBSCRIPTION_ONLY'`, including NULL exclusion, plus locked-bike/entity filtering. Recoverable tombstone/privacy/revocation/Y/response sequence stays `573–597`. The single owner-state epoch update is 596; response at 594 uses that same next epoch. Both initial/final matching replay return at 566 before suffix; no replay increment.

Response/error map `607–608` is unchanged. **PASS — SOURCE-CONFORMANT**; native epoch/atomicity behavior OPEN.

## Raw ride

RecordedAt/default/window check occurs once at `ride.ts:133–139`; unchanged command-specific infinity exceptions retained. Hash is outside transaction at 141. Probe stops before fresh now/session 155–157.

Final O at 144 is newly required, not a new current-bike replay gate. Match returns 152 before session/target reads. Original P-before-existing-S logic remains `162–171`, with original command-dependent START/saved-ride branches, not a fictitious uniform P/S sequence. Live SAVE merge/normalization remains in the suffix; no database-dependent result is hoisted.

Response/odometer wrapper `490–494`; errors `495–498`: 404 NOT_FOUND, 410 trash expiry, 409 conflict/invalid transition, ordinarily 400 otherwise. Final O unclassified failure retains that ordinarily-400 mapping.

**PASS — SOURCE-CONFORMANT**; native state transitions, locks and rollback/pool safety OPEN.

## Motorcycle create

Original validation `garage.ts:289–296`; contextual key/hash now fixed at `299–300`. Probe stops at 314 before capacity/configuration/server UUID/domain/service work. Final NEW retains original capacity 317, server UUID 320, live configuration/identity `321–380`, created-only initial mileage `382–392`, knowledge-profile guard `393–399`, created-only initial service `400–421`, Y 422, receipt response `423–425`.

Replay envelope 312 is `{row: receipt.response, created:false, replayed:true}`; presentation `435–436` preserves 201 created versus 200 non-created/replay and configuration/error handling.

No opId means receiptId absent, initial entry 430 uses false, O remains at 303, I is skipped, suffix runs once in one transaction. **PASS — SOURCE-CONFORMANT**, not D1 applied to the no-opId path.

**LOW documentary precision finding:** Phase 4M report 04 calls profile creation “created-only.” Actual source `393–399` is guarded by row.configurationId, not inserted.created. That original guard is unchanged; it is not an implementation defect. This review records the exact behavior and does not amend the old report.

## Actual legacy ride create

Earlier preflight/helper remains `garage.ts:45–65,869`; original prepared ID/date value 870; payload validation `875–880`. Detached private body/prepared nested payload `881–884` does not repeat preparation. Stable key/hash `885–888`.

Actual receipt transaction is at 890; NEW-probe throw 902 precedes live target 904. Original current target/access/tombstone, domain dedup/hash, insertion-governed mileage, receipt/Y sequence stays `904–940`. Presentation `949–951`: internal marker removal, duplicate/replay 200 versus inserted 201, original odometer wrapper. Route catch `985–990` is unchanged.

No opId uses false at 944 and one original no-I transaction. There is no separate recordedAt local in this branch: prepared startedAt/endedAt and original request dates remain once-only; none is invented. **PASS — SOURCE-CONFORMANT**; earlier preflight effects and domain/native behavior are distinct future coverage obligations.
