# Health V9 — Replay × Presentation execution report

## 1. Decision

**Execution status: BLOCKED. Underlying Replay × Presentation gate: BLOCKED.**

The authorized test-only artifacts were written and execution was attempted.
No approved semantic scenario completed all required phases. No production
behavior, migrations, workspace configuration, deployment, Main Version or
GitHub remote was changed.

| Measure | Count |
|---|---:|
| Authorized named scenarios | 15 |
| Distinct runner test bodies entered across attempts | 15 |
| Complete approved scenarios executed | 0 |
| Scenarios passed | 0 |
| Scenarios with a demonstrated product-contract failure | 0 |
| Scenarios blocked | 15 |
| Scenarios requiring a product-policy adjudication | 0 |

The final runner reports **15 failed tests**, not green tests. Its failures are
not equivalent to 15 demonstrated application invariant violations. R1 stopped
on a fixture-reset failure; subsequent initial-state construction was invalid.
The raw provisional `ADJUDICATION_REQUIRED` labels for those setup responses
remain preserved in `summary.json`; final classification is **BLOCKED**, not
PASS. No unexpected application result was changed into a passing assertion.

## 2. Code/worktree identity

Base commit: `87a6944cdff9bfb529a03a816475f4e319f08b9f`.

The worktree was clean before this work. Execution used that commit plus these
uncommitted test-only additions under `artifacts/api-server/src/test/`:

| File | SHA-256 of final executed version |
|---|---|
| replayPresentation.integration.test.ts | `874b412f7a37d80a176dd20ff3816fd0e249eda7e87c0e3fc7305f5ce90fca9e` |
| replayPresentationHarness.ts | `c5835f8267b7521452ca994af4cfa84cb563dfd73dcc8f510cfad042d1e53d29` |
| replayPresentationPreferences.ts | `86e0c5a43bf0f351861e51cca6803543f1658308351452d207887f6d54b3b76a` |
| replayPresentation.run.sh | `8947e2abe12bfea650361edddf3f7ffd1a7d64d27cb164445f9be7ab8a2967a2` |
| replayPresentation.preflight.md | `d96aaa1c32844c880473c8772f9b28252a9f79b7b5e9e73e46df5fd08357b779` |

Generated evidence is in this directory. A verification-process memory note was
added after execution; it was not an input to the run. No commit or push was made.

## 3. Environment and database isolation

- A new temporary `initdb` cluster was created for each attempt.
- PostgreSQL listened only on `127.0.0.1:55439`.
- The final disposable database was `phase1_test_2511_5c74e35d7e7df41c`.
- The existing harness applied the committed migration chain only to that
  disposable database. No migration file or production schema was modified.
- Application requests used an ephemeral loopback HTTP server and the existing
  signed test-authentication fixture. No live account/customer data was used.
- Each case selected synthetic `rp-<ID>-A`, `rp-<ID>-B` and `rp-<ID>-bike`
  identities. JavaScript Date was frozen after database fixture creation;
  the exact semantic time is retained in each completed manifest.
- No upload or storage-provider request was performed. A fail-closed test mock
  prevented R2 adapter initialization; it did not fake successful storage.
- The disposable server/database cleanup ran. A subsequent readiness check
  confirmed no service responding at port 55439.

**Isolation limitation:** scenarios were intended to use separate identifiers
and paired restore points within one disposable database. The restore failure
invalidated the shared fixture. Therefore later attempts cannot establish
scenario isolation or authorization behavior.

## 4. Read-only preflight

All five query-projection assumptions were verified before execution:

1. Q uses `locale`, `formattingLocale`, `timezone`, `displayUnit`,
   `displayCurrency`.
2. `/sync/mutate` passes its body to `requestHash`, not its query.
3. The inspected mutation branches do not consume those keys.
4. Receipt claim/read uses authenticated owner plus operation ID.
5. Health applicability uses the separate configuration/applicability fields,
   not Q.

Evidence locations: `sync.ts:69–101,135–151`, `syncPrimitives.ts:5–12`,
`maintenance.ts:59–95`, and applicability handling in
`healthIntelligence.ts`. The source-equivalence reduction remains supported.
The 26 combinations were not executed individually.

## 5. Commands and attempt history

Entry command, run four times with separately preserved logs:

```sh
bash artifacts/api-server/src/test/replayPresentation.run.sh
```

The script initializes a private cluster and selects only the named test file:

```sh
NODE_ENV=test DATABASE_URL=<private-loopback-fixture-url> \
pnpm exec vitest run --no-cache --maxWorkers=1 --minWorkers=1 \
  --testTimeout=120000 --hookTimeout=120000 \
  src/test/replayPresentation.integration.test.ts \
  --reporter=verbose --reporter=json \
  --outputFile=test-results/replay-presentation/runner.json
```

| Attempt | Runner result | Observation and disposition |
|---|---|---|
| 1 | Exit 1; 15 skipped | Missing `postgres` role in newly initialized cluster. Corrected only cluster initialization/user targeting. |
| 2 | Exit 1; 15 skipped | Application import required absent `@aws-sdk/client-s3`. Added a test-only fail-closed R2 adapter import guard; no package/provider changes. |
| 3 | Exit 1; 15 failed | Manifest helper queried nonexistent `documents`; actual table is `motorcycle_documents`. Corrected the helper table name, preserving expected assertions. |
| 4 | Exit 1; 15 failed | R1 completed its absent-query control leg, then paired reset failed. Remaining fixtures could not be constructed. Execution stopped; no further retry. |

The final runner completed in 16.78 seconds. Prior attempts are retained in
`setup-attempt-1.*`, `setup-attempt-2.*`, and `manifest-attempt-3/`.
Final output is `run-4.log`, `runner.json`, `summary.json`, `environment.json`,
and the per-scenario JSON files.

## 6. Exact blocking failure and consequences

The test helper dumped data from all schemas but truncated only public tables
before restore. `pg_restore --data-only --exit-on-error` encountered:

```text
COPY failed for table "__drizzle_migrations":
ERROR: duplicate key value violates unique constraint "__drizzle_migrations_pkey"
DETAIL: Key (id)=(1) already exists.
```

The failed restore had not restored the required public catalog fixtures.
Subsequent motorcycle-creation setup requests returned:

```json
{"error":"Not yet supported","code":"NOT_YET_SUPPORTED"}
```

HTTP status was 409, rather than the fixture's expected 201.

Those are preserved observations, **not evidence of an ownership, replay,
preference or Health-policy defect**. Required initial state was absent.
The helper also continued to later cases after poisoning shared state; that
is an execution-isolation defect. No production change or assertion weakening
was made in response.

## 7. Scenario evidence matrix

All final scenario classifications are **BLOCKED**.

`Partial` means some approved phases ran, not that the complete scenario passed.
`Baseline only` means the required business/lifecycle sequence did not run.
“Required” below identifies assertions left unverified, not passing assertions.

| ID | Execution reached across attempts | Exact assertions/evidence reached | Remaining required contract and manifest coverage |
|---|---|---|---|
| R1 | Partial: complete absent-query control leg | Independent body hash equals stored request hash; one receipt; exact outward replay response; manifest equality after no-Q/Q replay and concurrent duplicates; motorcycle revision increases once and nickname matches; changed-body conflict `IDEMPOTENCY_HASH_MISMATCH`; stale-new-operation conflict `REVISION_CONFLICT`; no manifest changes after either rejection | Initial Q mutation and paired control comparison not reached. C+A+D+H captured for the control leg, not the complete approved scenario. |
| R2 | Baseline only | Attempt 3 reached baseline Health reads, but full baseline collection failed on the document table name | Create/update/delete, exact replay body, one child effect, legitimate input changes, prior snapshot/category immutability and paired C+A+D+H comparison unverified |
| R3 | Baseline only | No ride mutation sequence completed | Mileage +12.5 once, one ride, exact receipt replay, distinct `clientRequestId` duplicate and complete C+A+D+H unverified |
| R4 | Baseline only | No completed-claim attach sequence ran; no provider access | One claim consumption, unchanged receipt/domain state across replay and expiry, C+A+D+H unverified |
| L1 | Baseline only | No actual clear sequence ran | Clear epoch advance once, old pending `CLEAR_EPOCH_CONFLICT`, receipt-only replay, transition/replay separation unverified |
| L2 | Baseline only | No transfer ran | Real A→B transfer, old receipt acknowledgement, pending `NOT_FOUND`, denial of fresh Health access and C+A+D+H unverified |
| L3 | Baseline only | No away/back transfer ran | Distinct returning ownership epoch, old receipt non-application, pending revision conflict, current history authorization unverified |
| L4 | Baseline only | No entitlement-expiry lock sequence ran | Locked state, receipt-only replay, pending 423/`GARAGE_MOTORCYCLE_LOCKED`, no rejected-command effects unverified |
| L5 | Baseline only | No delete/restore sequence ran | Deleted receipt/pending distinction, current restore admission, successful pending application/replay, C+A+D+H unverified |
| P1 | Partial initial sender phase in attempt 3 | Actual sender submitted synthetic queued profile mutation before manifest collection failed; provider reconstruction was not reached | Canonical local restore/remount, text/RTL/format output, unchanged queue/body/hash and replay C+D+H+P unverified |
| P2 | Partial initial sender phase in attempt 3 | No account/locale startup sequence reached | Local `tr` versus account `sa`, actual startup normalization to `ar-SA`, persistence and unchanged queued command/replay unverified |
| P3 | Partial initial sender phase in attempt 3 | No guest→signed-in reconstruction reached | Volatile Arabic default, account `tr` authority, no false persistence, unchanged queue/replay unverified |
| P4 | Partial initial sender phase in attempt 3 | Forced locale read failure was not reached | Actual read-failure fallback/readiness, retained queue/transmitted body and replay unverified |
| P5 | Partial initial sender phase in attempt 3 | Forced preference write failure was not reached | Observable rejection, UI versus stored state distinction, unchanged body/hash/operation/replay unverified |
| P6 | Partial initial sender phase in attempt 3 | Local/server failure sequence was not reached | Local success/account failure divergence, later actual account reconstruction and nonduplicating replay unverified |

R1 identifiers:
- Actor: `rp-R1-A`.
- Motorcycle: `rp-R1-bike`.
- Operation: `rp-R1-bike-upsert-1`.
- Independent/stored hash:
  `05cb58c3c1cb2ae12483062b406435152c876821e266eb0d73f9018974ea9623`.
- The changed-intent control reused that operation ID.
- The stale-new-operation control appended `-stale-new`.
- Exact outward responses, receipt rows, ownership IDs, snapshot/category IDs,
  timestamps and all ten captured manifest checkpoints are in `R1.json`.

Other scenario fixture identifiers follow `rp-<ID>-A/B` and `rp-<ID>-bike`.
The attempted preference operations are `rp-P<n>-bike-preference-op`.
Their attempt-3 requests/responses are in `manifest-attempt-3/P<n>.json`.
Final setup rejection responses are retained in each current `<ID>.json`.
No lifecycle receipt IDs or successful presentation outputs are invented.

## 8. Coverage mapping and remaining uncovered items

| Previously uncovered boundary | Authorized mapping | Closure now |
|---|---|---|
| Initial multi-query mutation, receipt/body/hash, concurrency, stale/changed intent | R1 | Partial control evidence only |
| Child CRUD and legitimate service-history Health effects | R2 | Open |
| Mileage and two duplicate identities | R3 | Open |
| Consumed/expired claim replay | R4 | Open |
| Real clear versus committed/pending operation | L1 | Open |
| Transfer, return to same account, lock, deletion/restoration | L2–L5 | Open |
| Local restoration | P1 | Open |
| Account/local conflict and legacy locale normalization | P2 | Open |
| Guest→account preference authority | P3 | Open |
| Read failure, write failure, partial server persistence | P4–P6 | Open |
| Full structural C+A+D+H comparisons, not scores/status alone | R1–L5; applicable P cases | No complete scenario closure |
| Actual preference/rendering/queue/transmitted-body manifests | P1–P6 | Open |
| 26 query combinations | Approved source reduction | Source argument preserved; bounded representative execution incomplete |

Still excluded: provider certification, uploads, H5, other Health gates,
production readiness, broader authorization redesign and unapproved protocol
expansion.

## 9. Sufficiency and failed assumptions

No executed evidence establishes that the 15-scenario set is sufficient.
Nothing observed justifies expanding it either. The approved bounded plan
remains the intended set, with execution completeness unresolved.

Failed **harness** assumptions:
- initial cluster role matched the harness connection;
- eager application imports were available despite provider exclusion;
- document table name used by the manifest helper;
- dump and reset scopes matched across schemas;
- a failed reset could safely be followed by independent scenarios.

No query-nonconsumption assumption failed. No product-policy conclusion follows
from the invalid later fixtures.

Additional execution limitation: the tests compare paired final manifests,
while recording intermediate checkpoints. R2's approved requirement is a
per-phase paired comparison. That additional assertion work must be completed
in the test-only harness before any future PASS claim; final-state equality
alone is not sufficient for R2.

## 10. Required next action

Before another execution attempt:

1. Correct the test-only reset so dump and restore cover the same scope and
   baseline restoration is atomic or validated before use.
2. Abort dependent execution after any fixture restoration failure.
3. Complete the per-phase paired R2 comparison and validate the remaining
   test-only fixture paths without changing the approved behavioral oracles.
4. Obtain approval to resume this bounded execution after these harness
   corrections. Keep all existing failed/blocked evidence.

No production repair is proposed. No assertion was weakened to obtain a PASS.
No scenario was added and no other Health gate was started.

**Final state: 0 complete scenarios passed; all 15 remain BLOCKED.
Replay × Presentation remains BLOCKED.**