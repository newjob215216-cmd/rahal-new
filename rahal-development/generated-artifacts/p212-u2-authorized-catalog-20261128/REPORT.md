# Authorized U2 catalog / Inspector increment — technical report

Date: 2026-11-28. Source changed; **U2 OPEN; U3/U4 INACTIVE**.

## 1. Authority and baseline

Current execution authority is the uploaded PROJECT OWNER AUTHORIZATION,
SHA-256 `c4b802120073e6018207e92613373271358b107d5182acba464ad56e3e8fe054`.
The subsequently supplied Formal Owner Decision and Continuity Authorization
were read in full from their Markdown archive members. All four MD/DOCX payloads
matched the supplied hash/size manifest (raw copies and verification included).
Formal Decision's initial review-only restriction is superseded only within the
subsequent authorization's explicit implementation scope. No decision is inferred
from a skill, an agent summary, a passing test or an unsigned Git author label.

Workspace runtime REPL_ID `e0469e2b-4c13-4b94-ac4c-3e1f92019150`; slug `workspace`;
directory `/home/runner/workspace`. This is the Owner-designated direct-Main Version development
workspace. A separate authoritative UI display name/App ID is not available;
the production environment label is not treated as app identity.

Start/end branch `chore/dev-workspace-auth-hardening`.
HEAD `b47a7d4fcd8fb4a3c8041f07ec7f08e23431b2e5`; parent `36cd603c75dbfaad1b19e5d3d118af932c2d43db`.
Committed tree `b84c67d97d375e8d8478284994a149007c9c0eaa`.
Index SHA-256 `b8608181bdce027cde635a27661f969c4edb72ddb4223fb244932d9c24c6da2a`.
HEAD, parent, tree, refs, graph, staged entries, index flags and index bytes
remained identical. Starting tree was clean; ending tree deliberately contains
**3 modified + 10 newly untracked files**, nothing staged. No Git write occurred.

Before manifest: 4,763 eligible source inputs, 300,513,851 source bytes under
the existing secret/dependency/generated/upload exclusions, partitioned into
the existing disjoint two-part snapshots. After manifest: 4,773 inputs.
All 4,760 original inputs outside the three intended modifications are
byte/mode-identical. Whole manifests, exclusions, input diffs, refs and both
Umbrella Baseline input objects/fingerprints are included. Historical index,
tree and working-source fingerprints are not equated.

## 2. Actual implementation

**Connected catalog correction:** the structural comparator previously searched
the entire frozen column declaration for NOT NULL. That incorrectly promoted
IS NOT NULL predicates inside the stored purged_discovery_marker expression
into a column constraint. The shared catalogColumnAttributes adapter examines
the pre-GENERATED constraint prefix. Both the structural comparator and bounded
comparator consume it; the bounded path retains its previous correct semantics.
STRICT text PK versus INTEGER rowid PK behavior, generated hidden=3, full
generated SQL, CHECKs and FK timing remain independently checked. No DDL or
operational Guard definition was changed.

**R3:** new canonical successor records the actually approved A–G architecture,
layered admission, anti-rollback, legacy governance and explicit implementation
limits. Missing A10 §6 / A20 §13 / A21 §§4–10 originals remain MISSING_SOURCE,
without another broad search. Canonical register is a thin view of the existing
guard-owner-review generator: 21 SQL drafts, 27 fallback denials, 28 operational
proposals. All 76 exact SQL bodies/hashes, stable IDs, source hashes,
historical references, dispositions/evidence, invariants, approval states and
conflicts are populated in GUARD_DECISION_REGISTER.json. Existing proposal
dispositions are preserved, including DROP proposals; none becomes approval.
The source/oracle Permit DELETE naming conflict remains unresolved. G1–G10
source responsibilities are preserved, not reissued as an enabling SQL oracle.

**R4/R5:** added maintained file-backed fixture harness using only the approved
engine after independent runtime verification. It opens new registered fixture
files only; uses finite stepped rows, no all(); verifies actual WAL, checkpoint,
page/byte consistency, Scratch copy, effective profile/mmap and existing SQLite
limit readback; compares actual query rows through BOTH production comparators;
checks original fixture digest on success/failure and only deletes owned known
files. It does not supply or bypass the trusted production lease, Guardian
authority, provider reservation, resource admission or final Store handoff.

**External preparation:** five-provider account/manual setup, least-privilege,
API/evidence, reconciliation/idempotency, cost and local/real-provider test
matrix delivered. No actual cloud contract, capacity, receipt or charge exists
because of this work.

## 3. Validation and exact scope

| Layer | Result | Raw source-bound evidence |
|---|---|---|
| Changed helper and maintained catalog-stage pure tests | 16/16 PASS | checks-attempt1/focused.stdout, first 16 cases; relevant sources unchanged since these passed |
| Current canonical Guard-view tests | 2/2 PASS | checks-attempt4/focused-guard.stdout |
| Changed bounded-comparator parity tests | 2/2 PASS | checks-attempt3/focused-bounded.stdout |
| New actual file-backed catalog fixtures | 6/6 PASS | file-checks/physical-catalog.stdout and receipt |
| TypeScript changed component/closure | PASS, zero diagnostics, TS 5.9.3 | checks-attempt5/types.stdout |
| Test preload syntax | PASS | checks-attempt1/preload-syntax receipt; source unchanged |
| Canonical JSON export | PASS | checks-attempt4/register-json receipt and full JSON |
| git diff --check | PASS | checks-attempt5/diff-check receipt; source unchanged afterward |
| Native compile with warnings-as-errors | NOT APPLICABLE to this increment | No native C/header source changed; no old binary promoted to new acceptance |
| Mandatory integrated U2 acceptance / U3 / U4 | NOT RUN | Source not complete, predecessor gates preserved |

Total **26 applicable focused test cases pass** across retained current-input
receipts. This is not a claim that the first batch was green: 17/18 initially
passed, and all original failures are retained/classified separately. Only
affected Guard checks were rerun after their correction/refactor; unchanged
successful helper/catalog/bounded batches were reused.

Pure tests ran under Node22 **tooling only**, with a preload intercepting SQLite
imports and refusing DB/native construction. The physical fixture batch ran
under independently pinned **Node26.13.0**, not Node22:

* Executable SHA-256 `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
* Support SHA-256 `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`.
* Both files were verified with Python hashlib and sha256sum before execution;
  resolved regular files/ELF headers recorded and both hashes reverified after.
* Library used only via command-scoped LD_LIBRARY_PATH. Actual loaded support
  path/resolved identity/hash is recorded in file-checks/runtime-identity.stdout.
  This is not a claim to solve kernel backing-object/mapping-device identity.
* Six source-bound fixtures asserted SQLite 3.54.0 and source ID
  `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`.
  Actual Database and statement iteration/close paths executed. No N-API addon,
  Owner/Guardian launch or UFFD experiment was run or claimed.
* Isolated preload registered 24 constructor observations inside one unique
  /tmp/rahal-p212- root (preloaded/named-import guarding can observe one
  constructor more than once). All per-case owned files were cleaned; the sole
  remaining registration audit file was retained in evidence, then the empty
  root removed. DATABASE_URL/MIGRATION_DATABASE_URL and all other secrets were
  absent from child environments. No live database was opened.

These fixture allocations are NOT source-bound whole-engine admission costs.
New helper call overhead is unqualified, never silently zero. Production
mapping/device refusal and all runtime/resource admission boundaries remain.

## 4. Previous evidence applicability

history-attempt2/evidence-applicability.json covers Wave1 cleanup, Waves2/3/4
and Wave4 infrastructure. Five actual ZIPs passed CRC and EVERY supplied
SHA256SUMS entry. Each row records original identity, final source-manifest
input hashes, commands/runtime fields as originally recorded, raw logs/hashes,
exact historical requirement, changed paths and current applicability.
No historical full runtime batch is promoted over changed dependencies.
Unchanged construction and historical continuity evidence is reused rather
than rerunning those old batches. Source hashes prove bytes, not approval.

## 5. Hosted CI and publication

Authenticated GET evidence at 2026-11-28T13:52:12.498Z:
GitHub Main `f53eabb3c6a552b603d9d169a146281a765d2f86`;
Development `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`.
Both equal their starting remote observations. No Git fetch or remote-tracking
ref write was needed. Origin is redacted in baseline metadata.

Development is an ancestor of local HEAD: **0 behind / 22 ahead**. Complete
outgoing history and paths/stat are retained, not silently treated as the new
13-file candidate. Publication remains BLOCKED pending safe reviewed outgoing
scope and existing publication requirements; historical F01 writer/approval
attribution remains locally unproven, not labeled unauthorized or automatic.
No stage/commit/push was attempted and no guard was bypassed.

All six current local workflows were inspected for triggers, permissions and
dependencies. Hosted registration lists Fast, Component, Integration and
Development; NOT Regression or U2 readiness. Development calls the three
reusable jobs; the aggregator waits on all three. Latest observed hosted
Development run 45697699126/attempt1 failed on remote SHA 1b6bf883…, not the
uncommitted candidate. Old result not reused as current CI or root-cause proof.
No workflow was changed, dispatched or retried. No Regression route invented.
Fast/Component/Integration hosted candidate checks are NOT RUN because no safe
publication occurred. U2 qualification was not dispatched prematurely.

## 6. Remaining exact boundaries

See R3_R4_R5_AND_BLOCKER_MATRIX.csv/json. Remaining local work includes complete
trusted production lease/Guardian/Owner/Inspector/resource wiring and mandatory
R5 adversarial/deferred-COMMIT/cleanup acceptance, not merely provider setup.
Current production runtime pin declarations still contain rotated literals
(inspectionPins.node.ts:6–7 / runtimeClosureA28.node.ts:8–9); they were not
silently rewritten or used as fixture authority. Current Head requires the
approved existing-control-plane review/bounded implementation design before any
new Registry/Arbiter. Its absence is not a universal R3/R4/R5 blocker.

Missing precise external input: actual authenticated B03 reserve/verify/release
contract with trust provenance, scoped account/permission/cost authority and
verified operation/resource/freshness/idempotency/recovery/release evidence.
Remaining precise Owner input: exact operational Guard definitions and
dispositions/conflict resolution, not reapproval of already approved
architectural directions. No Production Genesis/Recovery record is created.

R3 OPEN; R4 OPEN; R5 fixture progress, final acceptance OPEN; F02 OPEN; U2 OPEN.
U1 CLOSED preserved; U3/U4 INACTIVE. Admission CLOSED, native materialization
REFUSED, capacity NOT_RESERVED, accounting.complete=false.

## 7. Exact changed files

* `M` `artifacts/rahal/lib/rawEvidence/persistence/boundedComparator.node.ts`
* `M` `artifacts/rahal/lib/rawEvidence/persistence/catalogStage.node.test.ts`
* `M` `artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts`
* `A` `artifacts/rahal/lib/rawEvidence/persistence/catalogColumnAttributes.node.test.ts`
* `A` `artifacts/rahal/lib/rawEvidence/persistence/catalogColumnAttributes.node.ts`
* `A` `artifacts/rahal/lib/rawEvidence/persistence/catalogColumnParity.node.test.ts`
* `A` `artifacts/rahal/lib/rawEvidence/persistence/guardDecisionRegister.node.test.ts`
* `A` `artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts`
* `A` `docs/authority/PROVIDER_INTEGRATION_PREPARATION_v1.0.md`
* `A` `docs/authority/RAHAL_P2_12_OWNER_AUTHORITY_SUCCESSOR_v1.0.md`
* `A` `docs/authority/guardDecisionRegister.node.ts`
* `A` `scripts/p212/catalog-data-only.mjs`
* `A` `scripts/p212/sqlite-isolation.d.mts`

Full unified tracked+new-file diff, all 13 changed files, absent-before list,
before-images, before/after hashes, full maintained U2 source context,
authority documents, Guard JSON, raw new logs/first failures and preservation
are included. This is a complete changed-source package with full U2 context,
not a copy of the entire 300-MB monorepo/historical source inventory; the exact
whole eligible-source manifests are included.

No Health V9/V2, Task8, Phase1/2, API, mobile/product path, schema, workflow,
configuration or historical receipt changed. No migration, deployment,
Main promotion, provider/R2 operation or API restart occurred. This bounded
delivery is the authorized first implementation increment, NOT U2 completion.
