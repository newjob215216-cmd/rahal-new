# TEST / NATIVE QUALIFICATION — AFTER APPROVED OCCURRENCE CORRECTION

**Full native suite: 42 passed, exit 0, no skipped/pending cases.**
**Broader qualification remains incomplete. Health and the task remain open.**
This is local, disposable PostgreSQL evidence, not provider qualification,
Main application, production activation or population testing.
It supersedes the earlier qualification reports only as the latest execution
record. The original implementation manifest/report and failed receipts remain
historical and have not been regenerated.

## Exact authorized candidate correction

Two expressions in candidate
`artifacts/api-server/src/routes/maintenance.ts:157–158`:

```sql
(left(m.maintenance_event_key, length(r.rule_key) + length(':occurrence:'))
  = r.rule_key || ':occurrence:') as has_occurrence_prefix,
substring(m.maintenance_event_key
  from length(r.rule_key) + length(':occurrence:') + 1) as occurrence_text
```

This repairs the 11-versus-12-character prefix boundary and suffix starting at
the final colon. Selection ordering, accepted numeric grammar, numeric/legacy/
no-anchor policy, SQL timestamp producers and the frozen calculator are
unchanged. Native actual completion summaries—not private branch labels—now
provide the branch oracle.

The previous three approved `a.attname::text` casts remain the only changes to
candidate `artifacts/api-server/src/lib/healthProtection.ts`. There are no other
production-code corrections.

**Effect boundary:** fixing classification can change the maintenance inputs
and derived live outputs/fingerprint for affected numeric or malformed records.
Canonical material membership, digest algorithm and bucket definition are not
changed. No historical row was recomputed or bridged; Main's loader remains
unchanged. This is not a claim that all numerical outputs are unchanged.

## Test-only corrections disclosed

Candidate `artifacts/api-server/src/lib/healthRuntime.integration.test.ts`:

- Service fixtures use real `performed_work`, not nonexistent `type`/`title`.
- Direct timestamp expectations use finite decoded `Date` values at native
  millisecond precision; PostgreSQL JSON completion timestamps keep their exact
  original microsecond text. No global parser was installed.
- Numeric, legacy, malformed/no-anchor and mixed producer tests inspect actual
  admitted completion summaries. The independent test oracle decodes canonical
  f64 scalars with a native big-endian read. It does not demand private `branch`
  or source-origin labels in canonical material.
- The attempted `numericalInput().maintenance.history` oracle was corrected:
  numerical Health input contains evidence, not the maintenance model.
  Maintenance completion fields are obtained from the admitted canonical bytes.
- Nonfinite native timestamp rejection uses infinity instead of a BC date,
  which the installed decoder represents as a finite year-zero Date.
- Transfer fixtures use schema-supported `HISTORICAL`, not `ENDED`.
- Motorcycle fixtures use distinct UUIDs. Reusing the catalog ID previously
  caused the second create request to return the existing motorcycle.
- The implicit-index actor uses fixture-only `ALTER INDEX ... SET TABLESPACE
  pg_default`, not rename. The fixture still requires a real granted
  `AccessExclusiveLock` on the canonical index before invoking Health.
  The assertion was not weakened. Actor DDL is rolled back.

The qualification shell now forwards optional runner arguments so focused
fixture checks can be executed without falsely reporting them as the full run.
No API, database schema, migration SQL, Health calculator, identity implementation,
AI, subscription implementation or mobile UI was changed.

## Executions after occurrence approval

| Execution | Completed runner outcome | Classification |
|---|---|---|
| Attempt 5 | Exit 1; 1 passed, 1 failed, 40 pending | Test-oracle path error: numerical input has no maintenance model. |
| Attempt 6 | Exit 1; 12 passed, 1 failed, 29 pending | Fixture constraint error: `ENDED` is not an allowed ownership status. |
| Attempt 7 | Exit 1; 16 passed, 1 failed, 25 pending | Fixture identity error: second motorcycle request reused the first ID. |
| Focused tail attempt 8 | Exit 1; 11 passed, 1 failed, 14 pending, 16 skipped | Actor failed lock precondition; Health was not called for that index case. |
| Focused tail attempt 9 | Exit 0; 15 passed, 27 skipped | Completed focused native run only, not 42-case qualification. |
| Full attempt 10 | Exit 0; 42 passed, 0 failed, 0 pending, 0 skipped | Completed single-command local native suite, not a sum of earlier runs. |
| Scoped compiler after source correction | Exit 0 | Previously disclosed selected graph/declaration mapping, not full API/mobile build. |

Earlier guard qualification completed **11 tests with exit 0** in its own
command. Valid FK/storage recognized; missing/wrong/unvalidated/deferrable/
disabled metadata rejected as recorded in the earlier report. Those guard
results are separate from the native Health campaign, not additional cases in
the 42-case suite. The previous focused 37-test execution is also separate.

No failed, pending or filter-skipped case is counted as coverage. Test body
passes in a failed runner are observations, not a completed passing campaign.
The JSON assertion statuses, not top-level pending count, determine execution.

## Scope of the native suite

The completed 42-case native suite covers:

- Actual pristine calculation, one stored root/ten categories, exact-instant reuse.
- Actual numeric, legacy, malformed/no-anchor and mixed timestamp producers;
  native decoded-Date service evidence versus exact PostgreSQL JSON text.
- Forged handles rejected; saved configuration guard with no facts.
- Mileage, maintenance, evidence, history and tombstone freshness barriers.
- A→B and A→B→A ownership/epoch changes.
- Classification assignment rolled back on decoder rejection.
- Third native category check failure rolling back first two categories and root.
- Explicit subscription downgrade denying history, with distinct test motorcycles.
- Different exact instants within one bucket returning LIVE_ONLY without
  mutating persisted history.
- GET/HEAD/current/categories/explanation/recalculation/history route status
  and quota checks. This is not exhaustive client wire or signed-in UI evidence.
- Bounded controlled failure under ordinary writer, REINDEX, actual implicit
  index, uniqueness and FK conflicts; actor survival and zero final Health rows.
- One owned connection per phase, no pool-query escape.
- Subscription expiry at history read and acknowledged COMMIT delivery boundary.
- Generic revision excluded from Option B; foreign-owner child locks do not
  defeat early authorization.
- Incomplete categories denying reuse and actual snapshot/category UPDATE/
  DELETE immutability.
- Actual query descriptor and raw-string decoder faults rejected.

Qualification budgets 50/500/1000/2000/5000 ms and DISPOSABLE-ONLY remain fixture
settings, not qualified production/provider settings.

## Still not qualified; no closure claim

The completed suite does not supply every required closure witness. Outstanding:

- Real native evidence-age 51/50 threshold witness at two exact instants.
  The existing focused calculator/DTO witness is not native storage evidence.
- Concurrent different-instant requests and same-/different-instant winner
  arbitration with intended competing-client barriers.
- Native sequential bucket-edge and replacement/legacy/profile history
  invariance scenarios beyond the cases above.
- Real lost/late COMMIT acknowledgement with no successful response; known
  expiry-at-ack evidence is a different case.
- Native terminal-failure/disposal bounds and actual provider transport
  qualification. Local PostgreSQL cannot certify the production connection.
- Full API/mobile build, generated-client/cache behaviour and signed-in UI.
- Population stages, application to Main and production identity activation,
  none authorized by this approval.

Consequently the broader task and Health stay open. The complete passing local
suite clears the corrected local campaign gate, not the remaining gates.

## Exact package and integrity

`approved-occurrence-correction.patch` is a review-only cumulative delta against
the immutable original temporal candidate:

1. Three approved guard casts.
2. Two approved occurrence expressions.
3. Separately classified test-only corrections.

`occurrence-correction-manifest.json` records exact original/current SHA-256
values and patch hash. The original 21-file implementation delta differs only
in its corrected native test file. The two production corrections affect
previously inherited candidate files and are explicitly added to this ledger.
All **1,775 protected application hashes remain unchanged**.

Frozen calculator SHA-256:

    38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b

No original implementation manifest/report was silently updated. Earlier
`correction-manifest.json` / `approved-correction.patch` remain the cast-era
record, not the current package.

Receipts: `native-attempt-5/6/7.log/json`,
`native-tail-attempt-8/9.log/json`, `native-attempt-10.log/json`,
`scoped-typecheck-after-occurrence.log`.
The original occurrence diagnostic/script reflects the pre-correction source;
it is historical evidence, not a post-correction runnable oracle.

All private clusters stopped; the final process check found none running.
All database activity is isolated to explicitly approved new private loopback
clusters and per-test `phase1_test_*` fixtures. Committed migrations run through
the unchanged harness; staged 0064/0065 execute explicitly only inside each
fixture. No workspace connection or secret was read, environment persisted,
workflow restarted, production data accessed, or population test run.

Reproduce the final local suite:

    bash docs/health-v9-native-qualification/run-native.sh

Do not apply the cumulative patch to Main or reinterpret local fixture
configuration as provider authorization.