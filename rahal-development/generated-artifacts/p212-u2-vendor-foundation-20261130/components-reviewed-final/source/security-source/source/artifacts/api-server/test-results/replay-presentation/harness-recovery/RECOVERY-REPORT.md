# Health V9 — Replay × Presentation harness repair report

## Status

**Harness: READY_FOR_BOUNDED_EXECUTION**

**Replay × Presentation: BLOCKED.** R1–R4, L1–L5 and P1–P6 were not executed in
this task. No semantic scenario is counted as passed. One infrastructure-only
validation ran once and passed; execution stopped after that result.

## 1. Diagnosis: evidence and limits

The original failure is preserved in the prior `run-4.log`:

```text
pg_restore: error: COPY failed for table "__drizzle_migrations":
ERROR: duplicate key value violates unique constraint "__drizzle_migrations_pkey"
DETAIL: Key (id)=(1) already exists.
```

The old helper's unrestricted `pg_dump --data-only` included migration metadata
from `drizzle`. Its `TRUNCATE` selected only tables from `public`, committed that
operation, and invoked `pg_restore` through another connection. Restore attempted
to insert the untouched migration rows again and stopped at the duplicate.
The preceding truncate was not part of the restore transaction.

**Root cause:** mismatched dump/reset schemas, migration metadata treated as
fixture data, and non-atomic truncate/restore. Continuing dependent tests after
that failure compounded the problem. This was not an application migration,
fixture-seed, or PostgreSQL session defect.

The original disposable database was destroyed by teardown, so its entire
historical before/after state cannot now be queried. The validation reproduced
the same old reset operation in a new disposable database and captured exact
before/after rows, columns, sequences and migration ledger. That reproduction
is explicitly labeled; it is not presented as recovered historical data.

### Controlled reproduction: actual database state

| State | Before old reset | After old reset failed |
|---|---:|---:|
| Applied migration rows | 64 | 64, identical rows |
| Motorcycle configurations | 384 | 0 |
| Motorcycle fixtures | 1 | 0 |
| Account fixtures | 2 | 0 |
| Ownership fixtures | 1 | 0 |
| Health snapshots | 1 | 0 |
| Health category rows | 10 | 0 |

Schema column definitions were identical before/after. The migration head hash
was `27dd2db168070f80a6996a18b25c08da2e00a2c40118589c7b432b2ad2e5bd7d`.
The unrestricted archive table-of-contents contained both
`drizzle.__drizzle_migrations` table data and its sequence state.

The required supported configuration disappeared along with public fixture
data. The saved later setup requests returned `409 NOT_YET_SUPPORTED`; they
could not construct their required supported motorcycle fixture. Those
responses are not product-contract evidence. The repaired harness checks the
supported configuration/source link before issuing such a request.

Full reproduced before/after state is in `validation.json`, under
`old-reset-diagnosis`. No business request was issued against the reproduced
missing-catalog state.

## 2. Exact test-only files changed

Paths below are relative to `artifacts/api-server/src/test/`.

| File | Purpose |
|---|---|
| `replayPresentationDatabase.ts` — new | Create a private disposable database, apply the existing migration chain once, seed the required canonical catalog/source link, provide test-only signed identity, and destroy the database |
| `replayPresentationReset.ts` — new | Public-only checkpoint scope; unchanged migration ledger/schema checks; transactional fixture restoration; exact row/sequence validation before commit; permanent failure latch |
| `replayPresentationHarness.ts` | Use the new setup/reset helpers; clean baseline before each scenario; supported-catalog checks before motorcycle HTTP creation; distinguish `HARNESS_SETUP_FAILURE`/`HARNESS_BLOCKED` from application results |
| `replayPresentation.integration.test.ts` | Await validated checkpoints; include create/update/delete phase commands, responses and C+A+D+H manifests in R2's paired comparison, rather than only final state |
| `replayPresentation.run.sh` | Default to infrastructure validation; require an explicit separate `--bounded-execution` selection for the semantic suite; keep validation evidence separate |
| `replayPresentationHarness.validation.test.ts` — new | One limited infrastructure validation: old-failure reproduction, two successful resets, independent R2 phase fixtures, and intentional reset-failure containment |

Generated diagnostics/report files are confined to
`artifacts/api-server/test-results/replay-presentation/harness-recovery/`.
Prior execution evidence was not overwritten.

## 3. Corrected reset contract

- Schema is established once through the existing committed migration command.
- Migration metadata is observed and checked, never truncated, rewritten or
  restored as fixture data.
- The archive and restored fixture data are both restricted to `public`.
- Generated fixture SQL is loaded on the same database connection as
  `BEGIN`, `TRUNCATE ... RESTART IDENTITY`, validation and `COMMIT`.
- No INSERT, sequence restoration or PostgreSQL constraint error is ignored.
  Only dump-generated psql restrict markers/session settings are removed from
  the SQL executed by the transactional client.
- Before commit, readiness, catalog support, every baseline row, public sequence
  state, schema columns and unchanged migration ledger must match the checkpoint.
- Any restore failure rolls back and marks the fixture invalid. Later dependent
  setup/HTTP attempts throw `HARNESS_BLOCKED` before accessing business routes.
- Each future semantic scenario starts by restoring the clean catalog baseline,
  so previous scenario accounts, motorcycles and Health rows cannot leak.

`motorcycle_documents` remains the manifest table; no `documents` table was
created and no production schema change was made.

## 4. Database isolation and executed code identity

- Base commit: `793250de5f743bf302ee5ee5f47fc70f650d34d2`.
- Private fresh PostgreSQL cluster: loopback `127.0.0.1:55439`.
- Disposable database: `phase1_test_replay_3161_1e3934b4d8838dc4`.
- Migration command invocations: **1**; applied rows: **64**.
- Synthetic accounts/motorcycles used `rp-HARNESS-*` identifiers.
- Application HTTP requests used an ephemeral loopback test server and signed
  test authentication, not live customer accounts.
- Exact semantic clocks are retained in the validation fixtures.
- Database/server teardown completed; a subsequent readiness check returned
  `127.0.0.1:55439 - no response`.

`environment.json` records the base commit, modified/untracked test-only files,
database address/name and migration invocation count.

## 5. Single targeted validation

Executed once:

```sh
bash -n artifacts/api-server/src/test/replayPresentation.run.sh &&
bash artifacts/api-server/src/test/replayPresentation.run.sh --harness-validation
```

The runner selected only `replayPresentationHarness.validation.test.ts`.

**Result:** exit **0**; **1 infrastructure test passed**; duration **36.41 s**.
This is not a passing execution of any approved semantic scenario.

| Check | Result |
|---|---|
| Fresh cluster and one-time migration setup | PASS |
| Supported catalog configuration/source validation | PASS |
| Actual motorcycle setup path | PASS |
| Schema and migration readiness | PASS |
| `motorcycle_documents` manifest collection | PASS |
| Reset attempt 1 and complete fixture validation | PASS |
| Teardown to clean state after attempt 1 | PASS — zero motorcycles/snapshots |
| Reset attempt 2 and complete fixture validation | PASS |
| Teardown to clean state after attempt 2 | PASS — zero motorcycles/snapshots |
| Exact checkpoint restoration, including sequences | PASS |
| Prior account/ownership/Health fixture leakage | None observed; explicit checks passed |
| Independent create/update/delete phase fixture resets | PASS |
| R2 phase manifest/comparison machinery | PASS for infrastructure baselines |
| Intentional restore failure and dependent abort | PASS |

Both reset validations verified owner and current ownership, authorized
Health/history responses, calculation inputs, persisted snapshots, category
rows and the document-table manifest. Full fixtures are retained in
`validation.json`; comparisons preserved identifiers/timestamps.

## 6. Intentional reset-failure containment

The negative check deliberately failed **after fixture data had loaded but
before commit**, exercising rollback of both truncate and restored data.

Verified:

- the thrown error was `HarnessBlocked`;
- the exact pre-failure dirty state survived, including rows/sequences;
- migration metadata survived unchanged;
- the failure latch remained set;
- a second setup attempt was rejected before HTTP;
- a direct dependent motorcycle setup request was also rejected before HTTP;
- no new request/event was emitted by those blocked attempts.

No poisoned fixture was silently repaired and reused after this deliberate
failure. Validation ended and teardown ran.

## 7. R2 per-phase readiness

The semantic test now retains a separate command, exact outward response and
post-application manifest for **create**, **update** and **delete**. The paired
comparison includes all three entries plus final state. Existing replay
response equality and before/after receipt/domain manifest comparisons remain
unchanged.

The limited validation independently seeded/restored each phase's initial
fixture and exercised the manifest comparison machinery:

- C: sync/receipt tables;
- A: owner, ownership, deletion/access and revision state;
- D: maintenance target/parent rows;
- H: calculation inputs, maintenance projection, snapshots, category rows and
  authorized history.

**Boundary:** no maintenance business command, Q/control semantic mutation,
or replay phase was run here. Preparation is verified; R2 itself remains
unexecuted and BLOCKED pending authorization.

## 8. Production and storage safety

| Scope | Changes/access |
|---|---|
| Production source files | **None** |
| Health V9/calculator/snapshot identity | **Unchanged** |
| Sync/authorization/ownership/Garage/Passport behavior | **Unchanged** |
| Migration files or migration semantics | **Unchanged** |
| Production schema/configuration | **Unchanged** |
| Mobile source | **Unchanged** |
| Deployment | **Unchanged** |
| Main Version application | **None** |
| GitHub push | **None** |
| Actual uploads/storage-provider requests | **None** |

The existing fail-closed R2 import protection was retained. Validation recorded
**0 R2 adapter constructions** and rejected external fetch targets. No upload
or provider route was exercised. R4 remains database-only; no provider
certification is implied.

## Final gate

**READY_FOR_BOUNDED_EXECUTION** — the repaired infrastructure passed its one
authorized validation cycle.

**Underlying Replay × Presentation gate remains BLOCKED.**
Do not infer closure from this infrastructure result. R1–P6 require separate
execution authorization; none was resumed here.