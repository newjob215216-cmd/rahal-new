# Oracle remediation — implementation and qualification boundary

**Historical baseline note:** this file describes the earlier incomplete run.
The latest closure work, disabled legacy entry points, real worker tests,
nonempty identity envelope and production-source mutation controls are documented
in CLOSURE.md. Do not treat the remaining-gap list below as current.

This is an incomplete remediation, not a PASS or population authorization.
All additions are within the oracle directory. No Stage-14 manifest, motorcycle
factory or population was created. Generic coverage unit fixtures are not population
specifications.

## Added coverage

- distinguishing.test.ts: 13 tests. Asymmetric weights/aggregation, integrated
  mileage, mixed provenance, recency versus mileage quality, integrated rounding,
  repeated conflicts and uncertainty, saturation, UNKNOWN mass, dedup factors,
  original warnings, and dispatch faults.
- operations.test.ts: 9 tests. Private immutable capture, forged/stale capture,
  unsupported capture values, valid append, three authorization faults, return
  epoch/stale generation, raw relationship faults, and shared observation data.
- mappingBoundary.test.ts: 25 tests. Real adapter observed before calculation:
  failed admission, five maintenance statuses, eight classification examples,
  ten verification aliases, and exclusions/history/conflicts. The upstream
  maintenance calculator and admission loader are controlled independently.
  Service/history SQL results are supplied by a queue; this does NOT qualify SQL
  selection, corrections, tombstones, ordering, bounds or real database admission.
- identity.test.ts: 6 tests. Independent binary64/string byte fragments, frozen
  revision characterization versus Option B, digest consistency, epochs/return,
  buckets, source order, timestamp source distinctions, and explicit refusal of
  unqualified item projection.
- supervisor.test.ts: 7 tests. Authentic in-process run receipts, dispatch and
  registered assertion events, forged/replayed receipts, missing execution,
  bad calculation observation, thrown runner failure, async timeout, explicit
  infrastructure errors, duplicate assertions and generic coverage attacks.
- safeguards.test.ts: 3 tests. The two demonstrated import-audit escape shapes
  and rejection of production imports in reference/fixture modules.

## Exact injected faults detected

1. Misroute the engine channel to electrical at calculation dispatch.
2. Disable mileage relevance at calculation dispatch.
3. Dispatch append as a client, wrong owner, or stale epoch.
4. Reuse pre-transfer expected capture after transfer/return.
5. Write a category raw parent pointing at a foreign snapshot.
6. Supply matching expected/observed rows with a foreign raw motorcycle.
7. Mutate original/shared observation or returned views after baseline capture;
   the private captured bytes remain unchanged.
8. Omit a mandatory generic case from the execution/coverage input.
9. Reuse draw coordinates, bias required counts, omit a required interaction,
   or duplicate a specification without an approved pair exception.
10. Return without required assertion execution, forge a run result, replay a
    receipt under a different run, submit an incorrect assertion observation,
    repeat an assertion, throw after assertions, explicitly report infrastructure
    failure then report good observations, or never resolve the worker promise.
11. Retain a stale digest after changing identity epoch/material.
12. Attempt literal computed-constructor loading or the demonstrated literal
    production-source read through the static audit tool.

These are the implemented fault shapes, not a claim that every equivalent
production defect is detected. Calculation dispatch faults currently use the
independent reference as the operation, not an actual faulty production calculator.
Authorization/persistence fault tests use symbolic operations, not live HTTP/SQL.

## Remaining blocking implementation/qualification gaps

1. Option B projection admits only the explicitly restricted fixture domain with
   empty maintenance items. Nonempty item/history/opaque metadata retention and
   admission are NOT implemented. The encoder must not be used as a general
   canonical identity serializer. Current keys/time-source assertions do not
   independently establish full source lineage or schema admission.
2. Identity fixtures pin scalar bytes and relationships, not a complete independently
   derived full-envelope byte/digest golden corpus across supported item shapes.
3. The supervisor is in-process. A synchronous infinite loop blocks its timeout;
   a hard process exit cannot be recorded by the same process. Worker isolation,
   parent-owned termination recording and explicit skip handling remain unimplemented.
4. A worker can still manufacture an observation rather than execute the intended
   operation. Receipt authenticity establishes supervised assertion execution,
   not provenance of the observed value. Operation dispatch/capture must be bound
   to the trusted supervisor, not just the scenario callback.
5. The legacy accounting.requireQualificationPass and persistence.assertPersistence
   helpers remain callable with caller-produced observations or aliased baselines.
   The strengthened supervisor/session must become the mandatory acceptance path,
   with bypass tests; merely adding safer APIs does not close the old entry points.
6. Real wrong-calculation, authorization, persistence and SQL-selection faults are
   not yet exercised through the actual application operation boundaries. The
   mapping capture test qualifies a narrower boundary and must not be presented
   as admission, SQL, transaction or race verification.
7. Numerical distinguishing vectors do not yet cover every gate/cap and targeted
   mutation from the plan. Direct engine/electrical weight-constant swap mutants,
   all non-symmetric coverage/confidence combinations and complete expected
   explanation arrays need further qualification.
8. Static checks reject known attack shapes, not all dynamic code construction
   or filesystem escapes. Their trusted tooling and SUT observation boundary must
   remain explicit. They are not a security sandbox.

## Import trust boundary

Expected-value/reference modules have only local dependencies plus narrowly
allowlisted Node assertion/crypto primitives. Only mappingBoundary.test.ts may
import the actual Health route, as the SUT; its calculator, maintenance loader,
maintenance engine, access helpers and auth identity are mocked. pino-http is a
type-only request-log augmentation for the existing application types.

The import audit does not claim to close or sandbox the complete external
application/tooling graph. It prevents reference modules from importing the SUT
driver and checks all local modules, including unused files and type edges.

## Capture domain

Baseline capture supports plain JSON fixture values, preserving exact strings,
null versus absent properties and array order. It explicitly rejects undefined
values, nonfinite numbers, negative zero, Date/class instances, accessors, cycles,
symbols, array holes and named array properties. This is a capture-domain bound,
not a production admission policy. Snapshot wire strings must not be normalized
to fit the domain.

## Verification

Run only the oracle-directory Vitest suite and its no-emit TypeScript configuration.
There is no population command. Successful tests demonstrate only the checks above;
the remaining blockers prevent READY FOR ADVERSARIAL REVIEW.