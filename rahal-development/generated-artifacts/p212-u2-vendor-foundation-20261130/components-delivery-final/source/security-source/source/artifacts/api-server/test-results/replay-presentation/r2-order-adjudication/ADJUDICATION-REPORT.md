# Health V9 — R2 ORDER_MISMATCH adjudication

## Decision: B

**R2 is a paired test/harness precondition defect, not a demonstrated product/API
history-order defect.** Both saved API legs return the correct deterministic
order for their own physical rows. Restoring business state and freezing time
does not restore future random snapshot allocations. The paired oracle requires
index-by-index equality across independently allocated tie-breaking IDs.

This is **not** capture corruption, a wrong semantic snapshot pair, an incorrect
SQL-order reconstruction or permission to change the comparator. The captured
cross-leg mismatch is real and the current comparator correctly keeps it a
failure. The defect is using those independently allocated rows as if the
paired SQL ordering inputs were identical.

**R2 remains raw FAIL / ORDER_MISMATCH. Replay × Presentation remains NOT PASS:
15 executed, 11 PASS, 4 FAIL, 0 BLOCKED, 0 ADJUDICATION_REQUIRED.**

No fix was implemented. The required future test-only correction is described
below, not applied.

## Evidence and boundaries

- Original saved capture: `artifacts/api-server/test-results/replay-presentation/R2.json`.
- Original proof: sibling `correspondence-focused/R2.proof.json`.
- New `EVIDENCE.json`: all six original physical snapshot rows, all sixty
  original category rows, all twenty-two unmodified history responses, their
  original capture indices, independently evaluated SQL selections and hashes.
- New `static-check.cjs`: standalone read-only R2 investigation; no application
  imports, existing comparator execution, API calls, fixture restores or access
  to any application database.

The route at the original capture commit was recovered through local Git and
is **byte-for-byte identical** to the current route:
SHA-256 `226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de`.
No GitHub operation was performed.

## Actual SQL and API contract

`artifacts/api-server/src/routes/healthIntelligence.ts:329–339`:

```sql
-- after existing access checks and current ownership lookup:
SELECT *
FROM health_snapshots
WHERE motorcycle_id = :bike
  AND ownership_epoch = :current_epoch
ORDER BY calculated_at DESC, id DESC
LIMIT 100;

SELECT *
FROM health_category_results
WHERE snapshot_id = :snapshot_id
ORDER BY category_id
LIMIT 10;
```

The limit is declared at `:15`. The route appends DTOs in returned row order;
it does not sort the DTOs afterward. DTO conversion is at `:56–74`.
Snapshot ID and source references are private and not emitted in history DTOs.
The public specification, `lib/api-spec/openapi.yaml:1786–1799`, describes bounded
immutable current-epoch results and view-only legacy context parameters; it does
not promise insertion order for tied calculation instants.

**Important datatype:** `id` is **TEXT**, not PostgreSQL's native UUID type.
See `lib/db/migrations/0012_phase9_health_snapshots.sql:2,8,26,28`.
It contains a generated UUID string. SQL uses the database's text comparison
semantics; it does not use causal role, numerical score, coverage, `created_at`
or decoded fixture labels to break ties.

For a fixed dataset and collation this is a deterministic total order:
`calculated_at` is non-null and `id` is a unique, non-null primary key.
Random allocation changes the dataset; it does not make SQL execution on the
same rows nondeterministic.

The new investigation evaluated these actual SQL order/filter/limit clauses on
literal captured values using **PostgreSQL 16.10**, in a fresh **C-collation,
Unix-socket-only** disposable cluster. Only VALUES/CTE queries and catalog reads
were used; no application table or migration was created. The cluster was
stopped and removed.

The destroyed historical cluster's collation was not captured/recovered. The
new cluster is explicitly not presented as that cluster. Its SQL selections
and full DTO payloads match **all 22 original responses exactly**, and the
historical route is recovered unchanged. No conclusion relies on claiming an
unrecorded historical collation or a native UUID comparator.

## Exact physical snapshots

All six rows share:

```text
motorcycle_id          rp-R2-bike
ownership_epoch        acae5bd9-0f20-4de3-8d15-7acaad903d03
ownership_started_at   2026-10-03T17:59:08.563Z
calculation_version    9.0.0
calculated_at          2026-10-03T18:00:08.609Z
overall_score          null
overall_status         INSUFFICIENT_EVIDENCE
confidence             0
warnings               []
negative_factors       []
missing_evidence       ["NO_MEANINGFUL_EVIDENCE"]
source_references      ["PHASE7_MAINTENANCE","PHASE8_HISTORY"]
```

| Physical role | Control snapshot ID | Query snapshot ID | Overall coverage |
|---|---|---|---:|
| baseline | `f68d2fa0-8221-4418-af07-d7a501159cf6` | `c802b783-15d9-4196-9369-4fe4bd5a551e` | 0 |
| create | `e04aca93-2b4f-464c-af86-3642680e25f2` | `ce8e5c88-7d85-4249-96c2-8268bd220c08` | 3 |
| update | `cce08941-1281-4511-a7cd-0ff3854a5086` | `01ec1cd5-2078-4569-8e6f-dca5c0872a22` | 3 |

Exact fingerprints, equal within each causal pair:

```text
baseline 8a0aba7b916963410cec3b5a9ce64836ea247bca7a555bce2e748205a12713b7
create   ee228c084792cad7a4d86529d0a900d4ff75548153cabb9e7e17fdc41c93feef
update   983d943933f2e1b5091e2e5b069395328cd92c26b84a18f9f3f887300c3c2834
```

`created_at` values, retained literally but not used in history ordering:

| Role | Control | Query |
|---|---|---|
| baseline | `2026-10-03T17:59:08.804Z` | `2026-10-03T17:59:10.672Z` |
| create | `2026-10-03T17:59:08.868Z` | `2026-10-03T17:59:10.745Z` |
| update | `2026-10-03T17:59:09.013Z` | `2026-10-03T17:59:10.910Z` |

Baseline has no positive factors. Create/update both have
`["SERVICE_HISTORY_RECORDED","EVIDENCE_COVERAGE_PRESENT"]`.

The snapshot relations above come from the saved evidence-first causal proof,
verified against the actual rows and exact fingerprints. Coverage is shown to
make the wire mismatch readable; it was **not** used to establish identity.

### Exact categories

Each snapshot has exactly these ten category IDs, in SQL return order:

```text
brakes
chain_final_drive
electrical_battery
engine_drivetrain
evidence_coverage
fluids
maintenance
service_history
suspension
tires
```

There are **30 physical category rows per leg**, not a separate category set for
every observation. Each row retains its original `id`, original `snapshot_id`
and exact `category_id` in `EVIDENCE.json`. The appendix contains all 60 full
rows, not just a summary or reassigned fixture keys.

For baseline, all categories have null score, INSUFFICIENT_EVIDENCE, confidence
0, coverage 0, count 0, empty factors/warnings and
`["NO_MEANINGFUL_EVIDENCE"]`.

For create/update, eight categories retain those baseline fields. The two
exceptions, identical across both causal pairs, are:

| Category | Score | Status | Confidence | Coverage | Evidence count | Positive factors | Missing |
|---|---|---|---:|---:|---:|---|---|
| evidence_coverage | null | INSUFFICIENT_EVIDENCE | 40 | 27 | 1 | EVIDENCE_COVERAGE_PRESENT | [] |
| service_history | null | INSUFFICIENT_EVIDENCE | 25 | 17 | 1 | SERVICE_HISTORY_RECORDED | [] |

Negative factors and warnings remain empty. All fields, cardinalities and
original snapshot FKs were verified; categories were not reassigned to force
cross-leg equality.

## Exact expected order versus actual order

All calculation timestamps tie. Descending text-ID order is therefore:

```text
CONTROL
f68d2fa0… > e04aca93… > cce08941…
baseline   create       update

QUERY
ce8e5c88… > c802b783… > 01ec1cd5…
create     baseline     update
```

| Paired observation | Control SQL-expected and actual order | Query SQL-expected and actual order | Paired result |
|---|---|---|---|
| baseline | baseline | baseline | equal |
| create: before-replay | baseline → create | create → baseline | ORDER_MISMATCH |
| create: after-replay-absent | baseline → create | create → baseline | ORDER_MISMATCH |
| create: after-replay-Q | baseline → create | create → baseline | ORDER_MISMATCH |
| update: before-replay | baseline → create → update | create → baseline → update | ORDER_MISMATCH |
| update: after-replay-absent | baseline → create → update | create → baseline → update | ORDER_MISMATCH |
| update: after-replay-Q | baseline → create → update | create → baseline → update | ORDER_MISMATCH |
| delete: before-replay | baseline → create → update | create → baseline → update | ORDER_MISMATCH |
| delete: after-replay-absent | baseline → create → update | create → baseline → update | ORDER_MISMATCH |
| delete: after-replay-Q | baseline → create → update | create → baseline → update | ORDER_MISMATCH |
| final | baseline → create → update | create → baseline → update | ORDER_MISMATCH |

**Neither leg violates its SQL-expected order.** The paired index expectation
fails at 10 of 11 observation pairs. The original failure is:

```text
$.phases[0].manifest.history.body.snapshots[0].evidenceCoverage:
expected 3 to deeply equal +0
```

Those are actual first-element values: control baseline 0 versus query create 3.
The emitted arrays were never sorted, normalized or rewritten.

### Delete and repeated observations

Delete does not materialize a fourth snapshot. It removes the maintenance record
and current Health reuses the existing baseline fingerprint/result. Both final
current-Health responses equal their own baseline responses exactly, while
history still retains the three physical snapshots.

Both within-leg duplicate replays, with and without Q, preserve their entire
preceding manifest exactly. There is no within-leg reordered replay response.

### Timestamp representation is not an ordering defect

Direct pool row captures JSON-encode the timestamp as
`2026-10-03T18:00:08.609Z`. The original history DTO carries the raw query-layer
text `2026-10-03 18:00:08.609+00`.

The independent SQL characterization obtains the latter with PostgreSQL's
timestamp text output and then compares the untouched DTO **literally**. No
captured timestamp was changed or normalized. Confusing these two decoder
representations would create a false investigation failure, not prove a route
defect.

## Root cause and production implication

1. Setup freezes JavaScript Date once:
   `replayPresentationHarness.ts:103–106`.
2. `manifest()` reads current Health, then history, then physical state:
   same file `:113–132`. The state snapshot array is separately ordered by
   `id ASC`; that manifest order must not be mistaken for API order.
3. The checkpoint is taken **before** `serverScenario()` materializes baseline
   Health: `replayPresentation.integration.test.ts:180–183` versus `:35–37`.
4. After restore the original baseline snapshot is gone from the restored
   state; the query leg generates a new baseline snapshot as well as fresh
   create/update snapshots.
5. Production allocates `randomUUID()` for a snapshot before persisted-result
   reuse is checked: `healthIntelligence.ts:181,194–200`. Categories are allocated
   only for inserted snapshots at `:202–204`. An allocator correction must not
   confuse attempted calculations with successful physical insertions.
6. UUID randomness is not rewound by a database checkpoint or a frozen Date.
   Both legs have the same chronological operations and exact calculation time,
   but different secondary SQL sort keys.
7. The semantic pairs correctly identify physical rows; they cannot make two
   different physical ID rankings equal at the same public array indices.

The production route's UUID-text tie-break explains the result and is involved
causally, but **does not violate its existing contract in this evidence**.
This adjudication does not approve changing that policy, promise chronological
ordering for ties, or certify unrelated concurrent/live-production behavior.
No current evidence supports classifying this R2 failure as A.

## Exact test-only correction required — proposal, not implementation

The paired fixture must control **all inputs to the existing ordered-history
query**, including secondary allocation-based sort keys, before requiring
paired index equality.

For a separately approved future correction:

1. Keep the shared calculation time and real equal-time tie; do not advance
   clocks between phases merely to remove the failing tie.
2. Establish a scenario-local, actual allocation boundary for snapshot IDs such
   that baseline/create/update allocations have the same relative text-ID
   ranking across restored legs; preferably replay the same actual snapshot-ID
   allocation sequence after restore in the disposable database.
3. Control legitimate allocation at creation, **not** persisted rows after
   insertion, returned payloads, stored captures or identifiers inside the
   comparator. The installed records remain the authoritative physical records.
4. If using a test-boundary interception of the imported crypto allocator,
   prove that it is confined to R2's disposable execution and reset for the
   second leg. Do not globally seed unrelated public IDs/credentials, intercept
   production runtime, or assume nth UUID call equals nth inserted snapshot.
   Reuse attempts allocate before the existence check and category allocations
   also consume UUID calls.
5. Preserve current fingerprint/time/version fields, category FKs, literal
   identifiers, raw arrays, filter/limit assertions and the unchanged
   independent ordered-history assertion.
6. Prove the new matched sort-key ranks **before** interpreting a fresh paired
   response result. Include an intentional violated-allocation precondition
   that leaves the exact oracle failing. Do not promote the saved run.

The narrow likely later-change area is the R2 paired setup/allocation-control
boundary in `replayPresentationHarness.ts` and/or
`replayPresentation.integration.test.ts`. The existing comparator, route,
Health calculation, schema and history policy do **not** need alteration to
address this demonstrated precondition defect.

This is consistent with the previously approved design:
`failure-adjudication/CORRESPONDENCE-MODEL-DESIGN.md:196–219`.
Feasibility and scope of an allocation interception remain a future
implementation/validation obligation. If it cannot be confined without
changing production, mark that future obligation BLOCKED rather than weakening
ordering. **No such interception was implemented or newly authorized here.**

## Focused/static checks and results

Executed only:

```text
node artifacts/api-server/test-results/replay-presentation/r2-order-adjudication/static-check.cjs
```

Final run: **exit 0; 9/9 named assertion groups passed**:

1. Prior delivered source hashes and original raw FAIL.
2. Actual static production/harness contracts.
3. Two causal legs, three physical snapshots each and one exact calculation time.
4. Original snapshot fields/fingerprints and all 30 category relations.
5. Independent PostgreSQL selection and exact original DTOs for all 22 captures.
6. Exact final physical tie orders, distinguished from insertion chronology.
7. Whole-manifest within-leg replay equality and baseline reuse after delete.
8. Paired raw mismatch retained in the stored proof.
9. Original capture bytes and all protected sources/artifacts unchanged.

These are **nine static/recorded-evidence assertion groups**, not nine new
product scenarios, not an R2 live rerun, and not a rerun of the prior 34 tests.
The full 15-scenario suite was not executed. No existing focused result file
was overwritten.

Three development attempts failed before the final successful investigation:
collation must be read from the database catalog rather than a nonexistent
`lc_collate` setting; a large literal SQL batch must use stdin rather than an
oversized argument; and the API's raw timestamp decoder representation must
be reproduced rather than assumed to equal pool-row ISO serialization.
Their original logs are retained as `static-check-attempt-{1,2,3}.log`.
They are investigation-tool failures, not product scenario outcomes; none
relaxed the product assertions.

## Changed files and hashes

**No existing production, test/comparator/harness source, schema, migration,
mobile, workflow or saved-result file changed.**

New files are confined to
`artifacts/api-server/test-results/replay-presentation/r2-order-adjudication/`:
this report, the standalone static check, `EVIDENCE.json`, the final execution
log, three failed-attempt logs, documentation-before metadata, delivery hash
manifest and report/evidence ZIP.

The existing project memory document `.agents/memory/verification-evidence.md`
received a documentation-only decoder-fidelity lesson. It changes no
calculation, oracle, capture or runtime behavior.

Selected unchanged before = after hashes:

```text
original R2.json
365f429fe6d9d4fdde599cdb90d1f033aa69865299b23b77b3ca16455938b1cd

original R2.proof.json
e157a7714e78c323cc7712cbd034e8d77737a28260cb1cf766e111fdbc1cf095

healthIntelligence.ts
226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de

replayPresentationComparison.ts
58e100c5ced79b87988b3a012f67e2e84f69e74f804c2b6ca8335178e26448ae

replayPresentationCorrespondenceComparison.ts
8179540d4d0e908ac154e0a9a04a608045bb13a6139f8f43a8f2e9747192f356
```

`EVIDENCE.json` contains all 26 protected-file before/after values.
`DELIVERY-HASHES.json` records new outputs (before = null), the existing
documentation change before/after, and exact standalone-check SHA-256.
Archive self-hashing is excluded to avoid a recursive checksum.

## Final disposition

**Adjudication: B — uncontrolled independently allocated SQL tie-break keys in
the paired harness. Production ordering defect not demonstrated.**

**Test-only fixture correction is justified as a future, separately scoped
change. Existing comparator/model correction is not justified.**

**No fix implemented. Original R2 remains FAIL / ORDER_MISMATCH.
Replay × Presentation remains NOT PASS, 11 PASS / 4 FAIL.**

**Stop after R2 adjudication.**