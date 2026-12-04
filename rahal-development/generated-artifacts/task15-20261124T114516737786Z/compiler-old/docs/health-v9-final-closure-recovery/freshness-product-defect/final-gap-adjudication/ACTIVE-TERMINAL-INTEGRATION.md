# Gap C — real active terminal path

**ACTIVE TERMINAL INTEGRATION = OPEN.** Review-only code is not proof.

## Actual call chain

`artifacts/api-server/src/routes/healthIntelligence.ts:298–301`: current, categories, explanation and recalculate all enter `handleCurrent` (268–293) → `calculateAndPersist` (216–223) → shared in-flight promise or `calculateAndPersistUnshared` (173–207) → `loadCalculation` at a new T outside transaction → `db.transaction`.

Inside transaction: owner lock, accessible bike, current epoch comparison, `persisted` lookup/categories, optional snapshot INSERT ON CONFLICT, winner lookup, optional category inserts, final `persisted` read. On completion `handleCurrent` sends the selected DTO. Recalculate adds in-memory rate reservation/429, not automatic database retry.

**Phase executor: none in this active chain. Terminal relay: none. Canonical equality: none. LIVE_ONLY constructor: none.** Imports/calls in the active route do not connect the review-only executor. Passport/history are separate read consumers and do not repair the persistence path.

Installed Drizzle 0.45.2 `node-postgres/session.js:180–194`:

```text
acquire client; await BEGIN (before try)
try: callback; await COMMIT; return callback result
catch: await ROLLBACK; throw original error
finally: release pooled client
```

Consequences: BEGIN rejection is outside this try/finally; rollback rejection can replace the original error; a COMMIT query rejection triggers a rollback attempt without classifying whether commit occurred. Awaiting COMMIT fulfillment does not inspect the command tag for COMMIT versus ROLLBACK in this wrapper. No owned phase timeout, poisoned lease state or late-callback authority exists here. These are source observations, not a database experiment.

## Fourteen terminal cases

| Case | Active representation / exact consequence | Required invariant and current assessment |
|---|---|---|
| 1 Successful persistence | Drizzle callback DTO returned after COMMIT query resolves; H:283 sends JSON | Snapshot/categories share transaction, but stale calculation remains possible. No explicit terminal tag validation |
| 2 Freshness mismatch before write | No C0/C* comparison or mismatch code | Cannot claim controlled freshness rejection; missing active branch |
| 3 Lock conflict | Ordinary query exception; catch H:290 usually generic 503 | No stale fallback/retry in route, but no typed terminal outcome |
| 4 Timeout / 55P03 | Same generic HEALTH_UNAVAILABLE 503; no Health-local budget in route | Error cause is not rollback evidence; unbounded wait not ruled out |
| 5 Application writer conflict | Epoch mismatch→null→404; GarageLockedError→423; other SQL errors→503 | Epoch check addresses only one class; M/mileage changes undetected |
| 6 Connection failure | Promise rejection when surfaced; generic 503 attempt | No COMMIT_SENT/UNKNOWN distinction; no-response possible |
| 7 Rollback succeeds | Wrapper awaits rollback then throws original; release in finally | Rollback after a failed COMMIT call cannot prove earlier COMMIT did not succeed |
| 8 Rollback unknown | Rejected rollback exits catch, finally release attempted | Original failure may be replaced; no UNKNOWN state or bounded disposal |
| 9 COMMIT acknowledged | Wrapper treats query resolution as completion | Normal path consistent with commit, but explicit command-tag terminal authority not validated |
| 10 COMMIT unknown | COMMIT rejection enters rollback catch path | No persistence ambiguity marker. A 503 cannot truthfully be interpreted as no writes |
| 11 Late client callback/error | Shared promise continues; no route abort/revocation binding | No automatic retry found. Disconnect does not stop persistence or authorize delayed response |
| 12 Release/disposal | `session.client.release()` in finally after try; BEGIN outside try | No release deadline/poison ownership; source does not prove bounded safe disposal under all failure cases |
| 13 LIVE_ONLY | Absent; DTO H:55–68 has no STORED/LIVE_ONLY discriminator | Review-only semantics not integrated; cannot claim truthful LIVE_ONLY response |
| 14 Another instant owns identity | Existing legacy-fingerprint result reused; bucket excludes exact T, H:149–160,194–195 | Old calculatedAt is returned as stored; no exact-T comparison or approved live-only branch |

## Cross-cutting verification from source

- No route-level retry loop or stale-result fallback is present. ON CONFLICT/winner lookup is arbitration, not permission to repeat calculation. In-flight coalescing joins existing work; it does not establish caller-specific final delivery authorization.
- Partial category output is avoided by the normal single transaction, not by an owned terminal protocol. Lost ACK leaves persistence ambiguity, not a proven partial write or proven rollback.
- Access is checked before snapshot use inside the transaction. No delivery-time authorization latch handles expiry after that check; client delivery time must not become authority.
- Existing snapshots are selected, not numerically rewritten; separate authorized purge paths exist. History semantics are not changed by this analysis.
- Categories/explanation responses are projections of the same returned value, not independent fresh calculations. They cannot strengthen its time/terminal provenance.
- No ACK-loss-to-UNKNOWN mapping is active. Do not describe this as “UNKNOWN becomes success”: there is **no typed UNKNOWN representation at all**, and transport failures can conceal committed state.

Narrow integration remains necessary from all four ingress routes through owned transaction/terminal authority, admission and DTO construction. A design document cannot truthfully make absent active code “fully integrated.” No implementation or new retry/error contract is issued here.
