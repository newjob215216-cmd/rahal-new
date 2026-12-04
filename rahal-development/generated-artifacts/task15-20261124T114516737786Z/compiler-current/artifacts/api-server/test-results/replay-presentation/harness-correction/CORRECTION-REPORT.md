# Health V9 — Replay × Presentation: test-harness correction

**Status: READY_FOR_BOUNDED_EXECUTION**

This is a focused harness validation result, not Replay × Presentation PASS.
No R1–R4, L1–L5 or P1–P6 semantic scenario was rerun.

## 1. Exact test-only changes

All source paths below are under `artifacts/api-server/src/test/`.

| File | Change |
|---|---|
| `replayPresentationComparison.ts` — new | Semantic snapshot/category correspondence with exact field comparison and explicit one-to-one generated-ID mappings |
| `replayPresentationHarness.ts` | Re-export the extracted comparator; no command/hash/replay assertions changed |
| `replayPresentationPlatform.ts` — new | Inspected React Native I/O binding and shared real-provider/sender bundler |
| `replayPresentationPreferences.ts` | Use the shared platform boundary; record direction requests; keep real preference/reconstruction logic and existing assertions |
| `replayPresentationExecution.ts` — new | Failure latch preserving the original exception and preventing dependent setup/callbacks |
| `replayPresentation.integration.test.ts` | Wrap initialization/scenario execution; skip dependent scenarios before setup; save explicit HARNESS_BLOCKED status and original failure |
| `replayPresentationFailFast.fixture.test.ts` — new | Opt-in, infrastructure-only child runner fixture with an intentional platform exception and dependent-case skip |
| `replayPresentationHarness.focused.test.ts` — new | Comparator sensitivity controls, real localization/platform/queue checks, and fail-fast validation |
| `replayPresentation.run.sh` | Harness-validation mode selects only focused tests plus the existing database/reset validation |

The approved `serverScenario` assertion/oracle section is byte-for-byte unchanged.
The scenario list remains exactly the existing 15 IDs. Existing database/reset
helpers and existing database validation source are unchanged.

## 2. Exact production changes and safety

**Production files changed: none.**

Health V9, calculator/snapshot behavior, business logic, authorization, ownership,
mobile production code, migrations, schema, production configuration and
deployment were not changed. No Main Version application or GitHub push occurred.
No upload or external storage-provider request occurred.

Base commit: `6d711600cf5930d7cee8efd19baa0bf073b8f135`.
Generated evidence is confined to Replay × Presentation test-results folders.

## 3. Exact comparison correspondence rule

Only persisted snapshot and category arrays receive semantic correspondence.
Other arrays, including API history, retain their existing ordered comparison.

**Snapshot identity tuple:**

1. `motorcycle_id`;
2. `ownership_epoch`, translated through an already-established UUID correspondence
   when one exists;
3. exact `ownership_started_at`;
4. exact `calculation_version`;
5. exact `input_fingerprint`;
6. exact `calculated_at`.

Each identity must be unique within its side. Both sides must have exactly the
same identity set and row counts. Generated row IDs are then bound one-to-one;
all row fields are compared without dropping IDs, fingerprints or data.

**Category identity tuple:** matched/canonical `snapshot_id` plus exact
`category_id`. Parent snapshot mappings are established first, even if the object
property order puts categories before snapshots. Category IDs are bound one-to-one,
then every category field and FK is compared.

Conflicting ID mappings, duplicate semantic identities, extra/missing rows,
changed fingerprints, calculated timestamps, ownership start, version, input,
history, category values or category FKs fail comparison.

The existing explicit correspondence allowance for server-created
`created_at`/`createdAt`/`updated_at`/`updatedAt` metadata remains unchanged.
Calculation and ownership timestamps remain exact. Within-run receipt/replay
comparison remains exact and is not routed through this paired-run comparator.

No general array sorting or identity stripping was introduced. API history
ordering was not relaxed.

## 4. React Native binding

Production usage was inspected at `artifacts/rahal/localization/index.ts:1529–1530`:

```ts
I18nManager.allowRTL(true);
I18nManager.forceRTL(rtl);
```

The test-only web binding supplies both methods, records their boolean requests,
and exposes its effective direction as allowed-and-forced RTL. Disabling forced
RTL returns it to LTR. This models the web fixture boundary; it does not claim to
simulate native restart behavior.

The same bundler is used by focused tests and future P scenarios. It loads the
actual application LocalizationProvider and historySync sender, replacing only
platform/persistence/explicit transport boundaries. No localization or queue
algorithm was copied or replaced.

## 5. Focused validation results

Command:

```sh
bash artifacts/api-server/src/test/replayPresentation.run.sh --harness-validation
```

Final completed parent run: **exit 0; 2 files passed; 23 tests passed; 0 failed;
27.84 seconds**.

| Group | Result |
|---|---|
| Equivalent semantic snapshots with different UUIDs/order | PASS |
| Saved R1 final manifests compared as data only | PASS — no R1 execution |
| Missing/additional/duplicate snapshot identity | Correctly rejected |
| Changed fingerprint, calculation version or snapshot data | Correctly rejected |
| Changed calculation/ownership timestamps | Correctly rejected |
| Changed calculation inputs or history data/order | Correctly rejected |
| Changed/missing/additional category or wrong parent FK | Correctly rejected |
| Web allowRTL/forceRTL boundary | PASS |
| Actual provider initialization and RTL↔LTR transitions | PASS |
| Actual provider remount and persisted Arabic reconstruction | PASS |
| Actual queued operation and captured wire body/hash/ID preservation | PASS |
| Reset/platform failures block dependent callbacks | PASS |
| Contract assertion not misclassified as a harness failure | PASS |
| Real child runner fail-fast behavior | PASS |
| Existing database/reset isolation validation | PASS |

The platform test sends only to a capture-only transport, never HTTP. Both wire
strings, their SHA-256 hashes and operation IDs were identical before/after
locale changes and reconstruction; the actual stored queue also remained equal.

### Attempt history

The first parent run exited 1: 22 checks passed, one new diagnostic assertion
found duplicate correspondence log entries (12 instead of six unique bindings).
Semantic equivalence itself passed. Binding reuse was made idempotent without
changing the assertion or weakening comparisons. The failed attempt is retained
in `attempt-1/`; the second complete validation passed all 23 checks.

## 6. Explicit fail-fast result

The child subprocess deliberately throws a platform TypeError. Its expected
result is **exit 1**, with **one failed fixture test and one skipped dependent
fixture test**. The parent validates that result and passes.

Saved child evidence:

```text
status: HARNESS_BLOCKED
started: ["fixture-first"]
failure.name: TypeError
```

The dependent fixture never started its callback/setup. Original exception
message and stack are preserved. The semantic integration wrapper uses the same
execution gate and skips later scenarios before setup, recording them as
unexecuted BLOCKED with empty evidence rather than copying the preceding case.
It writes `run-status.json` with HARNESS_BLOCKED and exits nonzero through the
original failed test. Reset/catalog failure blocking remains intact.

The intentional child failure is not a product failure or a semantic scenario.

## 7. Existing isolation/reset properties preserved

The existing infrastructure test passed again, including:

- private fresh PostgreSQL cluster on `127.0.0.1:55439`;
- one migration-chain invocation;
- unchanged migration metadata;
- supported catalog/source validation before motorcycle creation;
- real synthetic motorcycle setup, ownership/access and Health/history fixtures;
- actual `motorcycle_documents` manifest collection;
- two consecutive exact baseline resets and teardown;
- row/sequence preservation after injected post-load failure and rollback;
- dependent setup/HTTP denial after the reset failure;
- independently prepared create/update/delete phase fixtures and manifests;
- fail-closed R2 adapter protection, with **zero adapter constructions**.

Final database identity:
`phase1_test_replay_1533_92e03b37099ef21f`.
Teardown completed; port 55439 subsequently returned no response.

## 8. Exact corrected harness source hashes

Names below are relative to `artifacts/api-server/src/test/`. The machine-readable
full-path list is `source-sha256.txt`.

```text
f1b3cc10d808e444900e6e5c150a4535f1ba5c4ead9059b0ccd40b68178169df  replayPresentationComparison.ts
eaacdd92c96f06bf03be7cae4b392e2780349c0c83b4c4257b1b5c13afba569a  replayPresentationDatabase.ts
877203236a9bfb42bddb30a86977c6261144fe2679fc9f54a3b351aa0cce1827  replayPresentationExecution.ts
a23e31007ae76f4034d514eaee46cea60748dc5a59a36a466b5056563a0c10f7  replayPresentationFailFast.fixture.test.ts
f38bc2e8c6b21388a2011628a2e4500a4f075029f65deeb00fcfa78528d12da1  replayPresentationHarness.focused.test.ts
cd893218afffc8a357caab816dc35c7c94f365a94e2c3161549b43089f5fbf19  replayPresentationHarness.ts
2fcc00d208b67441ed641dc82e4b284aef124063fc7d8d1b3b2efd8c4e12cf66  replayPresentationHarness.validation.test.ts
41a9d9342f1b666b3fba954c46c3751708d6f22038ed6b78966a05879c70e6c1  replayPresentation.integration.test.ts
927bac6808ed3d0b614319ea7a10aca0d6641855875f544cac9a990d8b398dc2  replayPresentationPlatform.ts
eaa9b45038840173c7d578a2f7f72f2baa0465244396de230bb5956b7e6e39a8  replayPresentationPreferences.ts
d96aaa1c32844c880473c8772f9b28252a9f79b7b5e9e73e46df5fd08357b779  replayPresentation.preflight.md
775573e273e6161f3dc31e0d62445a52eccf11382d439a1400fbacfbeae13a68  replayPresentationReset.ts
6ecb3f4423d1e0d8081f32e8856b8a4c4b1c6f7e9dfc4ce1b906efb0518c3412  replayPresentation.run.sh
```

## 9. Evidence files

In this report's directory:

- `runner.json`, `validation.log`, `validation.exit`: final parent result;
- `focused-evidence.json`: correspondence mappings and captured platform/queue data;
- `fail-fast-child.json`, `fail-fast-runner.json`, `fail-fast-child.log`: child
  failure, dependent skip and nonzero exit;
- `reset-validation.json`, `reset-environment.json`: preserved reset/isolation proof;
- `attempt-1/`: unsuccessful first validation, not discarded;
- `source-sha256.txt`: exact corrected source identities.

## 10. Remaining scope and stop

No blocker remains for the focused corrections validated here. Earlier semantic
assertion differences outside the confirmed R1 ordering defect were not
adjudicated, repaired or rerun. No new scoring/history policy was selected.

The 15-scenario semantic gate remains **BLOCKED** until separately authorized
execution completes all approved requirements. Reading saved R1 manifests is
not a rerun or a new R1 PASS.

**READY_FOR_BOUNDED_EXECUTION. Stop here. No semantic execution resumed.**