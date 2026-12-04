SCOPE DECISION · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# RAHAL principles and portability

## Principles applied

The established principle register is `docs/health-v9-final-closure-recovery/freshness-product-defect/writer-contract-closure/r1-resolution-design/expanded/replay-user-resolution/contract-adjudication/4G-RAHAL-PRINCIPLE-CHECK.md`. Approved writer contracts and the latest brief constrain this recommendation.

| Principle | Consequence for minimum scope |
|---|---|
| Evidence proves | Keep injected cause distinct from native outcome; do not downgrade the actual next-borrower failure or claim natural production incidence. |
| History remembers / immutable history | No receipt, snapshot, profile, attribution or historical Health rewrite. A future fixed implementation cannot turn the old qualification FAIL into a historical PASS. |
| Core decides; AI explains | Disposition is deterministic transaction infrastructure. AI cannot classify a client as clean or decide a retry. |
| Truth is not premium | No subscription-specific safety or evidence standard. |
| Ownership epochs meaningful | Client cleanliness grants no ownership/replay authorization; add no current-ownership gate. |
| Health not a universal lock manager | No Health U/I or other writer coordination; no D4/H5 changes. |
| Option B identity and C0→C* intact | No input/calculation/fingerprint/snapshot/freshness modification. |
| Delivery time does not extend authority | Client cleanup does not add a delivery-time access promise. |
| UNKNOWN stays UNKNOWN | No retry, automatic fresh continuation, or reinterpretation after late cleanup. |
| Native, reusable engineering | Own the lease at an explicit application boundary; do not depend on a workspace gateway or undocumented provider behavior. |

## Prohibited-mechanism checklist

The recommended W2 uses **none** of: automatic retry, generic recovery framework, arbitrary timeout, reset on every error, whole-pool flush, global lock, global writer manager, database-wide coordinator, schema generation field, tombstone, operation-key change, Health coordination, current-ownership replay gate, delivery authorization, or Replit-specific workaround.

It does require **individual unsafe-client eviction** through the supported pool API. This is justified by the exact safety invariant: a connection whose termination is not proved cannot be returned for reuse; leaving every such checkout permanently outstanding also fails accounting/availability. The proposal does not reset/recycle that connection back into service. Ordinary later pool creation of a different connection is not retry of the original operation.

A narrow transaction executor is a new abstraction, explicitly disclosed. It owns one lease, not all writers or the database. It has no scheduler, registry of domain operations, business replay policy or global lock.

## Exact supported contract proposed for later approval

* PostgreSQL transaction/protocol semantics: full COMMIT/ROLLBACK command completion followed by ReadyForQuery I identifies idle termination; E/T are not idle. Observed native version was PostgreSQL 16.10, READ COMMITTED. Broader server/provider support requires its own qualification.
* pg 8.22.0: successful query completion occurs on ReadyForQuery, public `getTransactionStatus()` exposes last-observed status, fatal and active-query errors have different paths. The executor must pair success with the actual terminal operation and exclusive serial ownership, not inspect private driver flags.
* pg-pool 3.14.0: lease release is once-only; a supplied error removes rather than idle-enqueues; removal/accounting and socket-end/waiter behavior have the source contract in report 05.
* Drizzle 0.45.2: retain schema/query mapping and the existing D1 callback's required semantics, without delegating lease disposition to the defective Pool-backed transaction lifecycle. An app-owned adapter is not permission to rewrite ORM behavior generally.
* Supported integration: no unowned transaction commands, escaped/floating queries, double release or throwing lifecycle hooks; endpoint/authenticated transport and installed dependency versions must match the reviewed contract. Runtime versions or proxy topology changing requires requalification, not an assumed compatible fallback.
* Missing/unrecognized status or unsupported completion semantics fail closed. Do not silently accept a driver version without the public status facility or use a private field fallback.

This is library-/PostgreSQL-specific, **not Replit-specific**. The proposed production files use the existing exported pool on ordinary supported Node/PostgreSQL deployments. There is no dependency on Replit proxy host behavior, Helium transport assumptions, workspace secrets or platform-specific SQL privileges. No production connection/environment was queried during this review.

## Limits, not hidden exceptions

No application wrapper proves correctness against a driver or transport that fabricates successful acknowledgements. That trust boundary must be explicit. It does not justify ignoring detectable errors or unproven state under the current contract.

Similarly, no new timeout has been selected to promise bounded completion under an indefinitely silent connection. Holding the lease preserves isolation, not availability; this remains a qualification/design constraint. No source review, package pin or instrumentation log substitutes for actual native safety/accounting qualification.
