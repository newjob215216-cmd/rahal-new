# Remediation closure status — BLOCKED, not a qualification PASS

## Disposable PostgreSQL follow-through

The user explicitly authorized disposable test-only motorcycle rows. The new
databaseBoundary.test.ts uses the existing Phase 1 disposable database harness,
the existing app/authentication path, real PostgreSQL selection and real Health
transactions. It checks the connected database name before fixture writes and
destroys the database after the suite, including when assertions fail.

No SQL result is mocked. A transparent execute observer records timestamp runtime
types. The transaction wrapper delays the actual persistence transaction while an
actual transfer, deletion attempt or revision update commits; it never supplies a
fabricated transaction result. The real calculator still runs under an observing
spy. Baseline snapshot JSON text is captured from PostgreSQL, not shared objects.

The twelve database tests cover subject-local service selection/order/500-row cap;
history correction/tombstone filtering and 200-event cap; all seven saved
applicability dimensions and retired-source exclusion; actual completion evidence;
wrong-owner/foreign-subject denial; deletion blocked by ownership retention and
separate actually-deleted actor denial; foreign snapshot query injection and
persisted-category reparenting rejection; snapshot history ordering/100-row cap;
paused A→B and A→B→A requests; and same-epoch revision change characterization.

### Two concrete blockers found by the real boundary tests

1. **Surviving stale-generation attack:** incrementing motorcycle revision after
   calculation and before persistence, without changing ownership epoch, still
   persists a snapshot. The final production guard checks ownership/access and
   epoch, not the generic revision read earlier. The test explicitly reports
   SURVIVING_OPERATION_ATTACK. This is a passing *characterization test*, not a
   passing security requirement. Production was not changed.
2. **Source timestamp policy/implementation mismatch:** Drizzle raw execute's
   timestamp parser returns strings at the actual ownership and direct-service
   query paths. It does not use the default pg Date parser for these results.
   The real service completion string retains microseconds. sourceAdmission.ts
   enforces the existing normative decoded-Date boundary and rejects these raw
   captures with SOURCE_TIMESTAMP_BOUNDARY_MISMATCH. It does not parse/coerce the
   strings into Dates to manufacture admission. Approved Option B policy and
   production canonical files were not changed.

Therefore READY FOR ADVERSARIAL REVIEW remains inappropriate. The next decision
is how to resolve the demonstrated policy/source-boundary mismatch and the
surviving revision race without silently reinterpreting frozen V9.

## Closed and strengthened boundaries

- The two legacy acceptance functions unconditionally throw. The old in-process
  supervisor's acceptance function also unconditionally throws. Count summaries,
  row-structure validation and in-process diagnostic results are not qualification
  receipts. Existing corruption tests using the retired persistence API now assert
  fail-closed behavior; their old error labels are not claimed as new detections.
- operationSession owns comparison and authorization against privately captured
  state, rather than calling the now-disabled legacy persistence assertion.
- Node worker threads execute a fixed, reviewed operation registry. Expected answers
  remain in the parent. Parent-owned deadlines terminate actual synchronous loops
  and hanging workers; nonzero exit/error overrides reported observations.
  A clean exit is required before a successful receipt is issued. Worker environment
  is empty. This is event-loop/process-exit containment, not a hostile-code sandbox.
- Real frozen Health source is read and compiled in memory, solely as the SUT.
  Worker dispatch invokes its calculator with the independently authored input.
  Neither production source nor package files are edited. TypeScript is already
  installed; the missing optional tsx loader is not required or installed.
- Identity projection represents nonempty admitted maintenance items, next item,
  history, occurrence summaries, provenance/applicability, evidence, epoch and
  subject. Exact arrays, duplicate members, strings and explicit anchor states
  remain. A full hand-authored canonical envelope and Python-hashed golden preimage
  qualify the serializer without calling production identity helpers.
- The import audit rejects transitive SUT-tool access from reference roots.
  Filesystem/compiler/worker use is an explicit tooling trust boundary. The static
  scanner is not a sandbox. Its fixed Worker eval option is not general eval permission.

## Controls and mutation matrix

Worker controls: real infinite loop, hard exit, unresolved timer, thrown error,
nonzero exit after a reported result, observation without dispatch, missing
dispatch/assertion, explicit skip, forged receipt, cross-run receipt and wrong
expected answer. Only the parent issues per-case receipts.

Actual SUT mutations are exact-once source substitutions applied in memory:
engine/electrical weight swap; asymmetric confidence-weight swap; broken overall
coverage weighting; supported-category gate 3→2; coverage cap 90→100; round→floor;
owner provenance weight .4→1; removal of mileage from effective decay; removal of
conflict score penalty; and ignoring the evidence source-key deduplication key.
The numerical tests require an actual assertion mismatch, not an infrastructure
failure, to count a mutation as detected. See test output for each witness.

An initial gate mutant survived because unsupported coverage was too low to reach
the overall gate. The added witness supplies two supported categories and low-mass
owner evidence in the other categories. No frozen rule was changed.

## Still blocked / not claimed

1. The real database suite closes the earlier fixture-authorization and mocked-SQL
   gaps for its enumerated cases. It does not prove every possible query mutation
   or transaction interleaving safe. In particular, same-epoch revision drift
   survives the actual persistence guard.
2. Wrong-owner/epoch/subject/snapshot/deleted-actor and transfer-return cases now
   execute actual application/database boundaries. They do not excuse or override
   the surviving revision/generation case.
3. Identity input is the approved *admitted* envelope. It does not establish source
   decoder provenance, causal independence of opaque JSONB or authorization from
   raw rows. Raw metadata must not be coerced into admitted anchor/lineage form
   just to pass. Raw-to-admitted capture qualification is still required at the
   real loader boundary. That boundary now demonstrably disagrees with the
   normative direct-scalar Date assumption. The golden fixture is not proof of
   upstream admission, and the observed raw strings remain ineligible.
4. Isolated receipts qualify one registered operation/case. qualificationSession
   captures a complete required-ID plan, executes its fixed operations and binds
   aggregate acceptance to authentic session/generation receipts. Neither receipt
   certifies operations absent from its plan. Database operations are exercised
   by the separate real Vitest fixture, not that isolated numerical registry.
   There is no global
   Health remediation PASS, Stage-14 manifest or population allocation here.

No completion, commit, push, deployment or production activation is authorized by
passing these tests. The database-bound gaps prevent READY FOR ADVERSARIAL REVIEW.

## Final executed checks for this closure attempt

- `pnpm exec tsc -p src/test/healthV9Oracle/tsconfig.json`: exit 0.
- `NODE_ENV=test pnpm exec vitest run --no-cache src/test/healthV9Oracle`:
  **14 files / 178 tests passed, exit 0**, in one combined command.
  Includes unchanged K01–K12 and the import audit.
- All ten injected calculator mutants caused assertion mismatches, not crashes.
  Witnesses: weights→mutation-witness:0; confidence→mutation-witness:7;
  coverage→K02; gate→mutation-witness:6; cap→K04; rounding→K02;
  provenance→K05; decay→mutation-witness:3; conflict→K07;
  deduplication→mutation-witness:5.
- Protected Health files and package/workspace aggregate matched their baselines.
  Production, Phase 9, schema/migration and K01–K12 fixture diffs were empty.
- Disposable database and fixture motorcycles were created only after explicit
  authorization, and destroyed by the existing harness. No population,
  Stage-14 manifest or adversarial review was created/run. No
  commit/push/deployment/apply operation was performed.

The ten mutation witnesses qualify those ten concrete transformations only, not
all possible faults in their families. Passing checks do not close the real DB,
real authorization or raw-to-admitted identity capture gaps listed above.

### Exact executed test files

All paths below are relative to this directory:

| File | Tests |
|---|---:|
| statePersistence.test.ts | 11 |
| distinguishing.test.ts | 13 |
| mappingBoundary.test.ts | 25 |
| numerical.test.ts | 31 |
| operations.test.ts | 9 |
| foundation.test.ts | 11 |
| supervisor.test.ts | 7 |
| identity.test.ts | 6 |
| isolation.test.ts | 17 |
| fullIdentity.test.ts | 12 |
| qualification.test.ts | 8 |
| safeguards.test.ts | 5 |
| mutations.test.ts | 11 |
| databaseBoundary.test.ts | 12 |

Earlier unsuccessful runs are not passing evidence. Fixture corrections retained
the real source/applicability database constraint and handled the account deletion
route's 204 response. The actually-deleted actor receives 503 with the literal
garage-middleware error rather than 404; the operation still returns no Health
data and creates no snapshot. This is denial characterization, not approval of
the response semantics.

One parallel run exposed delivery of a worker error before an already-posted
dispatch message. isolation.ts now retains late dispatch diagnostics after a
terminal failure, without restoring acceptance or running a comparison. The
combined rerun above includes that change and passed all worker controls.

### Remaining bypass / unqualified paths

- Production calculateAndPersist → calculateAndPersistUnshared: the transaction
  does not fence same-epoch revision drift. The independent test precondition
  rejects the resulting state even when a forged expected value aliases it.
- identity.optionBIdentity accepts caller-declared admitted inputs and timestamp
  source tags. sourceAdmission rejects the actual raw scalar captures, but is not
  integrated into a full raw-row admission/lineage authority. A caller can still
  omit that check and serialize a claimed admitted envelope; this is not an
  upstream qualification receipt.
- qualificationSession.requirePass authenticates only its declared operation
  plan. The new real-database suite is not in its worker registry. Its receipts
  cannot certify database behavior, timestamp admission or complete remediation.
- Legacy requireQualificationPass, assertPersistence and requireSupervisedPass
  remain unconditionally fail-closed; no bypass through these entry points was
  observed by the executed controls. The import scanner is not a sandbox.

### Files changed in this disposable-database continuation

All five are under artifacts/api-server/src/test/healthV9Oracle/:

- databaseBoundary.test.ts — new real PostgreSQL/application boundary tests.
- sourceAdmission.ts — new non-coercing direct-timestamp admission predicate.
- importAudit.ts — narrow database-driver import permissions; sourceAdmission
  added to transitive reference roots.
- isolation.ts — preserve dispatch diagnostics after terminal failure.
- CLOSURE.md — this report.

### Protected hashes and git state

SHA-256 values match the supplied baseline:

| Protected file | SHA-256 |
|---|---|
| artifacts/api-server/src/lib/healthEngine.ts | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| artifacts/api-server/src/lib/healthEngine.test.ts | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| artifacts/api-server/src/routes/healthIntelligence.ts | `226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de` |
| artifacts/rahal/context/HealthContext.tsx | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| artifacts/rahal/lib/healthPhase9.ts | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

Package/workspace aggregate:
`e33d1fb570dfde3f5799a875e9264f145acf817424e2127ad70f3b46c3f64a05`.
Computed using git ls-files for package.json files, pnpm-lock.yaml,
pnpm-workspace.yaml and .npmrc, hashing each listed file then the hash listing.

HEAD remained `eeaf95609fcf0bbfbf8f4e8fe22fee1b93a293b6`. Working tree:
three modified tracked files (CLOSURE.md, importAudit.ts, isolation.ts) and two
untracked additions (databaseBoundary.test.ts, sourceAdmission.ts).
No changed path outside the oracle directory; git diff --check passed.

**Production changes: zero. Population execution: zero.** The final verification
created 15 disposable fixture motorcycles, not a Stage-14 population, and logged
DISPOSABLE_DATABASE_DESTROYED only after the harness drop completed. Existing
migrations were applied only to the disposable database; no migration file changed.
No Stage-14 manifest, production Option B activation, adversarial review,
agent-initiated commit, push, deployment, Main Version apply or task completion.
The task remains in progress.