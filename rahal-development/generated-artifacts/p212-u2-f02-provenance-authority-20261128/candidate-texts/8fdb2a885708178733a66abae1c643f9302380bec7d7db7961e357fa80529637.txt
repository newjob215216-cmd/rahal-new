# Health V9 — corrected candidate, review only

## Final status

**NOT READY FOR IMPLEMENTATION AUTHORIZATION.**

This is a proposed patch, not an installed implementation or qualification result. The fourteen requested corrections are represented in the candidate. Text inspection is not a compiler result, test result, native database attestation, or deployment approval. Native structural assumptions, cancellation/disposal guarantees, operator-controlled cutover, and the proposed temporal/availability contracts remain gates.

**No application, compilation, test execution, SQL, migration execution, Main change, workflow change, or qualification resumption was performed. Health and task #8 remain open.**

Only document assembly, source-text inspection, local file hashing, and non-applying `git diff --no-index` were used. All `b/` paths below refer to document copies under this review directory, not active application files.

## A. Corrected literal unified diff

- `corrected-implementation.patch`: the complete literal diff against protected current source.
- `health-history-subdiff.patch`: isolated before/after Health history handler.
- `a/`: copies of current baseline files.
- `b/`: full proposed file contents, including additions.
- `manifest.json`: patch SHA-256, baseline and final hashes, and preparation flags.

The full patch—not this report—is the authoritative proposed implementation. The preparation script does not import candidate modules, apply patches, invoke a compiler/test runner, connect to a database, or invoke migration workflows.

## Correction-by-correction source map

Regions are identified by exact functions/blocks so the references remain usable when source lines shift. The numbered source-reference appendix supplies generated line positions.

### 1. Corrupted generated history handler

- **File/region:** `b/artifacts/api-server/src/routes/healthIntelligence.ts`, `router.get("/motorcycles/:motorcycleId/health/history", ...)`; preparation script, exact replacement of the complete damaged block.
- **Before:** the generated parameter expression and response statement were spliced together, leaving `motorcyc ... napshots });`.
- **After:** a complete parameter expression, owned history call, explicit 404 branch and `res.json(history)`. A separately generated history-only subdiff permits direct inspection.
- **Why:** source corruption must be repaired deterministically, not by applying offsets after previous replacements.
- **Preserved:** current owner/current epoch filtering, response DTO helpers, historical interpretation, query-validation branches and bounded history size.
- **Still required:** authorized syntax/type checking and endpoint execution. Text inspection only establishes that the observed damaged fragment is absent and the replacement block is complete.

### 2. Actual producer receipt matching

- **Files/regions:** `healthPhaseExecutor.ts`, `protectedFrameReceipt`; `routes/maintenance.ts`, manufacturer-fact SELECT and parent/chunk joins; `routes/healthIntelligence.ts`, `loadHealthSourceFrame`.
- **Before:** receipt matching could require nonexistent query forms or aliases, creating false “missing producer” failures; generic flags did not prove which real loader supplied a value.
- **After:** the private collector checks the actual query prefixes and returned field names, required OIDs, bound scope values, array-vs-object mode, native raw timestamp type, collected row identity, and aggregate branch/value pairs. Source/version/chunk parentage and explicit original lineage/anchor references must resolve; unresolved references are not upgraded.
- **Why:** certificates must derive from the real producer and scoped read, not SQL added merely to match a detector.
- **Preserved:** the existing maintenance calculation and numerical Health mapping. Extra fact SELECT fields are admission-only; no new scoring input is introduced.
- **Still required:** real Drizzle/pg metadata and alias receipts for every producer, every aggregate branch, null/unknown lineage, and all applicable contexts. The producer table below is a static match, not an executed receipt.

| Real producer prefix / source | Returned descriptor or binding | Transformation retained |
|---|---|---|
| `select id, configuration_id, manufacturer` / `motorcycles` | `current_mileage` OID 1700; owner and bike parameters; frame-row equality | Existing `Number(current_mileage)` numerical input |
| `select id, started_at` / `motorcycle_ownerships` | `started_at` OID 1184 as raw text; owner and bike; current epoch row equality | Original epoch and exact producer timestamp identity |
| `select manufacturer, model, model_year` / `motorcycle_configurations` | Saved configuration parameter | Existing persisted configuration/context resolution |
| `select f.id as fact_id,` / `manufacturer_facts` | `value_json` OID 3802; exact seven context bindings; original fact IDs; version/chunk parents | Existing fact/maintenance adapter |
| `select fc.id as conflict_id,` / `manufacturer_fact_conflicts` | Actual conflict SELECT | Existing conflict handling |
| `select id, maintenance_rule_id,` / `maintenance_records` | `completed_at` OID 1184 as raw text; target parameter | Raw completion rows and existing metadata |
| `select id, completed_mileage, completed_at, verification` / `maintenance_records` | `completed_at` OID 1184 as raw text; target parameter | Existing direct service evidence and provenance mapping |
| `with rules(rule_key) as` | `numeric_anchor` and `legacy_anchor` OID 3802; target parameter | Numeric anchor, legacy anchor, or genuine no-anchor sentinel |
| `select event_type` / `motorcycle_history_events` | `event_type` OID 25; target; exact ordered safe event types | Existing warning/uncertainty mapping |

Receipt checks do not sandbox arbitrary trusted server code. Their security boundary is the closed production coordinator and its audited helpers; the candidate does not claim that exporting a function removes ambient authority from the entire Node process.

### 3. Protected collection admission

- **Files/regions:** `healthPhaseExecutor.ts`, private `contexts`, `establishProtectedCollection`, `assertProtectedCollectionDb`, `protectedFrameReceipt`; `healthLiveAdmission.ts`, `registerLiveFrame`, `admitLiveFrame`, private capture/computed registries.
- **Before:** caller-selected literals/branding could be mistaken for a protected collection or decoder certificate.
- **After:** only a privately registered ORM context, in an active permitted phase and exact detached owner/bike/instant scope, can register a live frame. Its actual SQL/field/value receipts and checked DateStyle support admission. Captures and detached calculations receive private WeakMap registrations; lookalike handles fail.
- **Why:** TypeScript brands and public object properties are not runtime authority.
- **Preserved:** Option B canonical material and the original unwrapped numerical input. A single detached `calculateHealth(capture.numericalInput())` supplies the result; current-phase admission is freshness validation, not a second numerical calculation.
- **Still required:** native decoder/source-scope qualification, forged-handle rejection, mutation/isolation tests and complete original-lineage coverage. The policy installer deliberately has no production bootstrap supplied here.

### 4. Transaction-control and budget bypasses

- **Files/regions:** `healthPhaseExecutor.ts`, `ownedHealthPhase`; `healthPhaseActions.ts`, frozen public capability.
- **Before:** a SQL-bearing capability could accept comments, multiple statements, terminal SQL or safety-setting changes.
- **After:** public methods are only fixed domain actions and lifecycle observations. They expose no ORM, client, query, execute, transaction or SQL callback. SQL and session safety controls remain closure-private. Strings supplied as calculated handles cannot issue SQL.
- **Why:** a token-prefix SQL filter is not a safe transaction boundary.
- **Preserved:** normal domain operations, existing numerical behavior and parameterized SQL.
- **Still required:** runtime enumeration/escape tests and a same-native-client checkout trace through the real helpers. No assertion that other unrelated server modules are sandboxed is made.

The legacy `calculateAndPersist(db, ...)` entry now validates the shared entry object **before** in-flight reuse. A supplied caller-owned ORM/transaction is rejected with `HEALTH_OWNED_COORDINATOR_REQUIRED`, rather than silently ignored. Existing route callers use the shared entry. Mapping-only oracle tests observe the source mapper explicitly and are not presented as admission qualification.

### 5. All terminal waits and transport uncertainty

- **File/region:** `healthPhaseExecutor.ts`, `bounded`, `run`, BEGIN/settings/body/precommit/COMMIT/ROLLBACK/catch/finally.
- **Before:** a delivery race could settle a wrapper while leaving its capability active, its provider promise unresolved, or an unbounded terminal wait.
- **After:** acquisition, BEGIN, settings, domain/body work, every query, COMMIT and ROLLBACK are subject to monotonic phase and operation budgets. Expiry closes the capability, requests destructive release and settles the owned wait; late acquisition is discarded. Unawaited/concurrent work closes the capability. Disposal exceptions are surfaced; late-disposal failure is reported.
- **Why:** “the timeout promise won” is not proof of cancellation or rollback.
- **Preserved:** actual SQLSTATE, acknowledged terminal classification and successful response only after acknowledged COMMIT and delivery checks.
- **Still required:** native provider evidence for release/physical close/server abort/pool eviction, timer behavior, lost acknowledgements, never-settling operations and pool queue removal. A synchronous provider `release()` that itself blocks the JS thread cannot be bounded by JS timers: that is an explicit provider qualification dependency, not a claimed guarantee.

`READ COMMITTED` is proposed with the complete protection set: preliminary metadata reads must not establish a stale repeatable-read snapshot before parent locking. The adequacy of the row/table/FK fences requires native qualification. Transaction-local TimeZone/DateStyle are pinned to UTC/ISO, then the actual DateStyle is checked; raw query and JSON lexemes are captured without post-read retagging. This session/identity policy needs approval and native verification.

### 6. Saved-context freshness with unchanged canonical items

- **Files/regions:** `healthLiveAdmission.ts`, `guard`, `assertCaptureCurrent`; `healthPhaseActions.ts`, `current`, before advisory lock/lookup.
- **Before:** equal canonical item bytes could overlook a saved configuration/context change when no current facts/items changed.
- **After:** compare exact canonical C0/C* bytes **and** a separate guard containing `configurationId`, the complete resolved context, and requested severe-use conditions, under the same owner/bike/exact instant.
- **Why:** empty/same item sets are not proof that the saved context stayed unchanged.
- **Preserved:** no generic revision in Option B; no new numerical input; no broad expansion of canonical identity; no historical context invention.
- **Still required:** no-fact configuration swaps, dimension-only changes, equivalent/changed request conditions, profile/config transitions, and generic-revision-only control. The guard is a current-operation freshness guard, not newly persisted historical context.

### 7. Authorization before child protection

- **File/region:** `healthProtection.ts`, `protectHealth`; `healthPhaseActions.ts`, `authorize`.
- **Before:** children could be locked before the target was established as an active motorcycle belonging to the principal.
- **After:** scoped root ownership/non-deletion is checked and locked first. A missing/foreign target returns without child-row protection. Required table/FK fences and principal/ownership/evidence/subscription locks follow.
- **Why:** an unauthorized target must not create target-child contention.
- **Preserved:** current entitlement reconciliation and current-owner-only visibility.
- **Still required:** native foreign-owner contention controls, transfer A→B/A→B→A, absent-row inserts, tombstones/corrections, parent locks, FK actions and competing ordinary writers. Initial planning/catalog locks are not represented as “zero database activity.”

### 8. HTTP semantics

- **Files/regions:** `healthPhaseExecutor.ts`, `domainCodes` and catch; `healthPhaseActions.ts`, `checkDelivery`; `routes/healthIntelligence.ts`, existing endpoint catches.
- **Before:** wrapping all phase errors could erase domain codes/classes and convert 400/409 into generic 503.
- **After:** after acknowledged rollback, retain known domain errors and attach non-enumerable phase metadata. Known entitlement expiry also retains the actual `GarageLockedError` after acknowledged COMMIT, with **COMMITTED**, not a fictional rollback.
- **Why:** transport failure must remain distinguishable from an established domain rejection.
- **Preserved:** the existing response bodies/code mappings below. Unknown transport/terminal outcomes do not pretend to be ordinary domain failures.
- **Still required:** real HTTP tests for each branch, including expiry during reads and delayed COMMIT acknowledgement.

| Condition | Proposed mapping |
|---|---|
| Missing/foreign target | Existing 404 `MOTORCYCLE_NOT_FOUND` |
| `CONFIGURATION_UNRESOLVED`, `CONFIGURATION_UNAVAILABLE` | Existing current-Health 409 |
| `INVALID_APPLICABILITY_CONTEXT`, `INVALID_SEVERE_USE_CONTEXT`, `UNSUPPORTED_SEVERE_USE_CONTEXT` | Existing current-Health 400 |
| History query-validation failures | Existing 400 branches; not new configuration calculation |
| Actual `GarageLockedError` / established expiry | Existing 423 `GARAGE_MOTORCYCLE_LOCKED` |
| Explicit recalculation quota exceeded | Existing 429 and retry behavior |
| Unqualified policy, admission/freshness/category/instant conflict, unsafe storage, native conflict or unknown transport outcome | Controlled existing generic 503 availability envelope; no response DTO released |

### 9. Express route/method recognition

- **Files/regions:** `healthRuntime.ts`, `isHealthRequest`; `app.ts`, `/api` bootstrap/ingress order; `middlewares/garageAccess.ts`, Health bypass; `middlewares/healthIngress.ts`.
- **Before:** path-only/case-sensitive recognition could misroute HEAD/case variants or create Health ingress activity for unsupported methods.
- **After:** mirror the default case-insensitive/non-strict router: GET/HEAD for current/categories/explanation/history; POST only for recalculate; optional trailing slash. Unsupported methods/extra suffixes do not enter Health ingress.
- **Why:** ingress must match actual supported routing, not a broader regex approximation.
- **Preserved:** non-Health middleware behavior and existing unsupported-method handling. “No Health ingress side effect” is not a claim that all pre-existing generic middleware is inert.
- **Still required:** real Express mount/path/case/HEAD/trailing-slash behavior, OPTIONS/DELETE/unsupported POST/GET recalculate and encoded-path edge cases. Any future strict/case-sensitive router configuration must change recognition in lockstep.

### 10. Rate-limit policy preservation

- **Files/regions:** `app.ts`, existing sensitive limiter selection; `middlewares/healthIngress.ts`; `routes/healthIntelligence.ts`, explicit recalculation reservations.
- **Before:** the prior candidate introduced a distributed Health quota not required by the existing contract.
- **After:** remove the new Health quota path; preserve the original limiter unchanged. Health ingress does only the scoped development bootstrap. Existing explicit recalculation limit remains unchanged.
- **Why:** closure recovery is not approval to introduce a quota policy.
- **Preserved:** the existing 5 explicit recalculation reservations per 60-second window, original ordering, existing limiter exclusions and unrelated endpoint limits.
- **Still required:** route/header/window controls against the baseline, quota reservation behavior and multiple server instances. A different future quota is a separate proposal, not part of this patch.

### 11. Temporal contracts — proposals requiring approval

- **Files/regions:** `healthPhaseActions.ts`, subscription horizon, `checkDelivery`, current lookup/insert exact-instant checks; `healthPhaseExecutor.ts`, pre/post-COMMIT delivery checks.
- **Before:** within-bucket identity reuse could return a result calculated at another exact instant; eligibility could expire during protected history reads/delivery.
- **After:** the request selects one exact millisecond instant; detached numerical evaluation and both admission phases use that instant. Fifteen-minute bucket identity remains unchanged. Reuse is allowed only if the persisted numerical evaluation instant is identical; otherwise return `HEALTH_EVALUATION_INSTANT_CONFLICT`, without rewriting history, changing the key or claiming score equivalence.
- **Why:** bucket equality does not imply equal time-dependent numerical output.
- **Preserved:** exact persisted result/time, frozen 9.0.0, existing bucket definition and immutable old snapshots.
- **Still required:** policy approval and tests at same/different milliseconds, bucket boundary, recency thresholds, concurrent winners and subscription expiry.

**Availability consequence:** once an identity has a snapshot, another instant in that same bucket can receive controlled 503 until its identity changes or a later bucket applies. This is deliberately disclosed; it is not an approved product contract or silently substituted behavior.

Subscription-only access records the effective active subscription expiry horizon under protected rows and checks it before COMMIT and after acknowledged COMMIT. Expired access withholds the DTO. A known post-COMMIT expiry retains **COMMITTED** phase metadata. Successful read authorization linearizes at acknowledged COMMIT; a later revocation does not retroactively cancel a completed authorized read. Absolute cancellation of all in-flight/previously completed responses is not claimed.

### 12. Fixtures and test repair

- **Files/regions:** `healthRuntime.integration.test.ts`, per-test setup/teardown, fixture factories and named tests; `healthPhaseExecutor.test.ts`, closed protocol fixtures; `test/healthV9Oracle/mappingBoundary.test.ts`, SUT-only observation seam.
- **Before:** wrong garage column/verification assumptions, reused checksums/population, invalid correction data, arbitrary-error acceptance and non-native rollback/commit claims could create false passes.
- **After:** one disposable native database/module/principal population per test; enforced billing capacity and explicitly checked `SUBSCRIPTION_ONLY`; actual `garage_access_type`; UUID-derived checksums; valid `correction_reason`; `workshop_verified`; exact reached barriers and exact failure class/cause. The migration fixture, if authorized later, uses a single leased client. Third-category failure violates a real native score check after two successful category writes. Lost-ack and never-commit fixtures distinguish actual fake-driver committed state while both correctly report UNKNOWN.
- **Why:** tests must fail for the intended contract violation, not any unrelated exception.
- **Preserved:** independent expected mappings/numerical oracles; mapping-only mocks are explicitly not provenance/qualification evidence.
- **Still required:** execution of all proposed suites, baseline regression oracles and independent scored/numerical equivalence campaigns. No test count/pass total is asserted.

Protocol fixtures model native codes and transport states but **are not native PostgreSQL qualification**. Native conflict tests are labeled bounded controlled failures, not blanket product PASS. State observation follows release of intentionally held maintenance/index locks, because even an ordinary COUNT query can otherwise block in planning.

### 13. Unused alternate timestamp implementation

- **Removed from proposed patch:** `lib/healthTimestampCell.ts`, `lib/healthTimestampCell.test.ts` under the API server.
- **Replacement regions:** actual `healthLiveAdmission.ts` and its private collector; `healthAdmission.test.ts`; real producer-fault tests in `healthRuntime.integration.test.ts`.
- **Before:** a disconnected helper/test could pass without exercising production admission.
- **After:** test unprotected registration/forged computed handles against production admission; test genuine raw/JSON/synthetic sources and deliberate native descriptor/decoded-Date faults. The approved legacy decoded-Date fixture is explicitly only a representation fixture, not a live source certificate.
- **Why:** an alternate unused implementation provides no assurance about the live path.
- **Preserved:** approved producer distinctions, exact source precision, actual no-anchor sentinel and no relabeling of decoded Dates as raw-query text.
- **Still required:** every producer combination and schema/decoder edge case against the real provider.

### 14. Structural readiness and immutability

- **File/region:** `healthProtection.ts`, ordered FK metadata and `assertCanonicalStorage`; `healthRuntime.integration.test.ts`, native UPDATE/DELETE mutation controls.
- **Before:** substring checks could accept wrong keys/predicates, a permissive check, a disabled/wrong trigger or reordered composite FK columns.
- **After:** exact ordered keys/parents/schema/non-deferrability/validation/enabled FK triggers; canonical column type/non-null/no-default; exact valid/ready unique btree keys and predicates; absence of unexpected unique indexes; exact validated format checks; enabled unconditional BEFORE ROW UPDATE **and** DELETE trigger, expected function/schema/language/body/signature/security/configuration.
- **Why:** names or substrings alone do not establish the protection needed for snapshot correctness.
- **Preserved:** the established immutability function and its authorized purge convention, old historical rows and the explicit format namespace.
- **Still required:** actual PostgreSQL deparser output/types, four-FK-trigger assumption, ordered arrays, all metadata counterexamples, disabled trigger controls and native behavior for both tables/both mutation operations. Text comparison may fail closed on a semantically equivalent unsupported provider representation; that compatibility is not yet qualified.

## B. Corrected changed-file list

The exact nineteen-path list is in `changed-files.txt` and `manifest.json`. It includes the app/garage ingress integration, canonical schema/encoder adaptation, private admission/coordinator/actions/protection/runtime, actual maintenance loader adjustments, four test files, two proposed migrations and the declarative Health identity-format schema change.

No calculator, AI, subscription implementation, UI, odometer authority or component wear file is proposed for modification.

## C. Corrected migration list

1. `lib/db/migrations/0064_health_identity_format_additive.sql`
2. `lib/db/migrations/0065_health_identity_format_cutover.sql`

Both remain **proposed SQL only**. Additive default LEGACY and explicit format validation are separate from the operator-controlled namespace/index cutover and default removal. No existing snapshot is recalculated or relabeled canonical. Neither migration was run or activated in the migration journal. A later authorized orchestrator must demonstrate exact journal ordering, locking/budgets and rollback compatibility; no `schema push` assumption is used.

## D. Corrected test list

- `artifacts/api-server/src/lib/healthPhaseExecutor.test.ts`
- `artifacts/api-server/src/lib/healthRuntime.integration.test.ts`
- `artifacts/api-server/src/lib/healthAdmission.test.ts`
- `artifacts/api-server/src/test/healthV9Oracle/mappingBoundary.test.ts`

All are proposed, uncompiled and unexecuted. Coverage intentions: producer branches/mixed producers, raw timestamp precision and decoded-Date rejection, private admission, exact scope/context freshness, lifecycle/ownership barriers, classification rollback, partial categories, subscription-only history, expiry, exact-instant conflicts, generic revision control, unauthorized child-lock control, native conflicts, same-client/no-pool-escape, routing/method controls, both-table UPDATE/DELETE immutability, terminal hangs and commit acknowledgement ambiguity.

This list does not claim completion of full native deadlock/serialization/stress qualification, 100+ multi-year simulations, old/new rollout controls or every migration fault injection.

## E. Removed files/behavior

- Prior unused `artifacts/api-server/src/lib/healthTimestampCell.ts`.
- Prior unused `artifacts/api-server/src/lib/healthTimestampCell.test.ts`.
- New distributed Health quota from the prior candidate; **not** the pre-existing sensitive limiter or explicit recalculation quota.
- Public SQL-bearing phase interface/token-prefix filtering.
- Malformed generated history fragment and abandoned source imports/helpers.
- Faux admission flags as a substitute for real protected collector registration.

These are exclusions/removals from the proposed patch, not deletions of active protected files.

## F. Remaining unresolved runtime requirements

1. Authorized syntax/type/module-cycle checks and full baseline/proposed test execution. Static inspection cannot substitute for them.
2. Real per-producer field/OID/row-mode/decoder/timezone/DateStyle and parent-lineage receipts across all loader branches; scoped receipt and no-pool-escape proof.
3. Native acquisition/queue/late-client disposal, BEGIN/settings/query/COMMIT/ROLLBACK deadline and physical cancellation/abort/pool reuse qualification. Delayed ACK and no ACK remain distinct from server transaction facts.
4. Exact metadata/deparser/type compatibility and FK/absent-row protection, including active ownership insertion, evidence insertion, self-referential corrections, entitlement writes and transfer races.
5. Lock graph qualification with ordinary application writers and maintenance/index activity: victim selection, actual 55P03/40P01/40001/57014/25P02 behavior, phase rollback, real helper writes and a non-Health writer's continued progress.
6. Authoritative category atomicity/reuse verification and independent numerical/DTO equivalence, scored fixtures, stress/multi-year and cross-client runs.
7. Real HTTP/domain/ingress/quota compatibility, including unsupported methods and exact mount behavior.
8. Approval of the same-exact-instant reuse/availability contract, transaction-local timestamp policy, strict unresolved-lineage failure behavior and entitlement/read linearization contract.
9. Operator-controlled migration orchestration, old-binary drain/exclusion, compatible rollback binary, explicit identity format writes, pool drain and production bootstrap.

No unresolved requirement is described as a passing test or a completed gate.

## G. Exact deployment/provider dependencies

- Existing active DB wiring: `lib/db/src/index.ts` uses a node-postgres `Pool` from `DATABASE_URL` and Drizzle. No secret values were inspected or included.
- Candidate decoder/profile contract pins `drizzle-orm@0.45.2/pg@8.22.0:raw-query-text`. Installation requires a trusted verifier and positive validated budgets; there is **no production policy installer/bootstrap** in this patch. Without one, Health fails closed.
- PostgreSQL/provider/role must support and be qualified for transaction-local lock/statement/idle controls, TimeZone/DateStyle, the catalog queries, ordered metadata arrays, NOWAIT row/table locks, advisory transaction locks, the specified partial-index conflict target and exact immutable-trigger semantics.
- Provider/driver must guarantee that release/destruction is nonblocking, removes unsafe clients from reuse and eventually closes/aborts server work. `release(true)` is not claimed to be acknowledged SQL ROLLBACK.
- Budgets, acquisition/delivery bounds, TLS/proxy/session transport behavior, server version and deparser representation need receipts from the **actual deployment transport**. A client endpoint is not proof of a particular backend listener topology.
- Existing app writers must satisfy the audited parent/FK/fence contract. ROW EXCLUSIVE does not by itself prevent every ordinary child insert; the required parent locks and verified immediate FKs are part of the proposal.
- There is no trusted workspace maintenance-exclusion gateway. Infrastructure/deployment exclusion remains a blocker; bounded fail-safe behavior is the proposed alternative to qualify, not a claim that all maintenance is excluded.
- Additive/cutover operations must be separately authorized and executed with qualified budgets. Every old writer/binary must be drained or excluded before dropping the legacy default/index contract. A shared DB credential/custom flag is not that proof.

No provider, production URL, deployment switch, schema deployment or restart was guessed or performed.

## H. Protected-file preservation proof

`manifest.json` records **1,775** protected tracked non-document/non-upload/non-memory files, each with before/after SHA-256, reconciled to the preceding complete-review baseline. The modified protected-file list is empty; tracked `git diff --name-only` is empty. That proves preparation did not modify those protected files; it is not runtime correctness evidence.

Unchanged calculator SHA-256:

`38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b`

The manifest includes the exact final patch hash and flags `candidateImported`, `compiled`, `testsExecuted`, `sqlExecuted`, `migrationsExecuted`, `qualified`, `applied`, all false. The only created/updated artifacts are review documents/candidate copies. No protected-file deletion or working application change was made.

## I. Decision

**NOT READY FOR IMPLEMENTATION AUTHORIZATION.**

Review the literal candidate and explicitly approve or reject the proposed temporal/availability/session/lineage contracts first. Any subsequent compilation, disposable-native execution, SQL/migration work or implementation requires separate authorization. This delivery does not mark Health or task #8 complete.