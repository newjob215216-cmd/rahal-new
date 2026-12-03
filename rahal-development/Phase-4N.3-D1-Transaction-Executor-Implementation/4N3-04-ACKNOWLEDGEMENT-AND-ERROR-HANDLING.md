IMPLEMENTATION ONLY · SOURCE-LEVEL VALIDATION · NO NATIVE QUALIFICATION · NO ACTIVATION

# Acknowledgement and error handling

## Command-correlated proof

`transactionDisposition.ts:109–123` awaits `leasedClient.query(command)` and then requires:

* no active fatal-error latch;
* a single result, not a multi-command array;
* expected command tag exactly BEGIN, COMMIT or ROLLBACK;
* public status exactly T after BEGIN or I after COMMIT/ROLLBACK;
* no fatal latch observed during the status check.

No message-string matching, pre-command status check or private field is used. Earlier clean proof is not carried into a pending command: the acknowledgement function marks OWNED_PENDING before awaiting it.

A COMMIT result tagged ROLLBACK is rejected; the callback result is not presented as committed. Unexpected tags/statuses, capability errors and query rejections are terminal infrastructure errors. Failed COMMIT is COMMIT_UNKNOWN, with no cleanup rollback/retry.

## Installed source basis

pg 8.22.0 `lib/client.js:368–390` records ReadyForQuery status before completing the active query. `lib/query.js:136–149` resolves successful query completion there. `lib/client.js:421–433` and `query.js:122–133` may reject an active backend error before later ReadyForQuery. Therefore a rejected query cannot borrow an old idle sample.

Public `client.js:730–732` exposes last status. The new local refinement checks this actual API; installed `@types/pg` lacks its declaration. No dependency upgrade or global declaration edit.

These are source-supported contracts, not new native observations. Qualification of command/protocol/removal outcomes remains withheld.

## Error precedence

| Situation | Propagation |
|---|---|
| Callback success + expected COMMIT/I + clean release | Original callback value |
| Callback rejection + expected ROLLBACK/I + clean release | Exact original rejection identity, including Symbol/undefined |
| Failed BEGIN/setup/status capability | New fixed infrastructure Error; callback not invoked |
| Failed/unproven rollback | Fixed infrastructure Error, not callback rejection/private Symbol |
| Failed/unproven commit | Fixed infrastructure Error, COMMIT_UNKNOWN; no replay/fresh continuation |
| Confirmed commit + release exception | Fixed infrastructure Error with COMMIT_CONFIRMED and DISPOSITION_UNCONFIRMED; never misrepresented as rollback |
| Fatal latch before continuation | Fixed infrastructure Error; no next executor command |

The error class `:19–29` includes phase, known outcome, disposition and callback outcome. It intentionally does not copy arbitrary cause, conflict, status, SQLSTATE, request/receipt content or message strings. No new UNKNOWN API DTO or retry advice is emitted.

Routes retain their original catches. In particular raw ride's default error mapping is not normalized to 503; this phase cannot change that mapping. Internal certainty and outward presentation remain separate.
