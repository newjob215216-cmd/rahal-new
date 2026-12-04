# Identity, result and active-error accounting

## Identity coverage

plan.cjs:49–69 requires owner/motorcycle/operation/receipt/hash strings, common owner/receipt, stage and a compatibility branch. It does not derive those identities from actual request bytes or require their linkage to the imported canonical helper. Reachability is an arbitrary nonempty string.

evidence.cjs:17–26 requires invocation/client/lease/PID/backendStart/transactionStart and stage; repeat identity must match. It does not verify these values against pool/native/route observations, capture ownership epoch explicitly, or associate actor identity with actual command and payload. Capture:34–36 omits the actor specification itself.

The per-label attempt set is useful, but separate labels with the same invocation/stage can bypass its local second-attempt check. This is an insufficient global request-attempt invariant, not evidence that a retry occurred.

## Four required dimensions

| Dimension | Actual preparation | Review result |
|---|---|---|
| CALLER KNOWLEDGE | Arbitrary executor-outcome event payload | Separate typed field/transition not enforced |
| DATABASE TRUTH | Arbitrary domain/command data; deferred raw snapshots | Independent observer reconciliation not enforced |
| CONNECTION DISPOSITION | Generic pool/backend/executor records | Removal-requested versus proved removal versus unknown not enforced |
| POOL OWNERSHIP | Retained ledger release event distinctly labeled | Useful local distinction, but no integrated per-actor final accounting |

No explicit boolean PASS collapse exists; capture says NOT_ADJUDICATED. However, absence of an incorrect boolean is not proof that these independent states are preserved. Callers can record contradictory/arbitrary data unchecked (evidence:28–32).

## Commands and errors

No complete schema enforces separate sent/acknowledged/failed, caller-known/unknown, committed/rolled-back, alive/removed, transferred/released/unknown-disposition dimensions. primitive-holder:18–27 records result/error after query completion but no pre-send record. Its scalar state is not independent terminal truth, knowledge and ownership.

**Concrete response defect:** primitive-holder:47 serializes actor.response ?? {}. Supplied null becomes {}, so required JSON-null receipt replay cannot be established with that path. This is a changed test fixture input, not a changed production row.

No literal “error=rollback”, “new borrower=cleanup” or “closed=rollback” fallback is present. Do not infer those mappings from sparse data either.

## Active error ownership

Actual executor code remains responsible for pending work and active errors; transactionDisposition.ts:96–116,151–195 preserves one release attempt and independent UNKNOWN outcomes.

Primitive holder:15 marks fatal/UNKNOWN and command:18–27 awaits native settlement; no recovery is introduced. It lacks lease association and independent outcome/disposition records. Late-fatal versus terminal continuation overwrites require specific source/native adjudication, not an assumed safety proof.

Retained accounting:23–33 correctly distinguishes release-event-not-handoff-proof and removal. But current():39–42 is single-lease-only, and borrower():46–55 contains a generic finally plain release. Phase 24 returns that whole object. This helper must not be used as a concurrent actor selector or disposition safety oracle. No borrower was invoked here.
