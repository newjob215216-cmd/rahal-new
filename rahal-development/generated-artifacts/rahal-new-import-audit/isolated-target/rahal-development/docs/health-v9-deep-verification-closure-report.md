# Health V9 Deep Verification Closure Report

## 1. Repository Revision and Scope

Tested base revision: `01553be309f6dd2436c35c6d016bbf9495272d62`; initial working tree clean. Execution date: 2026-10-03 UTC. Final work adds this report and `artifacts/api-server/src/test/healthV9DeepClosure.integration.test.ts` only. No application implementation, policy, schema, migration or frozen test file was changed.

**Decision: BLOCKED, with partial executable evidence.** Green subset tests do not close this gate. In particular, the approved regional-context lifecycle is a policy, not an implemented domain transaction. This report does not invent an implementation to test or describe unsupported query parameters as functional settings.

## 2. Baseline Hashes

The user explicitly corrected the brief's transcription error for `healthEngine.test.ts`, approving the previously established observed baseline below. No protected file was modified to match a hash.

| Protected file | Expected SHA-256 (approved) |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

All five baseline observations exactly equaled their approved expected values before testing.

## 3. Final Hashes

Recomputed after test and build work:

| File basename | Observed final SHA-256 | Comparison |
|---|---|---|
| healthEngine.ts | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` | PASS |
| healthEngine.test.ts | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` | PASS |
| healthIntelligence.ts | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` | PASS |
| HealthContext.tsx | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` | PASS |
| healthPhase9.ts | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` | PASS |

## 4. Protected-File Verification

`sha256sum` was run before testing and after all testing on the five full paths in §2. Each expected, baseline and final value is identical. Hash evidence establishes file immutability, not runtime isolation, concurrency safety or production readiness.

`git diff --check` passed. No frozen test assertions were edited or weakened.

## 5. Implementation Paths Inspected

| Actual path | Boundary inspected |
|---|---|
| `package.json` | Workspace typecheck/build and architecture verification scripts |
| `artifacts/api-server/package.json` | Vitest commands; existing integration timeout conventions |
| `artifacts/rahal/package.json` | Package-local typecheck and Node test harness |
| `artifacts/api-server/src/test/phase1Harness.ts` | Disposable PostgreSQL creation, migrations applied twice, auth fixture and teardown |
| `artifacts/api-server/src/test/phase9.integration.test.ts` | Existing real HTTP/DB V9 regression and history/epoch cases |
| `artifacts/api-server/src/test/healthIntegrityGate.integration.test.ts` | Existing authority, immutable snapshot, deletion-race and OCR coverage |
| `artifacts/api-server/src/routes/maintenance.ts:60–138` | Saved configuration loader, exact source applicability, history and severe-use handling |
| `artifacts/api-server/src/routes/healthIntelligence.ts:80–165` | Actual maintenance→evidence→calculator→fingerprint path |
| Same file, `:168–222,259–325` | Existing lookup, owner-locked persistence, in-flight coalescing, GET/recalculate/history |
| `artifacts/api-server/src/lib/healthEngine.ts` | Protected pure V9 calculation and provenance definitions |
| `artifacts/api-server/src/routes/garage.ts:458–491` | PATCH allowed-field guard rejects unsupported context fields |
| `artifacts/api-server/src/lib/garageAccess.ts:122,178` | `resolveAccessibleMotorcycle`, `lockGarageOwner` |
| `artifacts/api-server/src/routes/ownership.ts:428–525` | Ordered owner locks, epoch transition and transfer cleanup |
| `artifacts/api-server/src/routes/sync.ts:104–196,246–281` | Transactional pull/mutate, replay/clear-epoch/revision checks |
| `artifacts/api-server/src/routes/health.ts` | `/api/healthz` liveness; `/api/readyz` DB connection and committed migration-head check |
| `artifacts/rahal/context/HealthContext.tsx` | Client Health fetch/cache lifecycle imports |
| `docs/canonical-physical-units-measurement-semantics-policy.md` | Approved dimensions; pressure is not among them |

Searches for `operatingCountry`, `operatingMarket` and `contextRevision` in API implementation and DB schema found no implemented context-lifecycle authority. The new suite confirms the actual Garage PATCH rejects such fields; it does not assume an invented context endpoint. No independent Health-input revision, context event/job dispatcher or context cache-invalidation implementation was demonstrated.

## 6. Exact Commands Executed

Commands ran from workspace root. Output was redirected to the listed local `/tmp/health-closure/` logs and underlying exit codes captured separately from shell-wrapper success.

```sh
# C1 — baseline; baseline.log
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/lib/healthEngine.test.ts src/test/phase9.integration.test.ts src/test/healthIntegrityGate.test.ts src/test/healthIntegrityGate.integration.test.ts
# C2 — build.log (includes full workspace typecheck before build)
pnpm run build
# C3 — architecture.log
pnpm run verify:architecture
# C4/C6 — initial and corrected deep suite; deep.log / deep2.log
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/healthV9DeepClosure.integration.test.ts
# C5 — related.log
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/phase7.integration.test.ts src/test/phase8.integration.test.ts src/test/phase1-garage-foundation.integration.test.ts src/test/ownership-transfer-privacy.integration.test.ts src/test/healthCompatibilityClosure.test.ts src/test/healthManifestClosure.test.ts
# C7 — typecheck.log
pnpm run typecheck
# C8 — api-build.log
pnpm --filter @workspace/api-server run build
# C9 — final.log
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/healthV9DeepClosure.integration.test.ts src/lib/healthEngine.test.ts src/test/phase9.integration.test.ts src/test/healthIntegrityGate.test.ts src/test/healthIntegrityGate.integration.test.ts
# C10 — mobile.log
pnpm --filter @workspace/rahal exec node --experimental-strip-types --test tests/health-context.test.ts tests/health-localization.test.ts tests/health-cache-cleanup.test.ts
# C11 — final-types.log
pnpm --filter @workspace/api-server run typecheck
```

Other inspection commands included `git rev-parse HEAD`, `git status --short`, `git diff --check`, `sha256sum` on §2 paths, source `rg`/`sed`/`head`/`cat`/`find`/`ls`, `node --version`, `pnpm --version`, `date -u`, `readlink /etc/localtime` and:

```sh
node -p 'JSON.stringify({node:process.version,icu:process.versions.icu,tz:process.versions.tz,zone:Intl.DateTimeFormat().resolvedOptions().timeZone})'
```

Initial path discovery found no API package `vitest.config.*` or `*setup*` file; the existing harness is `phase1Harness.ts`. No configuration file was invented. An initial regex extraction of the brief hash incorrectly matched an enumerated line; it was not used as integrity evidence.

## 7. Complete Executed Test File List

API paths relative to `artifacts/api-server/`:

| File | Tests in completed passing run |
|---|---:|
| `src/lib/healthEngine.test.ts` | 4 |
| `src/test/phase9.integration.test.ts` | 17 |
| `src/test/healthIntegrityGate.test.ts` | 8 |
| `src/test/healthIntegrityGate.integration.test.ts` | 18 |
| `src/test/healthV9DeepClosure.integration.test.ts` | 18 |
| `src/test/phase7.integration.test.ts` | 12 |
| `src/test/phase8.integration.test.ts` | 8 |
| `src/test/phase1-garage-foundation.integration.test.ts` | 21 |
| `src/test/ownership-transfer-privacy.integration.test.ts` | 1 |
| `src/test/healthCompatibilityClosure.test.ts` | 119 |
| `src/test/healthManifestClosure.test.ts` | 78 |

Mobile paths relative to `artifacts/rahal/`: `tests/health-context.test.ts`, `tests/health-localization.test.ts`, `tests/health-cache-cleanup.test.ts`. Their single Node command reported 33 tests total, including nested tests.

This is the executed selection, **not a claim that every Health-named research or every sync test in the repository was run**.

## 8. Counts and Exit Codes Per Command

| Run | Exit | Files | Passed | Failed tests | Skipped | Result |
|---|---:|---|---:|---:|---:|---|
| C1 | 0 | 4 | 47 | 0 | 0 | Baseline passed |
| C2 | 1 | N/A | N/A | N/A | N/A | Typecheck stage passed; workspace build failed |
| C3 | 0 | N/A | N/A | N/A | N/A | Generated output matches; 64 migrations verified |
| C4 | 1 | 1 failed suite | 0 | 0 | 18 | Setup assertion failed before tests |
| C5 | 0 | 6 | 239 | 0 | 0 | Related selection passed |
| C6 | 1 | 1 | 16 | 2 | 0 | Test fixture omitted required applicability dimension |
| C7 | 0 | N/A | N/A | N/A | N/A | Workspace typecheck passed |
| C8 | 0 | N/A | N/A | N/A | N/A | API build passed |
| C9 | 0 | 5 | 65 | 0 | 0 | Final combined V9/new selection passed |
| C10 | 0 | 3 | 33 | 0 | 0 | Mobile selection passed; cancelled/todo 0 |
| C11 | 0 | N/A | N/A | N/A | N/A | Final API typecheck passed |

C1 and C9 overlap. Counts are deliberately not added into a fictional combined execution.

## 9. Skips, Environment and Evidence Limits

C4's 18 setup-skipped tests are retained as failed-attempt evidence, not silently accepted. The final C9 reran all 18 successfully. Completed passing selections had no skipped/xfail/todo tests reported; unexecuted requirements are gaps, not passes.

Runtime: Node v22.22.0; pnpm 10.26.1; Vitest 3.2.4; ICU 76.1; runtime tzdb 2024b; timezone UTC. New suite freezes only JavaScript Date at `2026-10-03T03:00:00.000Z`; HTTP socket timers and PostgreSQL concurrency stay real. PostgreSQL timestamps are preserved in full row comparisons, not normalized away.

DB: actual disposable `phase1_test_*` PostgreSQL databases provisioned by the existing guarded harness, committed migrations applied and reapplied, fixture auth, HTTP server on ephemeral port, fixture destruction after run. No production data was tested or repaired. PostgreSQL server version was not captured. Local logs are operational evidence locations, not durable published attachments; command outcomes and exact counts are transcribed here.

## 10. H01 — PARTIAL

The new suite uses `vi.spyOn` with default call-through on the real calculator and maintenance loader, not constant-return mocks. Nine independent/joint query variations include operating country/market, UI/formatting locale, timezone, unit and currency. It compares complete arguments reaching V9, complete loaded maintenance state, complete response and full DB manifests exactly at fixed time.

Manifest includes motorcycle, ownership, maintenance records, generic history, snapshots and category rows. No timestamps, IDs, provenance, fingerprints or revisions are stripped.

Limitation: several query parameters are unsupported and ignored, not implemented presentation settings. Fixture is an insufficient-evidence motorcycle, complemented by the existing Phase 9 maintenance/evidence cases and pure positive control. No successful context mutation was tested. Therefore this is not full H01 closure.

## 11. H02 — PARTIAL / SUCCESSFUL MUTATIONS BLOCKED

Five unsupported context-state PATCHes return 400; observed calculator invocation count remains unchanged and all manifested rows remain identical. Deliberate Health GETs are separately asserted to invoke the real calculator once each: those invocations are test-requested, not attributed to a context mutation.

No accepted context transaction exists to instrument for revision, invalidation, jobs, cache events or dispatch. Zero observed calls on a rejected request does not prove successful-transaction noninterference. A separate Health-input revision was not demonstrated. No fabricated event counter is presented as full event/job coverage.

## 12. H03 — NOT DEMONSTRATED

The nine required controlled mutants were **not executed**: market applicability, localized canonical label, revision increment, recalculation dispatch, fingerprint, authority/provenance, regional advisory evidence, canonical mileage conversion and currency-as-input.

Exact live-boundary comparisons exist but are not mutation-kill evidence. Do not count the two initial fixture failures as detecting production mutants. The positive control invokes the real calculator with empty versus manufacturer-backed brake evidence and confirms nonconstant output; it is a pure-engine control, not an authorized DB evidence transition. Full H03 remains a blocker.

## 13. Lifecycle × Health — BLOCKED

| Policy state | Executable coverage |
|---|---|
| ABSENT | Existing motorcycle without regional assertion; real Health reads |
| UNKNOWN | Unsupported field payload rejected, not a persisted UNKNOWN assertion |
| CLAIMED | Same: no successful lifecycle creation demonstrated |
| STALE | Rejection only, not withdrawal/reconfirmation |
| DISPUTED | Rejection only, not accepted dispute/resolution |
| SUPERSEDED | Rejection only, not accepted replacement/history |

SUPPORTED remains reserved/unreachable. Creation, replacement, correction, dispute, withdrawal, resolution, reconfirmation, age-only lifecycle read, future-effective rejection, provider/admin context rejection, duplicate context replay and stale context-revision conflict are **not demonstrated through a context lifecycle implementation**. Adding that implementation is outside this gate.

## 14. Maintenance → Health — PARTIAL

The actual saved-configuration loader runs for the nine query variations, and its complete loaded output is identical. Existing Phase 9 cases execute manufacturer applicability and mismatches, schedule states, completion provenance and current-mileage effects; Phase 7's 12 tests pass independently.

New test changes no configuration ID, tuple, language, key, fitment, labels, completions or maintenance rows. Complete snapshot/DB equality is observed. This establishes present read-path isolation only, not movement through an accepted operating-context transaction.

## 15. Money Presentation — PARTIAL

Currency/locale/country query values do not change observed V9 input, output or DB snapshot in the new fixture. Existing integrity coverage passes for OCR authority boundaries.

Known/unknown/absent monetary presentation, actual formatting, invoice normalization and receipt presentation were not exercised as implemented Money Policy paths. Ignored `displayCurrency` query fields are not evidence that those policy requirements are implemented. No money code was changed.

## 16. Unit Presentation — PARTIAL / PRESSURE UNRESOLVED

`displayUnit=mi` query leaves canonical mileage and all observed rows/inputs exactly unchanged. No epsilon, rounded comparison or odometer write is used.

This does not execute distance/mass/volume/temperature/speed/torque/power conversion components or exact rational display behavior. Fuel economy is covered by policy but not by this new runtime suite. **Pressure has no canonical definition in the approved physical-unit policy.** No pressure unit, factor or acceptance behavior was invented to make this gate pass. Existing V9 mileage representation remains unchanged.

## 17. Ownership and Epoch — PARTIAL

Existing Phase 9 tests pass for epoch-isolated history and cross-owner access, and the ownership-transfer privacy suite passes. New other-account request with forged presentation is denied with no manifested DB change; context PATCHes do not modify ownership rows.

Former-owner context authority and epoch-bound context transitions cannot be demonstrated without that implementation. Historical snapshot isolation has evidence; complete context×ownership closure does not.

## 18. Offline / Replay — NOT CLOSED

The actual `/sync/pull` and `/sync/mutate` transactional path and revision/clear-epoch guards were located. No regional-context command mechanism was invented.

Turkey capture→offline locale/timezone change→reconnection, duplicate context replay, stale ownership/context revision and original context-command identity are not executed here. Existing client Health cache tests are not substitutes for durable command replay. Full existing sync regression was not run in this gate selection.

## 19. Concurrency / Races — PARTIAL

New suite concurrently sends a real Health GET and unsupported context PATCH, using simultaneous HTTP requests and real PostgreSQL. The PATCH rejects; Health equals baseline; all persisted rows remain identical. This is not a deterministic successful-context transaction race.

Existing integrity suite includes a real deletion-versus-acceptance lock race; it does not satisfy the seven requested context races. Context versus maintenance/transfer/deletion/locking, two accepted context-device commands, duplicate accepted context command and replay after accepted context revision remain unproven. No sequential mock is claimed as concurrency evidence.

## 20. Edge / Invalid Inputs — PARTIAL

Existing frozen calculator and Phase 9 cases retain empty/partial evidence and uncertainty behavior. New checks cover unsupported lifecycle fields, unrelated actor and unknown saved configuration dimensions. Initial missing applicability dimension correctly produced 400, rather than being guessed.

The full requested edge/property cross-product—malformed identifiers, unsupported units, null/absent distinction, nonfinite/extreme context values, stale context command and future-effective context—is not executed. No new business defaults or semantic repairs were introduced.

## 21. Snapshot Regression — EXECUTED SUBSET PASSED

Phase 9's 17 tests pass, including immutable versioned snapshots, bounded history, old epoch storage with current-owner visibility, no history rewrite from view queries/current configuration/Passport, submitted score/version authority and insufficient-evidence handling.

New fixture compares full snapshot and category rows across all successful query variations and rejected context payloads, including timestamps and fingerprints. Existing integrity tests pass for mutation rejection and explicitly authorized purge. Successful context lifecycle operations remain absent and cannot be certified against old snapshots.

## 22. Authorization — PARTIAL

Existing integration evidence covers cross-owner, historical epoch privacy, locked/trashed access, wrong epoch/owner proposals and protected AI command rejection. New other-account presentation forgery cannot read Health or mutate manifested rows.

The requested former-owner/provider/workshop/admin/reviewer/public/stale-session context-operation matrix is not completely exercised. Supporting information confers no new authority in this work; this is not a blanket security certification.

## 23. Typecheck, Build and Readiness

- Workspace typecheck passed through the actual root command, including package-local mobile compiler.
- API build passed; final API typecheck passed after new test corrections.
- Workspace build **failed**: mobile `scripts/build.js` reports `No deployment domain found. Set REPLIT_INTERNAL_APP_DOMAIN, REPLIT_DEV_DOMAIN, or EXPO_PUBLIC_DOMAIN`. No fake domain was inserted to hide failure; remaining recursive builds are not certified by this failed command.
- Architecture check passed generated-output comparison and verified 64 ordered/journaled migrations.
- New real HTTP `/api/healthz` and `/api/readyz` checks passed against the disposable fully migrated PostgreSQL fixture.
- The user's managed preview/production runtime readiness was not checked. Fixture readiness is not production readiness; no production deployment was requested.

## 24. Exact Failures and Corrections

1. **C4 test setup defect:** bootstrap supplied `{}` and returned 400 where setup expected 200. Added required synthetic email in the new test only. Suite had 18 setup-skipped tests; retained above.
2. **C6 test fixture defect:** combined applicability query supplied market/language without variant; existing validation returned 400. Added explicit `variant=UNKNOWN` rather than changing production validation or relaxing equality. Two failures, 16 passes; final C9 passed all 18.
3. **Workspace build environment failure:** missing mobile build domain; unresolved, no runtime environment changed.
4. **Gate coverage blockers:** unimplemented context lifecycle, absent successful-transaction instrumentation/mutant evidence, incomplete replay/race/property/actor matrices and missing approved pressure semantics.

No proven V9 implementation defect was repaired in this gate. Failure to demonstrate a property is not proof that it holds or that its implementation is defective.

## 25. Unresolved Limitations and Next Required Decisions

The gate cannot pass its own requirements without executable successful context lifecycle boundaries, all nine falsification controls, expanded domain matrices and a successful workspace build. These are explicit omissions, not hidden skipped tests or waived acceptance criteria.

The user must resolve the conflict between requiring full lifecycle execution and forbidding future regional implementation—either separately authorize that work later or explicitly narrow this gate to implemented V9 boundaries. This report does neither automatically. Pressure requires its own approved semantic source or explicit removal from the acceptance scope. Build verification needs a valid configured domain.

No policy document or implementation was changed to close these gaps on paper.

## 26. V2 Status

Health V2 is **not activated, implemented or approved** by this verification. V9 remains 9.0.0; frozen formulas, adapters and client files are unchanged. Existing research-oriented test files selected for compatibility evidence do not authorize a scientific model or production integration.

## 27. Production-Readiness Status

**NOT ESTABLISHED.** Passing selections and protected hashes do not establish production readiness. Workspace build failure and incomplete boundary evidence remain. No production data, deployment, live readiness endpoint or provider setup was verified.

## 28. Final Gate Decision

**HEALTH V9 DEEP VERIFICATION: BLOCKED — PARTIAL EXECUTABLE EVIDENCE RECORDED.**

Protected hashes match; baseline and selected integration/mobile checks pass. H01/H02 are partial, H03 is not demonstrated, the successful six-state context lifecycle matrix is unavailable, and full build does not pass. Therefore the mandatory PASS rule is not met.

No next product phase, implementation gate or deployment starts automatically. Stop here.