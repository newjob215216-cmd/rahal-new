# 4E — R2 design alternatives

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Current counterexamples

`garage.ts:299–313` claims motorcycle-create I before O. `garage.ts:874–888` claims ride-create I before O; its `ownedMotorcycle` preflight (`45–65,860`) has already committed. A proposed raw owner-first sync/clear/ride can hold O and wait either complete prefixed I while that garage transaction holds I and waits O. Short IDs satisfy raw ≤256 validation. Hash disagreement is evaluated too late to prevent the pending wait.

The candidate changes must cover **five** command callbacks: sync mutate, sync clear, ride state, motorcycle create and mounted legacy ride create. This does not authorize moving maintenance/history/component replay ahead of current access checks.

## Four mandatory families

| Family | Precise interpretation | Finding |
|---|---|---|
| A — move both garage O acquisitions | Five callbacks all use O→I for fresh execution; preserve legacy preflight separately | Cuts R1/R2 fresh-claim inversions. Literal O→I→replay initializes/waits O before replay and changes failure precedence. Necessary ordering candidate, **not sufficient semantics** |
| B — shared claim/owner boundary | If merely a helper containing O→I, same as A. If it keeps I→O internally, old inversion survives. A new serialization object shared by all writers would require a new global protocol | Helper extraction is not a graph proof. Reject a gateway/global manager. No domain-preserving distinct solution established by renaming the boundary |
| C — existing-owner coordination first | Existing O FOR UPDATE before I is A for existing O, incomplete when O absent. Existing U KEY SHARE before I is compatible, not exclusive serialization. U FOR UPDATE before I/O serializes but reverses existing O→UF writers | Missing-U/new-U incompleteness; exclusive U-first introduces **N1 U→O versus O→UF**. Broadly adding it to every caller/Health is prohibited |
| D — separate replay and fresh initialization | At the old receipt position, after identical earlier checks, observe committed I without reservation; hit returns/mismatches using old rules; miss acquires O then atomically claims I and executes original suffix | Best bounded basis combined with A. Ordinary committed replay avoids O, but pending/late I and concurrent delete/redaction need explicit adjudication; no unconditional equivalence claim |

Candidate for evaluation is **A+D plus L**, where L is the split bootstrap in 4E-UO-LIFECYCLE.md. This is a design candidate, not a selected implementable solution. B/C remain rejected or incomplete variants, not hidden additional dependencies.

## Case-by-case comparison

Here “D” means A+D; no candidate creates authenticated U from a garage request.

| Required case | A | B | C | D |
|---|---|---|---|---|
| Brand-new U | Missing parent fails; bootstrap remains separate | Same as A, or unspecified new protocol | Existing-parent design cannot handle it | Fresh path fails parent; bootstrap separate |
| Existing U/no O | Initializes before receipt | Same A, or retains inversion | Existing-O-only undefined; U-exclusive has N1 | Stable committed hit avoids O; miss initializes |
| Existing U/O | O serialization cuts R2 | Only if helper actually O-first | Existing-O variant cuts; compatible U fence does not | Same fresh serialization, hit skips |
| Committed same-body replay | O now touched | Same A or old unsafe prefix | New coordination touched | Ordinary hit retains old O-free branch; cleanup race unresolved |
| Same ID/different body | O errors can precede mismatch | Same issue | Parent/owner errors can precede mismatch | Visible committed mismatch before O; late mismatch can follow O error |
| Concurrent duplicate fresh | O winner claims; loser replays after O | Same only with A order | Missing-O/U problems persist | Misses converge at O/I; second hit after O is possible |
| Failure rollback | One tx rolls back O/I/domain writes | Required, not supplied by helper name | Must not split domain effects | Fresh tx atomic; fast read publishes no write |
| Missing owner | New row even on ordinary replay | Same or unresolved | Existing-O-only has no proof | Stable hit creates none; absent/late I uses initialization |
| Missing user | FK can move earlier than I | Same | Existing-user proof incomplete | Existing I/absent U impossible after valid complete deletion; miss cannot invent U |
| Invalid capacity/config | Remain after I/O on fresh create; replay now waits O first | Same A | New U lock precedes domain denial | Visible replay/mismatch retains precedence; fresh suffix retained |
| Transfer / epoch | Keep sorted multi-owner protocol; no new epoch in I | Must not wrap transfer with recipient-only first lock | U-first can reverse transfer's O→UF | Early replay retains historical behavior; fresh target reauthorized |
| Privacy | Existing cleanup unchanged | Cannot delegate away cleanup | Coordination grants no authority | Exact old response only at allowed replay point; receipt redaction timing unresolved |
| Authentication | Existing route/middleware precedes all changes | Same required | U lookup cannot replace auth | Same; no new sign-in/bootstrap fallback |
| Authorization / denial | Preserve original earlier validators; O can still fail earlier than I | Same A or undefined | Parent gate changes precedence | Preserve all earlier validators; late-result ordering unresolved |
| Hash / raw ID | No changes | No namespace/protocol rewrite allowed | No epoch or prefix filter allowed | No trim/rehash; use exact route-specific hash |
| clearEpoch | New mutate check still after replay; clear has no caller-epoch gate | Same required | Gate cannot introduce epoch check | Probe hit skips new-command equality; fresh suffix unchanged |
| Legacy ride state | Preserve preflight, payload validation, clientRequestId dedup, state-stream separation and mileage guard | Same required | Parent coordination not mileage authority | Fast lookup cannot precede preflight; own transaction still takes O before fresh I |
| Motorcycle identity | Preserve supplied-id/no-operationId branch, permanent reservation and configuration/capacity | Same required | Missing-parent handling not new identity allocation | No-I branch still uses original creation path; no synthetic receipt |

## Narrow source modification map — later only

* `sync.ts:181–196,540–545`: receipt branch and owner initialization choreography; retain preclaim authority/immutable ordering and schema-generation helper.
* `ride.ts:140–164`: receipt branch/new O boundary only; retain P-before-existing-S and official R→P mileage suffix.
* `garage.ts:299–315,874–893`: both real callbacks, not just shared preflight; preserve wrappers and optional receipt behavior.
* `account.ts:96–117`: L candidate, separately analyzed; no blanket change to lockGarageOwner or sorted ownership helper.
* Receipt deletion/redaction and user uniqueness need further **design** before any code map can be authorized.

No maintenance, Health, calculator, history interpretation, schema, authentication or provider-topology change follows from this map.

## Availability boundary

Preventing deadlock alone is not semantic approval. D's stable-hit proof does not cover a pending INSERT invisible to the probe, a receipt created between probe and O, or a receipt being deleted/redacted. A/C can change missing-owner and FK error precedence even when eventual domain writes are identical. These are explicitly unresolved, not acceptable silent modernization.
