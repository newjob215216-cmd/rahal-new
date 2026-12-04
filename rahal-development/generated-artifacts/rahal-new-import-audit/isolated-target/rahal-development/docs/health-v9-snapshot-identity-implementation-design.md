# Health V9 Snapshot Identity — Implementation Design

**IMPLEMENTATION DESIGN BLOCKED**

Canonical representation reference (2026-10-03): [Canonical representation adjudication](health-v9-snapshot-identity-canonical-representation-adjudication.md) is BLOCKED on the runtime calculationMetadata inventory, raw timestamp precision/range and authoritative producer ordering. Literal cross-runtime fixtures do not implement a serializer. The closed maintenance leaf decisions remain unchanged; no other part of this design is rewritten.

Leaf adjudication reference (2026-10-03): [Maintenance identity adjudication](health-v9-maintenance-identity-adjudication.md) resolves the scoped metadata question: sourceTitle/performedWork are P and excluded; raw completion provenance/evidenceTier are H, retained in maintenance records but not added to V9 identity; sourceChunkId is H and retained; verification/item.label are R and retained. It also corrects this document's broad hash-inclusion premise: Health uses calculationHistory, which omits raw completion provenance/evidenceTier. See that report for evidence and limits; this reference does not rewrite the design or resolve its other blockers.

Design-only deliverable, 2026-10-03. Governing brief: `attached_assets/Pasted-RAHAL-HEALTH-V9-SNAPSHOT-IDENTITY-NEXT-SINGLE-GATE-IMPL_1791007814328.txt`.

Option B in `health-v9-snapshot-identity-policy.md` is approved. The design below recommends a deterministic, versioned identity and a proof-based legacy bridge, but **does not choose a migration or authorize implementation**. Blocking decisions are the legacy no-proof transition, treatment of incidental nested maintenance fields, and durable cross-format convergence/rollout coordination. The document specifies safe handling rather than concealing these decisions with fallback behavior.

All described new mechanisms are proposals, not implemented features. Source paths beginning `src/` below are relative to `artifacts/api-server/`.

## 1. Final logical identity model

Separate four concepts:

| Concept | Definition and disposition |
|---|---|
| Motorcycle/profile revision | Existing generic command/sync concurrency counter. Remains on the motorcycle and continues incrementing. Not an independent Health identity input. |
| Canonical Health identity | Motorcycle scope plus admitted canonical Health state and approved epoch/time/version boundaries. Equality is independent of cosmetic revision count. |
| Authorization identity | Authenticated principal, currently accessible motorcycle, current owner/epoch, deletion/lock/lifecycle state and existing lock discipline. Evaluated independently on every reuse/write. |
| Persisted fingerprint | Encoded, domain-separated digest of the logical canonical identity. Not an access token or evidence of equivalence to an unrelated legacy digest. |

**Exact proposed logical envelope**, expressed as a data specification rather than executable code:

| Member | Logical value |
|---|---|
| identityFormat | Explicit discriminator for this canonical encoding; proposed label `health-v9-option-b-1`, not a calculation version |
| motorcycleId | Existing stable motorcycle scope |
| calculationVersion | Actual server V9 calculation version, currently `9.0.0` |
| ownership.epoch | Captured current ownership-row ID |
| ownership.startedAt | Captured ownership start instant |
| utcTimeBucket | Existing floor-to-900,000-ms bucket, UTC |
| motorcycle.currentMileage | Admitted loaded mileage, with representation contract resolved in §3 |
| maintenance | Defined maintenance projection, every current serialized field accounted for in §2; omit only volatile root asOf and the explicitly rejected generic revision dependency |
| safeEvidence | Existing ordered projection: id, sourceKey, category, provenance, health, recordedAt, recordedMileage |
| safeHistory | Existing ordered list of active event types after the existing tombstone/correction composition and 200-row bound |

This envelope deliberately preserves more than calculator numeric arguments. No new photo, AI, subscription, owner-name, locale or storage field is added. Including motorcycle scope inside the new envelope formalizes the existing database/query scope, not a new scoring input.

The logical envelope is final as a proposed structure; **the maintenance leaf eligibility and numeric representation blockers prevent declaring its wire encoding implementation-ready**. Unknown leaf decisions are not silently filled with an arbitrary default. The first format must be frozen only after those decisions.

## 2. Field classification table

Source inventory: `src/routes/healthIntelligence.ts:80–159`; maintenance types and output construction in `src/lib/maintenanceEngine.ts:1–115,202–355`; loader in `src/routes/maintenance.ts:60–138`.

Classes: **R** REQUIRED Health identity; **A** AUTHORIZATION ONLY; **P** PRESENTATION/PROFILE ONLY; **H** HISTORICAL CONTEXT; **T** CALCULATION-TIME CONTEXT; **U** UNKNOWN / NEEDS POLICY. A field can have both identity and authorization roles; neither replaces the other.

| Existing field/path | Class | Future treatment / reason |
|---|---|---|
| Motorcycle ID | R+A+H | Preserve stable scope; does not authorize by itself |
| Motorcycle revision | P / command concurrency | Exclude independent identity effect; keep original command/sync behavior |
| Current owner ID | A | Preserve current-owner checks; epoch scopes identity; do not add owner profile data to hash |
| Deleted/locked/access state | A | Deny according to existing rules, never infer permission from fingerprint |
| Image URL, asset path, nickname, profile updatedAt | P | Do not admit; unchanged canonical Health state must converge |
| Ownership epoch and startedAt | R+A+H | Preserve captured boundary and final epoch validation |
| Calculation version | R+H | Preserve actual version, not an invented scoring revision |
| Full asOf used by calculator | T | Still calculate with captured actual asOf; do not replace with bucket start |
| utcTimeBucket | R+T | Preserve existing 15-minute bucket identity |
| Maintenance root asOf | T | Excluded from fingerprint today; remains excluded |
| Motorcycle/maintenance currentMileage | R | Preserve actual admitted mileage; not user display-unit conversions |
| Saved manufacturer/model/year/engine/variant/market/language | R upstream | Preserve existing applicability effects through maintenance/evidence; no new independent raw context fields without approval |
| Request variant/market/language | P / validated view context | Do not let these replace saved applicability or supply missing historical context |
| Severe-use conditions | R upstream | Preserve actual effects on maintenance; do not add unsupported regional inputs |
| maintenance.status, knowledgeStatus | R | Preserve evidence sufficiency/conflict interpretation |
| maintenance.items, nextMaintenance | R container | Retain current item sequence and full admitted item projection; do not deduplicate nextMaintenance silently |
| maintenance.breakIn.active, endpointMileage, eventKey | R | Preserve current break-in/occurrence state |
| maintenance.warningThresholds | R | Preserve ordered thresholds |
| maintenance.conflicts: conflictId, factId, conflictingFactId, conflictType, status | R | Preserve present conflict context and order |
| maintenance.discrepancies: ruleKey, factId, conflictingFactId, sourceId, conflictingSourceId, sourceVersionId, conflictingSourceVersionId, type | R | Preserve independent-source disagreement identity |
| Item ruleId, ruleKey, eventKey | R | Preserve rule/occurrence identity |
| Item item.key, item.label, serviceGroup | R currently | Label/group participate in Health category mapping; do not discard as merely localized display text |
| Item action, status | R | Preserve admitted maintenance state |
| Item dueMileage, dueDate, remainingKm, remainingDays, warningThreshold, timeWarningThresholdDays, dueBasis, nextBy | R+T where applicable | Preserve derived due-state values, not only status; retain current time semantics |
| Item breakIn, oneTime, severeUseApplied, supportedSevereUseConditions | R | Preserve current rule/severe-use state and array order |
| Item provenance.factId, sourceId, sourceVersionId, sourceChunkId, verificationState, applicability tuple | R+H | Preserve source identity/applicability and absent/null distinctions |
| Item provenance.sourceTitle | U | Present in current hashed maintenance object; no demonstrated physical influence from title alone. Do not silently remove it or declare it newly approved canonical truth |
| maintenance.history / item.lastCompletion.id, ruleId, ruleKey, eventKey, completedMileage, completedAt, verification | R+H | Preserve admitted completion identity, timing, occurrence and verification |
| Completion calculationMetadata.interval.dueMileage/dueDate, resetPolicy; occurrenceSummary.legacyCount/numericCount/numericDistinct/numericMin/numericMax/malformedCount/duplicateCount | R | Preserve occurrence validation/reset semantics wherever emitted |
| Completion performedWork, provenance, evidenceTier | U, with historical/evidence significance | These can be present in the hashed maintenance object even where Health's adapter uses verification instead. Leaf retention/removal must be adjudicated; never silently promote an evidence tier into verified authority |
| safeEvidence.id/sourceKey/category/provenance/health/recordedAt/recordedMileage | R | Preserve exact current selected projection and sequence |
| Evidence mileageRelevant and positive/negative/warning fields | R computation, derived identity effect | Currently not separate members of safeEvidence; preserve unchanged adapter derivation under V9, do not add new hash dimensions casually |
| safeHistory event_type sequence | R | Preserve existing composition/order/duplicates, including types beyond DAMAGE/INCIDENT; narrowing to warnings requires separate justification |
| Calculated conflicts/warnings/uncertaintyEvents | R computation, derived identity effect | Preserve derivation from admitted maintenance/history, not independently synthesized data |
| Snapshot calculatedAt, createdAt, stored factors/scores/categories/source_references | H | Stored output/interpretation; never use equal output or latest date as identity proof |
| Missing original snapshot configuration context | H+U | Remains absent; never synthesize from current motorcycle or request |
| Schema/type fields not emitted into the current hash | Upstream only | Rule schemaVersion, interval settings, source-version precedence and similar loader inputs retain existing derived effects; do not append raw database rows as new hash inputs |

This inventories the current identity projection and nested maintenance shape, not every database column. New/unrecognized serialized fields must fail schema validation during development and block format activation until classified. U fields are blockers, not permission to mutate production or silently drop them.

## 3. Fingerprint design

Current representation (`src/routes/healthIntelligence.ts:47,149–159`) is SHA-256 of JavaScript JSON.stringify with insertion-ordered object properties. Optional object properties with undefined disappear; Date values serialize to ISO strings. Array order is preserved. Existing legacy bytes must never be retrospectively canonicalized.

**Proposed new encoding:**

- Retain SHA-256; explicitly domain-separate the identity format in the preimage. Proposed fingerprint storage representation is a format prefix plus lowercase digest, subject to compatibility approval. Do not disguise a new serializer as the legacy format.
- Validate the entire envelope against a closed field/type inventory. Serialize UTF-8 canonical JSON with recursively lexicographically sorted object keys. All defined keys here are ASCII; do not use locale-dependent sorting.
- Preserve arrays exactly in the existing loader/calculator output sequence. Do not sort provenance, evidence, history, conflicts or maintenance to obtain convenient equality. Sorting/deduplication could change V9 semantics or selection boundaries.
- Preserve strings byte-for-byte after existing loader transformations. No new trimming, case folding or Unicode normalization. Saved literal UNKNOWN remains a literal value, not a missing-value replacement.
- Preserve optional absence versus explicit null. Do not emit a synthetic UNKNOWN. JavaScript undefined is not a wire value: omit only schema-declared optional absent fields; unexpected undefined is an error. Never stringify it as text.
- Require finite numeric values. Do not round, clamp or silently turn nonfinite values into null. Reject unsupported unsafe precision rather than aliasing distinct values. Decimal versus binary-number and negative-zero treatment need a fixed compatibility decision and fixtures before activation.
- The present hash may contain a PostgreSQL numeric string for raw bike mileage while calculation uses Number. Choose one **explicit** future representation after inspecting all supported driver values; do not silently equate strings/numbers. This is a format blocker, not a scoring change.
- Normalize schema-declared instants to their existing admitted UTC millisecond ISO representation; do not truncate unknown higher precision or reinterpret timezone-less values. Preserve date-only maintenance fields as date-only values where that is the current type. Invalid or ambiguous timestamps block identity creation.
- Bucket is exactly the existing UTC 900,000-ms floor of captured asOf. Exact asOf still reaches calculation. Maintenance derived values can change identity within a bucket if V9 changes them; do not promise that a bucket alone freezes every input.
- Preserve actual calculation version and ownership epoch/start. Identity format is separate from calculation version; no V9 version bump is selected here.

Determinism is conditional on identical admitted ordered input. Existing ordering must be retained, including service records ordered completedAt/id descending, active history ordered createdAt/id descending and maintenance's existing rule/status ordering. Locale-dependent ordering already inside maintenance must be characterized before claiming cross-runtime determinism; the identity serializer must not independently reorder it.

Required future encoding fixtures: absent/null/UNKNOWN distinctions; number/string/precision limits; Date/string inputs; equal instants; ordered evidence duplicates; conflict and provenance permutations; source-title/work-text adjudication; exact bucket edges; runtime/ICU variation. No encoder is created in this gate.

## 4. Legacy compatibility strategy

Old fingerprints and rows are immutable. Define a **proof bridge** as a future durable association from an approved canonical identity to a specific existing snapshot, justified by exact contemporaneous identity evidence—not by its output. Persistence of such a bridge requires a later migration/storage decision.

| Case | Safe handling |
|---|---|
| A. Exact legacy match | From the current captured state, compute the unchanged legacy request-candidate fingerprint and query exact motorcycle/version/epoch match under the existing final access lock. This is normal current-state lookup, not rewriting/reconstructing a historical fingerprint. It can support a bridge only if every new identity dimension is provably represented by the legacy preimage and representation is unambiguous. |
| B. Provable canonical equivalence | Accept a previously recorded, immutable, validated bridge or a trusted contemporaneous full-input proof with the same scope/epoch/version/bucket. Verify target existence and immutability. Never create proof from visible result equality. |
| C. Insufficient proof | No guessed revision, old-context substitution, reverse hash or latest-row fallback. If a valid future-format match exists, reuse it. Otherwise the no-proof cutover behavior remains an explicit blocking decision; do not invent a universal baseline-write exception. |
| D. Conflicting legacy/future identities | If equally authoritative proofs target inconsistent canonical inputs/results, do not select by time/ID. Fail closed with operational diagnostics and preserve rows. Multiple identical valid result-equivalent historical rows may remain; a unique bridge winner must be transactionally chosen, not retroactively merged. |
| E. Same result, distinct legitimate identity | Keep separate epoch/time/version/evidence identities. Equality of scores/categories is irrelevant as proof. |
| F. Old revision-derived versus future identity | A live exact legacy match or saved proof can associate them without changing the old fingerprint. A cosmetic mutation after the old capture may destroy exact-match availability; historical revision guessing is forbidden. Without proof, case C applies. |

Recomputing today's result is not proof of the original input set. V9 rows do not preserve a complete original context manifest. A bridge must not claim an absent context was explicit UNKNOWN. Old calculatedAt remains unchanged when reused; the caller can show refresh time separately without rewriting history.

A bridge is necessary only if approved rollout requires continued cross-format reuse of proven legacy snapshots without appending a duplicate future-format row. It is a recommendation, not a selected schema.

## 5. Identity-format analysis

| Approach | Safety/backward compatibility | Complexity/duplicates | Rollback/concurrency | API/history semantics |
|---|---|---|---|---|
| A. One existing format forever | Literally retaining the legacy preimage violates Option B. Silently changing the preimage while keeping an indistinguishable format obscures semantics | Lowest schema work, highest ambiguity; hash uniqueness does not dedup logically equivalent old/new keys | Legacy rollback recreates cosmetic identities; mixed writers can duplicate | Wire DTO may stay stable, but historical format cannot be reliably identified |
| B. Versioned identity encoding | Explicitly distinguishes semantics while preserving old bytes; preferred foundation | Encoder/format registry work; does not itself prove legacy equivalence | Compatible reader needed before writes; old writers still duplicate | Keep calculationVersion 9.0.0 separate; fingerprint is private today; history remains unmodified |
| C. Sidecar identity mapping | Can point a canonical identity to a proven old immutable row without rewriting it | Requires future storage/uniqueness/proof/purge decision; avoids duplicates for proven mappings, cannot fill missing evidence | Requires transactional uniqueness under existing locks and compatibility-aware rollback | No required wire change; mapping must preserve epoch and not fabricate historical context |
| D. Dual-read/single-write transition | Read future identity first and exact legacy/proof candidates only; write one new format after activation | Moderate/high compatibility work; without mapping/coordination duplicates remain possible | Safe only when all Health writers honor the same active format/protocol | Existing history displays both formats as stored; no score-based merging |

**Recommendation:** B plus D; add C only if approved legacy reuse/convergence requirements require it. Do not choose a migration until no-proof behavior and mapping requirements are settled. None of the four alone solves mixed legacy writers, missing historical preimages and rollback.

## 6. Lookup/convergence design

Retain calculation-before-lookup. No optimization is justified merely by unchanged photo state.

Proposed operation sequence:

1. Execute the existing authenticated maintenance/context load and capture one asOf, current ownership identity and approved inputs.
2. Run actual maintenance and V9 calculation unchanged. Preserve original ordered projections.
3. Validate/classify the admitted identity, canonicalize the chosen format, hash it; also compute a current legacy request-candidate only where the approved transition permits that proof.
4. Enter **the existing owner-locked final authorization transaction**. Require accessible nondeleted/unlocked motorcycle and the same current ownership epoch; reject exactly as existing semantics require.
5. Lookup exact future-format identity and validated bridge in that scope. Any applicable legacy candidate must match exactly and satisfy the proof requirements in §4.
6. If a valid match exists, return the saved immutable result/category rows, preserving its original calculatedAt. Do not replace it with the freshly computed candidate just because time advanced within the same approved identity.
7. If no match exists and approved canonical inputs genuinely establish a new identity, insert one snapshot and its category rows atomically, subject to the chosen cutover policy. If the issue is unprovable legacy equivalence rather than a demonstrated new identity, apply the approved no-proof rule; until decided, activation is blocked.
8. Concurrent requests for the same future key use the existing unique constraint conflict/winner path. If a bridge is selected, bridge insertion and target selection require corresponding transactional uniqueness. Losers read the verified winner; they do not append result-equivalent alternatives.
9. Preserve current response projection and rate-limit/coalescing semantics pending their dedicated regression evidence.

In-flight coalescing at `src/routes/healthIntelligence.ts:209–222` is keyed by owner/motorcycle/request view dimensions, not persisted fingerprint or ownership epoch. Do not treat this process-local promise map as a global identity lock. Its existing behavior across mutations must be characterized; no redesign is authorized.

Stale *authorization* is rejected. A concurrent legitimate evidence mutation during an earlier captured calculation is a separate existing capture-consistency issue: current generic revision is not a final authorization check. Option B must preserve existing behavior until a different consistency contract is approved. Do not secretly add “revision must not change” rejection, which would reintroduce cosmetic coupling.

## 7. Authorization interaction

Hard boundary: `src/routes/healthIntelligence.ts:173–207`, existing `lockGarageOwner`, `resolveAccessibleMotorcycle` and current ownership-row comparison, with both read and insertion within that transaction.

Design argument:

- Removing a hash member grants no permission because access does not derive from that hash.
- Every exact match, bridge target and insert remains behind the same owner/epoch/lifecycle checks.
- Transfer/deletion committed before the final lock causes the existing rejection, not fallback to a matching old result.
- Transfer away/back with the same owner still changes epoch; owner equality alone cannot authorize reuse.
- The lock remains held through lookup/target resolution/insert/return selection, preserving the repaired check/use boundary.
- Missing bridge target or failed access never becomes “try the newest snapshot.”

Required future proofs retain cached/cold transfer/deletion, stale epoch, new-owner access and concurrent identical requests. These are proposed regression requirements, not reruns or new authorization implementation in this gate.

## 8. Mobile/cache/history/Passport impact

| Consumer | Current trace | Proposed impact/constraint |
|---|---|---|
| HealthContext | `artifacts/rahal/context/HealthContext.tsx:35–195`: refresh/recalculate store returned snapshot plus cachedAt, stale flag; identity generation and cleanup epoch guard account changes | Reused snapshots may retain calculatedAt while cachedAt advances. Do not fabricate a new calculation time or drop account cleanup guards |
| HealthPhase9 helper | `artifacts/rahal/lib/healthPhase9.ts`: shouldRefreshHealth uses missing/stale state; merge and hydrate check motorcycle ID; hydration marks saved entries stale; view params built separately | No inspected helper requires a new snapshot for every motorcycle revision. Hydration does not validate calculation version; do not claim it provides an identity-format compatibility guard. Preserve existing stale-refresh and motorcycle-scope checks |
| Health screen | `artifacts/rahal/app/health/[bikeId]/index.tsx:65–75,161,212`: refresh missing/stale cache, load history on snapshot, show calculatedAt and saved history dates | Equal returned data still follows normal refresh. Counts can grow less often. Do not treat unchanged calculatedAt as failed refresh |
| History API | `src/routes/healthIntelligence.ts:302–339`: current-epoch saved rows ordered calculatedAt/id descending, bounded count | Keep all old duplicates. Do not filter old formats or merge by score. New format need not change DTO shape |
| Passport | `src/routes/healthIntelligence.ts:225–252`: latest persisted row in current epoch; no calculation | Latest-row selection is a **presentation projection**, not canonical reuse proof. Leave read-only and epoch-filtered; analyze how mixed-format rows affect its displayed date |

No revision-to-new-snapshot requirement was found in these inspected direct consumers. This is not a claim that every external client has been inspected. Stale mobile clients can continue consuming the existing DTO (fingerprints/snapshot IDs are not exposed there), but server compatibility and error behavior still need regression testing. Client changes are not authorized.

## 9. Sync/profile impact

Photo attach/replace (`src/routes/garage.ts:602–653`), removal (`662–708`) and nickname/profile PATCH (`458–508`) retain existing command receipts, expectedRevision checks, revision increment, profile events and sync publication.

The new Health extractor simply does not use the generic counter as an independent identity dimension. This proves conceptual separation without altering those commands:

- A successful photo/profile mutation can still advance generic revision.
- An unchanged canonical Health state then matches the same Health identity.
- A mileage, applicability or legitimate evidence effect still changes its admitted identity, regardless of whether the generic revision changes.
- Command replay and consumed upload-claim rejection remain unchanged.

Other profile commands must be classified by their actual effects, not endpoint name. Saved configuration changes can alter applicability and are not automatically cosmetic. No client-provided “cosmetic” flag is trusted.

## 10. Mixed-change matrix

For every row: preserve existing historical rows/fingerprints; apply current-owner, epoch and lifecycle checks under the final lock. “Reuse” requires a matching proved valid identity in the applicable encoding/transition regime.

| Scenario | Canonical identity | Reuse/new row | Additional boundary |
|---|---|---|---|
| 1. Photo only | Equal | Reuse | Legacy no-proof transition remains blocked, not guessed |
| 2. Nickname only | Equal | Reuse | Generic revision still advances |
| 3. Photo + admitted evidence | Follows actual evidence/provenance difference | New if different and no match; reuse if exact approved identity already exists | Score equality does not undo evidence change |
| 4. Photo + mileage | Changes for changed admitted mileage | New matching identity if absent | Cosmetic changes cannot hide mileage change |
| 5. Photo + transfer | New epoch | Never reuse old epoch as current | Reject old-owner/stale-epoch in-flight request |
| 6. Profile + bucket crossing | New approved bucket | New identity if absent | Preserve actual calculation/asOf semantics |
| 7. Multiple cosmetic revisions | Equal | Reuse once, independent of revision count | Do not create rows per cosmetic command |
| 8. Multiple Health changes before GET | Captured complete admitted final state/boundaries | One identity for the captured state, not automatic replay of intermediate states | Existing capture consistency remains unchanged |
| 9. Evidence changed then restored | Equal only if entire admitted ordered state, provenance/history and boundaries are genuinely restored | Reuse only on proven full equality; otherwise new identity | Restored score/value alone is insufficient |
| 10. Evidence unchanged, revision repeatedly changes | Equal if maintenance/history/time/epoch also unchanged | Reuse | “Evidence unchanged” alone is not the full identity test |

Results need not numerically differ across distinct valid identities. The prior 16-observation causal manifest is evidence of current behavior, not an implementation of these future rules.

## 11. Rollout strategy

Do not assume an atomic deployment. Recommended staged protocol, requiring separate authorization:

1. Approve encoding/unknown leaves/no-proof handling and choose required durable compatibility state.
2. Deploy compatibility-capable readers/writers **with Option B activation off**. They must understand both formats and preserve legacy behavior during staging.
3. Observe canonical candidates without publishing new identities; compare against captured legacy material. Do not retrospectively generate proof from stored scores.
4. Establish a **fleet-wide write-format fence** for Health snapshot creation, not a per-process environment toggle. Inventory API replicas, background writers and administrative paths. Old writers that cannot honor the fence must be drained or denied Health writes before activation.
5. Activate single future-format writing for compatible instances; use exact dual reads and approved proof mappings. Ordinary mixed compatible versions may coexist; truly legacy writers must not race new writes.
6. Monitor duplicate canonical candidates, proof conflicts, authorization denials and history/Passport projections without rewriting history.
7. Roll back only to a compatibility-capable build retaining new-format read/authorization/convergence support. Do not blindly roll back to a legacy revision-hashing writer while advertising Option B compliance.

The existing owner lock serializes writes but cannot alone prevent two formats creating different unique keys sequentially. If old writers cannot be fenced, **rollout remains blocked**. A temporarily controlled Health-write pause/drain may be necessary, but neither downtime nor a fencing mechanism is authorized here.

Stale mobile clients do not write snapshot fingerprints and need no forced cache migration solely for a private identity-format tag. They may still see older calculatedAt/fewer history rows, so refresh/error expectations must be checked. Historical reads remain available according to existing privacy rules during a safe transition; no scheme-based hidden deletion.

## 12. Migration impact

Inspected: `lib/db/migrations/0012_phase9_health_snapshots.sql`, `0036_authorized_health_snapshot_purge.sql`, and current route queries.

| Database element | Can remain unchanged | Future migration decision |
|---|---|---|
| Unique motorcycle/version/fingerprint | Supports exact same-format convergence | Does not express canonical equivalence across two different keys; mapping uniqueness may require additional storage |
| Fingerprint text column | Can represent tagged future values in principle | Audit every constraint/reader before selecting a prefix; no alteration chosen |
| Immutable snapshot/category triggers | Must remain for ordinary operations | Never disable to rekey legacy rows |
| Authorized transaction-local purge flag | Retain existing purpose and callers | A future mapping must be included safely in authorized complete deletion; no new purge rights |
| Motorcycle/calculatedAt and category indexes | Existing history/category access remains supported | Extra mapping/index needs depend on chosen bridge lookup; performance proof required, no index DDL here |
| History/latest queries | Can keep stored rows and existing ordering | Do not turn ordering into identity equivalence; verify tie/limit behavior with both formats |
| Optional bridge/proof/fence storage | Not present as an approved mechanism in this design | Requires explicit schema, uniqueness, immutable proof, lifecycle/purge and concurrency decisions before implementation |

A pure new-format writer can technically use existing columns, but that does **not** solve legacy reuse or mixed writers. Therefore “no migration needed” is not established. No migration SQL or schema modification is supplied.

## 13. Failure-safe behavior

| Failure | Required safe behavior |
|---|---|
| Legacy equivalence cannot be proven | Use an independently valid exact future match if available; otherwise no guessed reuse. Activation awaits an approved no-proof transition rule |
| Legitimately insufficient Health evidence | Preserve existing V9 insufficient-evidence calculation; this is not the same as a malformed/unrepresentable identity |
| Required identity field missing/malformed | Do not fabricate, hash an arbitrary fallback or insert. Surface controlled failure; exact existing-compatible response/error mapping is an implementation decision |
| Old context missing | Leave it absent, retain historical projection; no synthetic UNKNOWN or current-profile backfill |
| Conflicting proofs/fingerprints | Stop equivalence resolution, retain rows, expose operational diagnostics; never newest-row/score-based selection |
| Future identity cannot be computed | No fallback to revision-inclusive writing while claiming Option B; no stale unauthorized result; compatibility-only rollback or controlled failure |
| Mixed uncoordinated writers | Do not activate until fenced/drained; existing unique constraint alone is insufficient |
| Authorization changes during reuse | Existing final locked access/epoch failure wins; no result returned and no new snapshot inserted |
| Bridge target missing after legitimate purge | Do not resurrect history or follow dangling aliases; preserve purge semantics |
| Provider/storage reference unavailable | Do not infer physical Health evidence or change canonical identity merely from byte-storage availability |

No automatic baseline insertion, new status code, guessed original context or retroactive repair is adopted by this table.

## 14. Unresolved implementation decisions

**Blocking:**

1. Adjudicate current hashed but not proven Health-relevant nested metadata (`sourceTitle`, completion text/provenance/tier). Option B forbids silent promotion or removal.
2. Freeze canonical number/timestamp/optional-field representation and existing array-order guarantees with cross-runtime fixtures.
3. Approve the no-proof legacy cutover rule. Rejecting guesswork is settled; universal baseline writes, temporary inability to serve a current result, or durable forward proof capture each have consequences requiring approval.
4. Decide whether a durable proof bridge is required, and its storage/uniqueness/purge contract. Do not choose a schema merely to finish this design.
5. Choose enforceable fleet-wide write coordination and compatibility-capable rollback. Ordinary owner locks do not fence incompatible writers.

**Required before delivery of a future implementation:** cache/UI/API compatibility evidence; deterministic same-format and cross-format concurrency tests; retained authorization races; legacy/context/ordering fixtures; calculatedAt and history-limit behavior.

Accordingly the status is **IMPLEMENTATION DESIGN BLOCKED**, not because Option B is uncertain, but because a safe encoding/legacy transition is not fully decided. No engineering, Storage or production-readiness claim follows.

## 15. Exact implementation sequence proposed for a future authorized gate

1. Obtain explicit implementation authorization and resolve §14 decisions. Keep existing five protected hashes as the baseline until specific exceptions are authorized.
2. Add separate identity-format specification fixtures and a focused serializer/projection module only after field policy is complete. Do not change the V9 calculator or generic revision semantics.
3. If approved, separately design/review migration and purge treatment for proof/fence storage. No migration is implied by this document.
4. Add backward-compatible exact readers, proof validation and feature-off observation. No new-format writes yet.
5. Modify only the separately authorized Health orchestration boundary to construct canonical identity and perform exact/proof lookup inside the existing final authorization transaction. Preserve formula/version/asOf and old rows.
6. Add deterministic tests for the ten mixed cases; absence/null/UNKNOWN; numeric/timestamp/order boundaries; legacy proof/no-proof/conflict; duplicate concurrent requests; mixed-format writer attempts; transfer/deletion/epoch loss during both reuse and insert; purge and mapping integrity.
7. Verify HealthContext/helper/history/Passport projections with old and new data; make client changes only if separately justified and authorized. Never edit timestamps to simulate refresh.
8. Run the agreed regression/type/build/compatibility suite; report actual executions and authorization/fingerprint hashes. Do not replace failed behavior tests with characterization-only successes.
9. Separately authorize rollout, enforce the write fence, activate single-write behavior gradually, retain a compatible rollback path, and monitor without rewriting history.
10. Stop at the scope of that future authorized gate. Do not automatically continue generic Storage, Billing, Localization, Global-First or V2.

This gate created this design document only. No code, tests, schema, migration, fingerprint, photo route or protected file was modified; no new runtime test results are claimed.