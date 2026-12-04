READ-ONLY AUTHORIZATION REVIEW · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Independent insertion evidence authorization review

## Four separate decisions

| Outcome | Required basis | Allowed probe/final consequence |
|---|---|---|
| NEW_INSERT_CONFIRMED | This exact transaction/invocation/key's awaited INSERT returns its actual insertion row/evidence | Probe: no suffix, planned full rollback. Final: unchanged fresh suffix, success only after atomic commit |
| EXISTING_MATCH | No insertion by this claim; original conflict SELECT finds matching authoritative hash | Initial hit terminal with original replay checks/wrapper; final hit skips suffix |
| EXISTING_MISMATCH | Original conflict SELECT establishes different hash | Original route failure; no suffix/final from probe |
| UNKNOWN | Outcome or clean termination cannot be established | Terminal; no automatic retry, repair lookup or fresh fall-through |

Original known errors, including missing-after-conflict, remain their original error paths. These conceptual distinctions do not create new public response fields, receipt statuses or HTTP mappings.

## Exact existing evidence and local future responsibility

All route citations below are under `artifacts/api-server/src/`.

| Claim | Available evidence | Existing-read/error behavior | What the later authorized file can retain |
|---|---|---|---|
| Mutate | `routes/sync.ts:78–90`, both raw INSERT branches RETURNING operation_id; `.rows` inspected at 91 | `92–101`: missing or different hash throws hashMismatch; matching returns prior.response; caller at 181–189 uses null as fresh sentinel | Separate rows-derived inserted outcome from matching response; keep original compatibility SELECT, key/hash, known errors and replay evidence checks |
| Clear | Same local helper; call `sync.ts:541–542` | Same conflict behavior, clear-specific external mapping at 579 | Same independent local helper result, distinct clear suffix/response |
| Raw state | `ride.ts:142–145`: awaited raw INSERT RETURNING operation_id | `146–149`: missing or different hash uses original fail/conflict; hit returns stored response | Preserve returned insertion evidence separately at each stage; do not infer NEW from stored JSON |
| Motorcycle create | `garage.ts:303–305`: awaited owner/op onConflictDoNothing returning array, claimed[0] | `306–310`: missing row dereference is generic error; differing hash hashMismatch; hit has row/created:false/replayed:true | Same ORM inserted-row evidence and original replay envelope, only on operationId path |
| Actual legacy ride | `garage.ts:878–885`: awaited ORM returning array, claimed[0] | Missing dereference generic; differing hash hashMismatch; hit spreads response/default and sets __replayed | Same evidence; do not confuse receipt insertion with successful ride insertion governing mileage |

The sync helper is **file-local**, not exported: declaration at 69, exactly two call sites at 181 and 541. The issued base contract §9 explicitly assigns its insertion-versus-existing representation to the future `sync.ts` edit. Therefore the brief's “do not modify shared helper” restriction does not require rejecting this local edit. It forbids modifying shared modules such as `syncPrimitives.ts`, `garageAccess.ts`, `privateHistory.ts` or the installed transaction wrapper. No such edit is proposed.

Existing raw/ORM await sites already expose the needed information before any suffix. No schema migration, new shared abstraction, lookup-only probe or replacement helper module is necessary on source evidence.

## Current null defect is not the future contract

`sync.ts:91` currently returns null on successful insertion, while `101` can return a matching stored JSON null. Callers at `182,542` cannot distinguish those cases. This is a current control-flow weakness that the specifically bounded local future edit must correct, not permission to infer newness from payload shape.

`lib/db/src/schema/rahal.ts:262–271` declares response JSONB NOT NULL, users FK and unique owner/op. SQL NOT NULL is not an object-shape guarantee and does not prohibit JSON null. This review does not query deployed data or claim deployed constraints are qualified.

For matching JSON null, empty object, malformed shape, missing expected response field, empty/falsy payload or HTTP absence: **none proves NEW**. A matching retained row remains existing; original wrapper behavior may fail, but that failure cannot open O or a new suffix on an initial hit. No historical payload repair or normalization is proposed.

## Pending INSERT requirements

Awaited INSERT evidence, not the disappearance of a peer, decides insertion. A waiting claim has not yet established any completed outcome. After a peer rollback, a waiter may insert, but only its own returned insertion evidence makes it NEW. After a peer commit with a retained row, matching/different h determines the original replay/mismatch path.

PI-01–PI-10 from `../Phase-4K.1-D1-Contract-Correction/4K1-03-PENDING-INSERT-ARBITRATION.md` remain mandatory, for probe and final independently. Do not reuse abandoned probe newness in final. Multiple waiters have no presumed fairness/winner; surviving requests use their own outcomes; ambiguous loss does not grant the lost request continuation.

Same-owner finals serialize on O; they are not automatically concurrent final-I waiters. Native primitive fixtures, if separately authorized later, must be labeled separately from reachable route schedules. Never commit a NEW probe placeholder or permit EX10 overlap to manufacture a holder-commit case.

## Stop conditions and verdict

Stop if the actual awaited result cannot be retained independently within the route boundary; if a shared-module change becomes unavoidable; if null/falsy/payload absence becomes an insertion sentinel; if pending/waiting or peer rollback is used as NEW; or if final reuses discarded probe evidence.

**Current-source conclusion:** independent insertion evidence is available inside all three permitted files. No required shared helper modification was identified. This is a source-feasibility conclusion; PI cases and actual driver/native behavior are **NOT RUN / NOT QUALIFIED**.
