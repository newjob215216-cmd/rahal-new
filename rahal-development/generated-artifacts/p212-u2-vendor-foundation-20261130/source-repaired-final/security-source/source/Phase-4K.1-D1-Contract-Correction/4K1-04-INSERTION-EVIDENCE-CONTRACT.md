READ-ONLY DOCUMENTATION CORRECTION · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# Independent insertion-evidence contract

## Operative clause

This report supplements base contract §5 and the qualification gate's explicit-outcome row. **NEW_INSERT_CONFIRMED MUST be independent of receipt response payload.**

NEW requires this exact invocation/transaction/key's awaited successful INSERT to return the existing raw/ORM insertion evidence. It is not proved by a prior SELECT miss, a peer's rollback, a response's null/falsy/object shape, absence of HTTP reply, a caught exception, timeout or an earlier rolled-back probe.

EXISTING_MATCH requires no insertion by this claim and the original authoritative conflict SELECT/hash match. EXISTING_MISMATCH requires the original conflict hash difference. UNKNOWN means outcome/termination unestablished, is terminal and cannot be converted to NEW. Other original known failures remain known failures without new public codes.

Only NEW in the **probe**, with no suffix effect and qualified private full rollback/clean termination, can authorize final. Only independently confirmed NEW in **final** can run the original fresh suffix. A final claim must not reuse the earlier abandoned insertion decision.

These are internal control-flow distinctions, not new receipt statuses/API response fields/schema columns. A tiny local representation inside an already-authorized route file is conceptually sufficient; no new shared abstraction is issued.

## Five current claim forms

Source citations below are relative to `artifacts/api-server/src/`. These are **SOURCE-CONFIRMED observations**, not changes.

| Callback | Current INSERT evidence available before tx completion | Original existing/missing behavior to preserve | Later local responsibility |
|---|---|---|---|
| Sync mutate | `routes/sync.ts:78–90`: raw INSERT ON CONFLICT(owner_id,operation_id) DO NOTHING RETURNING operation_id, `claimed.rows` at 91; preserves operation_hash-present/absent paths | `92–101`: SELECT; missing or h′ throws hashMismatch; h returns prior.response. Current null sentinel loses insertion distinction | Preserve actual rows-derived NEW separately from existing response; no schema/shape fix |
| Sync clear | Same helper, actual call `routes/sync.ts:541–542` | Same claim errors, original clear-specific hash error/message mapping | Same corrected local helper signal; distinct clear route suffix/wrapper remains |
| Raw ride state | `routes/ride.ts:142–145`: raw INSERT RETURNING operation_id and row count | `146–149`: absent/h′ original fail/conflict; h returns stored response | Retain direct insertion evidence in each stage; original annotations/error codes |
| Motorcycle create | `routes/garage.ts:303–305`: ORM onConflictDoNothing with owner/op target and `.returning()`, claimed[0] | `306–310`: h′ hashMismatch; absent receipt dereference stays original generic error; hit `{row:response,created:false,replayed:true}` | Retain inserted-row evidence; unchanged prefixed key/contextual hash; optional absence of opId stays no-I |
| Actual legacy ride create | `routes/garage.ts:878–880`: same ORM target/returning, claimed[0] | `881–885`: h′ hashMismatch; absent dereference original generic error; hit spreads response/default, marks __replayed | Preserve evidence, generated legacy identity and earlier once-only preflight; successful **ride** insertion governs mileage |

Installed Drizzle node-postgres `session.js:100–128` passes raw driver results or maps returned rows; `pg-core/session.js:36–42` throws wrapped query failures, not insertion confirmation. Paths match report 01's Drizzle package. No product cache-based evidence substitutes for actual arbitration.

`lib/db/src/schema/rahal.ts:262–271` declares users FK, JSONB NOT NULL response and unique owner/op index. SQL NOT NULL does **not** prohibit JSON null or establish object shape. Effective native uniqueness/FK/isolation must be qualified.

## Forbidden inferences

| Observation | Contract classification |
|---|---|
| Matching JSON null, empty object, malformed receipt JSON shape, missing payload field | Existing branch if insertion absent and h matches. Wrapper may fail as before; never NEW |
| Conflict INSERT returns no row, then SELECT finds no row | Preserve original source-specific failure; no missing-as-fresh, no repair INSERT |
| INSERT still waiting on peer | No completed outcome yet; cannot release a response or claim NEW |
| Peer rolls back | May unblock B; **B's own returned insertion row** is required to establish NEW |
| Lost result/connection/HTTP absence | UNKNOWN where outcome cannot be established; no continuation/retry |
| Final INSERT fails after successful earlier probe rollback | Earlier NEW is obsolete; final error/UNKNOWN terminal |
| Callback returns normal new-marker object from probe | Forbidden: current full transaction wrapper commits normal return, potentially persisting placeholder |
| Newly inserted provisional row says applied/empty response | Not durable command success; NEW probe must full rollback; final success requires domain/response commit together |

## Existing behavioral boundaries

Retain original route-specific missing-row/error/status/response behavior, original replay-only evidence checks and original validation precedence. Do not normalize every failure into EXISTING_MISMATCH or 409/503; the conceptual table is not a public API redesign.

Stored matching malformed/null responses may fail presentation. That failure cannot start O or fresh work on the initial hit. No migration, payload rewrite, generation/key change or new historical authorization is permitted.

Report 03's PI-01–PI-10 specifies both stages and multiple waiters. Report 02 governs any insertion/rollback/BEGIN transport ambiguity that affects client safety. No code/tests/native qualification are implemented.
