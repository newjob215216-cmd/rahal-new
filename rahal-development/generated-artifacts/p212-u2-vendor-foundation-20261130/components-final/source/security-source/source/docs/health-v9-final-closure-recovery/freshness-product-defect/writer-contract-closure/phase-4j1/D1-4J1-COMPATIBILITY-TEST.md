READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Formal acceptance test

This is a source-design test, not executed runtime qualification. Compatibility is conditional on an explicit owner exception and independently satisfied activation gate. It is **not presently accepted**.

## Ten obligations

Let L be a logical request with immutable original request hash/key and already-evaluated request-time values. Let P-new mean probe INSERT definitively inserted k,h, with no domain effects. Let R-hit mean C conflict followed by matching committed response at R, after the route's earlier checks.

| Rule | Formal obligation and source/design assessment |
|---|---|
| T1 distinguish historical/fresh | R-hit terminates in route replay, never P-new continuation. Fresh success requires a new **final** C. Source distinguishes C/R in `sync.ts:69–102`, `ride.ts:140–149`, `garage.ts:300–310,875–885`. Conditional protocol keeps this distinction |
| T2 matching receipt no second effect | Final matching R skips all fresh domain work. Under effective unique arbitration and atomic final transaction, at most one suffix commits while k remains retained. Not an account-destruction-wide invariant |
| T3 mismatch never fresh | Probe mismatch terminates; final mismatch terminates through exact original error path. Missing-after-conflict behavior remains raw/sync mismatch versus garage generic dereference, not a new “absent means fresh” fallback |
| T4 UNKNOWN not automatic fresh | F permitted iff P-new and confirmed planned full rollback/no effect. Actual errors, incomplete rollback, lost connection and ambiguous commit are terminal; they cannot satisfy F's precondition |
| T5 no committed placeholder | Probe's new `{}`/applied row must be rolled back, not normally returned through commit. Normal-return COMMIT in installed Drizzle `session.js:185–191` makes naive return-fresh invalid. Final new receipt becomes visible only with response/domain commit |
| T6 delivery no authority | Only source request checks, C/R, domain checks and commit establish their respective decisions. D cannot lock, reauthorize, revoke previously delivered bytes or prove a current ownership epoch |
| T7 no current ownership replay gate | Initial-hit replay retains existing route gates. Late matched final R runs replay-specific checks, not fresh bike/clearEpoch/capacity/state authorization. O's new resource-availability prerequisite before a late hit is the explicitly proposed EX03 exception, **not** permission to run motorcycle current-ownership gates |
| T8 precheck order | Original router/auth/request and probe prechecks unchanged. Replay-specific evidence checks also run on final hit. Legacy committed preflight remains once, not silently repeated after rollback. Frozen normalization/IDs/recordedAt inputs are reused; mutable domain checks remain in original final suffix |
| T9 all precedence deltas enumerated | EX01–10 register and six transitions per callback specify changed winner/timing/error cases, no homogenized status. This obligation is documented, but documentation alone is not approval |
| T10 no unresolved A1 conflict | Required release does not necessarily violate T1–8. Forbidden continuations/placeholders/ownership reinterpretations are excluded. Owner approval of identified non-neutral deltas remains missing; unsafe old/new overlap must be excluded rather than approved |

T7 does not erase the legacy route's original preflight or maintenance's intentional O/P/current-state-before-I gates (`garage.ts:860,888–893`; `maintenance.ts:349–388`). The exception cannot move those gates to make all routes appear alike.

## EX-by-EX result

| EX | Acceptance obligations implicated | Present result |
|---|---|---|
| EX01 | T1,T2,T5,T8,T9,T10 | Technical invariants can hold; owner priority/replay exception pending |
| EX02 | T3,T5,T8,T9,T10 | Technical rejection invariant can hold; changed winner/mismatch exception pending |
| EX03 | T1,T6,T7,T8,T9,T10 | Only late observation may be preempted. Initial R-hit remains terminal. Resource/error precedence and raw O surface require approval |
| EX04 | T2,T4,T6,T7,T9,T10 | Existing eligible deletion may end retained identity; no restore/fallback allowed. Changed timing requires approval |
| EX05 | T1,T2,T3,T7,T8,T9,T10 | No generation can be inferred. Fresh work only under ordinary gates of clean new account, and only after explicit exception approval; old receipt/data cannot be replayed/restored |
| EX06 | T1,T6,T8,T9,T10 | Statement-time response semantics preserved. “Read hit, rollback, reread final” is not a valid path; late observation timing requires coverage in exception |
| EX07 | T1,T2,T3,T8,T9,T10 | Final arbitration, never probe placeholder, controls. Winner/error differences pending same bounded exception |
| EX08 | T4,T5,T6,T10 | Stop on ambiguity is mandatory. No new exception needed or permitted for retry |
| EX09 | T2,T4,T6,T10 | Stop on uncertain commit, no automatic second effect. Existing generic HTTP mapping is not proof of terminal class |
| EX10 | T2,T4,T9,T10 plus activation gate | B1 prevents duplicate committed effects, not cycle freedom. Unrestricted coexistence fails activation gate; owner semantic approval cannot cure it |

## Structural proof and its limit

1. Existing committed matching hit follows original arbitration/observation and terminates; no O is inserted into that path.
2. A new probe does not run suffix, persist success or deliver placeholder. Confirmed rollback ends I/FK effects before O.
3. Final O and C/suffix/response share one transaction; a separate completed O transaction would not protect final work.
4. Effective unique C partitions final candidates into new, matching historical hit and mismatch/error. Only new executes suffix. K makes response and effect visible together.
5. Unknown states are absorbing for this logical attempt. A known intentional no-effect probe rollback is a planned protocol transition, not retry of a failed or unknown command.
6. All five old branches must satisfy activation drain; this removes their conflicting I→O/I→P edges, not every possible application-wide cycle.

This establishes conditional duplicate/replay separation, not acceptance of losing provisional priority, a source proof of deployed isolation, or complete RAHAL acyclicity. **Present result: owner exception required.**
