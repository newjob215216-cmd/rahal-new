# Health client consistency — later authorized verification plan

## Status and existing evidence

No tests, runtime qualification, application starts, PostgreSQL, SQL, fixtures or population/catalog operations were executed during this task. This is a proposed test plan, not a passing result. All tests below require separate implementation/execution authorization.

Inspected existing test source:

- `artifacts/rahal/tests/health-context.test.ts`: helper identity comparison, stale hydration, motorcycle-ID mismatch rejection, merge replacement, refresh predicate, history query context exclusion, labels and parameters. The test named “latest complete” performs a synchronous replacement with a minimal cast object; it does not demonstrate async request ordering or full runtime response validation.
- `artifacts/rahal/tests/health-cache-cleanup.test.ts`: account cleanup/serialization protections to retain. These do not substitute for resource/request/input ordering or mounted-screen privacy schedules.
- `artifacts/rahal/tests/passport-cache-reauthorization.test.ts`: resource/request, denial, lifecycle and mounted presentation examples plus Health cleanup noninterference. They qualify no Health behavior by analogy. Do not transplant Passport's offline policy.

Gaps: actual Health provider/screen interleavings, resource revocation, denial across all channels, current-vs-informational presentation, mutation-to-cache notifications, restart reconciliation and calculation-trigger noninterference. Presence of tests is not evidence of a run.

## Test construction and future file boundary

Extend the existing Health helper/cleanup tests; add focused `artifacts/rahal/tests/health-client-consistency.test.ts` and `health-screen-consistency.test.ts` if separation is useful. Exercise real provider/lifecycle/screen behavior using controlled request and AsyncStorage promises. Mocks here establish client behavior only, not actual server auth, COMMIT, PostgreSQL locking or native qualification. Pin each future assertion to F1–F4 in the companion failure matrix.

Record request start/settlement, cell visibility, disk bytes, cleanup outcome, consumer outcome and request count. Use no real credentials or account data. An abort signal must not be the sole oracle: explicitly complete cancelled requests to prove their result cannot publish. For storage races, pause before and after issued writes. Never execute a calculation merely to test a stale marker.

## Exact required schedules

| ID | Later test schedule | Required assertion |
|---|---|---|
| R01 | Same account/bike R1 starts, R2 starts, R2 succeeds, R1 succeeds | Only R2 selected; memory/disk/status unchanged by R1; T copied, not generated |
| R02 | Repeat R01 for GET→recalc and recalc→GET | One latest-result sequence governs both; no obsolete `saved` action |
| R03 | R2 fails after superseding R1; R1 later succeeds | No automatic fallback to R1 or hidden retry; allowed preexisting informational state only |
| R04 | R2 denied; R1 later succeeds | Private data remains withheld, cleanup guarded, no authority resurrection |
| R05 | Older same-resource denial arrives after newer success | Proposed conservative denial fence revokes; only subsequent valid admission can release; review this engineering choice explicitly |
| R06 | Duplicate/delayed completion and reordered errors | Idempotent publication; no duplicate history, old status overwrite or unhandled rejection |
| R07 | Hydration read begins; request starts/commits; hydration completes | Disk hydration cannot overwrite newer/requested resource state |
| R08 | Account A→B→A during requests and cleanup | First A generation rejected, including disk/status/screen continuations; B untouched |
| R09 | Navigate bike A→B with history A pending | History resets immediately; A history cannot render as B; A cache may remain only in its legitimate informational namespace |
| R10 | Change Garage tuple without changing account; dispatch new request | Uses current permitted request context, not stale closure; no historical snapshot backfill |
| A01 | Cached cell; refresh returns each 401/403/423 | Score/categories/explanation/history withheld; per-resource denial; no cached-data exception |
| A02 | Repeat A01 for recalc and history | Shared revocation, no unbadged old score, no old trends/actionable success |
| A03 | 404, 409, 400, 429, 5xx individually | Correct distinct states; no fabricated successful null/current result, no false universal denial, no automatic retry |
| A04 | Transport failure vs JSON parse vs storage get/set failure | Distinct operation-stage errors; storage failure is not asserted network outage; no false durable success |
| A05 | Partial response, missing identity/arrays, mismatched bike, malformed history | Reject whole invalid publication; no crash/mixed categories or cross-bike merge |
| A06 | Bike A fails while bike B and history succeed | B/history success cannot clear A denial/freshness/operation state |
| A07 | Known denial followed by offline transition or stale disk hydration | Remains withheld; offline informational permission does not override denial |
| L01 | Observe deletion/transfer during network request | Resource token invalidated before late response; old association withheld/evicted |
| L02 | Delete→restore and ownership A→B→A with same bike ID | No old epoch reuse; restore needs fresh admission; local generation not mistaken for epoch |
| L03 | Invalidation before write, during issued write, after write before memory update | No private publication; cleanup serialized after write; successful erasure verified independently of state flag |
| L04 | Eviction fails, then remount; later cleanup succeeds | Failure retained visibly as lifecycle failure; leftover bytes cannot authorize display; success does not itself reauthorize |
| L05 | Account cleanup and resource cleanup interleave; unrelated bike exists | Preserve account cleanup guarantees and unrelated resource isolation; no Passport interference |
| M01 | Maintenance direct completion accepted; overview refresh fails | Health reconciliation notification still occurs after acceptance |
| M02 | Maintenance queued offline, replay accepted, duplicate, conflict, discard | Pending vs acknowledged vs rejected distinguished; duplicate notification harmless; no score derived locally |
| M03 | History create/correct/delete where supported and replay, with ancillary refresh failure | Correct bike invalidated at accepted boundary; private history publication remains separately guarded |
| M04 | Local mileage/ride change followed by acknowledged reconciliation or rejection | Local pending does not become authoritative odometer; server-accepted change leaves Health needing reconciliation |
| M05 | Mutation while R1 network pending or cache write pending | Captured input generation rejects R1 publication even if R1 is latest request |
| M06 | Pending intent discarded or outbox becomes empty | Does not certify canonical equivalence or clear acknowledged-change freshness debt |
| M07 | Pull observes changed inputs/transfer; UI unmounted; restart | Invalidation/pending status recoverable; old durable cell never becomes current from lack of listeners |
| M08 | Schedule-only edit/OCR/upload/unrelated bike change | No numerical/provenance promotion; conservative invalidation only, no unsolicited Health calculation |
| O01 | Offline cold/warm load with approved informational fields and original lineage | Truthful last-known/original T/version; no current authority from cache; execute only after exact field/lifecycle contract review |
| O02 | Offline with no cache, denied cache or observed old epoch | No manufactured score/access; appropriately unavailable |
| O03 | Reconnect after pending mutations or UNKNOWN operation | Re-establish identity/access/epoch before current claim; zero automatic UNKNOWN retries or local promotion |
| O04 | Stale/needs-reconciliation changes repeatedly, resume, generic sync completes | Zero newly introduced calculation requests caused solely by invalidation/reconnect; no render-driven retry loop |
| O05 | Explicit separately permitted fresh server operation after reconciliation | New operation retains server authority/terminal semantics; does not retroactively repair UNKNOWN or historical result |

For O03–O05 do not assert a specific automatic reconnect-calculation schedule. That is Q12/P1-deferred. Testing the prohibition on unapproved automatic work is valid; choosing a future trigger is not. Offline remote transfers cannot be simulated as magically observable without an actual observation; test unknown state rather than claiming offline omniscience.

## Protected regression requirements

Later authorized regression scope must demonstrate:

1. No edits to frozen Health engine 9.0.0, formulas, weights, thresholds or deterministic outputs; preserve existing engine test baseline without reopening its closed gates.
2. No Option B fingerprint/identity changes, no client canonical mapper, no generic revision substitution, no new time bucket or device-derived T.
3. Original server evaluation time/provenance retained; response arrival/cachedAt never becomes a new evaluation or authorization point.
4. STORED and LIVE_ONLY remain distinct; local persistence/`saved` strings cannot prove acknowledged COMMIT; LIVE_ONLY is not history.
5. UNKNOWN stays unknown and is never automatically retried, replayed, converted to failure-with-safe-retry or certified by a later response.
6. Current access/ownership epochs and server C0/C* remain independent; cache tokens cannot discharge server proof. No epoch fabrication to pass a client test.
7. Immutable history remains unchanged; current Garage context never fills absent historical metadata; screen history denial/reset does not mutate server snapshots.
8. No AI, presentation, cache, OCR or pending local facts create Health authority; subscription changes may alter legitimate accessibility, never truth/formula.
9. No Health queue, local calculator, numeric TTL, entitlement grace or permission lease; existing domain outboxes retain their commands, identities, retries and conflict behavior.
10. Existing Passport protection and account-deletion/Health-cleanup noninterference remain intact. No reuse of Passport's stricter offline display rule as new Health policy.

Client tests can verify consumption of authenticated server outcomes, but cannot prove actual server finalization, exact-time correctness or native ownership/concurrency. Those remain their existing separately authorized gates.

## Adversarial review and acceptance boundary

The proposed design was challenged at source level against older completions, newer failures, delayed denial, account/resource switches, storage and hydration races, partial payloads, local mutation during a request, repeated stale effects, duplicate responses, restart and reconnect. The resulting requirements are R01–O05, especially resource-wide denial fences, input-generation guards and separation of invalidation from scheduling.

A future implementation review must first resolve the exact offline field/lineage/legacy-cache/lifecycle representation needed for its chosen slice. It must not resolve Q12 by accident. Acceptance requires completed test-run evidence for the authorized client scope, plus separately authorized signed-in UI/device verification where required; this document supplies neither. Do not infer ID56 qualification or Health closure from any later client-test success.

Parked statuses unchanged: Phase 4N.49 OPEN; ID56 BLOCKED / NOT QUALIFIED and native NOT EXECUTED; IDs50–55 sandbox-only CLOSED; IDs57–59 NOT STARTED; support PENDING; route/auth feasibility NOT PROVEN.
