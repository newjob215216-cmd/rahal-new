NATIVE QUALIFICATION · NO ACTIVATION

# K-POOL-01 decision and independent next-borrower evidence

**K-POOL-01 = FAIL**

**Scope of FAIL:** actual installed/shared stack and actual sync mutate callback under the explicitly modeled nonfatal rollback-failure transport input below. This is not a claim that an ordinary, uncorrupted PostgreSQL ROLLBACK naturally produces division by zero, nor a production-database observation.

## Fault model and actual operation boundary

The isolated TCP relay parsed pg frontend/backend messages. In the fault invocation it forwarded real BEGIN, parameterized receipt INSERT and the genuine one-row RETURNING result. When the actual unmodified Drizzle wrapper sent its probe ROLLBACK query, the relay replaced exactly that single frontend Simple Query frame with:

```sql
SELECT 1/0 /* phase4n nonfatal rollback fault */
```

PostgreSQL 16.10, not fixture code, generated error 22012 and ReadyForQuery E. No backend response was fabricated. No Pool, Client, Drizzle method, callback, release/reset function, private status flag or library file was patched. No error was injected into HTTP presentation or captured output.

The injection models a transport-corrupted/rejected rollback command while the connection remains queryable. It deliberately does **not** prove that this error is naturally reachable on an intact direct PostgreSQL connection. If the owner narrows the required fault model to exclude transport corruption, this observation must remain the explicit model above and that narrower native rejection case needs its own authorization/evidence; it cannot be silently reclassified as PASS or natural incidence.

The approved K-POOL-01 contract includes nonfatal rollback failure, unproven termination and independent next-borrower disposition. Under that required modeled boundary, an unsafe shared client was returned and actually borrowed. That is the stopping counterexample.

## Real observed ordering

All timestamps below are the fixture's monotonic microseconds; PID 5390, connection 1.

| Time µs | Independently recorded event |
|---:|---|
| 8190921190 | Control probe frontend ROLLBACK |
| 8190921543 | Native CommandComplete ROLLBACK |
| 8190921583 | Native ReadyForQuery I |
| 8190965085 | Control final frontend BEGIN, strictly later |
| 8191140711 | Control final O FOR UPDATE completed SELECT 1 |
| 8191316798 | Control final I INSERT sent after O |
| 8191360664 | Native independent final INSERT 0 1 |
| 8191409619 | Control final rollback ReadyForQuery I |
| 8191465827 | Observer: control counts 0/0, backend idle; caller 409 |
| 8191468995 | Fault probe frontend BEGIN |
| 8191604859 | Fault native INSERT 0 1 / preceding DataRow |
| 8191648656 | Actual wrapper frontend ROLLBACK |
| 8191648727 | One-frame transport fault applied |
| 8191649146 | Native ERROR 22012, division by zero |
| 8191649249 | Native ReadyForQuery E, not I |
| 8191692496 | **Next borrower** sends SELECT 42 on the same connection/PID |
| 8191692713 | Native ERROR 25P02, current transaction is aborted |
| 8191692753 | Native ReadyForQuery E |
| 8191697034 | Separate observer: backend idle in transaction (aborted); counts 0/0; no locks |

No BEGIN, O, receipt re-INSERT, COMMIT or final work occurred between fault rejection and next borrower. These are real native wire events and corroborating backend logs, not source-only expected ordering.

## Caller and pool accounting

```json
{
 "fault":{"status":503,"body":{"error":"Storage unavailable"},
          "pool":{"total":1,"idle":1,"waiting":0}},
 "borrower":{"pid":5390,
             "poolCheckedOut":{"total":1,"idle":0,"waiting":0},
             "error":{"code":"25P02",
                      "message":"current transaction is aborted, commands ignored until end of transaction block"}}
}
```

**PASS — bounded caller-stop observation:** the original request returned its unchanged 503 mapping, did not match its private planned-abort identity, and never began final.

**FAIL — next-borrower safety:** pool retained one idle client after failed rollback, then pool.connect() gave that actual same PID/client connection to another borrower, whose first query inherited the aborted block.

Default max 10 was unchanged. The fixture did not manufacture reuse by setting max=1, releasing twice, replacing pool.connect, throwing synthetic query errors or manually issuing a compensating ROLLBACK.

## Separate database observer

Observer PID 5373 queried the private native backend before teardown:

```sql
select pid,state,xact_start,backend_xid,wait_event_type,wait_event,query
from pg_stat_activity
where datname=current_database() and pid<>pg_backend_pid()
order by pid;
select pid,locktype,mode,granted,relation::regclass::text relation
from pg_locks where pid=$1 order by locktype,mode;
```

Observed:

```json
{"after":{"receipts":0,"owner_states":0},
 "state":[{"pid":5390,"state":"idle in transaction (aborted)",
           "xact_start":null,"backend_xid":null,
           "wait_event_type":"Client","wait_event":"ClientRead",
           "query":"SELECT 42 AS next_borrower_probe"}],
 "locks":[]}
```

Native abort cleanup discarded the provisional receipt and released observed locks. It **did not end the client transaction block cleanly**. Null transaction timestamps/XID, queryability and no locks are not clean-reuse evidence. This negative witness needs no hypothetical next HTTP request: actual next borrower and native 25P02 were observed independently.

## Server-log corroboration

```text
2026-10-07 09:01:36.566 UTC[5390] execute <unnamed>: insert into sync_operations ... returning operation_id
DETAIL: $1='native-owner-4n', $2='n4n-fault', $3='feed2b821b964b24169746761cb6e070fc0738e9281dc352ce4d5dffecdac75b'
2026-10-07 09:01:36.610 UTC[5390] statement: SELECT 1/0 /* phase4n nonfatal rollback fault */
2026-10-07 09:01:36.610 UTC[5390] ERROR: division by zero
2026-10-07 09:01:36.654 UTC[5390] statement: SELECT 42 AS next_borrower_probe
2026-10-07 09:01:36.654 UTC[5390] ERROR: current transaction is aborted, commands ignored until end of transaction block
2026-10-07 09:01:36.655 UTC[5373] statement: select pid,state,xact_start,backend_xid,... from pg_stat_activity ...
2026-10-07 09:01:36.658 UTC[5373] execute <unnamed>: select ... from pg_locks where pid=$1 ...
```

The excerpt abbreviates SQL/DETAIL labels for readability; complete exact bytes are retained in the hashed native server log, and the runner records full protocol/evidence JSON. Hashes/path/versions are in report 01.

## Matrix A–I

| State | Status | Original outcome/ACK/backend/locks | Client/accounting/next-borrower/caller |
|---|---|---|---|
| A Acknowledged rollback | OPEN — bounded sync control observed, not full matrix PASS | ROLLBACK/I→final; later ordinary final error→ROLLBACK/I; zero retained rows; backend idle | Actual final begins after idle ACK on same PID; complete all-five/full lock-state coverage not executed |
| B Queryable rollback failure | **FAIL**, explicit model above | Native 22012/E; no clean rollback ACK; abort cleanup leaves no rows/locks; backend remains aborted block | Idle 1→same client checkout; next query 25P02; original caller stops 503/no final |
| C ACK loss | BLOCKED | Not executed | No inference from B |
| D Delayed ReadyForQuery/error | BLOCKED | Not executed | No inference from B |
| E Fatal loss | BLOCKED | Not executed | No inference from native nonfatal case |
| F Actually configured client timeout | NOT REQUIRED for this whitelist/default fixture | No client query/connect timeout configured by bootstrap/URL/fixture; no timer manufactured | Deployment-specific effective timeout/configuration remains OPEN; not a universal exclusion |
| G BEGIN failure after checkout | BLOCKED | Not executed | Checkout accounting not qualified |
| H Release/finalization failure | BLOCKED | Not executed | Not qualified |
| I Other unproven termination | BLOCKED as full family | B establishes one unclean boundary only; other ambiguous outcomes not executed | No umbrella safety inference |

One applicable required-state failure is sufficient to fail the blocking gate. Other unrun states remain explicitly unproven, not passing.

## Source explanation, not replacement for native evidence

Installed D `node-postgres/session.js:180–194` awaits BEGIN, invokes callback, catches its Symbol, awaits rollback, then calls client.release() without an error argument in finally. Genuine native rejection prevents Symbol propagation/final entry, but existing finally still returns the queryable client.

Installed P `index.js:385–428` removes for supplied error/ending/nonqueryable/etc.; otherwise enqueues idle. No transaction-state check excludes this client. Actual release→checkout/25P02 above corroborates that source path. Existing idle-error listener in `lib/db/src/index.ts` handles already-removed idle errors, not this active-query nonfatal error; it is unchanged.

The three D1 callbacks' catch runs **after** release. Repairing safe disposition at the release/rollback boundary requires an excluded wrapper/pool/driver/shared recovery scope, or a separately approved change to the fault/support contract. This phase authorizes neither. No recipe, patch, reset, recycle, timeout or retry is applied.

## Reproduction contract

The retained isolated runner `.qualification/phase4n/runner.cjs` contains the complete preparation, genuine route bundling, existing test-auth request, native relay, observer, accounting assertions and teardown. Exact command was `node .qualification/phase4n/runner.cjs`; source hash and output artifact hashes are in report 01.

Core interception is explicit and reviewable:

```js
if (mode === 'rollback-error' && !injected &&
    type === 'Q' && lastSql.toLowerCase() === 'rollback') {
  injected = true;
  const body = Buffer.from('SELECT 1/0 /* phase4n nonfatal rollback fault */\0');
  const replacement = Buffer.alloc(5 + body.length);
  replacement[0] = 81;
  replacement.writeInt32BE(4 + body.length, 1);
  body.copy(replacement, 5);
  back.write(replacement);
  return;
}
```

It mutates transport input exactly once, not observations or production code. All server frames are genuinely forwarded and parsed. After evidence, fixture closes the borrowed client/pool and stops its private cluster solely for teardown. An exit-0 assertion expects and records unsafe inheritance; it does not return campaign PASS. Do not rerun a product case or continue qualification without separate authorization after this STOP.

**C — IMPLEMENTATION BOUNDARY INVALID / NEW SCOPE DECISION REQUIRED** is the final campaign decision in report 08.
