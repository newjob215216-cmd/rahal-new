# PI-01 through PI-10

All ten existing expected requirements are retained and exercised by independently authored test literals:

| Case | Required expected primitive result / INSERT relationship |
|---|---|
| PI-01 | RECEIPT_MATCH / NO_RETURNING_ROW |
| PI-02 | OWN_INSERT_OR_PEER_RECEIPT / OWN_RETURNING_OR_PEER |
| PI-03 | RECEIPT_MISMATCH / NO_RETURNING_ROW |
| PI-04 | OWN_INSERT_OR_PEER_RECEIPT / OWN_RETURNING_OR_PEER |
| PI-05 | PENDING_PROBE / NOT_YET_RESOLVED |
| PI-06 | FRESH_FINAL_INSERT_OR_RECEIPT / FRESH_FINAL_ONLY |
| PI-07 | INDEPENDENT_MIXED_RESULTS / PER_WAITER |
| PI-08 | PEER_COMMIT_THEN_RECEIPT / COMMITTER_OWN_INSERT |
| PI-09 | ROLLBACK_THEN_INDEPENDENT_CLAIMS / PER_WAITER |
| PI-10 | LOSS_THEN_SURVIVOR_RESULTS / SURVIVOR_OWN_INSERT_OR_RECEIPT |

For each case the new suite checks a positive expected structure, missing case/primitive/result/truth/disposition/observation types/wait witness/INSERT ownership/proof states, wrong result, wrong witness actor, wrong oracle case and wrong callback. It additionally attacks wrong equal-case hash. This is 141 pure checks, not 141 native cases.

`reconcileNativePI` validates the descriptor, then returns BLOCKED even when given complete-looking actor expectations with observed=true and PROVEN claims.

## Explicit incompleteness

There is still no successful observed reconciliation, authenticated structured wait edge, NEW_INSERT_CONFIRMED versus EXISTING_MATCH observation, per-actor pool-ownership witness, retained commit count or verified INSERT-result ownership.

Null response shape is not used as INSERT evidence. Expectations cannot satisfy observations because no declaration is admitted. That protects the boundary but is not a completed semantic adjudicator. Native reconciliation stops with ingestion under outcome B.

The 141 tests cover listed descriptor properties and the blocked boundary, **not every native semantic property requested in section 2**. Missing command/operation observation and ownership reconciliation tests remain missing; no readiness is inferred from the count.
