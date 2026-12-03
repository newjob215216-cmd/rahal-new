# Source and branch map

## Continuation source trace

`evidence/continuation/adjudicated-trace.json.gz` links all 1671 cells to source locations, executable commands, concrete inputs, independent candidate expectations and observed returns/exceptions. Its 2032 distinct evaluations preserve Date/undefined/non-finite types with explicit tags. It is evidence from pure fixtures, not observations of PostgreSQL.

Additional material source distinctions:

- `garage.ts:45–65,869–887`: ownership/classification runs before preparation in a separate transaction. Access is checked again inside create. Preparation occurs once, before probe/final attempts.
- `garage.ts:890–951`: a successfully inserted provisional receipt leads to the planned abort; a matching historical receipt is terminal. Final owner acquisition precedes a late receipt lookup. Early/late historical wire rows preserve their historical identity.
- `garage.ts:911–941`: a duplicate bypasses mileage and Y/publication; no duplicate row is a 400; a semantic mismatch is a 409. A missing in-transaction bike reaches the generic 503 catch.
- `syncPrimitives.ts:39–55`: legacy publication writes clearEpoch 0, replaces the matching owner's prior row, and retains foreign-owner rows. Ride and motorcycle application-clock captures are separate.
- `garage.ts:319` and `motorcycleIdentity.ts:28–68`: private identity is selected once before reservation attempts. An empty caller string remains a caller identity when an operation ID is supplied; it is not a request for UUID generation.
- `privateHistory.ts:115–138`: semantic numeric rounding differs from database scale. Date objects normalize to ISO; arbitrary date strings are not reinterpreted by semantic comparison. Route key ordering is canonicalized but array order and telemetry types remain significant.

The retained parent candidate rejects empty strings through its generic text assertion. The new empty-caller fixture covers the source's nullish-ID distinction without editing that retained candidate or reclassifying prior evidence. This is a narrow discovered qualification restriction, not a production change.

## Original source map (historical candidate coverage)

| ID | Source location | Required distinctions |
|---|---|---|
| 43 | `artifacts/api-server/src/lib/privateHistory.ts:115–138`; ride schema in `lib/db/src/schema/rahal.ts` | Hash defaults differ from SQL defaults; numeric comparison uses one decimal, duration uses numeric string; nested Date/object/array normalization |
| 44 | `artifacts/api-server/src/routes/garage.ts:870–890,943–951` | Prepare before transactions; detach without regenerating; reuse across probe/final paths |
| 45 | `garage.ts:911–941`; `privateHistory.ts:169–179` | Insert invokes mileage; duplicate bypasses it; receipt response precedes publication; bike publication conditional on returned bike |
| 46 | `garage.ts:885–909,929–951` | Null receipt ID bypasses claim/update but does not bypass domain/publication behavior |
| 47 | `garage.ts:904–914`; `garageAccess.ts:60–125`; `syncPrimitives.ts:39–55` | Ownership/access precede tombstone and insertion; prior Y and helper defaults are branch-specific |
| 48 | `garage.ts:887–904,943–954` | Contextual hash; early replay skips fresh work; final lock precedes late replay; wire removes internal __replayed marker |
| 49 | `garage.ts:295–322`; `motorcycleIdentity.ts` | Caller ID selected before transaction; generated private ID created in fresh callback after receipt handling and retained through reservation attempts |

Short source names above refer to `artifacts/api-server/src/routes/garage.ts` or `artifacts/api-server/src/lib/` as applicable.

The current candidates do not yet execute every branch in this table. Source-binding markers detect selected drift; they are not completeness proof.
