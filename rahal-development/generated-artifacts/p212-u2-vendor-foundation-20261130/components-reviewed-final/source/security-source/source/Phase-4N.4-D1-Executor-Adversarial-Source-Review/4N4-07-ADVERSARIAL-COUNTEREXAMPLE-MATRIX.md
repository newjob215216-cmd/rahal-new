READ-ONLY ADVERSARIAL SOURCE REVIEW · NO PRODUCTION CHANGES · NO NATIVE QUALIFICATION · NO ACTIVATION

# Adversarial counterexample matrix

PASS below means a specified **source-control-flow** property, never native qualification. FAIL means an identified source requirement/capability gap. BLOCKED means the requested stronger observation cannot be established in this phase. No counterexample was executed against a DB, real or mocked.

| ID | Counterexample | Classification | Evidence and limit |
|---|---|---|---|
| A | BEGIN succeeds but status observation races | **FAIL** for admission recheck; native race **BLOCKED** | Executor 116–122 checks after query completion, not before. But 126–131 has no recheck at actual callback admission after an async boundary: F2. No naturally occurring native schedule is claimed. |
| B | callback rejects and rollback rejects | **PASS** | 138–142 throws into 154–162; unsafe release only; Symbol/result unreachable. |
| C | rollback resolves but status is stale | **PASS** under exclusive ownership | Current awaited result/tag/I and no fatal latch required. pg updates status before successful completion. Escaped concurrent queries violate the frozen assumption; see O. |
| D | COMMIT resolves ambiguously | **PASS** | Wrong tag, array result or non-I rejects; COMMIT_UNKNOWN remains; no success/retry/recovery rollback. |
| E | COMMIT succeeds but release throws | **PASS** | Outcome already COMMIT_CONFIRMED, disposition becomes unconfirmed; no success or second attempt. Native accounting BLOCKED. |
| F | destructive release throws | **PASS** for terminal/no-double-release | Attempt latch precedes call; catch cannot retry; accounting/shutdown BLOCKED. |
| G | clean release throws after ownership transfer | **PASS** for old-owner restraint | No subsequent end/reset/release; unconfirmed disposition. No claim to know current borrower/accounting. |
| H | active socket error during callback | **FAIL** for required independent notification | Observer sets flag but does not resolve frozen terminal signal: F1. If pg rejects awaited query, later check stops SQL/final. No native hang/reuse demonstrated. |
| I | active socket error during rollback | **PASS** for no unsafe continuation; notification **FAIL** if work stays pending | Query rejects or resolves with fatal flag → unsafe branch, no Symbol. The handler itself cannot wake an indefinitely unresolved operation. |
| J | active socket error during COMMIT | **PASS** for no unsafe continuation; notification **FAIL** if work stays pending | Proof requires no fatal flag; ambiguous outcome terminal. Pending-notification gap remains F1. |
| K | pending command never receives completion or error | **PASS** | Await retains lease; no timer or manufactured success. Finite liveness NOT claimed. |
| L | release called from two control paths | **PASS** | Local attempt latch before public call, catch conditional, no finally. |
| M | callback throws same shape as abort | **PASS** | Strict Symbol identity, not shape/description. Ordinary clean callback rejection remains its own value. |
| N | malformed historical payload resembles abort | **PASS** | NEW is INSERT RETURNING evidence, not response content. JSON cannot create the private Symbol. Presentation failure is not final authority. |
| O | callback schedules escaped DB operation | **FAIL** for an absolute no-escape guarantee; outside frozen supported callback behavior | A captured bound method/builder still holds the client after return. No revocation or execution-time phase check. No existing five-site escape was demonstrated. IC-02/report04 explicitly assume awaited, unescaped queries; do not silently turn that assumption into enforced isolation. |
| P | route catches infrastructure failure and continues | **PASS** within the five routes | Exact identity guards rethrow all other errors; only private Symbol invokes final. External retries not certified. |
| Q | old wrapper remains at an approved D1 site | **PASS** for reviewed source | Complete-text equality proves five substitutions; other wrappers intentionally remain. Old deployment drain remains required. |
| R | another wrapper nests inside executor | **PASS** for inspected executor; arbitrary callback guarantee **NOT APPLICABLE** under trust contract | No transaction method exposed or internal nesting. execute control SQL, transitive session access or separate global import can bypass a non-sandbox facade; forbidden by supported-callback preconditions. |
| S | non-D1 producer receives/depends on executor | **PASS** for current static references | Search finds only export/definition and five approved uses. Future dynamic use is not certified. |

## Source-only construction for O

A hypothetical callback can assign `later = () => tx.select().from(aTable).execute()` to an outer variable and return an ordinary value. After executor commit/release, calling `later()` still reaches the original client through Drizzle. Object.freeze on the facade does not revoke that closure. Likewise a retained builder's runtime session carries the client.

This thought experiment uses no DB execution and is **not an allegation that the five production callbacks do this**. Preventing arbitrary escapes would strengthen the frozen contract and needs a separate boundary decision, not an automatic patch to routes or vendor code.

## Native counterexample status

ROLLBACK_FAILURE_QUERYABLE_ABORTED_CLIENT now selects the inspected pool removal branch rather than normal idle enqueue. Actual clean next borrower, backend termination, accounting and waiter progress remain **BLOCKED**. K-POOL-01 remains FAIL. Source selection is necessary but not sufficient native proof.
