# Health V9 — Test-only correspondence implementation and focused validation

## Final state

**Replay × Presentation = NOT PASS.**

The implemented correspondence helpers passed **34 focused checks**:
**21 unit checks + 13 saved-evidence/fault checks**, two test files, runner exit
**0**, duration **1.89 seconds**. Strict scoped TypeScript checking passed.

**These are oracle-validation results, not four newly passing product scenarios.**
Focused R2/L2/L3/L4 validation executed the new comparator against the existing
real execution captures and deliberate faulty copies. No live API scenario was
rerun; no PostgreSQL fixture was started. The full 15-scenario suite was not run.

The original bounded execution remains **15 executed / 11 PASS / 4 FAIL /
0 BLOCKED / 0 ADJUDICATION_REQUIRED**. Its source artifacts and saved results
were not overwritten or upgraded. All four original capture SHA-256 values are
unchanged, as recorded in `validation.json`.

## 1. Exact source scope

All seven changed/new source files are under
`artifacts/api-server/src/test/`:

| File | Change |
|---|---|
| `replayPresentationComparison.ts` | Explicit-context branch to the new model; append proof before throwing an assertion-class contract failure |
| `replayPresentation.integration.test.ts` | Opt in only R2/L2/L3/L4; the other eleven scenarios retain their existing validated comparison path |
| `replayPresentationProof.ts` | Typed/scenario-scoped bijective ledger, exact checks, explicit outcomes, digest states, structured receipt parser |
| `replayPresentationCorrespondence.ts` | Evidence-first creation, command/replay, credential, causal epoch, immutable snapshot and category relationships |
| `replayPresentationCorrespondenceComparison.ts` | Semantic state-row joins, structured receipt checks, exact field traversal and independent ordered-history proof |
| `replayPresentationCorrespondence.unit.test.ts` | 21 focused rule, digest and fail-fast checks |
| `replayPresentationCorrespondence.focused.test.ts` | 13 captured-evidence, manifest, adapter and intentional-fault checks |

The last five files are new. No existing fixture, reset helper, API harness,
platform helper, production file, Health calculation, fingerprint serializer,
schema, migration, configuration, mobile file or workflow changed. No deployment,
Main Version application or GitHub operation was performed.

New validation artifacts are confined to
`artifacts/api-server/test-results/replay-presentation/correspondence-focused/`.

### Implementation boundary

The new path requires explicit scenario context and a proven two-leg capture.
It never falls back to the old global UUID/positional walk. The legacy branch
remains for the other eleven scenarios and existing infrastructure checks; this
work does not certify those paths as using the new model.

Correspondence failures have `name = AssertionError`, preserving the existing
execution gate's distinction between contract failure and infrastructure
failure. The proof stores the original raw result independently. A future live
execution starts with an explicitly pending result rather than retroactively
claiming a new result for the saved run.

## 2. Implemented rule behavior

### Health snapshots and categories

- Establish creation/private motorcycle and ownership relationships before
  snapshot matching.
- Require unique causal first-materialization role, exact calculation
  version/time/start and exact fingerprint. No numerical-score matching.
- Prove command identity through captured actor, exact serialized business body,
  receipt hash/body consistency and exact repeated within-leg receipt response.
- Retain immutable physical rows across observations. R2 has **three physical
  snapshot pairs**, not four phase-specific snapshots. Its baseline is observed
  again through delete; repeated observation references remain attached to that
  same physical pair.
- Compare every non-exempt persisted snapshot field and object-key set.
  Historical within-leg row mutation is a conflict.
- Match categories only through proven snapshot relation and exact category ID;
  preserve every category field, count, key set and FK.
- An unequal epoch-dependent fingerprint stays unequal and prevents a physical
  snapshot-ID relation. Its categories remain unresolved rather than being
  attached to a superficially similar snapshot.

### Composite transfer receipts

Parse only `ownership-transfer:<UUID-v4>:<nonempty exact operationId>`.
The suffix remains literal, including colons and whitespace accepted by the
production string boundary. Round-trip reconstruction must equal the original.

Credential correspondence is established from unique actual issuance and
confirmation events, motorcycle membership, issuer/recipient, operation,
expiry/status/revision and within-leg credential consistency. Credential secrets
are not published in proof records.

Only the proven embedded UUID segment may differ. Full original receipt IDs,
namespace, recipient and exact suffix are retained. Hash comparisons are
independent and never bypassed by a valid receipt relation.

### Ownership epochs

Anchor the original epoch to the shared checkpoint. Identify successors through
the actual acceptance event, proven credential and causal predecessor:
original A → fresh B → fresh returned A.

Check freshness, one current epoch at the transition, retired status, exact
start/end intervals, owner and revision transition. Compare final lifecycle
fields as well. Do not pair by owner alone, status alone, UUID order or position.

Post-checkpoint original epochs are also considered through their unique actual
motorcycle creation event. Their semantic starts remain exact; they do not
inherit the creation-metadata timestamp allowance.

### Public RAHAL identities

Establish a unique actual creation request/response and persisted private
motorcycle relationship first. Then check passport format, uniqueness among
captured motorcycles and exact within-leg consistency across creation response,
all captured motorcycle rows and relevant sync payloads.

A passport relation is scoped to that motorcycle allocation, never a global
string alias. Original public values remain in the manifest. Reservation-table
capture is explicitly marked unavailable, not falsely asserted as verified.

## 3. Focused R2/L2/L3/L4 results

| Saved case | Focused oracle-validation check | Correspondence result | Remaining obligations |
|---|---|---|---|
| R2 | Passed expected-outcome checks | **ORDER_MISMATCH** | Correct snapshot/category pairs do not repair reversed equal-time history positions |
| L2 | Passed expected-outcome checks | **EXACT_MISMATCH** | Structured receipt relation succeeds; request hashes remain unequal, derivation is unproved, audit IDs lack an approved relation |
| L3 | Passed expected-outcome checks | **EXACT_MISMATCH** | All three causal epochs match correctly; returned-epoch fingerprints remain unequal; dependent snapshots/categories and audit IDs remain unresolved |
| L4 | Passed expected-outcome checks | **EXACT_MISMATCH** | Public passport allocation relation succeeds; independently created original-epoch semantic starts differ and are not exempted |

Physical/causal matched-pair counts in the four proof files are **39 / 19 / 23 /
18** respectively. These counts exclude ordinary wall-clock metadata
observations, which are retained separately and are not identity aliases.
All four proof completion flags are **false**.

### R2: ordering remains a failure

The history response is never sorted, rewritten or compared only as a bag.
The oracle independently models the existing SQL selection from captured
persisted rows: current epoch, `calculated_at DESC, id DESC`, limit 100, category
ID order and limit 10. It verifies each original response against that
selection, then checks original paired API order and exact payloads.

The test asserts `summary.result = ORDER_MISMATCH`, verifies the adapter throws,
and checks the proof is emitted before failure. Snapshot correspondence does not
make baseline coverage 0 equal to service coverage 3 at different positions.

### L2/L3: cryptographic boundaries

Both original hashes/fingerprints remain in `digestProofs`, with explicit
`literalDigestEqual = false` where applicable. No digest map exists.

For L2 the dependency records identify the embedded credential allocation and
the separate credential-secret digest dependency. For L3 they retain literal
ownership epoch differences. Existing pure-calculator captures are not
promoted into complete fingerprint preimages.

Original internal serialized preimage bytes are unavailable in these saved
captures. Their own-preimage validation states are **null / DERIVATION_UNPROVEN**,
not invented successes. No historical preimage was reconstructed from current
rows or canonical IDs.

Synthetic unit fixtures supply explicit original bytes: the test verifies both
digests against their own bytes while still failing literal equality. A wrong
own-preimage digest yields **DERIVATION_MISMATCH**. This validates the mechanism,
not the historical L2/L3 digests.

L3's public ordered history payloads are equal. The implementation therefore
does not falsely label missing snapshot correspondence as a demonstrated API
ordering regression: that identity obligation is **AMBIGUOUS**. R2's observed
ordered payload difference remains **ORDER_MISMATCH**.

### L4: newly exposed exact-field obligation

The original secondary epochs have:

```text
control started_at: 2026-10-03T17:59:29.480Z
query   started_at: 2026-10-03T17:59:31.030Z
```

The original assertion stopped earlier at the public passport field. The new
model proves that allocation relationship but refuses to hide this semantic
start difference under the `created_at/updated_at` metadata allowance.
This is an additional recorded comparison obligation, not a new live run or
a production-change recommendation.

## 4. Proof-manifest validation

Each case writes `<case>.proof.json`, containing:

- Scope, original raw scenario result, exact-contract declaration, original
  source artifact SHA-256 and comparator/helper source digests.
- Original raw matched identities, matching reason, primary/secondary evidence,
  uniqueness/reverse-uniqueness, exact immutable field checks, allowed allocated
  differences and allocation evidence.
- Snapshot repeated-observation references, unmatched records, ambiguous
  candidates and conflicting candidates.
- Original digest values, literal equality, own-preimage validation states,
  dependency differences and incomplete-proof state.
- Original ordered responses, selected physical snapshot IDs, endpoint/actor,
  SQL ordering/filter/limit contract, per-leg checks, cross-leg index relation,
  exact DTO checks and outcome.
- All explicit failure outcomes and a nonpassing overall proof summary.

All recorded manifests from the four cases are processed: **22 R2, 16 L2,
28 L3, 16 L4 — 82 total**, forming 41 paired observations.

The structural checks passed. **Structural completeness of emitted evidence
does not mean the comparison obligations passed.** Unproved fingerprints,
unmatched generated audit IDs and semantic interval differences stay visible.

## 5. Intentional-negative and fail-fast results

All focused tests passed their expected rejection assertions:

- Malformed/unknown receipt namespaces and empty/invalid UUID constructions.
- No primary/secondary proof, mismatched immutable owner and duplicate causal
  candidates; no candidate bound before validation.
- Cross-namespace/scenario use and many-to-one/reverse-uniqueness conflicts.
- Unproved embedded credentials, changed receipt operation/recipient, wrong
  motorcycle confirmation and changed actual confirmation operation.
- Wrong returned owner, duplicate motorcycle allocation, changing an existing
  passport, category cross-snapshot leakage and forged numeric coverage.
- Missing original digest bytes, unequal valid digests and an invalid
  own-preimage digest.
- R2's ordered mismatch, adapter failure and proof-before-throw behavior.

These evidence faults are injected into controlled captured-evidence copies;
they are **not production operation-path mutation tests**.

Fail-fast checks also exercised a real isolated child runner using the existing
`replayPresentationFailFast.fixture.test.ts`. Its intentional infrastructure
fault produced exit **1**, exactly **one failed test and one dependent skipped
test**, with only `fixture-first` started. The parent test verified that outcome.
This expected-negative child is separate from the successful 34-check parent
runner; it is not presented as a passing child execution.

## 6. Commands and recorded validation

Working directory: `artifacts/api-server`.

```text
pnpm exec vitest run --no-cache --maxWorkers=1 --minWorkers=1 \
  src/test/replayPresentationCorrespondence.unit.test.ts \
  src/test/replayPresentationCorrespondence.focused.test.ts \
  --reporter=default --reporter=json \
  --outputFile=test-results/replay-presentation/correspondence-focused/runner.json
```

Result: **2 files passed, 34 tests passed, 0 failed, exit 0**.
No full scenario runner was invoked. Earlier focused development passes were
superseded by this final check of the delivered source.

```text
pnpm exec tsc --noEmit --strict --target ES2022 --module ESNext \
  --moduleResolution Bundler --esModuleInterop --skipLibCheck \
  src/test/replayPresentationProof.ts \
  src/test/replayPresentationCorrespondence.ts \
  src/test/replayPresentationCorrespondenceComparison.ts \
  src/test/replayPresentationCorrespondence.unit.test.ts \
  src/test/replayPresentationCorrespondence.focused.test.ts
```

Result: **exit 0**. This is a scoped strict check, not a claim that the whole
repository typecheck or wider integration suite ran.

## 7. Source hashes before and after

All **13** validated harness source hashes matched before editing.
**11 remain unchanged.** The two changed existing sources are:

```text
replayPresentationComparison.ts
before f1b3cc10d808e444900e6e5c150a4535f1ba5c4ead9059b0ccd40b68178169df
after  58e100c5ced79b87988b3a012f67e2e84f69e74f804c2b6ca8335178e26448ae

replayPresentation.integration.test.ts
before 41a9d9342f1b666b3fba954c46c3751708d6f22038ed6b78966a05879c70e6c1
after  611477594bdd1fde6ee2ac17b0751eb35289991783570f9e40895d8ce89799cf
```

New sources have no before hash:

```text
replayPresentationProof.ts
d029dae5dfbb9379830a5a613e2eff55a31d29eaa8946add793d00089a3a3e3f

replayPresentationCorrespondence.ts
7a1cc1821189531fb72d701bdb2140179a30af4d1952e676bc042018fe35b3dc

replayPresentationCorrespondenceComparison.ts
8179540d4d0e908ac154e0a9a04a608045bb13a6139f8f43a8f2e9747192f356

replayPresentationCorrespondence.unit.test.ts
6efe9e4a0b81ad2b59dae4ebc9467c82f5b12e0bdfe456527bb7559e4bb97ac8

replayPresentationCorrespondence.focused.test.ts
4286aa9db2538bda872a2ef457645fc7622056c23e527ef9ba55cac89de3c83a
```

`source-hashes.json` contains full paths and before/after values for all 13
validated sources plus all five new files. `validation.json` retains original
four-case evidence hashes before/after. **No production file changed.**

## 8. Final gate

**Implementation completed within the test harness; focused validation completed.**

No identifier was ignored, no authoritative identity was replaced with a
fixture label, no unequal hash/fingerprint was aliased, and no history response
was reordered. No historical Health snapshot was modified.

**Replay × Presentation remains NOT PASS.**
The original **11 PASS / 4 FAIL** result remains unchanged.

**Stop after focused validation and this report.**