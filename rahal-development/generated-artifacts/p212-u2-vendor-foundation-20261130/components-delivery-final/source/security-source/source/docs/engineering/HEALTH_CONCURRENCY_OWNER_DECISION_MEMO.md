# Health concurrency — approved narrow contract correction

**Status: alternative A approved by the Owner in this conversation on
2026-11-25. Implementation and validation are separately evidenced.**

Sections 1–8 retain the pre-decision investigation and proposal as context;
section 9 records the explicit disposition. The original delivered memo and
all historical failure receipts remain unchanged in their evidence packages.

## 1. Authority and existing behavior

The active Owner stabilization directive, section 5, preserves Health V9,
calculations, authoritative history, locking and frozen tests pending a specific
decision. It identifies the existing NOWAIT/no-automatic-retry behavior.

`artifacts/api-server/src/lib/healthPublicationOwner.ts:15–29` documents and
executes existing-owner-only `FOR UPDATE NOWAIT`, with no insertion,
reconciliation or retry. The caller owns rollback/disposition. Source comments
are evidence of implementation intent, not independent Owner approval.

## 2. Existing API contract and documentation gap

`artifacts/api-server/src/routes/healthIntelligence.ts:331` maps otherwise
unhandled calculation failures to HTTP 503 / `HEALTH_UNAVAILABLE`.
`docs/health-v9-h5-admission-lookup-concurrency-report.md:81` describes the same
existing generic 503 disposition.

The OpenAPI operation at `lib/api-spec/openapi.yaml:2009` lists 200, 400, 401,
404 and 429, but does not document this existing 503 response. A listed 200
response does not itself promise every concurrent request succeeds.

## 3. Conflicting expectations

`artifacts/api-server/src/test/phase9.integration.test.ts:354` expects all five
concurrent recalculations to return 200. The assertion at `:555` similarly
expects all six view-varied concurrent recalculations to return 200.
These unconditional success expectations conflict with allowed fail-fast
contention rejection. Neither assertion has been changed.

## 4. Exact evidence

Verified hosted run `45628924359`, attempt 1, source
`b4ede99290c0a30f80857e175eedcc9a9f6fa871`, has 359 passing and two failing
integration tests. The original `integration/integration-01.log` records both
failed assertions, 503 responses and the existing-owner NOWAIT query.
The unified review was independently reconstructed without evidence issues.

The same failure fingerprint appeared in the preceding hosted run. This proves
a repeated symptom, not a confirmed race or a specific SQLSTATE. The existing
logs do not prove that every 503 was caused solely by lock contention.

## 5. User impact

A contending explicit recalculation may fail while another operation succeeds.
This can look like an outage, especially because 503 is not documented for this
operation. The evidence does not show corruption, transfer of ownership or a
duplicate immutable snapshot. Nor does an HTTP failure alone prove rollback
or all database postconditions; those need explicit checks.

## 6. Alternatives and safety implications

| Alternative | Scope | Concurrency/safety implications |
|---|---|---|
| A: Preserve fail-fast behavior; document existing 503; correct deterministic contention expectations | API documentation plus narrowly approved test changes | No added wait, retry, cross-request admission or calculator change. Tests must distinguish witnessed lock conflict from unrelated generic failures. |
| B: Introduce a dedicated busy response, such as 409 with a specific code | New API contract plus protected error-disposition implementation and tests | More precise client handling, but requires correct error classification, privacy review and ownership/transaction safety verification. Not a documentation-only repair. |
| C: Guarantee all concurrent requests succeed through serialization, coalescing or retries | Protected Health implementation and contract redesign | Must prove distributed/process boundaries, bounded waits, access/epoch revalidation, rollback, request-view isolation and immutable publication. Contradicts the current no-automatic-retry constraint without an explicit replacement decision. |

## 7. Recommendation: alternative A, with strict proof

Approve only:

1. Document the **existing** 503 / `HEALTH_UNAVAILABLE` response for the
   recalculation operation. Do not introduce a new production response code.
2. Replace the two unconditional all-200 expectations only within separately
   approved contention scenarios that witness the lock conflict.
3. Preserve exact immutable-snapshot/category/history and access/epoch
   postconditions. Do not simply accept any 503 as success.
4. Add a controlled two-session witness: hold the existing owner row, observe
   the contender's exact conflict outcome and unchanged publication state,
   release the holder, then verify a fresh authorized request succeeds.
   Capture the actual SQLSTATE before relying on it; none is claimed here.
5. Retain all original failing receipts and include old/new test provenance.

This recommendation does not authorize its own implementation. The original
tests may be frozen qualification evidence; an approved maintained test
descendant or an explicit narrow frozen-test disposition must be named before
any edit. No implicit permission to rewrite historical evidence is requested.

## 8. Separate decision categories

- **API contract correction:** document actual 503 behavior; no runtime change.
- **Test correction:** controlled contention assertions plus preserved strong
  database postconditions, only after explicit approval.
- **Protected implementation change:** alternatives B/C require a separate
  accepted decision and are not included in the recommendation.

**Decision needed:** accept or reject alternative A and identify the permitted
maintained test locations. Until then, the two findings remain BLOCKED / FAIL.
No retry, lock, timeout, serialization, source calculation, frozen assertion,
OpenAPI response or authoritative history change has been made by this memo.

## 9. Accepted Owner disposition and exact implementation boundary

The Owner selected **“Approve narrow correction (recommended)”** in response
to **“Approve the narrow Health contract correction?”**. No additional comment
or broader redesign authority was supplied.

The approved current source locations are:

- `lib/api-spec/openapi.yaml`, the `recalculateMotorcycleHealth` response:
  document existing 503 / `HEALTH_UNAVAILABLE`, including but not exclusively
  fail-fast owner-row contention. Do not add a new production response.
- `artifacts/api-server/src/test/phase9.integration.test.ts`, the AB–AC
  duplicate/concurrent test and the context/rate-limit test previously at
  lines 354 and 555, plus their local fixture helpers.

The tests hold a real existing owner row through a checked-out PostgreSQL
connection. A pass-through observation of the unchanged production lock
function must witness actual `55P03` errors before the tests accept the exact
503 body. Publication, categories, ownership, owner state, history,
maintenance and facts must remain unchanged during rejection and after
rollback. Abandoned transactions are rejected. After release, fresh
authorized requests must succeed; immutable publication, complete categories,
epoch binding, access denial, view isolation and rate limiting remain checked.

The rate test uses one controlled failed explicit request followed by four
successful ones, then requires 429 and Retry-After. This avoids depending on
how an uncontrolled six-request burst happens to share rate slots. The other
test retains five concurrent contenders under the witnessed owner lock.

Production NOWAIT, no-automatic-retry behavior, calculations, authoritative
history and frozen historical source/tests are outside the edit boundary.
Original failing evidence is retained. Alternatives B/C remain unapproved.
This disposition does not authorize production operations, qualification,
U2 closure, Git publication before supported access restoration, or U3/U4.
