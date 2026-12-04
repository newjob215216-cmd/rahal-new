# Health V9 — Canonical Lookup Schema Adjudication

**Status: BLOCKED for production integration pending a separately approved storage/schema transition. No migration implemented.**

Production topology/control-design result: **BLOCKED**; see `health-v9-production-topology-control-design.md`. Actual application fleet, database-role topology and enforceable execution separation remain unverified; selected schema decisions are unchanged.

Deployment-control follow-up: `health-v9-deployment-fence-migration-execution-adjudication.md` is **BLOCKED**; existing readiness does not fence old sessions/reads, and post-merge migration execution is not separately authorized. The schema decisions below remain unchanged.

## 1. Scope

H5 brief: `attached_assets/Pasted-Health-V9-H5-Production-Admission-Capture-Integration-C_1791015261157.txt`, especially §§10–13 and 19.

H4 remains closed. Its output is an unprefixed 64-hex canonical digest; the format is not activated. This document analyzes how to persist format identity without claiming equivalence to legacy rows.

## 2. Current schema and readers

- `lib/db/migrations/0012_phase9_health_snapshots.sql:1–24`: snapshot ID primary key; motorcycle ID, ownership epoch/start, calculation version, input_fingerprint text, timestamps and result fields. Unique index: `(motorcycle_id, calculation_version, input_fingerprint)`.
- `lib/db/src/schema/rahal.ts:1600–1620` mirrors that model/index. No identity-format or canonical-fingerprint column exists.
- Migration 0015 supplied ownership compatibility for old installations; it does **not** classify fingerprint format. Its historical backfill is not permission for a new one.
- Migration 0012 immutable snapshot/category triggers and `0036_authorized_health_snapshot_purge.sql` preserve ordinary append-only behavior with the existing authorized purge exception.
- `healthIntelligence.ts:167–170` uses motorcycle/epoch/version/fingerprint for reuse. Lines 197–204 insert with the three-column conflict target; the immediate winner query uses motorcycle/version/fingerprint.
- Current history and Passport read saved snapshots; result DTOs do not carry an approved internal fingerprint-format discriminator.

Repository migration/schema search found no existing canonical identity sidecar or approved format key. No production database was queried, so this is a repository-schema finding, not a deployed-schema census.

## 3. Required invariant

For a **known canonical format**, enforce in PostgreSQL:

```text
(motorcycle_id, ownership_epoch, calculation_version,
 identity_format, canonical_digest) → at most one immutable snapshot
```

The application must validate current access and captured epoch under the existing owner lock before reading or inserting a winner. No digest or format tag grants access.

Equal legacy digest text or result does not establish a canonical row. A canonical lookup must positively identify its format; a rollout date, newest-row selection or assumed writer provenance is insufficient.

The current unique index can serialize equal digest strings, but does not establish which format produced a row. Domain separation changes the preimage, not the stored row's declared format. Hash collision resistance is not a legacy proof mechanism.

## 4. Options

| Option | Format/legacy treatment | Concurrency and schema implications | Compatibility/rollback |
|---|---|---|---|
| A. Explicit identity-format column plus format-aware keys | Existing rows remain legacy-classified; new canonical rows explicitly identify `health-v9-option-b-1`; digest stays unprefixed | Requires approved column/index migration. Separate canonical uniqueness includes epoch and format. Lookup/conflict target must match | Requires coordinated writers/readers; old ON CONFLICT statements cannot be assumed compatible with changed indexes |
| B. Separate canonical snapshot storage | Original table wholly legacy; canonical table has explicit format/scope uniqueness | Requires new table/category/reference/purge design and atomic canonical writes | History/Passport would need approved combined read semantics; greater chance of altering currently frozen presentation |
| C. Canonical identity sidecar pointing to new snapshots | Only newly created, contemporaneously captured rows receive identity links; never attach one to a legacy row without prohibited bridge proof | Requires schema, uniqueness, foreign-key/scope consistency, immutable link and atomic snapshot/category/link transaction. Original fingerprint key collision/namespace must still be addressed | Extra purge ordering and dangling-link prevention. Must not disguise a historical bridge |
| D. Tagged storage key in current text column | Could distinguish formats with a storage tag while leaving H4 digest output unchanged | Could avoid DDL, but introduces a new dual-format storage contract, changes lookup/conflict interpretation and needs exact constraints/readers/fencing analysis | Not already approved. H5 §19 explicitly stops on dual-format storage too. Cannot silently call a tagged key the unprefixed H4 digest |
| E. Marker in existing JSON result/source fields or activation-time heuristic | Reuses unrelated historical/result fields to infer format | No dedicated invariant; source-references/result meaning could change. Time-based inference cannot prove format | Not selected: weakens provenance or frozen DTO semantics; not a valid shortcut |

Simply replacing the digest in the old path, without an explicit format boundary, is not selected.

## 5. Recommended direction, not migration authorization

**Recommend A for the separate schema decision:** explicit format discriminator on the existing snapshot table, retaining current result/category/history structures.

The schema gate must approve:

1. Exact format-column name/type, allowed values and a safe legacy default/classification for pre-existing rows. “Legacy” identifies storage provenance, not canonical equivalence; do not recompute or rewrite old fingerprints/results.
2. Canonical uniqueness over motorcycle/epoch/calculation version/format/digest, plus a deliberate legacy uniqueness policy. Preserve DB enforcement, not application-only check-then-insert.
3. Exact replacement/partial index strategy. Retaining the old global index can cause a cross-format conflict; dropping/replacing it can invalidate old three-column ON CONFLICT inference. Neither consequence may be hidden.
4. Transactional format consistency for insert, conflict resolution and final winner lookup.
5. Immutable row/format protection and unchanged authorized complete-purge behavior.
6. Writer coordination: drain/fence old snapshot writers before changing conflict targets or activating canonical writes. Mixed writers must not accidentally label canonical rows legacy or vice versa.
7. Historical read and Passport behavior: retain saved rows as stored, no score-based deduplication or inferred full-asOf/context backfill.

This recommendation requires schema/index changes, so the user-mandated stop condition applies now. Option D might avoid DDL, but would still require a separately approved dual-format storage decision. This report does not assert that a physical migration is the only conceivable design.

## 6. Legacy coexistence and fresh-row policy

Legacy rows remain immutable historical records. No automatic bridge, backfill, digest rewrite or result-equality reuse.

Under a future approved format-separated path, a legacy-only database has no canonical match. A newly proven current execution may create a **new** canonical snapshot; it must not relabel or reuse the legacy row. This creates new history rather than claiming the old history equivalent. Exact rollout permission and duplicate-history expectations belong in the separate transition approval.

No inferred format from calculatedAt, ID spelling, digest length or old source references.

## 7. Concurrency and transactions

After authorized capture/admission/encoding, retain the existing final transaction:

1. Acquire existing owner-state row lock.
2. Resolve current accessible, undeleted motorcycle.
3. Read CURRENT ownership and compare exact epoch ID to captured epoch.
4. Query the full canonical key, including explicit format.
5. Insert snapshot under that exact key if absent.
6. On the approved unique conflict, obtain only that canonical-key winner, with epoch/scope still validated.
7. Create category rows only for a newly inserted snapshot, in the same transaction.
8. Return persisted immutable result and commit.

These are future requirements, not executed H5 behavior. A unique-conflict candidate in another format is not a winner. Missing/ambiguous winner, transaction error or failed epoch check must roll back, never fall back.

No stronger capture isolation is silently introduced. Existing capture precedes the final transaction and uses multiple statements; changing it to a different transaction snapshot would need explicit compatibility analysis.

## 8. Rollback

Before activation, leave current runtime untouched. After a future rollout, rollback must stop new canonical writes without rewriting/deleting canonical history. A binary rollback to old ON CONFLICT code is not automatically safe if index structure changed.

Keep a compatible read/write fence or fail closed until the matching writer/schema pair is restored. Do not drop discriminator/index protection while canonical rows remain, or restart old writers that cannot distinguish formats. Do not use rollback as a legacy bridge.

## 9. Decision

**BLOCKED for implementation.** The exact format storage, index/conflict-target transition, writer fencing and rollback contract require separate schema approval. Recommendation A is documented, not executed.

No DDL, migration, index change, backfill, row classification update, bridge or production activation occurred. H5 remains blocked; H6–H8 not started.

## 10. Separate schema adjudication — formal refinement

This section and those below refine the preceding H5 stop report under `attached_assets/Pasted-Health-V9-Canonical-Lookup-Storage-Schema-Transition-Ad_1791015646313.txt`. **Final adjudication: BLOCKED**, not merely waiting for permission to run DDL. Index/format semantics are specified below; enforceable rollout fencing and implementation-versus-execution separation remain unresolved.

### Repository inspection expansion

Whole-repository searches covered SQL and camelCase fingerprint/snapshot references, calculation_version, ownership_epoch, conflict targets and Passport references, excluding dependency directories and separately inspecting relevant migration metadata/conventions.

| Evidence | Finding |
|---|---|
| `routes/healthIntelligence.ts:167–205` | Sole production snapshot INSERT found; old lookup, conflict target, immediate winner lookup and category insertion all require surgical format-aware transition |
| Same file:234–247, 323–340 | Passport persisted-result loader and current-epoch history reader; not canonical reuse APIs |
| `routes/passport.ts:6`, compose path; `routes/saleListing.ts` | Passport imports persisted Health loader; sale presentation consumes composed Health, not independent canonical identity |
| `routes/garage.ts:167–178,786–813` | Scheduled and explicit permanent purge delete category rows before snapshots; explicit path also uses the schema table |
| `lib/db/src/schema/rahal.ts:1600–1648` | Drizzle table/index and category FK definitions must remain synchronized with future SQL; generated API models are not storage discriminators |
| Migrations 0012, 0015, 0036 | Creation/immutability, historical ownership repair, authorized purge exception respectively |
| Migrations 0013/0014 | Passport/sale tables and Health FK references; do not introduce canonical format storage |
| `lib/db/src/phase2.ts:481–630` | Test-only schema rewind/ownership compatibility inserts and mutation assertions, not a second production writer |
| `healthV9DeepClosure.integration.test.ts`, `phase9.integration.test.ts`, `healthIntegrityGate.integration.test.ts` | Existing legacy snapshot/concurrency/immutability fixtures; not evidence for future schema |
| Other snapshot references in maintenance/metadata/storage/photo/odometer/component tests | Cleanup/direct fixtures need explicit legacy classification or approved new format after default removal |
| `lib/api-spec/openapi.yaml`, generated API client/Zod schemas | No need to expose internal identity_format; do not regenerate public DTOs just for storage |
| `lib/db/package.json`, `scripts/verify-migrations.mjs` | Drizzle journaled migration convention; verifier checks ordered SQL/journal correspondence and hashes, not live DB constraints |
| `scripts/post-merge.sh:4–6` and confirmed post-merge configuration | Install, API build, then **db:migrate automatically**. Configured script is this file, timeout 300000 ms |

No live production database, role grants, server version or deployment topology was inspected. No atomic deployment or ability to revoke all old connections is inferred from repository source.

## 11. Exact selected storage semantics

Selected design direction: Option A with **two partial unique indexes**, subject to the unresolved rollout controls below.

- Column: `identity_format text NOT NULL`.
- Only values: `LEGACY` and `health-v9-option-b-1`.
- The second literal is the exact H4 wire format, conceptually HEALTH_V9_OPTION_B_1; do not store a differently spelled second canonical identifier.
- `LEGACY` is storage provenance only. It identifies old encoding without asserting equivalent inputs or results.
- Existing `input_fingerprint` remains the digest storage column. Canonical values must match `^[0-9a-f]{64}$` and calculation_version must be `9.0.0`; no new digest prefix.
- Format is immutable under the existing ordinary UPDATE/DELETE guard. Do not weaken that guard.
- Initial additive DDL uses the constant default `LEGACY` to classify existing rows **without UPDATE**, recomputation, canonical material or trigger disabling. On supported PostgreSQL this may use missing-value metadata; physical rewrite behavior must be checked against the deployed version. Logical content of historical result/fingerprint fields remains unchanged.
- A physical UPDATE classification is **not selected**: it would conflict with ordinary immutability and need a separate exception. Do not copy 0015's temporary trigger disabling or fallback ownership assignment.
- Remove the insertion default at writer cutover. New writes then require an explicit format; omitted format fails NOT NULL.

The initial default may classify old-version new inserts as LEGACY during an explicitly legacy-only additive phase. It must never be used as a permanent fallback for canonical writers.

### Ownership epoch decision

Canonical uniqueness explicitly includes ownership_epoch. H4 already hashes ownership epoch/start, so an ordinary X-to-Y transfer changes the canonical digest. The hypothetical same digest under epochs X and Y does not permit cross-epoch reuse: different epochs remain different scopes, even under collision or bad input. Storage permits distinct X/Y rows; admission must still prove each captured epoch. Same owner returning gets a new epoch, not resurrection of X. Legacy uniqueness remains exactly its historical three-column rule.

## 12. Exact indexes and conflict targets

Proposed index names and definitions, **documentation only**:

```sql
CREATE UNIQUE INDEX health_snapshots_legacy_input_unique
ON health_snapshots (motorcycle_id, calculation_version, input_fingerprint)
WHERE identity_format = 'LEGACY';

CREATE UNIQUE INDEX health_snapshots_canonical_input_unique
ON health_snapshots
  (motorcycle_id, ownership_epoch, calculation_version,
   identity_format, input_fingerprint)
WHERE identity_format = 'health-v9-option-b-1';
```

Canonical writer target:

```sql
ON CONFLICT
  (motorcycle_id, ownership_epoch, calculation_version,
   identity_format, input_fingerprint)
WHERE identity_format = 'health-v9-option-b-1'
DO NOTHING
```

Use the literal predicate, not a parameter whose generic-plan implication is uncertain. Partial indexes are indexes, not named table constraints: do not use `ON CONFLICT ON CONSTRAINT` with these names.

Compatible explicit legacy writer target, if retained:

```sql
ON CONFLICT (motorcycle_id, calculation_version, input_fingerprint)
WHERE identity_format = 'LEGACY'
DO NOTHING
```

Both compatible targets can coexist after cutover. **Unmodified old writers cannot:** once the original global index is dropped, their no-predicate three-column target cannot infer the legacy partial index and errors. Keeping the original global index indefinitely would forbid equal digest coexistence across formats/epochs and may arbitrate a legacy-row conflict during canonical insert; not selected.

Canonical lookup and conflict-winner query must use all five key members with exact canonical format. Legacy lookup must use explicit LEGACY and still enforce authorized epoch. Never use the old unfiltered winner query. Category rows are inserted only for the winning new snapshot in the same transaction; on conflict, fetch only the matching authorized canonical winner. Missing winner is an error, not latest-row fallback.

### Alternatives to this exact strategy

| Strategy | Adjudication |
|---|---|
| Replace global index with four-member format composite, omitting epoch | Prevents hypothetical same canonical digest in different epochs; fails requested explicit scope |
| Replace with five-member composite including epoch for every format | Weakens legacy uniqueness across epochs; rejected without additional legacy partial index |
| Keep old global index plus canonical index | Prevents cross-format same-digest coexistence; not final design |
| Partial indexes as above | Preserves legacy invariant, independently enforces canonical epoch scope, allows equal digest in different formats |
| Five-member full composite plus legacy partial | Could enforce both, but retains broader redundant legacy indexing; no advantage over selected pair here |
| Separate table | Requires reader union, category/reference/purge changes where current consumers share one table; unnecessary presentation risk |
| Sidecar | Requires atomic link/snapshot creation, FK scope checks, deletion ordering and still a solution to existing global fingerprint collisions |
| Tagged current text value | Does not supply an independent DB-enforced format field; requires new dual-format encoding/parser/checks and changes meaning of input_fingerprint |
| Existing source-reference/ID/time marker | Not an approved storage discriminator and may alter public or history meaning |

## 13. Migration concept and failure atomicity

No migration file or SQL execution is authorized in this adjudication.

Future concept:

1. Verify actual PostgreSQL version/default behavior, exact index/constraint state, immutable triggers and legacy-only writers; inventory all readers/writers and capture backups under separately authorized operations.
2. Add `identity_format text NOT NULL DEFAULT 'LEGACY'`, DB CHECK limiting the two literals, and CHECK restricting canonical rows to version 9.0.0 and lowercase 64-hex fingerprint.
3. Build the selected partial indexes while the original index remains, **without activating canonical writes**.
4. Deploy compatible readers and compatible format-explicit writers, still in legacy-only mode.
5. Establish a verified fence excluding old binaries, including existing DB connections and background instances.
6. In one bounded transaction: lock the table appropriately, drop `health_snapshots_input_unique`, remove the insertion default, verify both selected indexes valid, commit. No historical UPDATE.
7. Keep canonical activation disabled until its separate H5 admission/integration gate.

Prefer ordinary transactional CREATE INDEX in a planned maintenance window for an atomic implementation: index build blocks writes; ALTER TABLE takes strong locks. Use approved lock/statement budgets; inability to obtain locks aborts without partial cutover. Do not claim the table size permits a zero-downtime build.

If online concurrent index creation is required, it cannot simply be placed in the same transaction; it needs separately adjudicated nontransactional orchestration, invalid-index cleanup and a fenced final swap. That alternative is not approved here.

Failed transactional creation rolls back the transaction; never drop the old index before replacement enforcement exists. An interrupted additive-only phase retains legacy writes and global uniqueness. Startup of canonical-capable writers must reject absent/mismatched column/check/index state. Drizzle's journal verifier alone cannot certify readiness.

## 14. Writer fencing and mixed-version matrix

| Phase | Required permitted behavior |
|---|---|
| 0 legacy only | Current table/index/writers; canonical module isolated |
| 1 additive capability | Legacy default and old global key remain; canonical insertion disabled |
| 2 compatible readers | Historical/Passport reads remain unchanged; identity lookups become format-explicit; only legacy writes |
| 3 fence/drain | Exclude **all old binaries**, not only old INSERT statements; then perform index/default cutover |
| 4 canonical writers | Only after separate H5 production admission approval; explicit canonical format, full conflict target and locked epoch check |
| 5 validation | Separate authorized H5 real-DB/HTTP race and concurrency gate |
| 6 rollback | Disable new canonical writes; keep compatible reads, discriminator and both uniqueness constraints |

Old binary/new additive schema: safe only while legacy-only and original index exists. Old binary/final schema: inserts fail through missing conflict inference/default, **but cached unfiltered lookups can still return rows**. Therefore SQL insert failure alone is not a complete fence.

New binary/old schema: fail readiness; no fallback. Mixed compatible binaries/final schema can theoretically coexist using explicit predicates, but activation remains fenced by the approved gate. Mixed unmodified old/new binaries after canonical writes: **not permitted**. Existing process-local in-flight coalescing is not a fleet drain or DB privilege fence.

An enforceable implementation could use distinct non-owner runtime DB roles with revocation and termination of old-role sessions, including read access, then permit only the compatible runtime role. This requires actual role/grant/connection ownership and privileged operator orchestration; it is **not established** by `lib/db/src/index.ts`'s single connection pool or by the current scripts. Do not assert those controls exist.

**Unresolved blocker:** exact fleet/connection fencing and compatible rollback-binary enforcement are not evidenced. Merely announcing “drain old writers” is insufficient to PASS criterion I.

## 15. Rollback, purge and history

Rollback after canonical rows exist means stopping canonical writes, never deleting/relabeling rows or dropping format/uniqueness. A compatible reader may continue to display stored rows. A compatible legacy writer, if deliberately enabled, must label LEGACY explicitly; this is not a canonical fallback after admission failure.

An old binary cannot safely be restored after cutover: its conflict target is invalid and its unfiltered reads lack format scope. Restore a compatible maintenance/read-only binary or keep Health unavailable. Do not restore the original global unique index after cross-format equal digests exist: index creation could fail, and deduplication to make it succeed is prohibited.

Both additive and cutover failures must leave canonical activation off. Deployment interruption requires schema-readiness detection and a verified fleet fence, not optimistic retries.

No new table/FK is selected, so existing category-before-snapshot purge ordering and 0036's transaction-local authorized purge remain. The new indexes disappear with deleted rows; no second deletion mechanism. Existing trigger exception should not be broadened to format mutation.

Current-epoch history lists saved snapshots by calculated_at/id and includes both formats without digest/result grouping. Passport's `loadCurrentPersistedHealthForPassport` selects the latest eligible persisted row for its existing display semantics. This is allowed **presentation**, not proof of canonical reuse. Do not replace it with canonical-only filtering or call a newest snapshot a canonical match. Existing ownership/access controls remain. No identity_format in user DTOs is required; no new history deduplication. Saved Passport/sale references remain untouched.

## 16. Required post-approval tests

All are design requirements, **not executed H5 tests**:

| # | Test/assertion |
|---|---|
| 1 | Pre-migration row reads LEGACY after additive DDL; old fields byte/logically unchanged; no UPDATE/trigger disable |
| 2 | Explicit canonical row accepted only with exact literal, version and digest grammar; null/unknown format rejected |
| 3 | Same motorcycle/version/digest in legacy and canonical coexists after cutover |
| 4 | Duplicate canonical five-member key rejected by PostgreSQL |
| 5 | Same canonical digest under distinct epochs allowed at storage level, never cross-reused |
| 6 | Legacy triple remains unique even for different epochs |
| 7 | Exact canonical partial-index ON CONFLICT returns/fetches one winner; categories written once |
| 8 | Explicit legacy lookup ignores canonical row with same digest |
| 9 | Canonical lookup ignores legacy and other epochs |
| 10 | Compatible readers display both saved formats without merging |
| 11 | Old-role sessions/readers/writers blocked by actual fence, including pre-existing connections |
| 12 | Rollback disables canonical writes without losing format, rows, indexes or compatible reads |
| 13 | Authorized purge removes canonical categories/snapshot; ordinary mutation/deletion still rejected |
| 14 | Passport/history/sale DTOs, ownership scoping and latest-display semantics unchanged |
| 15 | Independent PostgreSQL connections concurrently insert one canonical key; one winner |
| 16 | Concurrent retry after unique conflict resolves that same scoped winner |
| 17 | Transfer invalidates old captured epoch before insert/reuse |
| 18 | Away-and-back owner receives a new epoch; old capture remains invalid |
| 19 | Old writer/new schema fails inserts and cannot bypass fence via cached read |
| 20 | New writer/old or partial schema fails readiness without legacy fallback |

Also test failed index creation, lock timeout, transaction rollback, deployment interruption, invalid indexes and automatic-runner execution suppression. Storage-only epoch fixtures are not proof that admission may fabricate equal cross-epoch identities.

## 17. Execution separation blocker and acceptance ledger

The configured post-merge script automatically calls `db:migrate`. Adding an executable journaled migration in the next implementation gate could therefore execute it on merge, contrary to the explicit “implementation only, not execution” authorization. This task adds documentation only.

Before migration implementation is authorized, adjudicate how its artifact remains non-executing until a separate approval, while preserving repository migration verification conventions. Do not silently edit/disable the runner, add an unjournaled migration or rely on operators remembering not to merge.

Acceptance ledger:

- A–H: specified by positive discriminator, checks, two partial indexes, no UPDATE/backfill/equivalence, exact literal conflict targets and scoped winner/epoch handling.
- I: **UNRESOLVED** — actual enforceable old-reader/writer fence and deployment ownership/connection control.
- J: compatible-only rollback specified; enforceability depends on I.
- K–L: existing table/FKs/purge and historical display paths preserved by design.
- M: no logical historical rewrite required; execution isolation from automatic merge migration remains **UNRESOLVED**.
- N: mixed-version failure behavior explicitly analyzed; safe activation depends on I.
- O: fail-closed requirements specified; deployment readiness/fence must be implemented and tested later.

No migration, build, API/DB concurrency test or live SQL was run. Repository-only migration verification and documentation checks are recorded separately; they do not prove the above operational controls.

Executed: `node scripts/verify-migrations.mjs` — PASS, 64 ordered/journaled migrations, exit 0. `git diff --check` and report whitespace checks — PASS. A HEAD comparison confirmed only the two authorized reports changed; production, H4, schema, migrations and runner configuration remain unchanged. No new schema tests were executed.

## 18. Final adjudication

**BLOCKED — H5 CANONICAL LOOKUP SCHEMA ADJUDICATION.**

Selected design is explicit `identity_format` plus the two partial indexes and predicate-matched conflict targets above. Unresolved prerequisites are enforceable old-binary fencing (including reads) and separation of migration implementation from the automatic post-merge execution path.

Next decision: approve a concrete deployment/DB-session fence and a non-executing migration implementation workflow. Until those are established, this adjudication does **not** authorize migration implementation or execution.

No production schema/code, rollout configuration, canonical activation, H5 concurrency testing, historical rewrite or H6/H7/H8.