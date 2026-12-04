# Option 2 qualification-only preparation

## Contract continuation boundary

`native-boundary.cjs` explicitly distinguishes EXPECTED, SYNTHETIC,
OBSERVED_NATIVE, RETAINED_NATIVE_EVIDENCE and ADJUDICATED. No trusted native
producer is wired: ingestion, native PI reconciliation and native xid refinement
return BLOCKED/UNPROVEN without changing caller state or allocating proof tokens.
This is the authorized blocked alternative, not completed native ingestion.

`clear-privacy-contract.cjs` supports strict selected-row projections for
sync-clear Passport revocation, active-sale archive, active-transfer revocation
and component-evidence unlink. Other complex row effects still fail explicitly,
including arbitrary unchanged shapes. Native selection/completeness is not proved.

Run contract-completion-check.cjs and pi-completion-check.cjs separately.
Their positive fixtures are hand-authored; self-check.cjs no longer imports
receiptFor to generate the values validated by the receipt validator.
Full source review remains blocked on the documented missing contracts.

## Evidence/oracle correction — incomplete, not native-ready

The pure schemas now distinguish EXPECTED and SYNTHETIC data, both observed=false.
No native evidence resolver is wired. Caller-supplied native provenance and PROVEN
claims are rejected; resolveNativeEvidence returns UNPROVEN. This is a fail-closed
boundary, not an authoritative native ingestion implementation.

Case-specific PI requirements are structured in pi-oracle.cjs. They describe
obligations, not actual wait edges or INSERT results. The ledger tracks synthetic
contexts only; it cannot verify native xid refinement or command outcomes.

domain-effects.cjs rejects arbitrary selectors, duplicate writes and unsupported
row-effect contracts. Its complex row contracts are NOT IMPLEMENTED. A rejected
valid branch is a preparation limitation, not evidence of an application defect.
Do not treat this partial correction as complete or substitute it for qualification.

Run self-check.cjs and adversarial-check.cjs separately for pure checks.
static-check.cjs parses source with the existing TypeScript compiler; its
STATIC_BINDING_PASS is only registration/ordering evidence, never authenticated
traversal. Source review is not ready while the documented contracts remain incomplete.

## Non-Clerk correction boundary

Only `plan.cjs`, `pi-schema.cjs`, `accounting-schema.cjs`, `evidence.cjs`,
`domain-matrix.cjs`, `response.cjs`, `static-binding.cjs` and `self-check.cjs`
form the current pure preparation surface. Run `node self-check.cjs` for
synchronous synthetic/schema checks, never qualification. Syntax checks may
parse other modules but must not evaluate them.

The old `bind-production.ts` remains deficient (reduced app and HMAC path).
It is NOT an approved runtime binding. Static intended composition is recorded
separately; no authenticated traversal is established. `pool-accounting.cjs`
still wraps a retained single-lease native helper and is NOT the multi-actor
oracle. Use the pure per-actor ledger for model preparation only. Runtime
adapter/observer wiring requires later source review and authorized execution.

Ledger records are per actor/stage with independently supplied four-dimensional
outcomes. Each concurrent actor must have its own client/lease/backend and
invocation context; record completeness never proves a native observation.
All PI descriptors retain `nativeProofVerified: false`, including descriptors
that cite retained evidence. Exact receipt-key validation is pure; request-hash
provenance still needs comparison to actual production request bytes later.

The older deferred capability descriptions below are historical preparation
context, not permission to import or execute them. No DB, HTTP, Clerk, native,
PI, callback, RELEASE/F2, ACK-DROP or R1 execution is authorized.

No CLI/campaign, native startup, source hook, production instrumentation or test
schedule is installed. Import the pure plan/ledger for preparation only. The
production binding must **not** be imported in this phase: import would evaluate
the shared DB bootstrap. Static bundling does not evaluate it.

## Capabilities prepared

* `plan.cjs`: ten normative PI descriptors, five route-specific matrices and
  four fixture-feasible command families; required actual identities/stages,
  equality/difference variants, accounting and stop conditions.
* `evidence.cjs`: one-attempt ledger with invocation/client/lease/PID and native
  epoch correlation. Use separate named probe/final lease-stage actors for one
  logical invocation; retain that invocation identifier. Never conflate
  planned second transaction with a request retry.
* `native-observer.cjs`: deferred private-session verification and read-only
  runtime/catalog/constraints, real blocker/lock and accounting snapshots.
* `pool-accounting.cjs`: retained public passive accounting only; no subscriber
  fault, private pool access or extra release.
* `primitive-holder.cjs`: deferred, explicitly native-primitive holder INSERT
  and one COMMIT/ROLLBACK. It is not a production probe and never establishes
  production reachability. A future controller must use a genuine observed
  wait edge before resolving the holder.
* `command-controls.cjs`: prepare retained BEGIN/ROLLBACK completion control,
  not historical COMMIT ACK-DROP or RELEASE. Mismatched COMMIT tags must be
  generated by the real server, never substituted frames.
* `bind-production.ts`: real unchanged sync/ride/garage routers, executor,
  schema and canonical hash helper; signed **existing** test-auth path, exact
  five-path allowlist, actual new-user INSERT seed. No server/listen/campaign.
* `build.cjs`, `self-check.cjs`: preparation-only compilation/pure shape tests.

## Required separate future approvals

1. Separate source review of this package and protected-file proof.
2. Exact private bootstrap/seed plan and effective constraint verification.
   `evidence/schema-inputs.json` pins existing schema/migration inputs; this
   phase neither applies migrations nor invents DDL. Existing schema
   construction in a disposable DB is not permission to edit schema sources.
3. Exact enumerated native scope only after prerequisite adjudication permits
   it. RELEASE and F2 remain mandatory unresolved gates; fixture feasibility
   does not waive either or automatically allow PI continuation.

A future authorized launcher must verify loopback database/role/data-directory,
use a whitelist **child** environment with only disposable test authentication,
then import the binding, attach public accounting before first checkout, and
create actual synthetic dependencies. Do not use workspace/production data or
secrets. Do not make these modules an application runtime dependency.

Create owner/motorcycle, subscription/access and domain prerequisites using
unchanged existing schema/routes. Do not invent installed components, verified
evidence, historic receipts or old Health authority. Lifecycle cells must
record genuine operations/new-user INSERT commits, not an upsert restoring an
old account. Optional-no-ID branches must not acquire synthetic receipt keys.

PI-05/06 overlay the outcomes at each applicable stage. Same-owner finals
serialize on O; use reachable probe holders or explicitly approved primitive
evidence where allowed. No fairness or parallel-final assumption. One trace may
serve multiple actual cells, never unobserved route behavior.

This package intentionally does not supply an automatic orchestration launcher,
wait polling/timer, public error emitter, F2 barrier, release recovery,
indefinite-loss terminal oracle or private-driver patch. Methods containing
SQL/requests are deferred capabilities only: none were invoked in preparation.
