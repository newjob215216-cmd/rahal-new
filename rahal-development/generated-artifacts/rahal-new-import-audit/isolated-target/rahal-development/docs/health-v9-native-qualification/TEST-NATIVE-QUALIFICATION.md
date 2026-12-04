# TEST / NATIVE QUALIFICATION

Historical first-stop report. Latest correction/execution record:
`AFTER-APPROVED-OCCURRENCE-CORRECTION.md`.

**NATIVE QUALIFICATION BLOCKED — CAMPAIGN STOPPED.**
Health remains open. The task is not complete.

## Authority and isolation

The user authorized staged migrations 0064 and 0065 **only in a new private
disposable PostgreSQL cluster**. The second native attempt applied them there.
No Main, development or production migration occurred; the running application's
identity format was not activated. No population testing began.

The runner initialized local PostgreSQL 16.10 at loopback port 55444, supplied a
process-local fixture URL, and created separate `phase1_test_*` databases.
Qualification-only aliases selected the candidate schema through a DB adapter
equivalent to the workspace bootstrap. Root committed migrations were applied
and reapplied through the unchanged Phase 1 harness; staged candidate SQL was
then applied by the unchanged native suite. The adapter refuses other targets.
The cluster was stopped after each attempt. No native cluster process remained
in the final process check.

The delivered candidate, including its native suite, was not edited.

## Exact executed results

| Execution | Result | Classification |
|---|---|---|
| Focused contract suite | 37 tests, four files, completed exit 0 | Non-native fixture evidence only |
| Scoped compiler | Completed exit 0 | Selected graph only, not full application/mobile compilation |
| Native decoder probe, initial attempt | Exit 1 before connection | TEST HARNESS SETUP FAILURE: transitive package resolution |
| Native decoder probe, corrected script | Nine checked boundaries, completed exit 0 | Local native decoder evidence only |
| Native campaign attempt 1 | Exit 1; first of 42 scenarios failed in setup; 41 pending | TEST HARNESS SETUP FAILURE: candidate-schema drizzle-zod resolution |
| Native campaign attempt 2 | Exit 1; first scenario failed at Health capture; 41 pending; zero qualified scenarios | PRODUCT DEFECT: candidate protection metadata decoding blocks evaluation |
| Separate catalog diagnostic | One diagnostic test, completed exit 0 | Causal diagnosis only, not successful Health qualification |

Counts are separate executions, not a combined passing campaign. Native JSON
top-level pending counts are zero, but assertion records show 41 `pending`;
those scenarios did not execute. No skip is counted as coverage.

The second attempt reached real account bootstrap and motorcycle creation,
then `calculateOwnedHealth` called the actual owned capture phase and actual
`protectHealth`. The failure has phase `capture`, operation `BODY`, outcome
`ROLLED_BACK`, no SQLSTATE and `abortedObserved:false`; cause:
`Health FK protection unavailable`. This is an acknowledged application
guard rejection, not PostgreSQL reporting a missing FK.

## Confirmed blocking finding — HIGH

**Candidate runtime guard rejects valid native foreign keys.**

Source:
`docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthProtection.ts:16–41`.
The catalog SQL constructs key arrays from `pg_attribute.attname`, whose type
is `name`. The resulting `name[]` has OID 1003. This installed driver returns
it as a string, e.g. `"{motorcycle_id}"` and `"{id}"`. The guard compares those
values through `JSON.stringify` against JavaScript arrays.

The separate diagnostic executed the **exact query extracted from candidate
source** against the real committed application schema. All nine required FK
specifications failed the original comparison. A diagnostic-only SQL projection
of `a.attname::text` yielded `text[]` OID 1009 and actual JavaScript arrays.
All nine then matched the unchanged remaining predicates: correct tables and
schemas, validated/non-deferrable/non-deferred FK, enabled triggers and count 4.
The corrected projection was never supplied to the real guard or campaign.

Impact: the pristine candidate operation fails before calculation and storage.
This is a fail-closed availability/qualification defect, not demonstrated stale
persistence, authorization bypass or numerical scoring corruption. The inherited
guard has no temporal implementation delta; inheritance does not remove the
qualification blocker.

The same `attname` array projection appears at lines 70–77 in the canonical-index
attestation. That is an inspected analogous risk, **not an executed index-guard
failure**.

## Safest proposed remedy — NOT IMPLEMENTED

Only candidate `artifacts/api-server/src/lib/healthProtection.ts`:

1. In the child-FK key projection, use `a.attname::text`.
2. In the parent-FK key projection, use `a.attname::text`.
3. In the canonical-index key projection, use `a.attname::text`.

Preserve all comparison predicates, required FK/index definitions, lock modes,
authorization, transaction lifecycle, trigger checks and failure behaviour.
Do not parse arbitrary array strings, install global OID parsers, fake query
results, skip the guard, alter schema, or change the calculator/canonical identity.

Before campaign resumption, add native positive and negative metadata-attestation
checks in qualification-only test files: valid metadata is recognized; absent,
altered, unvalidated/disabled or wrong-key protection remains rejected where the
native fixture permits the specific mutation. Report exact cases actually run.
A source cast is a proposed product-candidate correction requiring approval,
not a test-only alias correction.

## Evidence and reproducibility

- `focused-runner.log` / `focused-runner.json`
- `scoped-typecheck.log`
- `timestamp-probe.json` / `preflight-runner.log`
- `native-attempt-1.log` / `native-attempt-1.json`
- `native-attempt-2.log` / `native-attempt-2.json`
- `catalog-diagnostic.json` / `catalog-diagnostic-runner.log` / `catalog-runner.json`
- `integrity-after-native.json`

Commands:

    bash docs/health-v9-native-qualification/run-preflight.sh
    bash docs/health-v9-native-qualification/run-native.sh
    HEALTH_NATIVE_DIAGNOSTIC=catalog bash docs/health-v9-native-qualification/run-native.sh

The native suite sets fixture budgets 50/500/1000/2000/5000 ms and a
DISPOSABLE-ONLY qualification flag. Those settings are test configuration,
**not qualified provider or production budgets**.

## Protected boundaries and remaining coverage

After native execution, all 1,775 protected application hashes matched; all
21 delivered delta-file hashes matched the implementation manifest; frozen
calculator SHA256 remains
`38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b`.
No candidate guard correction, migration SQL edit, application configuration
change or workflow restart occurred.

The first scenario could not finish. STORED/LIVE_ONLY on real storage, native
51/50 witness, exact-time concurrency, freshness, current reauthorization,
writer/index/REINDEX conflicts, unique arbitration, category rollback,
subscription horizon, immutable history, late/lost COMMIT acknowledgement and
disposal remain unqualified. Provider transport remains unqualified by local
PostgreSQL evidence. Full API/mobile build and signed-in UI were not verified.

Source-only concerns about obsolete raw-direct producer assertions and BC-date
rejection remain for oracle review; they were not corrected or executed.

**Next decision:** authorize the three candidate catalog-projection casts and
native attestation tests, or keep the candidate untouched and qualification
blocked. Do not resume population testing or declare Health closed.