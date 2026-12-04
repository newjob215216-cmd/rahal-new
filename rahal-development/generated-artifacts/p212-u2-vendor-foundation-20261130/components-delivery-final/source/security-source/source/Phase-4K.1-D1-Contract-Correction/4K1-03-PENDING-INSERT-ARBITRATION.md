READ-ONLY DOCUMENTATION CORRECTION · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Pending INSERT arbitration: PI-01 through PI-10

## Normative basis and stage rules

For unchanged key k=(trusted ownerId, original actual operationId), insertion status **MUST** derive independently from the awaited INSERT RETURNING result. A conflict SELECT determines existing h/response, not NEW. Pending/waiting is not terminal contention or a completed insertion.

The effective owner/op unique constraint, FK, isolation, PostgreSQL arbitration and driver result behavior must be qualified later; local declarations are not deployed results. Every row below is an **acceptance requirement**, not an executed proof.

Outcome meanings:

* **NEW_INSERT_CONFIRMED:** this transaction's successful INSERT returned insertion evidence; provisional, not committed domain success.
* **EXISTING_MATCH:** INSERT did not insert, original conflict R finds authoritative h and response. Null/empty/malformed response remains existing, never NEW.
* **EXISTING_MISMATCH:** authoritative conflict R establishes different h; original route-specific failure, no suffix.
* **UNKNOWN:** outcome/termination cannot be established; terminal, no automatic retry or final continuation.

Original missing-after-conflict or wrapper failures remain original known-error paths, not fabricated NEW. These conceptual outcomes do not replace HTTP errors or DB statuses.

**Probe B:** if NEW, no domain/O/P/S/Y work; deliberately full rollback; only its positively clean invocation-private completion permits one final transaction. Existing hit/mismatch is terminal.

**Final B:** BEGIN→O→I arbitration; NEW permits unchanged fresh suffix/atomic response; match returns original replay; mismatch/error/UNKNOWN stops. O acquisition itself may delay/fail before I.

## Complete case matrix

| Case | Controlled pending schedule | Required outcome distinction / evidence | Probe-stage B | Final-stage B |
|---|---|---|---|---|
| **PI-01** | A inserts k and remains uncommitted; B INSERTs same k; A COMMITs with matching h | B must **not** return NEW from that conflict. With retained row, B gets EXISTING_MATCH via actual R; capture B no-returned-row evidence and A committed response. Lost result/termination becomes UNKNOWN | Matched initial receipt terminal; no later O/final | Match returns stored response, skips fresh suffix; O was already acquired |
| **PI-02** | Same k/h; A ROLLBACKs while B waits | B **may** legitimately return a new insertion row, then NEW. If another peer wins first, B must follow that peer's R outcome; rollback is not itself proof B inserted. Unknown ACK/result → UNKNOWN | Confirmed NEW must itself fully roll back before final; never commit placeholder | Confirmed NEW alone admits original fresh suffix; outcome durable only on final commit |
| **PI-03** | Same k, A h′≠B h; A COMMITs | With retained row, B EXISTING_MISMATCH from authoritative h′; no NEW/no domain effect. Missing row keeps original source error, not fresh fallback | Terminal original mismatch; no final | Original mismatch and rollback; no fresh suffix |
| **PI-04** | Same k, different h; A ROLLBACKs | B may become NEW from its own returned insertion row. A's uncommitted h′ is not permanent mismatch authority. If peer wins, MATCH/MISMATCH depends on actual retained h; loss → UNKNOWN | NEW rolls back then eligible final only after clean private boundary | NEW runs unchanged suffix; no mismatch invented from aborted A |
| **PI-05** | Pending INSERT in **probe** before any newness decision | Apply PI-01–04 and multiwaiter/loss cases to raw/mapped RETURNING. While blocked, no NEW, response or O/fresh work. Distinguish MATCH/MISMATCH/NEW/UNKNOWN from actual resolution | Required for all five probes; qualified lock/FK release if B inserts | No final entry from mere waiting or error; only acknowledged deliberate NEW rollback |
| **PI-06** | Pending INSERT in **final**, after B BEGIN→O | Apply PI-01–04 using a legitimately reachable holder or clearly labeled native primitive fixture; capture O held and final insertion result, not initial probe outcome | Earlier probe result discarded after full rollback; cannot decide final NEW | Required per final claim; match/mismatch skip suffix; NEW alone runs it; unknown terminates |
| **PI-07** | Multiple concurrent same-k waiters, equal and different h variants | Establish every waiter's returned rows/R/outcome independently; no fairness or fixed winner assumed. Multiple probes may become NEW **sequentially and roll back**; not all are durable winners. Loss remains UNKNOWN | Each NEW probe rolls back independently; hits/mismatches terminal | Retained uniqueness plus atomic commit prevents a second retained same-key fresh effect; O may serialize final entrants before I |
| **PI-08** | One waiter eventually inserts and COMMITs while another still waits | The committing actor is a valid final/domain transaction or explicitly labeled native qualification fixture, **not a NEW D1 probe**. With retained row, later waiter gets MATCH/MISMATCH, not NEW; unknown resolution remains UNKNOWN | New probes never commit placeholders, even to make this case happen | Committed fresh/domain response is authoritative for later R; no second suffix |
| **PI-09** | One waiter inserts then ROLLBACKs while multiple waiters remain | Remaining waiters can legitimately obtain NEW one at a time from their own insertion rows. Peer rollback alone does not pick next winner; later commits cause MATCH/MISMATCH; loss → UNKNOWN | Sequential probe NEW/rollback chain is allowed loss of priority, not duplicate committed success | Each final insertion/arbitration independently established; at most one retained same-key fresh commit |
| **PI-10** | Pending INSERT followed by connection loss/ambiguous outcome, either holder or waiter | Affected logical request UNKNOWN unless authoritative known outcome is available. Never infer NEW from silence/HTTP absence/error. Other borrowers must satisfy K-POOL-01; surviving waiter can decide only from its own completed INSERT/R | No final on lost/ambiguous insertion or cleanup. Positive later server evidence does not auto-restart terminal caller | No retry/fresh fallback; ambiguous final completion stays UNKNOWN. Other requests are not granted the lost caller's insertion evidence |

## Reachability versus primitive qualification

Two same-owner new D1 **finals** serialize on O before final I; do not claim they necessarily become simultaneous I waiters. A released new probe may still temporarily hold I without O; a final can wait on it, but that probe must roll back, never commit.

Final-stage A-COMMIT variants may use a source-proven unaffected holder if one is actually available, or **separately authorized native primitive fixtures** to qualify INSERT conflict semantics. Label fixture evidence as primitive qualification, not a production reachable schedule or permission to mix old/new implementations. Do not force these cases by allowing a probe placeholder to commit or waiving EX10.

No fixture, SQL or harness is created/run here. Later G4 authorization must state exact native/functional scope. Combine primitive evidence with source conformance and reachable all-five-callback schedules; one cannot substitute for the other.

## Cross-case coverage obligations

Exercise the applicable PI outcomes for each actual claim form: sync mutate, sync clear, raw state, prefixed motorcycle create, prefixed actual legacy ride. Cover equal/different h, raw/prefixed alias keys, both sync operation_hash compatibility branches and original missing-row/error/wrapper behavior.

Optional-no-I creation/legacy paths have no receipt INSERT to qualify; preserve their existing domain dedup path, do not add keys.

Include retained matching responses that are JSON null, `{}`, malformed shape or missing expected fields. The outcome stays existing irrespective of payload shape; any subsequent wrapper error must never reclassify it as NEW. Whole row disappearance after conflict remains the source-specific known failure.

Capture actual INSERT rows/R, holder termination/commit ACK, stage/order, route wrapper/status and no duplicate mileage/service/Y. Never infer insertion from response contents, HTTP absence, generic falsy data or sum isolated test bodies as a completed combined qualification result.
