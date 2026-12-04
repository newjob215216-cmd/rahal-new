# TEST / NATIVE QUALIFICATION — AFTER APPROVED CASTS

Historical cast-era stop. Latest correction/execution record:
`AFTER-APPROVED-OCCURRENCE-CORRECTION.md`.

**BLOCKED. Health and the task remain open.**
This supersedes the earlier guard-blocked report as the current outcome.
No Main application, running-app identity activation or population testing.

## Implemented under approval

Candidate `artifacts/api-server/src/lib/healthProtection.ts` contains exactly
three production-code changes: `a.attname` → `a.attname::text` in the
child-FK, parent-FK and canonical-index key projections. No guard predicate,
lock, required metadata, calculator, canonical identity, migration SQL or
transaction behaviour was changed.

`catalog-guards.test.ts` adds native acceptance/rejection tests, exercised through
actual `protectHealth` and `assertCanonicalStorage`, not substituted metadata.
The first attempt failed in fixture setup (SQLSTATE 23502: missing
`rahal_motorcycle_id`); no guard case ran. The corrected complete run exited 0
with **11 native tests**:

- valid FK metadata accepted;
- missing FK, wrong parent key, unvalidated FK, deferrable FK and disabled
  FK triggers rejected;
- valid canonical storage accepted;
- missing canonical index, wrong canonical index key, unvalidated format
  constraint and disabled immutable trigger rejected.

DDL and guard effects were transaction-local and rolled back in the private
fixture. This qualifies these tested local guard cases, not provider budgets.
Scoped compiler after the casts exited 0, with the previously disclosed limited
graph and declaration mapping. Full mobile/API build was not executed.

## Native campaign execution

| Attempt | Completed result | Meaning |
|---|---|---|
| 3 | Exit 1; one scenario completed, one failed, 40 pending | Pristine real Health calculation, exact-instant reuse, one snapshot/ten categories succeeded. Next fixture failed with 42703 because maintenance_records has no type/title columns. |
| 4 | Exit 1; one scenario completed, one failed, 40 pending | Pristine scenario succeeded again. Real numeric fixture captured admitted inputs, but its test asserted a nonexistent canonical branch field. Capture also demonstrated numeric input classified as legacy. |

The partial successes are not a successful completed native campaign. Remaining
scenarios did not run; they are not counted as covered. Separate runner results
are not summed into a combined passing run.

Before attempt 4, the candidate native test file
`artifacts/api-server/src/lib/healthRuntime.integration.test.ts` was corrected:
service fixtures now use actual `performed_work` instead of nonexistent
`type`/`title`; raw-direct assertions were changed to decoded-Date/string-source
checks; the BC rejection fixture was replaced with infinity and the expected
decoder error. The original implementation already contains the decoded-Date
policy; these changes do not alter production behaviour. Later source/oracle
cases, including infinity, remain unexecuted because the campaign stopped.
The obsolete `branch`-in-canonical-bytes assertion remains unresolved rather
than being made to pass by changing identity.

This test-file delta is disclosed separately from the three approved runtime
casts. `approved-correction.patch` and `correction-manifest.json` contain exact
before/after hashes and diff; neither is a patch to apply to Main.

## Newly confirmed finding — HIGH

**Health's maintenance input loader misclassifies numeric occurrence keys.**

Source:
`docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/routes/maintenance.ts:157–166`.
The literal `:occurrence:` is 12 characters, but production SQL uses:

    left(m.maintenance_event_key, length(r.rule_key) + 11)
        = r.rule_key || ':occurrence:'
    substring(m.maintenance_event_key from length(r.rule_key) + 12)

For the actual native `rule-…:occurrence:1` fixture, capture showed
`legacyCount:1`, `numericCount:0` in its numerical/canonical maintenance input.
The query's prefix comparison is too short; the suffix begins at the final
colon, yielding `":1"`, which fails the numeric regex.

A separate PostgreSQL diagnostic extracted both offsets from the actual source.
It checked numeric, legacy and malformed keys. With the current expressions:

- `rule-x:occurrence:1`: prefix false, suffix `:1`, numeric suffix false;
- `rule-x:legacy`: prefix false, empty suffix;
- `rule-x:occurrence:malformed`: prefix false, suffix `:malformed`.

A **diagnostic-only** length-derived comparison recognizes the numeric and
malformed prefixes and yields numeric suffix `"1"`. No corrected query was
supplied to the actual loader.

Classification: **PRODUCT DEFECT in input classification/occurrence provenance**,
alongside a **TEST/ORACLE DEFECT** expecting private branch labels in canonical
bytes. This evidence does not prove a wrong overall score, every downstream
scheduling outcome, or corrected-operation equivalence. It does establish
that mandatory numeric/malformed branch qualification cannot be claimed.
The frozen Health calculator was not changed.

The campaign stopped. The loader, canonical material membership and remaining
oracle assertion have NOT been corrected.

## Proposed next remedy — NOT AUTHORIZED OR IMPLEMENTED

Review a surgical candidate loader correction limited to the two occurrence
boundary expressions: derive prefix width from `length(':occurrence:')` and
start the suffix one character beyond that prefix. Preserve selection ordering,
accepted numeric grammar, numeric/legacy/no-anchor semantics, source timestamp
strings and the frozen calculator.

Fix the native oracle to inspect the actual completion/occurrence outputs and
their Date/string values, rather than demand `branch` or origin labels in
canonical bytes. Native tests must cover real numeric, legacy, malformed and
mixed producers, then resume the full stopped suite.

Do not change identity to satisfy a test, silently reinterpret legacy snapshots,
add a bridge, backfill history or alter production schema. The shared loader
is a protected input boundary; a further candidate change requires approval.

## Evidence and unchanged boundaries

- `guards-attempt-1.log/json`: retained fixture setup failure.
- `guards-attempt-2.log`, `guards-runner.json`,
  `catalog-guards-evidence.json`: 11-case completed local native guard run.
- `native-attempt-3.log/json` and `native-attempt-4.log/json`: failed complete
  runner receipts with pending cases.
- `occurrence-diagnostic-runner.log`, `occurrence-runner.json`,
  `occurrence-diagnostic.json`: one completed diagnostic test, exit 0.
  This is SQL-expression characterization, not an operation-path mutation
  sensitivity test or campaign continuation.
- `scoped-typecheck-after-casts.log`: empty, completed exit 0.
- `approved-correction.patch`, `correction-manifest.json`: exact candidate delta.

All **1,775 protected application hashes remain unchanged**. Candidate
production change is only the approved three casts; its native test changes
are separately recorded. The calculator remains:

    38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b

Migrations 0064/0065 ran only in explicitly approved disposable fixtures.
The separate occurrence diagnostic did not apply staged migrations.
All private clusters stopped. No workflow restart, workspace environment
change, production data access or population testing occurred.

## Still mandatory and unqualified

Full real stored/live behaviour and 51/50 witness; current vs persisted-only
history; replacement/history invariance; concurrent different instants; full
freshness and reauthorization; writer/REINDEX/index conflicts; unique arbitration;
category rollback; subscription horizon; lost/late COMMIT acknowledgement;
bounded disposal and real-provider transport. The existing native suite does not
by itself supply all those witnesses even if its 42 cases later complete.
Full API/mobile build, signed-in UI and remaining closure phases are also pending.

**Decision required:** authorize review and the exact candidate occurrence-loader
and test-oracle correction, or leave native qualification blocked. This report
is not task completion or Health closure.