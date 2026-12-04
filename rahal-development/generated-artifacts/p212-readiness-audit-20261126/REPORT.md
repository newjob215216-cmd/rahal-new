# RAHAL P2.12 U2 Readiness and U4 Native Qualification Prerequisite Audit

## 1. Executive summary

**Audit disposition: BLOCKED for readiness/closure; no qualification was performed.**
This is a read-only source/evidence audit, not implementation approval, a new unit acceptance, or a claim of overall P2.12 technical closure. Status words in this report apply to the stated criterion, never implicitly to an entire unit.

The live source is the published Development commit `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`. GitHub Main remains `f53eabb3c6a552b603d9d169a146281a765d2f86`. Both refs were re-read, not assumed from the preceding chat. Tracked source, Git index, branch, HEAD, configuration and historical receipts were preserved. Only new, ignored audit deliverables were written.

Principal findings:

1. **U1 closure is historically recorded, but independently re-verifying its full LOCKSTEP closure is NOT VERIFIED.** The available Owner continuation says U1 CLOSED; the older LOCKSTEP document says the pure run was missing. A complete exact-command, approved-runtime U1 raw receipt, its bounded two-file correction diff, and before/after bindings were not recovered in the inspected evidence. A roadmap label is not substituted for those receipts. This audit neither reopens an Owner-recorded unit by fiat nor certifies missing evidence. Do not describe the predecessor as independently requalified.
2. **`V2_EXPECTED_PHYSICAL_CATALOG.guards` is no longer null, but remains explicitly incomplete.** It references an incomplete design specification containing 27 deny-only table/event definitions, plus a separate operational draft specification. The current source/evidence packet contains 21 exact SQL drafts and 28 historical proposal dispositions. Those are not an approved enabling Guard Oracle. The source comparator always returns `accepted: false`.
3. **Safe Scratch Inspector is not a completed connected production path.** Identity, lease, backup, profile, limits, bounded wire and cleanup components exist, but the legacy materializer still unconditionally refuses before preparing a statement. The bounded same-engine extension route does not close whole-engine admission, trusted controller, actual Owner opening or original-readonly-to-Guardian-Scratch backup gaps.
4. **Static catalog dimensions match 9 tables, 46 explicit indexes, 8 autoindexes and 39 FK relationships.** This is static source derivation, not physical runtime verification. Six relationships are declared deferred; no current COMMIT behavior is established by this audit.
5. **Runtime pins diverge.** The latest directive and LOCKSTEP specify executable `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`. The retained executable matches those bytes in two independent digest tools. However, `inspectionPins.node.ts` and `build-a422.py` still specify the rotated `adde40…ad1b0` literal from the A40.22 instruction. The support pin similarly diverges from the retained canonical library. No pin was edited and no runtime was executed.
6. **Historical SQLite evidence exists but is not current qualification.** The exact Source ID is established. A historical receipt contains the complete compile-option list and matches the current source's option-list hash assertion. That does not independently establish an Owner-approved full compile-option set or current loaded engine identity. The retained A33 process was refused for loaded-support backing identity despite successful SQLite/export/N-API observations.
7. **Substantial independent local source work remains.** Metadata lifecycle, whole-engine admission, ten-category integration, temp aliases, Inspector, Backup, actual Owner opening, secondary actors and SHM terminal references remain distinct from the missing authenticated provider contract.
8. **U4 prerequisites are incomplete and its gate is not active.** The current readiness workflow selects Node 22.23.5 and deliberately records refusal. It is not an approved Node 26 U4 runner. The latest ordinary CI's 643 passing tests do not cover missing P2.12 acceptance.

No native builds, tests, application/Guardian/Owner launches, SQLite opens, probes, SQL, migrations, live database/R2/provider operations, downloads, runtime extraction, Git writes or workflow triggers were performed.

## 2. Unit labels and authority reconciliation

| Requirement | Actual authority | Permitted operation now | Missing input / consequence |
|---|---|---|---|
| U1 = Pure D8 Correction | `authority/P2.12_LOCKSTEP_v1.0.pdf`, §3 | Inspect source and prior receipts | Complete original closure receipt/binding not recovered; independent full closure verification NOT VERIFIED |
| U2 = Schema and Catalog Preparation | LOCKSTEP §4, R3/R4/R5 | Inspect catalog/Inspector/acceptance prerequisites | Complete approved Guard inventory and trusted Inspector/current acceptance missing |
| U3 = Independent Enforcement and Loaders | LOCKSTEP §5 | Read existing source only | No activation or implementation authorized before genuine U2 closure |
| U4 = Native Qualification | LOCKSTEP §6 | Prerequisite matrix only | U2/U3 closure, runtime/environment and complete runner missing; no execution permission |
| Product/Phase protections and unresolved policies | `authority/RAHAL_Owner_Decision_Register.pdf`, §§1–6,12 | Preserve and report | Directions do not establish implementation or qualification |
| Read-only boundary and deliverables | Current uploaded “U2 Readiness and U4 Native Qualification Prerequisite Audit”, §§1–16 | Source/evidence inventory, documentation and new audit outputs | No application/configuration/qualification changes |
| Historical A40.22 pin literals | Attached A40.22 §3; active pin/build source | Record divergence | Later current directive supplies a different exact audit target; execution and source correction remain unauthorized |

The two governing PDFs were read from the A40.8 handoff archive, not recreated from summaries. Exact member names and SHA-256 values are in `authority-references.json`. They are included as documentary references, with text extraction. This is not extraction of a runtime or restoration of archived source.

**Authority availability limits:** A separately identifiable Accepted Evidence Continuity Pack and latest Owner-approved B2.12 roadmap were **NOT ESTABLISHED** in the inspected repository documents, uploaded archive member inventories and P2.12 evidence directories. References to those titles are not their contents. Consequently the original nine findings cannot receive freshly verified closure or invented gate assignments. The prior specification bundle explicitly calls itself proposed historical material, not newly reconciled canonical DDL. It is not promoted to authority.

H1–H20 is kept separate from U1–U4. `HEALTH-GATE-DEPENDENCY-MAP.md` explicitly calls most H identifiers proposed master-plan work packages; later scoped closeout documents exist for H2/H3/H4. This is not an approved mapping from H identifiers into LOCKSTEP units.

No percentages based on file counts, source size or lines are used.

## 3. Live workspace and source identity

| Item | Re-read value / evidence |
|---|---|
| Workspace | `/home/runner/workspace` |
| Replit Main Version | Owner-designated existing Main Version context; not inferred from Git branch name |
| Authoritative app display name / App UUID | NOT ESTABLISHED by a callable workspace identity interface |
| Runtime metadata interface | `workspace-metadata.json`: runtime-managed REPL_ID/environment values were not returned; no secret values inspected |
| Git branch | `chore/dev-workspace-auth-hardening` |
| HEAD | `1b6bf883b7704220dec1e290ad1ed99d0e70a72d` |
| Tree | `4a9d35b17a47ec077d67924e7cd82dd7e3a40e39` |
| Origin | `https://github.replit.internal/newjob215216-cmd/rahal.git` (credential-safe readback in `remote.json`) |
| GitHub Development | `1b6bf883b7704220dec1e290ad1ed99d0e70a72d` |
| GitHub Main and remote default | `f53eabb3c6a552b603d9d169a146281a765d2f86`, default `main` |
| Initial tracked working/staged state | Clean; empty staged and unstaged diffs; no ordinary untracked paths |
| Index SHA-256 | `3ce13ab0d6f5d0e09ef50adadbef67aa8cd9f00043aa2ae6f62a6281c97f5b49` |
| Staged-entry SHA-256 | `c1c06b5a05285ebbb351794cf6e9eee62eabb137d9705bb29713d9b621ac2157` |
| Dependency lock SHA-256 | `c84bc59c5f26021ebdcecce9519ffb3dea75447baa45c6d54970596d12fc2c32` |
| Fresh source manifests | `source-part-0.json`, `source-part-1.json`; 4,735 eligible entries, no missing paths |
| Exclusions | Uploads, generated outputs, dependencies, private agent memory, credential/database filenames and other explicit manifest exclusions; not a whole-filesystem backup |

The live hash manifests cover current eligible source; `inspected-source-index.json` separately binds the 401 directly indexed P2.12/runner/config source files. A hash inventory is not proof that every line is correct. Both manifest parts are verified again at delivery; preservation details are in `preservation.json`. The empty `.diff` files represent this audit's absence of source changes, not missing output.

Existing source/evidence ZIP identities, raw receipt paths and recorded source bindings are in `evidence-references.json` and `historical-receipt-index.json`. No previous package was modified.

## 4. U1 full closure verification

LOCKSTEP §3 requires: the approved D8 correction, a diff restricted to `model.ts` and `recovery.test.ts`, documented hashes, approved-runtime execution of:

```text
node --experimental-strip-types --test --test-name-pattern='^pure:' lib/rawEvidence/persistence/recovery.test.ts
```

and complete executable path/hash-before/hash-after, Node/SQLite identity, exit code, selected/passed/failed/skipped counts and relevant raw output.

Current source includes D8 prepared/published non-owner vectors and `pure:` regression declarations in `recovery.test.ts`. The A33 and A40.22 Owner continuations record U1 CLOSED. However:

- The original LOCKSTEP document explicitly records U1 not closed at its own date.
- The complete subsequent exact U1 closure receipt was not recovered by the scoped read-only search. `u1-receipt-candidates.json` records zero matching exact pure-run command objects in inspected P2.12 JSON receipts, and a text search of relevant historical logs likewise did not recover the required name-filtered command.
- Available A33/A34/A36 diagnostics and Node 22 pure/helper runs are not substituted for the missing full receipt.
- The current local history exposes these persistence source files through an imported source baseline; it does not independently reconstruct the original two-file authorized correction boundary.

**Independent U1 full closure verification: NOT VERIFIED.** Required next evidence is the original accepted U1 run receipt/log, original two-file diff and hash bindings, executable identity before/after and the Owner acceptance reference. This audit does not rerun U1, reverse an accepted Owner record, or authorize U2 source work while the evidentiary predecessor question remains unresolved.

## 5. U2 R3 — authoritative Guard Catalog

### Actual current condition

`sqlite.node.ts:696–705` assigns `guards: V2_DESIGN_GUARD_SPECIFICATION`; it is not null. In `guardSpecification.node.ts`, `complete`, `installed`, `operationallyAccepted` and `installableAsFinalU3` are false. The status is `INCOMPLETE_FAIL_CLOSED`. Its 27 generated denials cover BEFORE INSERT/UPDATE/DELETE on all nine tables. They prevent work; they do not implement successful G1–G10 transitions.

`u2PhysicalTriggers: []` and the pre-enforcement stage's empty physical trigger list are explicitly staged source data. They must not be confused with replacing missing accepted guards by an empty inventory. Neither that stage nor non-null shape satisfies LOCKSTEP R3.

The A40.22 packet's **21 exact existing drafts** all still match their current source bindings and their own SQL SHA-256 values. It also records **28 historical proposals**, G1–G10 responsibilities and unresolved successful-operation coverage. `guard-catalog-inventory.json` includes every draft's name, target, timing, event, WHEN, full SQL body, definition hash, invariant, source and proposed disposition. It separately includes all 27 denials and the 28 historical classifications.

**Approved complete operational Guard-to-Invariant inventory: BLOCKED.** The full accepted SQL definitions and retain/replace/drop decisions are NOT ESTABLISHED as a complete inventory. Computed or draft hashes are not labeled approved hashes. The source's unconditional refusal `requireV2OperationalGuardSpecification()` is retained.

### Required regressions

All nine requested scenarios are in `test-matrix.json`: correct, missing, extra, changed body, wrong table, timing, events, WHEN and definition hash. Maintained tests in `guardSpecification.node.test.ts` and `guardCatalog.node.test.ts` include incomplete-inventory and same-name rehashed-replacement rejection. Source coverage of draft comparisons is not a test of a final approved SQL inventory.

Their execution against the complete accepted catalog and current runtime is **NOT RUN**. In-memory draft denial tests are not current physical-catalog acceptance. No SQL or schema migration was executed.

## 6. U2 R4 — Safe Scratch Inspector

The full 22-requirement matrix is `scratch-inspector-matrix.json`; exact limits and boundary obligations are in `resource-limit-matrix.json`.

### Connected source findings

- **Lease/identity:** `storeOwnership.node.ts` acquires a native lease for a registered private fixture, verifies root/lock identities and retains/duplicates descriptors. `readV2InspectionFileIdentities()` rejects aliased parent paths, symlinks/non-private/non-regular files, unexpected links and a rollback journal; `verifyV2InspectionFileContinuity()` compares device/inode/size/mode/timestamps. These checks do not alone prove subsequent pathname opens cannot be replaced or that bytes are unchanged.
- **Backup:** the current `await backup(stageDb, …)` is at line 519, not the older receipt's 518. That file no longer matches its A40.22 recorded hash; the current source and anchor were independently read. The path remains a fixture/staging backup, not complete read-only original MAIN → independently authorized writable Guardian Scratch roles. No stale receipt is called current.
- **Profile:** `V2_CONNECTION_PROFILE`, `configureV2ScratchPragmas()` and `v2ScratchConnectionOptions()` define settings, apply connection-local values, read them back and close scalar statements. The profile includes page_size=4096, journal_mode=wal, synchronous=2, foreign_keys=1, read_uncommitted=0, locking_mode=normal, busy_timeout=250, wal_autocheckpoint=0, journal_size_limit=8388608 and trusted_schema=0. Scratch setup takes an explicit policy timeout and mmap_size=0. These are existing source constants, not new approved resource maxima. Actual current readback was NOT RUN.
- **Limits:** `applyV2ScratchLimits()` validates all exact keys/values, applies setters and rejects clamped readback. `measureV2ScratchCatalogLogical()` checks counts with expected+1 sentinel projections, then scalar maximum-field/logical-byte sums. This bounds logical result shapes; it explicitly does not bound all SQLite constructor, schema parse, VM, JS object or native allocator costs.
- **The `.all()` concern:** the old `inspectPrivateV2Catalog()` does **not** currently make an unbounded `.all()` call. It throws `V2_CATALOG_OUTPUT_MEASUREMENT_UNRESOLVED` before touching its reader. Therefore the unsafe materialization is refused, but a safe, working full materializer has **not** been completed. Generic Store/Tx `.all()` methods elsewhere are not an accepted Inspector path.
- **Bounded branch:** `catalogAcquireA28.node.ts` consumes fixed native frames and a bounded arena; it explicitly states same-engine, not a second SQLite implementation. Complete observation conversion still calls the unresolved memory/disk admission gates. `inspectionWorker.node.ts` opens a control `Database(':memory:')`, configures limits, loads a project capture/VFS extension and attaches Scratch. This is materially different from claiming a complete built-in-only `DatabaseSync` Scratch materializer. Later A40 construction introduced same-engine native components; this audit does not declare a second engine merely because C exists, nor silently certify that route against the current built-in Inspector requirement.
- **Actual production entry:** `privateConnectionA29.node.ts:67` still executes `throwBeforeOpening29()` before constructing a database. `inspectionActualA27.node.ts:15` still draws from fixture policy. The trusted production handoff/controller is incomplete. Registration/loader helper presence is not an actual admitted Owner connection.
- **Cleanup:** finally-close and private-directory cleanup components exist; cleanup failure is surfaced, not treated as success. Complete Guardian/actor reference settlement, success/failure/death cleanup and original byte preservation have no current integrated acceptance receipt.

### Limits, exact values and approval

The 11 keys are `length`, `sqlLength`, `column`, `exprDepth`, `compoundSelect`, `vdbeOp`, `functionArg`, `attach`, `likePatternLength`, `variableNumber` and `triggerDepth`. Source-derived lower floors and explicit caller values exist; **approved whole-engine numerical maxima are NOT ESTABLISHED**. No fixture values are promoted to Owner policy.

Existing bounded-payload constants are rowBytes=65536, cellBytes=32768, bodyBytes=262112, rows=8192, projections=86, frames=16384 and schemaLimit=64 (`inspectionLimitsA33.node.ts`). These explicitly do not bound allocator/runtime overhead. Every limit row records derivation, source enforcement, before-allocation limitations, boundary and boundary+1 obligations and refusal disposition. Neither an iterator, post-allocation RSS measurement nor logical payload measurement is accepted as complete memory admission.

**Safe Scratch Inspector acceptance: BLOCKED.**

## 7. U2 R5 — physical catalog contract

`physical-catalog-inventory.json` contains exact source spans, expanded table-column declarations, generated expressions, explicit indexes, autoindexes, ordered FK tuples, timing and comparison source.

| Table | Columns | Primary key |
|---|---:|---|
| meta | 7 | id INTEGER PRIMARY KEY / rowid alias |
| scopes | 5 | key |
| sessions | 6 | id |
| streams | 13 | id |
| rides | 2 | key |
| records | 24 | id |
| permits | 24 | id |
| invocations | 45 | id |
| invocation_evidence | 48 | event_id |

Every non-meta text-PK table contributes one expected autoindex. Column order/types, NOT NULL, PK positions and stored-generated flags are compared in `compareV2PhysicalCatalog()`. Full table SQL is compared through literal-aware SQL token comparison; that covers generated expressions, CHECK predicates and FK timing not available from `foreign_key_list`. Ordered FK groups, index origin/uniqueness/partial predicates, BINARY key collation/direction and auxiliary rowid entries are separately compared.

The 39 relationships include six declared `DEFERRABLE INITIALLY DEFERRED`; the remaining 33 are `NOT DEFERRABLE INITIALLY IMMEDIATE`. Metadata expects application_id `0x52414532`, user_version/version 2 and schema identity `RAHAL_RAW_EVIDENCE_SQLITE_V2`. V1/incompatible files must be refused, never migrated or repaired to match.

Existing source conflicts remain explicit in `V2_SOURCE_CONFLICTS`: retained D9A representations and terminal reservation shapes are not authority to invent new semantics or release accounting.

**Important outcome:** the comparator unconditionally reports `accepted: false`, `operationallyAccepted: false`, and either `INCOMPATIBLE` or `UNRESOLVED`. Matching table/index/FK rows are insufficient because the full accepted guard/handoff edition is unresolved.

Missing/extra/modified physical objects in the actual current database are **NOT VERIFIED**: no database was opened. The inventory does not present source definitions as observed SQLite state. WAL, Scratch, profile, cleanup and original preservation remain subject to the R4 matrix.

Historical A36.1 physical/backup diagnostics contain nine selected cases, 9 passed, 0 failed, 0 skipped. They include positive file-backed catalog/backup, missing index, unexpected trigger, altered CHECK, wrong FK timing and auxiliary immediate/deferred COMMIT cases. The receipt explicitly says fullAcceptance=false, actualOwnerGuardianLifecycle=false and runtimeClosureComplete=false. Its raw log/hash and full recorded input-hash comparison are in `historical-engine-evidence.json`; it is not a current U2 closure receipt.

## 8. Approved Node runtime identity and acquisition

The request's exact Node version is v26.13.0, Linux x64; executable SHA-256 is:

```text
0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b
```

Retained location:

```text
generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node
```

The file exists outside Git-tracked source, and Python SHA-256 plus independent `sha256sum` match the requested digest. ELF headers/dynamic dependencies were read with `readelf`, never `ldd` or native loading. This proves retained file identity, not its current execution or loaded dependencies.

The ordinary shell resolves a **wrapped Node22 path**, not this candidate. Its wrapper hash is recorded separately; it is not mislabeled the underlying executable's hash. `readelf` cannot read a shell wrapper as ELF; that diagnostic is not a failed qualification.

`recover-runtime-a33.py` describes:

- `https://nodejs.org/download/release/v26.13.0/`
- `SHASUMS256.txt` and `.sig`
- `node-v26.13.0-linux-x64.tar.xz`
- archive SHA-256 `d28a96af6c38596f6d9d97c0ee531c13d238d757742387d1928de822d959e997`
- separate header archive identity and extracted `bin/node` digest.

Historical recovery receipts distinguish initial key-import failure, signature verification, archive identity, executable mismatch against the then-active literal, subsequent Owner executable approval, support correction and mapping refusal. The script derives release fingerprints from an upstream README and verifies the detached signature; a complete independently approved immutable signer trust provenance is not inferred from HTTPS or the receipt's boolean. No network acquisition, signature re-execution, extraction, installation or runtime execution occurred now.

`run-native.py` also refers to a stable `native-artifacts/a24/runtime/...` location; currently `native-artifacts` contains only `.gitignore`, not a ready runtime/native tree. The retained generated-output location is real but is not a reproducible CI provisioning contract.

### Declared / installed / selected / loaded / verified

| Layer | Result |
|---|---|
| Declared workspace | Node22 (`.replit:1`) |
| Declared CI ordinary/readiness | 22.23.5 |
| Root/API/mobile package engines | NOT ESTABLISHED |
| EAS explicit Node pin | NOT ESTABLISHED |
| Existing candidate artifact | v26.13.0-named Linux-x64 binary with matching requested bytes |
| Shell-selected command | Node22 wrapper path; not executed in this audit |
| Executed approved binary now | NOT RUN |
| Loaded built-in engine/native linkage now | NOT VERIFIED |
| Static executable-byte identity | PASS against latest requested digest |
| Uniform active runtime pins | FAIL: A422 source uses different executable/support literals |

No version was chosen, upgraded or substituted.

## 9. SQLite engine identity and Compile Options

Expected version: **3.54.0**.

Expected full Source ID:

```text
2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3
```

The full value is in `inspectionPins.node.ts`, `runtime-qualification-a33.mjs`, tests and historical runtime receipts; A40.22 separately records its hash component. Thus **EXPECTED SOURCE ID is established**, not invented.

The current source asserts compile-option digest:

```text
152c89a47848df7dab9621b7a710ab1ae84319aac5fb1060ccc53b07b60ed139
```

`inspectionWorker.node.ts:49–52` hashes a sorted option JSON array. The historical A36.1 receipt includes a full 51-option observed list whose compact JSON SHA-256 matches that assertion. The exact list is reproduced in `historical-engine-evidence.json`. It includes `COMPILER=clang-20.1.8`, `THREADSAFE=1`, `SYSTEM_MALLOC`, `MAX_SCHEMA=10000000`, `MAX_LENGTH=1000000000` and other compile defaults. These compile maxima are not approved application resource budgets.

Distinctions:

- Approved independent full expected option set: **NOT ESTABLISHED** from a recovered complete governing specification.
- Source assertion: **PASS** as an existing explicit digest expectation.
- Historical observed option list and matching digest: **PASS** for that historical byte-level comparison.
- Current loaded engine/options: **NOT VERIFIED**, because invocation is forbidden.

A33's retained compatibility receipt observed `Database`, `DatabaseSync`, `Statement`, `StatementSync`, `backup`, constants and N-API exports with the expected version/Source ID. It nevertheless reports REFUSED, with `LOADED_SUPPORT_BACKING_IDENTITY_UNPROVED` before and after. Those partial observations are not upgraded to runtime closure.

No generic sqlite3 CLI was invoked or accepted as proof of Node's embedded engine.

## 10. Native build inputs and bindings

`native-build-dependencies.json` inventories 353 relevant existing inputs with exact path/hash, static consumers/line references, build-command/flag anchors, stages, platform, expected-output limits, evidence and missing qualification. It includes separate Health Phase4N items explicitly labeled **not P2.12 U4 evidence**. Static filename references are not themselves proof of reachable production use.

Principal P2.12 boundaries:

| Input / path family | Actual consumers and stage | Missing acceptance evidence |
|---|---|---|
| Approved Node binary and support library | Recovery/runtime scripts; command-scoped support selection; process runtime | Uniform source pins, exact loaded backing objects and full runtime receipt |
| Built-in `node:sqlite` | `sqlite.node.ts`, private connection and ownership/Worker modules | Current exact engine/option/load evidence; not a separately linked SQLite addon |
| `connectionHostA29.node.c`, authority/registration sources | Private native host load and Guardian registration | Current-input ABI/load, authenticated host/connection and lifecycle acceptance |
| `guardianVfsA405.node.h`, `sqliteVfsA28.node.c`, SHM/URI/file-policy headers | Same-engine registration, native I/O and Guardian RPC | All callbacks, typed descriptor transfer, sessions, terminal SHM references and independent connections |
| `catalogCapture.node.c`, `catalogReaderA28.node.c`, limits/format headers | Same-engine catalog capture/row protocol | Complete pre-effect admission, exact bounds and actual trusted Inspector chain |
| `inspectionGuardianA27.node.c`, Owner/Broker/Worker sources | Process/descriptor/runtime boundaries | Current trusted composition, all actors, reap, loader/DSO identity and resource completeness |
| `cowUffdDeviceA405.node.c/.h`, observer/user-mode headers | COW/native observer inputs | Exact kernel/backing and allowed COW evidence; no repeated EPERM probes |
| Native SDK headers / upstream source / compiler/link flags | `prepare-sqlite-sdk-a34.py`, build scripts | Exact accepted header/source/runtime bindings, compiler/libc/TLS ABI and current outputs |
| Expo platform inputs | `artifacts/rahal/app.config.js`, `artifacts/rahal/eas.json`, root `eas.json`, `lib/expo-location/android/build.gradle` | Mobile build declarations are not a P2.12 Linux-x64 SQLite runtime contract |

Existing flags include C11/O2/warnings-as-errors, shared/PIC for addons, Node/SQLite include paths and `-ldl`; source pins explicitly forbid linking a second `-lsqlite3`. TLS dialect compatibility (`-mtls-dialect=gnu`) matters for TLS-using helpers built with the available Nix toolchain, as demonstrated by prior ABI receipts; compile-only success cannot prove load compatibility. No native file was compiled or loaded now.

No tracked `binding.gyp`, CMake project or Makefile was found in the scoped tracked filename inventory as an alternative P2.12 build authority. A file's language or `.node` extension is not proof it is required. The active expected `native-artifacts` output directory is not populated.

## 11. Current qualification wiring

`qualification-wiring-map.json` lists current runner paths/hashes, command-construction anchors, runtime selectors, assertions, outputs and permissions. Scripts were read as text, never imported/executed.

| Entry | Trigger / command | Selection / runtime | Disposition |
|---|---|---|---|
| `.github/workflows/rahal-u2-qualification.yml` | Manual `workflow_dispatch`, Development-ref condition | ubuntu-24.04; Node22.23.5; pnpm10.26.1; `python3 -B scripts/ci/run.py qualification` | Readiness refusal, not native qualification; NOT RUN now |
| `scripts/ci/run.py qualification` | Manual/readiness phase | Writes `qualification-prerequisites.json` and blocked receipts under `CI_EVIDENCE_DIR` | Explicitly no complete approved stable-source acceptance point |
| `scripts/p212/run-native.py` | Manual Python script | Ordinary shell Node for tooling; separately checks approved runtime; builds and exercises selected helpers | Historical scoped component runner; not complete U4 |
| `scripts/p212/recover-runtime-a33.py` | Manual recovery script | Official archive/signature and exact digests; command-scoped support; private output root | Would acquire/extract/execute; forbidden now |
| `runtime-qualification-a33.mjs`, `runtime-regression-a407.mjs`, `runtime-snapshot-a34.mjs` | Explicit selected-Node invocation | Exact process/SQLite/native identity assertions | Diagnostic/partial runtime evidence, not predecessor closure |
| `prepare-sqlite-sdk-a34.py`, `verify-native-a33.py`, `check-native-dependencies.mjs` | Manual preparation/verification | SDK/header/source/ABI/input discovery and scoped outputs | Preparation can build/download/execute depending on entry; NOT RUN now |
| `catalog-qualification-a361.ts` | Approved Node with type stripping | Physical file, backup, limits/profile and scoped fault cases | Historical 9-case diagnostic explicitly not full acceptance |
| `sqlite-isolation.mjs` / `.test.mjs` | Imported isolation layer and tests | Credential-free disposable filesystem guard | Useful boundary, not native runtime or catalog acceptance |
| `.qualification/phase4n/runner.cjs` | Health qualification entry | Health/production binding harness, not P2.12 SQLite engine identity | Separate continuity lane; no invocation or port/startup |
| `.qualification/phase4n24/*` | Source/build/contract fixtures and checks; no `runner.cjs` found there | Phase4N Health-native work | Do not repurpose or claim P2.12 qualification |

`package.json` scripts do not expose a complete P2.12 integrated acceptance command. A set of historical `run-aNN` scripts is not inferred to compose into a complete current runner. Output paths, environment allowlists and subprocess commands vary; their exact source anchors are attached rather than inventing a single canonical invocation.

No workflow was dispatched, rerun, enabled or edited.

## 12. Test and evidence status

`test-matrix.json` enumerates all twelve requested test classes and the nine required Guard mutation scenarios. `test-source-inventory.json` lists 35 current relevant test/qualification/regression files with source digests and exact static test declaration expressions/line numbers. Dynamic template/loop expansion is explicitly not a fully resolved case manifest. `historical-receipt-index.json` records 230 relevant historical receipt summaries and exact file hashes.

For every current required qualification row:

- Execution during this audit: **NOT RUN**.
- Passed/failed/skipped counts: **NOT ESTABLISHED** (`null`), not zero.
- Input required: exact current source, approved runtime/catalog/resource/authority inputs and a disposable isolated environment.
- Full current acceptance source binding: absent, not inferred from commit labels.

Historical evidence is not discarded:

- A36.1 catalog/backup: selected 9, passed 9, failed 0, skipped 0; exact historical command, input hash comparison and raw stdout hash verification are attached. Not full acceptance.
- A33 runtime compatibility: expected engine and exports observed, but final status REFUSED for loaded-support backing identity. Not runtime closure.
- A40.22 source compilation/pure metadata checks: historical receipts with limited source scope. They do not complete Inspector/Owner/provider admission.
- Most recent hosted Development run `45697699126`, attempt 1, commit `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`: ordinary Fast/current+historical types, 361 integration tests, 54 storage tests and 228 other tests, 643 executed passing in total, zero failed/skipped. Native component status remained BLOCKED_NOT_RUN; overall unified review BLOCKED. Existing verified artifacts were read, not downloaded or rerun now. Storage54 refers to the ordinary API storage suite, **not** the full P2.12 SQLite catalog/native suite.

No missing receipt is counted as passed; NOT APPLICABLE is not converted to PASS. A complete current dynamic test-case manifest and per-case current qualification receipts remain missing evidence.

## 13. Required tests NOT RUN and reasons

All approved-runtime U1 re-verification, full U2 positive/negative catalog/Guard acceptance, trusted Inspector preflight/materialization bounds, same-engine dual-role backup, V1/incompatible original preservation, profile/limit readback, cleanup success/failure, real concurrent sessions/SHM, COMMIT uncertainty, controlled crash/reopen, WAL evidence and full U4 qualification were **NOT RUN in this audit**.

The current Owner directive explicitly forbids tests, builds, runtime/database/actor launches and qualification. In addition, unresolved Guard/caller/resource/provider/pin/runner prerequisites prevent interpreting existing component diagnostics as equivalent acceptance. U4 has separate predecessor and permission blockers.

Past run counts are retained with their original identity. They are not relabeled as newly executed or current qualification.

## 14. Work preparable without qualification

| Category | Permitted now? | Implementation authority needed? | Approved runtime needed now? | DB access now? | Qualification? | Evidence |
|---|---|---|---|---|---|---|
| Read-only source audit | Yes | No | No | No | No | Bound source excerpts/manifests |
| Static catalog/Guard inventory | Yes | No | No | No | No | SQL definitions/hashes/disposition gaps |
| Runtime provenance documentation | Yes | No | No execution | No | No | File hashes, historical trust-chain references |
| Build-input inventory | Yes | No | No execution | No | No | Source consumers/flags/output contracts |
| Test-matrix preparation | Yes | No | No | No | No | Static declarations and missing current receipts |
| Runner documentation | Yes | No | No | No | No | Entry-point/runtime/output map |
| Disposable-environment preparation plan | Documentation only | Actual provisioning needs separate permission | Required before applicable execution | No actual access authorized | No for plan | Identity/permission/isolation/teardown prerequisites, no invented contract |
| Actual native qualification | No | Explicit execution authorization plus predecessor closure | Yes, exact runtime | Real isolated files only after authorization | Yes | Complete current-source runner/receipts and all mandatory cases |

No environment was provisioned.

## 15. Original nine P2.12 findings

The separately named Accepted Evidence Continuity Pack was not recovered. The following preserves the current directive's supplied prior statuses as **historical input**, not independently proven technical closure. No H/U relationship is invented.

| Finding | Current audit status | Source-grounded dependency / classification |
|---|---|---|
| B4 finite capacity/reentrant reservation | BLOCKED | Resource admission/source policy and authenticated provider reserve/release remain incomplete; relevant to admitted Inspector/U2, later enforcement and U4; local metadata work can proceed only with implementation authority |
| Integrated SQL/Projection | NOT VERIFIED | Source models, generated projection columns and ordinary-failure drafts exist; full G1–G10/loader schedule incomplete; primary U3 interface, not complete U2 Guard approval |
| RESOLVED_EXISTING | NOT VERIFIED | D8 pure vectors and non-owning source states exist; Owner Register preserves canonical ownership and forbids premature release; full accepted physical behavior not established |
| CORE_DISPATCH_PREVENTED E/S/W | BLOCKED | `V2_SOURCE_CONFLICTS` explicitly records retained D9A mismatch; E/S/W settlement cannot be inferred or encoded in an arbitrary field; unresolved semantics remain protected |
| Phase 2 Bridge | NOT VERIFIED | Protected original boundary; continuity pack/interface acceptance not recovered; no Phase 2 modifications or inferred compatibility |
| Recovery Epoch Enforcement | NOT VERIFIED | Source/recovery vectors are not complete current file-backed/actor evidence; U3 interface and U4 uncertainty/reopen prerequisite |
| Cross-origin Coordinator Sequence | BLOCKED | Sequence A/B unresolved; no policy selected; gate mapping beyond actual source references NOT ESTABLISHED |
| SQLite Runtime Pin | FAIL | Current requested digest matches retained file but diverges from active A422 declarations; loaded identity still NOT VERIFIED |
| Final Consistency Audit | NOT VERIFIED | Historical documentary-delivery status does not prove final technical acceptance; a new audit also cannot close implementation or qualification |

Preserved unresolved decisions: Close-scope Alternative A/B, Coordinator Sequence A/B, Provisional Reservation Token, D9A/D9B, unsupported Close, Survivor/restore dependencies and Phase 1/2 protections. The Owner Register's architecture directions are not approval of missing literal operational definitions.

## 16. H1–H20 traceability

Exact scopes and evidence references are in `h1-h20-traceability.json`, derived from:

```text
docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md
```

That document labels these as proposed package identifiers, not renamed G gates, historical H01 tests or blanket approvals. Therefore scope-authority for the whole H1–H20 set is **NOT ESTABLISHED as a single Owner-approved roadmap**. H2/H3/H4 have separate recorded documentary closeouts; H2 records policy selection, H3 adversarial policy review, H4 design/readiness review. They do not prove Health protection or native execution closure.

H1 and H5–H20 current accepted statuses are NOT ESTABLISHED from the retrieved authoritative acceptance records. H2/H3/H4 latest technical/native status is NOT VERIFIED by their documentary labels. No P2.12 relationship or overall Health closure is inferred. Task #8 and Health calculations are untouched.

## 17. Matrix A — U2 closure

See the full rendered matrix below and `prerequisite-matrix.json/U2`. The one source-shape PASS for non-null guards is deliberately separated from failed readiness. No U2 CLOSED claim is made.

## 18. Matrix B — U4 prerequisite readiness

See the full rendered matrix below and `prerequisite-matrix.json/U4_prerequisites_only`. Expected identity/source-value PASS entries are not current executed/loaded evidence and do not activate U4.

## 19. Dependency graph

```text
Recover original U1 acceptance/raw receipt and source/runtime bindings
    -> independently establish full predecessor closure
    -> U2 Schema and Catalog Preparation acceptance eligibility

Complete accepted Guard inventory and dispositions
 + trusted lease / stable original identity
 + built-in same-engine bounded Scratch backup/inspection path
 + complete pre-allocation resource admission
 + approved profile/readback / cleanup / preservation
 + complete positive and negative current-source tests with no required skips
    -> U2 UNIT CLOSED (not reached)
    -> separately permitted U3 Independent Enforcement and Loaders
    -> complete SQL bypass / loader / accounting / recovery acceptance
    -> U3 UNIT CLOSED (not reached)
    -> separately authorized U4 Native Qualification

Uniform exact Node/support/SQLite/options + build/link/load provenance
 + exact actor/DSO/kernel mapping/COW identity
 + authenticated provider contract where required
 + complete isolated current-source runner
    -> U4 prerequisite readiness (not reached)
    -> concurrency / ambiguous COMMIT / controlled interruption / reopen / WAL
    -> U4 UNIT CLOSED (not attempted)

H1-H20 Health continuity: separate namespace and evidence lane.
```

These arrows describe requirements, not permission to start work.

## 20. Missing Owner/provider/authority inputs

1. Original accepted U1 closure receipt/log/diff and exact runtime/source bindings, or an explicitly authorized subsequent bounded verification. Do not infer receipt existence from a CLOSED label.
2. Recoverable Accepted Evidence Continuity Pack and latest approved B2.12 roadmap identities, plus any approved complete Guard/SQL disposition source not present in the inspected references.
3. Complete operational G1–G10 Oracle/retain-replace-drop decisions. Local engineering remains separately incomplete; lack of an Oracle does not excuse all those gaps.
4. Explicitly reconciled source-correction permission for executable/support pins after the current request's different literal. No new Node version is requested or proposed. Earlier support correction, A422 instruction and current requested identity are all preserved.
5. Full approved expected Compile Options provenance; an observed list and source assertion are not automatically that approval.
6. Actual authenticated provider reservation/release contract: receipt schema, verifier/trust root, workspace/volume/filesystem binding, lease/COW semantics, capacity/accounting dimensions and independent release proof. Local preallocation/counters are not external capacity.
7. Unresolved Close/Sequence/Provisional Reservation/D9 constraints remain unselected. No policy decision is fabricated to clear them.
8. Any future execution requires exact isolated-environment/permission/terminal-cleanup authorization; it is not supplied by this report.

## 21. Exact source blockers and impact

`remaining-blockers.json` rebinds every historical local/external/runtime/Owner row to current source, reports changed hashes and locates its actual current anchor. Thirteen of the fourteen historical source hashes still match; Backup differs and its live line 519 was checked directly. Historical matrices copied into the bundle are prefixed `historical-` and are never silently edited into current claims.

Additional audit-specific blockers are U1 acceptance evidence recovery, missing named continuity/roadmap documents, active-versus-requested pin divergence, complete expected Compile Options approval, complete dynamic acceptance case manifest and absence of a full current U2/U4 runner. Their impact and smallest next action are recorded above and in the two prerequisite matrices.

The semantic allocation inventory has 1,022 rows, all `semanticReviewComplete=False`. Its preserved broader union was historically reported as 1,081; no increased term limit or semantic completion is inferred. Required costs, overlap/destructors and pre-effect admission remain unknown for unreviewed routes. Admission stays closed; unknown is never zero.

## 22. Recommended next smallest work package — not executed

First recover and bind the original U1 closure receipt and missing canonical continuity/roadmap references. In parallel **documentarily**, resolve the active-source/requested-runtime pin discrepancy against the exact latest Owner text and prior accepted support decision; do not download or execute anything.

Once that evidence is available, the smallest source work authorization should name the already-frozen U2 trusted Scratch/Guard-catalog connection boundary and exact files, including the real original-readonly / independently authorized Scratch backup roles and pre-materialization limits. It should explicitly retain all fail-closed guards until their connected replacement is proven. Its test permission and stable-source mandatory acceptance must be stated separately; it must not activate U3/U4, claim provider authority, reopen Health/Task #8 or revise architecture.

This is a recommendation only. No task was started, no implementation plan was substituted for this audit, and no approval is inferred.

## 23. Preservation statement

- No source, SQL, schema, migration, dependency, runtime declaration, workflow or qualification file was edited, deleted or renamed.
- No staging, commit, push, pull, merge, rebase, reset, restore, switch, clean, deployment or Main promotion.
- No secrets read or printed. Non-secret workspace metadata query did not return runtime-managed values.
- Only authorized GitHub reference reads used the existing authenticated Git proxy; no live provider/database/R2 access.
- No application/API/Guardian/Owner launch or restart; pre-existing workflows were not controlled.
- No Node26 execution, SQLite opening/probe, native loading/build, test/harness, crash/concurrency experiment, workflow dispatch or acceptance.
- Historical evidence was read and hashed, never rewritten. Read-only source/reference excerpts in this new audit bundle are new copies, not replacements.
- Final manifest verification, raw Git state, remote reads and source/config hashes are attached. New outputs remain in Git-ignored `generated-artifacts/p212-readiness-audit-20261126/`.

**Final state:** U2 remains OPEN; U3 and U4 NOT ACTIVATED. No U2 CLOSED, U4 QUALIFIED or overall P2.12 closure is claimed. Historical U1 CLOSED remains recorded with the explicit independent-verification gap. Application admission remains CLOSED, native materialization REFUSED, capacity NOT_RESERVED and accounting incomplete.

---

## Rendered machine-readable appendices

The accompanying appendices are generated from the attached JSON inventories. They preserve explicit unknowns; no source or runtime code is evaluated to produce them.

### Appendix A — U2 closure matrix

| Requirement | Status | Source/evidence | Exact blocker |
|---|---|---|---|
| U1 predecessor proof | NOT VERIFIED | authority/P2.12_LOCKSTEP_v1.0.txt §3; u1-receipt-candidates.json | Owner historical U1 CLOSED statements exist; complete raw pure-run closure receipt not recovered |
| Complete expected catalog | BLOCKED | physical-catalog-inventory.json | Guard approval/complete expected edition unresolved |
| Guard Catalog not null | PASS | sqlite.node.ts:696-705; guardSpecification.node.ts | Non-null source shape only, not complete enabling Oracle |
| Complete Guard-to-Invariant mapping | BLOCKED | guard-catalog-inventory.json | 21 drafts/27 denials/28 proposal dispositions do not establish approved complete set |
| Trusted Safe Scratch Inspector | BLOCKED | scratch-inspector-matrix.json | Real trusted controller/production opener and backup chain incomplete |
| Pre-materialization limits | BLOCKED | resource-limit-matrix.json; sqlite.node.ts:1028 | Complete native/JS peak admission unknown; materializer refuses |
| Consistent Scratch copy | NOT VERIFIED | storeOwnership.node.ts:518 | Historical fixture copy is not current production dual-role backup |
| Original preservation | NOT VERIFIED | sqlite.node.ts:1035-1063 | No current-input full byte/identity receipt |
| All nine tables and column order/types/PK/generated/CHECK | NOT VERIFIED | physical-catalog-inventory.json | Static inventory exists; no current physical runtime observation |
| 46 explicit indexes and 8 autoindexes | NOT VERIFIED | physical-catalog-inventory.json | Static matching counts not physical proof |
| 39 FK relationships and deferred timing | NOT VERIFIED | physical-catalog-inventory.json | Full SQL timing model exists; COMMIT behavior not proven by PRAGMA |
| Positive and negative guard/catalog tests | NOT RUN | test-source-inventory.json | No complete current-runtime acceptance authorized or present |
| V1/incompatible file preservation | NOT VERIFIED | v1FixtureA30.node.ts; sqlite.node.test.ts | Current before/after bytes absent |
| WAL and Scratch behavior | NOT VERIFIED | storeOwnership.node.ts; guardianVfsA405.node.h | Actual multi-actor lifecycle/current evidence absent |
| Connection Profile and readback | NOT VERIFIED | sqlite.node.ts:64,1113 | Historical scoped readback only |
| Cleanup after success/failure | NOT VERIFIED | sqlite.node.ts:1066; scratchCleanupA30.node.c | Current actor/retained-reference terminal proof absent |
| No required skips / complete current receipt | NOT RUN | test-matrix.json; qualification-wiring-map.json | No completed canonical full current acceptance runner/receipt |

### Appendix B — U4 prerequisite matrix

| Requirement | Status | Source/evidence | Exact blocker |
|---|---|---|---|
| U2 then U3 genuinely CLOSED | BLOCKED | LOCKSTEP §§4-6 | U2 remains open; no U3 closure evidence |
| Approved Node version/platform/file | PASS | runtime-file-identities.json | Static file hash match only, not selected/loaded process |
| Exact executable pin selected uniformly | FAIL | runtime-identity-matrix.json | Active A422 pin differs from requested LOCKSTEP hash |
| Signed acquisition chain | NOT VERIFIED | A33 recovery.json signedManifestVerified; authority/runtime evidence references | Historical signature/archive receipts; fresh complete trust-chain audit not performed |
| Stable reproducible local/CI location | BLOCKED | runtime-file-identities.json; qualification workflow | Retained generated output exists; declared stable native-artifacts location empty; CI Node22 readiness only |
| SQLite 3.54.0 | NOT VERIFIED | historical-runtime-evidence.json | Historically observed, not loaded now |
| Exact SQLite Source ID | PASS | runtime-identity-matrix.json | Expected source identity established; current observation not performed |
| Approved exact Compile Options | NOT ESTABLISHED | historical-engine-evidence.json; inspectionPins.node.ts | Historical full list and source hash assertion exist; independent full Owner-approved set not located |
| DatabaseSync and backup exports | NOT VERIFIED | historical-runtime-evidence.json | Historical aliases/exports present; no current invocation |
| Current-input native build/link/load | NOT VERIFIED | native-build-dependencies.json | Build success does not establish N-API ABI/load or exact runtime closure |
| Authenticated provider/whole-engine admission | BLOCKED | remaining-blockers.json B03/LOCAL-RESOURCE | No authenticated external reserve/release contract or complete resource accounting |
| Trusted original/backup/Scratch/Owner/Inspector | BLOCKED | scratch-inspector-matrix.json; remaining-blockers.json | Independent local integration gaps |
| Exact DSO/kernel backing/COW identity | BLOCKED | historical-runtime-evidence.json errors; remaining-blockers.json MAPPING | Mapping backing identity remains refused; no new probes |
| Isolated real files and two independent connections | NOT VERIFIED | storeOwnership.node.test.ts; vfs-engine-a408.mjs | Historical scoped tests not current U4 evidence; no file opened |
| Concurrent writes same identity | NOT RUN | qualificationRunA28.node.py; qualification.node.test.ts | Complete current authorized two-connection/independent observer witness absent |
| Ambiguous COMMIT | NOT RUN | qualification.node.test.ts; qualificationA29.node.test.ts | No current approved file-backed uncertainty receipt |
| Controlled interruption and reopen/recovery | NOT RUN | scripts/p212/close-uncertainty-a37.c; recovery.test.ts | Complete current actor/control/recovery runner absent |
| WAL examination | NOT RUN | storeOwnership.node.test.ts; catalog-qualification-a361.ts | No current U4 file/WAL/reopen evidence |
| Before/after hashes; no lost evidence/duplicate effect | NOT RUN | qualification-wiring-map.json | Partial historical diagnostics cannot qualify whole lifecycle |
| Complete runner/source-bound receipts/no unresolved outcomes | BLOCKED | qualification-wiring-map.json; test-matrix.json | Current readiness workflow deliberately refuses qualification |

### Appendix C — All 22 Safe Scratch Inspector requirements

| # | Requirement | Status | Source | Finding |
|---|---|---|---|---|
| 1 | Trusted Inspection Lease | BLOCKED | artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:68 | Native lease exists for private fixtures; trusted production admission absent |
| 2 | Concurrent source mutation prevention | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:68 | Exclusive lease/independent holder discipline needs full actors and source-bound receipt |
| 3 | Original file identity | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1035 | Identity/stat checks exist; pathname check alone does not pin later SQLite open |
| 4 | Symlink/replaced path rejection | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1037 | Source checks plus native descriptor path; current end-to-end replacement witness absent |
| 5 | Consistent SQLite Scratch backup | BLOCKED | artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:519 | Fixture stage backup is not real original-readonly/Guardian-writable dual-handle chain |
| 6 | Page count verification | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1086 | Static helper; current trusted call chain not complete |
| 7 | Scratch file size verification | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1093 | Exact page product and no sidecars required in helper |
| 8 | Scratch-only open | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/inspectionWorker.node.ts:41 | Worker attaches Scratch through special VFS; fixture uses memory control DB; production Inspector not complete |
| 9 | Approved Connection Profile | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:64 | Profile data exists; approval/source provenance and original-versus-Scratch settings must remain distinct |
| 10 | Actual profile readback | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1113 | Exact get/readback and finally-close exist; no current execution |
| 11 | SQLite limits before queries | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1133 | Setter/readback helpers exist; native preparation/constructor allocations not wholly bounded |
| 12 | Row-count preflight | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1153 | Scalar count of bounded expected+1 projection before retained output; not full engine bound |
| 13 | Per-row output bound | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1191 | Logical field max, payload bounds; total row/object overhead and trusted limits incomplete |
| 14 | Aggregate output bound | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1199 | Logical sum checked; cannot claim complete pre-allocation native/JS accounting |
| 15 | Refuse before dangerous materialization | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1031 | Legacy materializer unconditionally refuses before prepare |
| 16 | Full materialization after preflight | BLOCKED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1028 | Not implemented through the refused API; bounded native wire is a separate incomplete-admission route |
| 17 | V2PhysicalObservation creation | BLOCKED | artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts:64 | Native wire conversion requires unresolved whole-engine admission/reservation |
| 18 | Complete expected-catalog comparison | BLOCKED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1223 | Tables/index/FK model compares; guard completeness remains unresolved |
| 19 | Statement/connection closure | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:61 | Finally/explicit close source exists; errors and actor death require integrated current evidence |
| 20 | Scratch cleanup on success | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1066 | Private directory identity checked; fixture/native Guardian cleanup not fully accepted |
| 21 | Scratch cleanup on failure | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1079 | Cleanup failure surfaced with AggregateError, not success; current end-to-end proof absent |
| 22 | Original identity/byte preservation | NOT VERIFIED | artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts:1055 | Stat comparison alone is not byte proof; historical scoped before/after diagnostics are not current qualification |

### Appendix D — H1–H20 exact traceability

| ID | Recorded scope | Latest status evidence | Lane |
|---|---|---|---|
| H1 | master architecture synthesis | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:74 | Separate Health continuity |
| H2 | Offline Health owner decision package review | Recorded CLOSED AS POLICY REVIEW; Q01-Q16 selected, no implementation implied; docs/health-v9-master-architecture-plan/h2-offline-owner-policy/H2-CLOSEOUT.md | Separate Health continuity |
| H3 | policy/architecture adversarial adjudication | Recorded CLOSED AS ADVERSARIAL POLICY/ARCHITECTURE REVIEW; engineering dependencies open; docs/health-v9-master-architecture-plan/h3-policy-architecture-adjudication/H3-CLOSEOUT.md | Separate Health continuity |
| H4 | protection design and native-fact readiness | Recorded CLOSED AS DESIGN/READINESS REVIEW, not native protection closure; docs/health-v9-master-architecture-plan/h4-protection-readiness/H4-CLOSEOUT.md | Separate Health continuity |
| H5 | exact implementation authorization | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:114 | Separate Health continuity |
| H6 | surgical backend/API candidate implementation | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:124 | Separate Health continuity |
| H7 | candidate static and adversarial review | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:134 | Separate Health continuity |
| H8 | execution readiness and authorization | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:144 | Separate Health continuity |
| H9 | Phase 4C native protection/terminal qualification | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:154 | Separate Health continuity |
| H10 | G22 current calculation-path qualification | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:164 | Separate Health continuity |
| H11 | G23 ordinary-writer concurrency qualification | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:174 | Separate Health continuity |
| H12 | G24 HTTP current-result qualification | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:184 | Separate Health continuity |
| H13 | ordinary G25–G37 verification bundle | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:194 | Separate Health continuity |
| H14 | independent oracle reconciliation | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:204 | Separate Health continuity |
| H15 | selected Offline Health client candidate | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:214 | Separate Health continuity |
| H16 | offline/native-device qualification | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:224 | Separate Health continuity |
| H17 | population qualification | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:234 | Separate Health continuity |
| H18 | actual catalog and context coverage | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:244 | Separate Health continuity |
| H19 | final integrated adversarial closure review | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:254 | Separate Health continuity |
| H20 | independent final Health adjudication | NOT ESTABLISHED; docs/health-v9-master-architecture-plan/HEALTH-GATE-DEPENDENCY-MAP.md:264 | Separate Health continuity |

### Appendix E — Current local/external/authority blockers

| ID | Classification | Current source | Historical hash still matches? | Remaining impact |
|---|---|---|---|---|
| LOCAL-META | LOCAL_ENGINEERING | artifacts/rahal/lib/rawEvidence/persistence/localMetadataA422.node.h:25 | True | Extend physical bootstrap subset to all producers, durable owner-death recovery and independently proven terminal release. |
| LOCAL-RESOURCE | LOCAL_ENGINEERING | artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c:180 | True | Review current reachable costs/multiplicities/overlap/destructors including Node/V8, SQLite, OS and loaders; connect all pre-effect points. |
| LOCAL-TEN | LOCAL_ENGINEERING | artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c:154 | True | Original read-only MAIN, WorkerFiles, Other and all internal producer/cleanup/recovery paths. |
| LOCAL-ALIASES | LOCAL_ENGINEERING | artifacts/rahal/lib/rawEvidence/persistence/sqliteFilePolicyA420.node.h:50 | True | Exact parent-child identities, physical pool allocation, terminal reclamation; no arbitrary filename fallback. |
| LOCAL-INSPECTOR | LOCAL_ENGINEERING | artifacts/rahal/lib/rawEvidence/persistence/inspectionActualA27.node.ts:15 | True | Replace fixture admission with trusted one-use capability and actual Guardian-launched generated Worker. |
| LOCAL-BACKUP | LOCAL_ENGINEERING | artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts:519 | False | Original read-only MAIN and authorized Scratch destination must use separate actual Guardian-VFS handles. |
| LOCAL-OWNER | LOCAL_ENGINEERING | artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts:67 | True | Actual trusted inspection, source/resource/catalog/profile and namespace proof must precede consuming one-use admission. |
| LOCAL-ACTORS | LOCAL_ENGINEERING | artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c:174 | True | Connect roles, sessions, pidfds, termination/reap and complete PT_INTERP/transitive DSO manifest. |
| LOCAL-SHM | LOCAL_ENGINEERING_AND_KERNEL_AUTHORITY | artifacts/rahal/lib/rawEvidence/persistence/guardianSharedA420.node.h:54 | True | Full local metadata settlement and verified all-holder reclamation; preserve old charges. |
| B03 | EXTERNAL_PROVIDER | artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c:142 | True | Real reserve/release contract, authenticated canonical receipt schema, verifier/trust root, workspace/volume/filesystem binding and lease/COW semantics. |
| RUNTIME | ENVIRONMENT_ARTIFACT_UNAVAILABLE | artifacts/rahal/lib/rawEvidence/persistence/inspectionPins.node.ts:6 | True | Supply existing artifacts matching Owner pins; do not select the measured mismatching candidates or download substitutes. |
| ORACLE | OWNER_AUTHORITY | artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts:85 | True | Approved complete operational G1-G10 definitions. The 21 exact drafts and 28 historical classifications are not approval. |
| MAPPING | KERNEL_AUTHORITY_AND_LOCAL_ENGINEERING | artifacts/rahal/lib/rawEvidence/persistence/runtimeClosureA28.node.ts:4 | True | Exact backing-object identity and admissible COW/kernel observation; historical mismatch refusal remains. |
| LATER | OWNER_GOVERNED_LATER_GATES | artifacts/rahal/lib/rawEvidence/persistence/operationalMutationContract.node.ts:66 | True | Exact accepted D9A, Sequence A/B, Survivor, Restore and Unsupported Close semantics where required; no invention or U3 activation. |

### Appendix F — Exact 21 existing SQL drafts / invariant mapping

These are source-bound drafts, **not approved or installed operational SQL**. Every `approved_definition_sha256` remains null. Full 27-denial inventory and 28 historical proposal dispositions are in the machine-readable Guard inventory. All SQL below is text only, never executed.

#### `v2_invocation_evidence_update_guard`

- Table: `invocation_evidence`; timing: `BEFORE`; event: `UPDATE`; WHEN: `None`.
- Invariant `G3`: Reject every matched Journal row UPDATE, including a no-op.
- Definition SHA-256 (draft, not approved): `61f0e5606331b73d065a90ba71c31dbd7715ac6dcbd0d3043e5c49475c57cefb`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §4.3 (G3); WP05 M-26/M-27; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_invocation_evidence_update_guard BEFORE UPDATE ON invocation_evidence BEGIN SELECT RAISE(ABORT, 'V2_JOURNAL_UPDATE_FORBIDDEN'); END
```

#### `v2_invocation_evidence_delete_guard`

- Table: `invocation_evidence`; timing: `BEFORE`; event: `DELETE`; WHEN: `None`.
- Invariant `G3`: Reject every matched Journal row DELETE.
- Definition SHA-256 (draft, not approved): `6b87a991087595c664e03db3236eb539d71117c7a3ce6a8e9ffe9b406df91aea`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §4.3 (G3); WP05 M-26/M-27; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_invocation_evidence_delete_guard BEFORE DELETE ON invocation_evidence BEGIN SELECT RAISE(ABORT, 'V2_JOURNAL_DELETE_FORBIDDEN'); END
```

#### `v2_invocation_evidence_insert_collision_guard`

- Table: `invocation_evidence`; timing: `BEFORE`; event: `INSERT`; WHEN: `EXISTS (SELECT 1 FROM invocation_evidence AS prior WHERE prior.rowid = NEW.rowid OR prior.event_id = NEW.event_id OR (prior.invocation_id = NEW.invocation_id AND prior.event_no = NEW.event_no))`.
- Invariant `G3`: Reject an INSERT colliding with rowid, event identity, or Invocation event position before conflict processing.
- Definition SHA-256 (draft, not approved): `6ba15260981fa9b5258519a0aa2a007bd1bb577ade07385779d3b91ce6b7f087`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §4.3 (G3); WP05 M-26/M-27; retained Journal primary key and unique index inventory; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_invocation_evidence_insert_collision_guard BEFORE INSERT ON invocation_evidence WHEN EXISTS (SELECT 1 FROM invocation_evidence AS prior WHERE prior.rowid = NEW.rowid OR prior.event_id = NEW.event_id OR (prior.invocation_id = NEW.invocation_id AND prior.event_no = NEW.event_no)) BEGIN SELECT RAISE(ABORT, 'V2_JOURNAL_INSERT_COLLISION'); END
```

#### `v2_invocation_evidence_rowid_domain_guard`

- Table: `invocation_evidence`; timing: `AFTER`; event: `INSERT`; WHEN: `NEW.rowid <= 0`.
- Invariant `G3`: Persist only positive hidden Journal rowids in this draft design.
- Definition SHA-256 (draft, not approved): `4dd281336b363fcf2504ce9c2923b5d4e6182f4f95dbead893e1b869f04d9123`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §4.3 (G3); WP05 M-26/M-27; draft protection for the retained rowid-table layout; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_invocation_evidence_rowid_domain_guard AFTER INSERT ON invocation_evidence WHEN NEW.rowid <= 0 BEGIN SELECT RAISE(ABORT, 'V2_JOURNAL_ROWID_NONPOSITIVE'); END
```

#### `v2_invocations_delete_guard`

- Table: `invocations`; timing: `BEFORE`; event: `DELETE`; WHEN: `None`.
- Invariant `G3`: Reject direct deletion of an existing Ledger row in the admitted workflow.
- Definition SHA-256 (draft, not approved): `c100865414ef26452a2b1b8ae901f72cc4e25c26565ddf19eef5639b940eb63e`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §4.3 (G3); WP05 M-24; dependency continuation §8.2 #24; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_invocations_delete_guard BEFORE DELETE ON invocations BEGIN SELECT RAISE(ABORT, 'V2_LEDGER_DELETE_FORBIDDEN'); END
```

#### `v2_permits_creator_immutable_guard`

- Table: `permits`; timing: `BEFORE`; event: `UPDATE`; WHEN: `NEW.creating_invocation_id IS NOT OLD.creating_invocation_id`.
- Invariant `G4`: An existing Permit cannot change its creator through UPDATE.
- Definition SHA-256 (draft, not approved): `eaf1a98c3ce842b4ce47884064642c47264fca9ffbe05bf3187d0af2be69a14a`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §4.3 (G4); P1 §2.1; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_permits_creator_immutable_guard BEFORE UPDATE ON permits WHEN NEW.creating_invocation_id IS NOT OLD.creating_invocation_id BEGIN SELECT RAISE(ABORT, 'V2_PERMIT_CREATOR_IMMUTABLE'); END
```

#### `v2_records_quarantine_terminal_guard`

- Table: `records`; timing: `BEFORE`; event: `UPDATE`; WHEN: `OLD.lifecycle_state = 'QUARANTINED' AND NEW.lifecycle_state IS NOT OLD.lifecycle_state`.
- Invariant `G5`: An existing quarantined Record cannot transition out of quarantine through UPDATE.
- Definition SHA-256 (draft, not approved): `2648d87286c4a3602f51c6dd76d92e2a487e189bdade3ea715bc6eb8650068d5`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §3.7 and §4.3 (G5); RL; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_records_quarantine_terminal_guard BEFORE UPDATE ON records WHEN OLD.lifecycle_state = 'QUARANTINED' AND NEW.lifecycle_state IS NOT OLD.lifecycle_state BEGIN SELECT RAISE(ABORT, 'V2_RECORD_QUARANTINE_TERMINAL'); END
```

#### `v2_records_published_receipt_immutable_guard`

- Table: `records`; timing: `BEFORE`; event: `UPDATE`; WHEN: `OLD.published = 1 AND (NEW.published IS NOT OLD.published OR NEW.commit_id IS NOT OLD.commit_id OR NEW.ordinal IS NOT OLD.ordinal OR NEW.publication_counter IS NOT OLD.publication_counter)`.
- Invariant `G6`: Do not unpublish or reassign an established commit, ordinal or publication counter through UPDATE.
- Definition SHA-256 (draft, not approved): `63dd9ccf21faa43573362213966e7f81fe323619557738ac7161ad0027ca766b`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §3.7 and §4.3 (G6); CA §§1/5; A §6.4; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_records_published_receipt_immutable_guard BEFORE UPDATE ON records WHEN OLD.published = 1 AND (NEW.published IS NOT OLD.published OR NEW.commit_id IS NOT OLD.commit_id OR NEW.ordinal IS NOT OLD.ordinal OR NEW.publication_counter IS NOT OLD.publication_counter) BEGIN SELECT RAISE(ABORT, 'V2_PUBLISHED_RECEIPT_IMMUTABLE'); END
```

#### `v2_meta_monotonic_identity_guard`

- Table: `meta`; timing: `BEFORE`; event: `UPDATE`; WHEN: `NEW.incarnation IS NOT OLD.incarnation OR NEW.next_namespace < OLD.next_namespace OR NEW.next_publication < OLD.next_publication`.
- Invariant `G7`: No incarnation change or counter rollback through UPDATE.
- Definition SHA-256 (draft, not approved): `3dcdcec58dfe50d975cc3191c10fbbde73697d6e5d5b98f5b2145f4b5f33c5a5`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §3.1 and §4.3 (G7); P1 §1.2; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_meta_monotonic_identity_guard BEFORE UPDATE ON meta WHEN NEW.incarnation IS NOT OLD.incarnation OR NEW.next_namespace < OLD.next_namespace OR NEW.next_publication < OLD.next_publication BEGIN SELECT RAISE(ABORT, 'V2_META_MONOTONIC_IDENTITY'); END
```

#### `v2_streams_first_cut_immutable_guard`

- Table: `streams`; timing: `BEFORE`; event: `UPDATE`; WHEN: `OLD.admission_state = 'CLOSED' AND (NEW.admission_state IS NOT OLD.admission_state OR NEW.close_high_water IS NOT OLD.close_high_water OR NEW.closed_writer_epoch IS NOT OLD.closed_writer_epoch OR NEW.gate_close_kind IS NOT OLD.gate_close_kind OR NEW.next_invocation IS NOT OLD.next_invocation)`.
- Invariant `G8`: A closed Stream cannot reopen or rewrite its first Cut, closed Writer, close kind or ordinary counter through UPDATE.
- Definition SHA-256 (draft, not approved): `a9cfec80910feed64b8170bddb8f968e9a9d1b817e3067a32c1703c61eb5cf65`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §3.4 and §4.3 (G8); P1 §2; A §6.3/6.7; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_streams_first_cut_immutable_guard BEFORE UPDATE ON streams WHEN OLD.admission_state = 'CLOSED' AND (NEW.admission_state IS NOT OLD.admission_state OR NEW.close_high_water IS NOT OLD.close_high_water OR NEW.closed_writer_epoch IS NOT OLD.closed_writer_epoch OR NEW.gate_close_kind IS NOT OLD.gate_close_kind OR NEW.next_invocation IS NOT OLD.next_invocation) BEGIN SELECT RAISE(ABORT, 'V2_STREAM_FIRST_CUT_IMMUTABLE'); END
```

#### `v2_sessions_final_evidence_immutable_guard`

- Table: `sessions`; timing: `BEFORE`; event: `UPDATE`; WHEN: `OLD.state IN ('FINALIZED_COMPLETE', 'FINALIZED_WITH_DECLARED_LOSS', 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN') AND (NEW.state IS NOT OLD.state OR NEW.manifest IS NOT OLD.manifest)`.
- Invariant `G10`: An established terminal Session state and Manifest cannot change through UPDATE.
- Definition SHA-256 (draft, not approved): `9e8859273c7395ec405740d287647d8a554434833e9b380f8951b8b65ab86e33`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §3.3 and §4.3 (G10); P1 §4; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_sessions_final_evidence_immutable_guard BEFORE UPDATE ON sessions WHEN OLD.state IN ('FINALIZED_COMPLETE', 'FINALIZED_WITH_DECLARED_LOSS', 'FINALIZED_INTERRUPTED_LOSS_UNKNOWN') AND (NEW.state IS NOT OLD.state OR NEW.manifest IS NOT OLD.manifest) BEGIN SELECT RAISE(ABORT, 'V2_SESSION_FINAL_EVIDENCE_IMMUTABLE'); END
```

#### `v2_journal_contiguous_head_guard`

- Table: `invocation_evidence`; timing: `BEFORE`; event: `INSERT`; WHEN: `NEW.event_id IS NOT ('raw-invocation-event:v1:' || json_array(NEW.invocation_id, NEW.event_no)) OR CASE WHEN NEW.event_type = 'INVOCATION_ADMITTED' THEN NEW.event_no IS NOT 1 OR EXISTS (SELECT 1 FROM invocations AS i WHERE i.id = NEW.invocation_id) ELSE NOT EXISTS (SELECT 1 FROM invocations AS i JOIN invocation_evidence AS j ON j.invocation_id = i.id AND j.event_no = i.head_event_no AND j.event_id = i.head_event_id AND j.result_projection = i.row_projection COLLATE BINARY WHERE i.id = NEW.invocation_id AND i.scope_key = NEW.scope_key AND i.session_id = NEW.session_id AND i.stream_id = NEW.stream_id AND i.original_writer_epoch = NEW.original_writer_epoch AND j.scope_key = i.scope_key AND j.session_id = i.session_id AND j.stream_id = i.stream_id AND j.original_writer_epoch = i.original_writer_epoch AND NEW.event_no = i.head_event_no + 1 AND NOT EXISTS (SELECT 1 FROM invocation_evidence AS ahead WHERE ahead.invocation_id = i.id AND ahead.event_no > i.head_event_no)) END`.
- Invariant `G1`: Admission alone starts at one; continuation requires the exact current scoped head, BINARY image and next position.
- Definition SHA-256 (draft, not approved): `455550978544138a3f6b372d8abf0ec9516b4005ef758a2343d42bc978de1e79`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: Mutation Guard Design §§4–5/7; V2 Schema and Authoritative Loader Contract §§4.2–4.3/12, T05; retained t_fk_invocations_head_projection; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_journal_contiguous_head_guard BEFORE INSERT ON invocation_evidence WHEN NEW.event_id IS NOT ('raw-invocation-event:v1:' || json_array(NEW.invocation_id, NEW.event_no)) OR CASE WHEN NEW.event_type = 'INVOCATION_ADMITTED' THEN NEW.event_no IS NOT 1 OR EXISTS (SELECT 1 FROM invocations AS i WHERE i.id = NEW.invocation_id) ELSE NOT EXISTS (SELECT 1 FROM invocations AS i JOIN invocation_evidence AS j ON j.invocation_id = i.id AND j.event_no = i.head_event_no AND j.event_id = i.head_event_id AND j.result_projection = i.row_projection COLLATE BINARY WHERE i.id = NEW.invocation_id AND i.scope_key = NEW.scope_key AND i.session_id = NEW.session_id AND i.stream_id = NEW.stream_id AND i.original_writer_epoch = NEW.original_writer_epoch AND j.scope_key = i.scope_key AND j.session_id = i.session_id AND j.stream_id = i.stream_id AND j.original_writer_epoch = i.original_writer_epoch AND NEW.event_no = i.head_event_no + 1 AND NOT EXISTS (SELECT 1 FROM invocation_evidence AS ahead WHERE ahead.invocation_id = i.id AND ahead.event_no > i.head_event_no)) END BEGIN SELECT RAISE(ABORT, 'V2_JOURNAL_HEAD_MISMATCH'); END
```

#### `v2_ledger_insert_collision_guard`

- Table: `invocations`; timing: `BEFORE`; event: `INSERT`; WHEN: `EXISTS (SELECT 1 FROM invocations AS prior WHERE prior.rowid = NEW.rowid OR prior.id = NEW.id OR (prior.stream_id = NEW.stream_id AND prior.invocation_no = NEW.invocation_no))`.
- Invariant `G3`: No insert can replace an existing Ledger row at a retained unique key or hidden rowid.
- Definition SHA-256 (draft, not approved): `4a27d3b71119cb9452d8687b7903af68ea33f2e994523f3e696904ec2ed41b6f`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: Mutation Guard Design §§4–5/7; V2 Schema and Authoritative Loader Contract §§4.2–4.3/12, T05; retained t_fk_invocations_head_projection; retained Invocation primary key and unique indexes; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_ledger_insert_collision_guard BEFORE INSERT ON invocations WHEN EXISTS (SELECT 1 FROM invocations AS prior WHERE prior.rowid = NEW.rowid OR prior.id = NEW.id OR (prior.stream_id = NEW.stream_id AND prior.invocation_no = NEW.invocation_no)) BEGIN SELECT RAISE(ABORT, 'V2_LEDGER_INSERT_COLLISION'); END
```

#### `v2_ledger_initial_head_guard`

- Table: `invocations`; timing: `AFTER`; event: `INSERT`; WHEN: `NEW.rowid <= 0 OR NEW.head_event_no IS NOT 1 OR NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = NEW.id AND j.scope_key = NEW.scope_key AND j.session_id = NEW.session_id AND j.stream_id = NEW.stream_id AND j.original_writer_epoch = NEW.original_writer_epoch AND j.event_no = NEW.head_event_no AND j.event_id = NEW.head_event_id AND j.result_projection = NEW.row_projection COLLATE BINARY AND j.event_type = 'INVOCATION_ADMITTED')`.
- Invariant `G2`: An inserted Ledger row has a positive rowid and binds its full generated image to scoped admission at position one.
- Definition SHA-256 (draft, not approved): `4414707fb7d7b229d21655e3c2f1001422dcc91cfb2d580a296805113198a52a`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: Mutation Guard Design §§4–5/7; V2 Schema and Authoritative Loader Contract §§4.2–4.3/12, T05; retained t_fk_invocations_head_projection; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_ledger_initial_head_guard AFTER INSERT ON invocations WHEN NEW.rowid <= 0 OR NEW.head_event_no IS NOT 1 OR NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = NEW.id AND j.scope_key = NEW.scope_key AND j.session_id = NEW.session_id AND j.stream_id = NEW.stream_id AND j.original_writer_epoch = NEW.original_writer_epoch AND j.event_no = NEW.head_event_no AND j.event_id = NEW.head_event_id AND j.result_projection = NEW.row_projection COLLATE BINARY AND j.event_type = 'INVOCATION_ADMITTED') BEGIN SELECT RAISE(ABORT, 'V2_LEDGER_INITIAL_HEAD_MISMATCH'); END
```

#### `v2_ledger_advance_guard`

- Table: `invocations`; timing: `BEFORE`; event: `UPDATE`; WHEN: `NEW.rowid IS NOT OLD.rowid OR NEW.id IS NOT OLD.id OR NEW.scope_key IS NOT OLD.scope_key OR NEW.session_id IS NOT OLD.session_id OR NEW.stream_id IS NOT OLD.stream_id OR NEW.original_writer_epoch IS NOT OLD.original_writer_epoch OR NEW.invocation_no IS NOT OLD.invocation_no OR NEW.origin IS NOT OLD.origin OR NEW.creation_counter IS NOT OLD.creation_counter OR NEW.related_invocation_id IS NOT OLD.related_invocation_id OR NEW.head_event_no IS NOT (OLD.head_event_no + 1) OR NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = OLD.id AND j.scope_key = OLD.scope_key AND j.session_id = OLD.session_id AND j.stream_id = OLD.stream_id AND j.original_writer_epoch = OLD.original_writer_epoch AND j.event_no = OLD.head_event_no AND j.event_id = OLD.head_event_id AND j.result_projection = OLD.row_projection COLLATE BINARY)`.
- Invariant `G3`: Advance only from a bound old head and never change original identity, stream position or hidden rowid.
- Definition SHA-256 (draft, not approved): `54ed4c22116e3bee56aba6b4c54ccca5ea26aefa18f6db05383142911f538329`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: Mutation Guard Design §§4–5/7; V2 Schema and Authoritative Loader Contract §§4.2–4.3/12, T05; retained t_fk_invocations_head_projection; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_ledger_advance_guard BEFORE UPDATE ON invocations WHEN NEW.rowid IS NOT OLD.rowid OR NEW.id IS NOT OLD.id OR NEW.scope_key IS NOT OLD.scope_key OR NEW.session_id IS NOT OLD.session_id OR NEW.stream_id IS NOT OLD.stream_id OR NEW.original_writer_epoch IS NOT OLD.original_writer_epoch OR NEW.invocation_no IS NOT OLD.invocation_no OR NEW.origin IS NOT OLD.origin OR NEW.creation_counter IS NOT OLD.creation_counter OR NEW.related_invocation_id IS NOT OLD.related_invocation_id OR NEW.head_event_no IS NOT (OLD.head_event_no + 1) OR NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = OLD.id AND j.scope_key = OLD.scope_key AND j.session_id = OLD.session_id AND j.stream_id = OLD.stream_id AND j.original_writer_epoch = OLD.original_writer_epoch AND j.event_no = OLD.head_event_no AND j.event_id = OLD.head_event_id AND j.result_projection = OLD.row_projection COLLATE BINARY) BEGIN SELECT RAISE(ABORT, 'V2_LEDGER_ADVANCE_MISMATCH'); END
```

#### `v2_ledger_result_head_guard`

- Table: `invocations`; timing: `AFTER`; event: `UPDATE`; WHEN: `NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = NEW.id AND j.scope_key = NEW.scope_key AND j.session_id = NEW.session_id AND j.stream_id = NEW.stream_id AND j.original_writer_epoch = NEW.original_writer_epoch AND j.event_no = NEW.head_event_no AND j.event_id = NEW.head_event_id AND j.result_projection = NEW.row_projection COLLATE BINARY AND j.event_type <> 'INVOCATION_ADMITTED')`.
- Invariant `G2`: A new Ledger head binds the full post-update generated image to a scoped non-admission event.
- Definition SHA-256 (draft, not approved): `3e1133ff4ee70879bffbbee41e0a5508efa04fbd605442cd60560a01191b82fb`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: Mutation Guard Design §§4–5/7; V2 Schema and Authoritative Loader Contract §§4.2–4.3/12, T05; retained t_fk_invocations_head_projection; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_ledger_result_head_guard AFTER UPDATE ON invocations WHEN NOT EXISTS (SELECT 1 FROM invocation_evidence AS j WHERE j.invocation_id = NEW.id AND j.scope_key = NEW.scope_key AND j.session_id = NEW.session_id AND j.stream_id = NEW.stream_id AND j.original_writer_epoch = NEW.original_writer_epoch AND j.event_no = NEW.head_event_no AND j.event_id = NEW.head_event_id AND j.result_projection = NEW.row_projection COLLATE BINARY AND j.event_type <> 'INVOCATION_ADMITTED') BEGIN SELECT RAISE(ABORT, 'V2_LEDGER_RESULT_HEAD_MISMATCH'); END
```

#### `v2_journal_ordinary_failure_image_guard`

- Table: `invocation_evidence`; timing: `BEFORE`; event: `INSERT`; WHEN: `NEW.event_type = 'INVOCATION_FAILURE_OBSERVED' AND NEW.actor_category = 'CORE_WRITER' AND NOT (NEW.failure_stage IS 'CORE_PRE_DISPATCH' AND NEW.failure_code IS 'DISPATCH_PREVENTED') AND NEW.granted_evidence_events = 0 AND NEW.granted_evidence_bytes = 0 AND NEW.secondary_evidence_kind IS NULL AND NEW.affected_permit_id IS NULL AND NEW.evidence_invocation_id IS NULL AND NEW.evidence_event_no IS NULL AND NEW.evidence_record_id IS NULL AND NEW.evidence_commit_id IS NULL AND (NEW.evidence_kind IS NOT 'INVOCATION_FAILURE' OR NEW.comparison_result IS NOT 'NOT_PERFORMED' OR coalesce(length(CAST(NEW.failure_stage AS BLOB)), 0) = 0 OR coalesce(length(CAST(NEW.failure_code AS BLOB)), 0) = 0 OR NEW.resolution_epoch IS NOT NULL OR NEW.secondary_evidence_kind IS NOT NULL OR NEW.candidate_record_id IS NOT NULL OR NEW.candidate_sequence IS NOT NULL OR NEW.candidate_kind IS NOT NULL OR NEW.candidate_length IS NOT NULL OR NEW.candidate_digest IS NOT NULL OR NEW.canonical_permit_id IS NOT NULL OR NEW.canonical_record_id IS NOT NULL OR NEW.comparison_permit_id IS NOT NULL OR NEW.comparison_record_id IS NOT NULL OR NEW.discovered_record_id IS NOT NULL OR NEW.discovered_owner_permit_id IS NOT NULL OR NEW.discovered_commit_id IS NOT NULL OR NEW.discovered_ordinal IS NOT NULL OR NEW.discovered_length IS NOT NULL OR NEW.discovered_publication_counter IS NOT NULL OR NEW.discovered_purged IS NOT NULL OR NEW.evidence_invocation_id IS NOT NULL OR NEW.evidence_event_no IS NOT NULL OR NEW.evidence_record_id IS NOT NULL OR NEW.evidence_commit_id IS NOT NULL OR NEW.conflict_kind IS NOT NULL OR NEW.block_reason IS NOT NULL OR NEW.observed_receipt_record_id IS NOT NULL OR NEW.observed_receipt_commit_id IS NOT NULL OR NEW.observed_receipt_ordinal IS NOT NULL OR NEW.observed_receipt_length IS NOT NULL OR NEW.affected_permit_id IS NOT NULL OR NEW.permit_before IS NOT NULL OR NEW.permit_after IS NOT NULL OR NOT EXISTS (SELECT 1 FROM invocations AS i WHERE i.id = NEW.invocation_id AND i.scope_key = NEW.scope_key AND i.session_id = NEW.session_id AND i.stream_id = NEW.stream_id AND i.original_writer_epoch = NEW.original_writer_epoch AND i.head_event_no + 1 = NEW.event_no AND EXISTS (SELECT 1 FROM streams AS st JOIN sessions AS se ON se.id = st.session_id JOIN scopes AS s ON s.key = se.scope_key WHERE st.id = i.stream_id AND se.id = i.session_id AND s.key = i.scope_key AND s.revoked = 0 AND st.epoch = NEW.original_writer_epoch AND st.claimed = 1 AND st.admission_state = 'OPEN' AND se.state = 'OPEN') AND i.origin <> 'RECOVERY_SURVIVOR' AND i.settled = 0 AND i.disposition <> 'QUARANTINED_INVOCATION' AND i.failure_kind IS NOT 'CORE_DISPATCH_PREVENTED' AND i.reserved_evidence_events >= 1 AND i.reserved_evidence_bytes >= length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)) AND json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', i.reserve_record, 'reserve_ride', i.reserve_ride, 'reserved_payload_bytes', i.reserved_payload_bytes, 'reserved_evidence_events', i.reserved_evidence_events - 1, 'reserved_evidence_bytes', i.reserved_evidence_bytes - length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)), 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) = NEW.result_projection COLLATE BINARY))`.
- Invariant `G1`: For a reference-free zero-grant ordinary Writer failure, independently derive the full logical image, preserve sticky failure and charge the canonical UTF-8 bytes.
- Definition SHA-256 (draft, not approved): `160791cde4b853fc955ea2028b0fa08894f24e76f89a0f2db334cb96f7599185`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: Mutation Guard Design §§4–5/7; V2 Schema and Authoritative Loader Contract §§4.2–4.3/12, T05; retained t_fk_invocations_head_projection; Mutation Guard Design §6; model.ts reduceInvocation ordinary INVOCATION_FAILURE_OBSERVED and journalChargeImage; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_journal_ordinary_failure_image_guard BEFORE INSERT ON invocation_evidence WHEN NEW.event_type = 'INVOCATION_FAILURE_OBSERVED' AND NEW.actor_category = 'CORE_WRITER' AND NOT (NEW.failure_stage IS 'CORE_PRE_DISPATCH' AND NEW.failure_code IS 'DISPATCH_PREVENTED') AND NEW.granted_evidence_events = 0 AND NEW.granted_evidence_bytes = 0 AND NEW.secondary_evidence_kind IS NULL AND NEW.affected_permit_id IS NULL AND NEW.evidence_invocation_id IS NULL AND NEW.evidence_event_no IS NULL AND NEW.evidence_record_id IS NULL AND NEW.evidence_commit_id IS NULL AND (NEW.evidence_kind IS NOT 'INVOCATION_FAILURE' OR NEW.comparison_result IS NOT 'NOT_PERFORMED' OR coalesce(length(CAST(NEW.failure_stage AS BLOB)), 0) = 0 OR coalesce(length(CAST(NEW.failure_code AS BLOB)), 0) = 0 OR NEW.resolution_epoch IS NOT NULL OR NEW.secondary_evidence_kind IS NOT NULL OR NEW.candidate_record_id IS NOT NULL OR NEW.candidate_sequence IS NOT NULL OR NEW.candidate_kind IS NOT NULL OR NEW.candidate_length IS NOT NULL OR NEW.candidate_digest IS NOT NULL OR NEW.canonical_permit_id IS NOT NULL OR NEW.canonical_record_id IS NOT NULL OR NEW.comparison_permit_id IS NOT NULL OR NEW.comparison_record_id IS NOT NULL OR NEW.discovered_record_id IS NOT NULL OR NEW.discovered_owner_permit_id IS NOT NULL OR NEW.discovered_commit_id IS NOT NULL OR NEW.discovered_ordinal IS NOT NULL OR NEW.discovered_length IS NOT NULL OR NEW.discovered_publication_counter IS NOT NULL OR NEW.discovered_purged IS NOT NULL OR NEW.evidence_invocation_id IS NOT NULL OR NEW.evidence_event_no IS NOT NULL OR NEW.evidence_record_id IS NOT NULL OR NEW.evidence_commit_id IS NOT NULL OR NEW.conflict_kind IS NOT NULL OR NEW.block_reason IS NOT NULL OR NEW.observed_receipt_record_id IS NOT NULL OR NEW.observed_receipt_commit_id IS NOT NULL OR NEW.observed_receipt_ordinal IS NOT NULL OR NEW.observed_receipt_length IS NOT NULL OR NEW.affected_permit_id IS NOT NULL OR NEW.permit_before IS NOT NULL OR NEW.permit_after IS NOT NULL OR NOT EXISTS (SELECT 1 FROM invocations AS i WHERE i.id = NEW.invocation_id AND i.scope_key = NEW.scope_key AND i.session_id = NEW.session_id AND i.stream_id = NEW.stream_id AND i.original_writer_epoch = NEW.original_writer_epoch AND i.head_event_no + 1 = NEW.event_no AND EXISTS (SELECT 1 FROM streams AS st JOIN sessions AS se ON se.id = st.session_id JOIN scopes AS s ON s.key = se.scope_key WHERE st.id = i.stream_id AND se.id = i.session_id AND s.key = i.scope_key AND s.revoked = 0 AND st.epoch = NEW.original_writer_epoch AND st.claimed = 1 AND st.admission_state = 'OPEN' AND se.state = 'OPEN') AND i.origin <> 'RECOVERY_SURVIVOR' AND i.settled = 0 AND i.disposition <> 'QUARANTINED_INVOCATION' AND i.failure_kind IS NOT 'CORE_DISPATCH_PREVENTED' AND i.reserved_evidence_events >= 1 AND i.reserved_evidence_bytes >= length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)) AND json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', i.reserve_record, 'reserve_ride', i.reserve_ride, 'reserved_payload_bytes', i.reserved_payload_bytes, 'reserved_evidence_events', i.reserved_evidence_events - 1, 'reserved_evidence_bytes', i.reserved_evidence_bytes - length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', i.id, 'scope_key', i.scope_key, 'session_id', i.session_id, 'stream_id', i.stream_id, 'origin', i.origin, 'original_writer_epoch', i.original_writer_epoch, 'invocation_no', i.invocation_no, 'creation_counter', i.creation_counter, 'related_invocation_id', i.related_invocation_id, 'core_admitted', i.core_admitted, 'adapter_capture_admitted', i.adapter_capture_admitted, 'candidate_record_id', i.candidate_record_id, 'candidate_sequence', i.candidate_sequence, 'candidate_kind', i.candidate_kind, 'candidate_length', i.candidate_length, 'candidate_digest', i.candidate_digest, 'canonical_permit_id', i.canonical_permit_id, 'canonical_record_id', i.canonical_record_id, 'resolution_relationship', i.resolution_relationship, 'resolution_invocation_id', i.resolution_invocation_id, 'disposition', CASE WHEN i.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN i.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', i.settled, 'capture_fact', i.capture_fact, 'storage_status', i.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN i.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE i.failure_kind END, 'failure_stage', CASE WHEN i.failure_observed = 0 THEN NEW.failure_stage ELSE i.failure_stage END, 'failure_code', CASE WHEN i.failure_observed = 0 THEN NEW.failure_code ELSE i.failure_code END, 'ack_observed', i.ack_observed, 'resolution_epoch', i.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)), 'receipt_record_id', i.receipt_record_id, 'receipt_commit_id', i.receipt_commit_id, 'receipt_ordinal', i.receipt_ordinal, 'receipt_length', i.receipt_length, 'purged_discovery_event_id', i.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) = NEW.result_projection COLLATE BINARY)) BEGIN SELECT RAISE(ABORT, 'V2_ORDINARY_FAILURE_IMAGE_MISMATCH'); END
```

#### `v2_journal_apply_ordinary_failure`

- Table: `invocation_evidence`; timing: `AFTER`; event: `INSERT`; WHEN: `NEW.event_type = 'INVOCATION_FAILURE_OBSERVED' AND NEW.actor_category = 'CORE_WRITER' AND NOT (NEW.failure_stage IS 'CORE_PRE_DISPATCH' AND NEW.failure_code IS 'DISPATCH_PREVENTED') AND NEW.granted_evidence_events = 0 AND NEW.granted_evidence_bytes = 0 AND NEW.secondary_evidence_kind IS NULL AND NEW.affected_permit_id IS NULL AND NEW.evidence_invocation_id IS NULL AND NEW.evidence_event_no IS NULL AND NEW.evidence_record_id IS NULL AND NEW.evidence_commit_id IS NULL`.
- Invariant `G2`: Apply exactly one independently reduced ordinary-failure projection against the previous head, leaving unrelated fields untouched.
- Definition SHA-256 (draft, not approved): `9fb05f9737cc2a4aef849c353e3a3a668762e90fb4efdd3e9bc9009060f22f99`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: Mutation Guard Design §§4–5/7; V2 Schema and Authoritative Loader Contract §§4.2–4.3/12, T05; retained t_fk_invocations_head_projection; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_journal_apply_ordinary_failure AFTER INSERT ON invocation_evidence WHEN NEW.event_type = 'INVOCATION_FAILURE_OBSERVED' AND NEW.actor_category = 'CORE_WRITER' AND NOT (NEW.failure_stage IS 'CORE_PRE_DISPATCH' AND NEW.failure_code IS 'DISPATCH_PREVENTED') AND NEW.granted_evidence_events = 0 AND NEW.granted_evidence_bytes = 0 AND NEW.secondary_evidence_kind IS NULL AND NEW.affected_permit_id IS NULL AND NEW.evidence_invocation_id IS NULL AND NEW.evidence_event_no IS NULL AND NEW.evidence_record_id IS NULL AND NEW.evidence_commit_id IS NULL BEGIN UPDATE invocations SET head_event_no = NEW.event_no, head_event_id = NEW.event_id, disposition = CASE WHEN invocations.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN invocations.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, failure_observed = 1, failure_kind = CASE WHEN invocations.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE invocations.failure_kind END, failure_stage = CASE WHEN invocations.failure_observed = 0 THEN NEW.failure_stage ELSE invocations.failure_stage END, failure_code = CASE WHEN invocations.failure_observed = 0 THEN NEW.failure_code ELSE invocations.failure_code END, reserved_evidence_events = invocations.reserved_evidence_events - 1, reserved_evidence_bytes = invocations.reserved_evidence_bytes - length(CAST(json_object('event_id', NEW.event_id, 'invocation_id', NEW.invocation_id, 'event_no', NEW.event_no, 'event_type', NEW.event_type, 'actor_category', NEW.actor_category, 'scope_key', NEW.scope_key, 'session_id', NEW.session_id, 'stream_id', NEW.stream_id, 'original_writer_epoch', NEW.original_writer_epoch, 'resolution_epoch', NEW.resolution_epoch, 'evidence_kind', NEW.evidence_kind, 'secondary_evidence_kind', NEW.secondary_evidence_kind, 'candidate_record_id', NEW.candidate_record_id, 'candidate_sequence', NEW.candidate_sequence, 'candidate_kind', NEW.candidate_kind, 'candidate_length', NEW.candidate_length, 'candidate_digest', NEW.candidate_digest, 'canonical_permit_id', NEW.canonical_permit_id, 'canonical_record_id', NEW.canonical_record_id, 'comparison_permit_id', NEW.comparison_permit_id, 'comparison_record_id', NEW.comparison_record_id, 'discovered_record_id', NEW.discovered_record_id, 'discovered_owner_permit_id', NEW.discovered_owner_permit_id, 'discovered_commit_id', NEW.discovered_commit_id, 'discovered_ordinal', NEW.discovered_ordinal, 'discovered_length', NEW.discovered_length, 'discovered_publication_counter', NEW.discovered_publication_counter, 'discovered_purged', NEW.discovered_purged, 'evidence_invocation_id', NEW.evidence_invocation_id, 'evidence_event_no', NEW.evidence_event_no, 'evidence_record_id', NEW.evidence_record_id, 'evidence_commit_id', NEW.evidence_commit_id, 'comparison_result', NEW.comparison_result, 'conflict_kind', NEW.conflict_kind, 'block_reason', NEW.block_reason, 'failure_stage', NEW.failure_stage, 'failure_code', NEW.failure_code, 'observed_receipt_record_id', NEW.observed_receipt_record_id, 'observed_receipt_commit_id', NEW.observed_receipt_commit_id, 'observed_receipt_ordinal', NEW.observed_receipt_ordinal, 'observed_receipt_length', NEW.observed_receipt_length, 'affected_permit_id', NEW.affected_permit_id, 'permit_before', NEW.permit_before, 'permit_after', NEW.permit_after, 'granted_evidence_events', NEW.granted_evidence_events, 'granted_evidence_bytes', NEW.granted_evidence_bytes, 'result_projection', (json_object('id', invocations.id, 'scope_key', invocations.scope_key, 'session_id', invocations.session_id, 'stream_id', invocations.stream_id, 'origin', invocations.origin, 'original_writer_epoch', invocations.original_writer_epoch, 'invocation_no', invocations.invocation_no, 'creation_counter', invocations.creation_counter, 'related_invocation_id', invocations.related_invocation_id, 'core_admitted', invocations.core_admitted, 'adapter_capture_admitted', invocations.adapter_capture_admitted, 'candidate_record_id', invocations.candidate_record_id, 'candidate_sequence', invocations.candidate_sequence, 'candidate_kind', invocations.candidate_kind, 'candidate_length', invocations.candidate_length, 'candidate_digest', invocations.candidate_digest, 'canonical_permit_id', invocations.canonical_permit_id, 'canonical_record_id', invocations.canonical_record_id, 'resolution_relationship', invocations.resolution_relationship, 'resolution_invocation_id', invocations.resolution_invocation_id, 'disposition', CASE WHEN invocations.disposition = 'UNKNOWN_INVOCATION_OUTCOME' THEN invocations.disposition ELSE 'KNOWN_INVOCATION_FAILURE' END, 'settled', invocations.settled, 'capture_fact', invocations.capture_fact, 'storage_status', invocations.storage_status, 'failure_observed', 1, 'failure_kind', CASE WHEN invocations.failure_observed = 0 THEN 'INVOCATION_FAILURE' ELSE invocations.failure_kind END, 'failure_stage', CASE WHEN invocations.failure_observed = 0 THEN NEW.failure_stage ELSE invocations.failure_stage END, 'failure_code', CASE WHEN invocations.failure_observed = 0 THEN NEW.failure_code ELSE invocations.failure_code END, 'ack_observed', invocations.ack_observed, 'resolution_epoch', invocations.resolution_epoch, 'reserve_record', 9007199254740991, 'reserve_ride', 9007199254740991, 'reserved_payload_bytes', 9007199254740991, 'reserved_evidence_events', 9007199254740991, 'reserved_evidence_bytes', 9007199254740991, 'receipt_record_id', invocations.receipt_record_id, 'receipt_commit_id', invocations.receipt_commit_id, 'receipt_ordinal', invocations.receipt_ordinal, 'receipt_length', invocations.receipt_length, 'purged_discovery_event_id', invocations.purged_discovery_event_id, 'head_event_no', NEW.event_no, 'head_event_id', NEW.event_id) || '')) AS BLOB)) WHERE invocations.id = NEW.invocation_id AND invocations.scope_key = NEW.scope_key AND invocations.session_id = NEW.session_id AND invocations.stream_id = NEW.stream_id AND invocations.original_writer_epoch = NEW.original_writer_epoch AND invocations.head_event_no + 1 = NEW.event_no; SELECT CASE WHEN changes() <> 1 THEN RAISE(ABORT, 'V2_ORDINARY_FAILURE_APPLY_MISMATCH') END; END
```

#### `v2_permits_bound_candidate_immutable_guard`

- Table: `permits`; timing: `BEFORE`; event: `UPDATE`; WHEN: `OLD.record_id IS NOT NULL AND (NEW.record_id IS NOT OLD.record_id OR NEW.sequence IS NOT OLD.sequence OR NEW.kind IS NOT OLD.kind OR NEW.candidate_length IS NOT OLD.candidate_length OR NEW.candidate_digest IS NOT OLD.candidate_digest)`.
- Invariant `G4`: A Permit with a bound Candidate cannot change or clear that Candidate tuple through UPDATE.
- Definition SHA-256 (draft, not approved): `fa1fc24ab43d3dc63aac7d4ffc2291e58ab3835f2c33d60ed2e0eb513f95d88c`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §§3.6, 4.3 (G4); Mutation Guard Design §5: once bound, Candidate/owner identity cannot change.; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_permits_bound_candidate_immutable_guard BEFORE UPDATE ON permits WHEN OLD.record_id IS NOT NULL AND (NEW.record_id IS NOT OLD.record_id OR NEW.sequence IS NOT OLD.sequence OR NEW.kind IS NOT OLD.kind OR NEW.candidate_length IS NOT OLD.candidate_length OR NEW.candidate_digest IS NOT OLD.candidate_digest) BEGIN SELECT RAISE(ABORT, 'V2_PERMIT_CANDIDATE_IMMUTABLE'); END
```

#### `v2_records_source_events_immutable_guard`

- Table: `records`; timing: `BEFORE`; event: `UPDATE`; WHEN: `(OLD.preparation_event_id IS NOT NULL AND (NEW.preparing_invocation_id IS NOT OLD.preparing_invocation_id OR NEW.preparation_event_id IS NOT OLD.preparation_event_id)) OR (OLD.published = 1 AND (NEW.publication_invocation_id IS NOT OLD.publication_invocation_id OR NEW.publication_event_id IS NOT OLD.publication_event_id))`.
- Invariant `G6`: An established preparation source and published event source cannot be reassigned through UPDATE.
- Definition SHA-256 (draft, not approved): `e5928a3da524e0e5c4841b628fd8a6832e9a4194bcc5990d2879e411f19e8325`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §§3.7, 4.3 (G6); CA §§1/5; A §6.4.; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_records_source_events_immutable_guard BEFORE UPDATE ON records WHEN (OLD.preparation_event_id IS NOT NULL AND (NEW.preparing_invocation_id IS NOT OLD.preparing_invocation_id OR NEW.preparation_event_id IS NOT OLD.preparation_event_id)) OR (OLD.published = 1 AND (NEW.publication_invocation_id IS NOT OLD.publication_invocation_id OR NEW.publication_event_id IS NOT OLD.publication_event_id)) BEGIN SELECT RAISE(ABORT, 'V2_RECORD_SOURCE_EVENTS_IMMUTABLE'); END
```

#### `v2_invocations_settlement_sticky_guard`

- Table: `invocations`; timing: `BEFORE`; event: `UPDATE`; WHEN: `OLD.settled = 1 AND NEW.settled IS NOT OLD.settled`.
- Invariant `G9`: An established settlement flag cannot be cleared through UPDATE.
- Definition SHA-256 (draft, not approved): `b557181ae95e99f5a41346f1901bc3d0eb9b39e86c9d061c4a97b09b898893e5`.
- Proposed disposition: `new`; accepted retain/replace/drop: **NOT ESTABLISHED**.
- Source: V2 Schema and Authoritative Loader Contract §§3.8, 4.3 (G9); Mutation Guard Design §5; model.ts reduceInvocation (settled transition).; artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts SHA-256 `47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0`; current bytes match: True.

```sql
CREATE TRIGGER v2_invocations_settlement_sticky_guard BEFORE UPDATE ON invocations WHEN OLD.settled = 1 AND NEW.settled IS NOT OLD.settled BEGIN SELECT RAISE(ABORT, 'V2_LEDGER_SETTLEMENT_STICKY'); END
```

### Appendix G — Exact expected physical catalog mapping

The machine-readable catalog additionally includes all ordered declarations, generated expression source, complete CHECK blocks, SQL generator source and comparison source. These mappings are source definitions, not observed database state.

#### Table `meta` — ordered columns

| cid | Name | Type | PK | Generated | Exact declaration/expression source |
|---|---|---|---|---|---|
| 0 | id | INTEGER | True | False | id INTEGER PRIMARY KEY |
| 1 | version | INTEGER | False | False | version INTEGER NOT NULL |
| 2 | schema_identity | TEXT | False | False | schema_identity TEXT NOT NULL |
| 3 | incarnation | TEXT | False | False | incarnation TEXT NOT NULL COLLATE BINARY |
| 4 | next_namespace | INTEGER | False | False | next_namespace INTEGER NOT NULL |
| 5 | next_publication | INTEGER | False | False | next_publication INTEGER NOT NULL |
| 6 | policy | TEXT | False | False | policy TEXT NOT NULL |

#### Table `scopes` — ordered columns

| cid | Name | Type | PK | Generated | Exact declaration/expression source |
|---|---|---|---|---|---|
| 0 | key | TEXT | True | False | key TEXT PRIMARY KEY COLLATE BINARY |
| 1 | account_key | TEXT | False | False | account_key TEXT NOT NULL COLLATE BINARY |
| 2 | ride_key | TEXT | False | False | ride_key TEXT NOT NULL COLLATE BINARY |
| 3 | epoch | INTEGER | False | False | epoch INTEGER NOT NULL |
| 4 | revoked | INTEGER | False | False | revoked INTEGER NOT NULL |

#### Table `sessions` — ordered columns

| cid | Name | Type | PK | Generated | Exact declaration/expression source |
|---|---|---|---|---|---|
| 0 | id | TEXT | True | False | id TEXT PRIMARY KEY COLLATE BINARY |
| 1 | scope_key | TEXT | False | False | scope_key TEXT NOT NULL COLLATE BINARY |
| 2 | state | TEXT | False | False | state TEXT NOT NULL |
| 3 | recovery_epoch | INTEGER | False | False | recovery_epoch INTEGER NOT NULL |
| 4 | manifest | TEXT | False | False | manifest TEXT |
| 5 | ride_key | TEXT | False | False | ride_key TEXT NOT NULL COLLATE BINARY |

#### Table `streams` — ordered columns

| cid | Name | Type | PK | Generated | Exact declaration/expression source |
|---|---|---|---|---|---|
| 0 | id | TEXT | True | False | id TEXT PRIMARY KEY COLLATE BINARY |
| 1 | session_id | TEXT | False | False | session_id TEXT NOT NULL COLLATE BINARY |
| 2 | epoch | INTEGER | False | False | epoch INTEGER NOT NULL |
| 3 | verifier | TEXT | False | False | verifier TEXT NOT NULL |
| 4 | claimed | INTEGER | False | False | claimed INTEGER NOT NULL |
| 5 | clean_close | TEXT | False | False | clean_close TEXT |
| 6 | admission_state | TEXT | False | False | admission_state TEXT NOT NULL |
| 7 | disposition | TEXT | False | False | disposition TEXT NOT NULL |
| 8 | next_invocation | INTEGER | False | False | next_invocation INTEGER NOT NULL |
| 9 | close_high_water | INTEGER | False | False | close_high_water INTEGER |
| 10 | gate_close_kind | TEXT | False | False | gate_close_kind TEXT |
| 11 | resolution_epoch | INTEGER | False | False | resolution_epoch INTEGER |
| 12 | closed_writer_epoch | INTEGER | False | False | closed_writer_epoch INTEGER |

#### Table `rides` — ordered columns

| cid | Name | Type | PK | Generated | Exact declaration/expression source |
|---|---|---|---|---|---|
| 0 | key | TEXT | True | False | key TEXT PRIMARY KEY COLLATE BINARY |
| 1 | next_ordinal | INTEGER | False | False | next_ordinal INTEGER NOT NULL |

#### Table `records` — ordered columns

| cid | Name | Type | PK | Generated | Exact declaration/expression source |
|---|---|---|---|---|---|
| 0 | id | TEXT | True | False | id TEXT PRIMARY KEY COLLATE BINARY |
| 1 | session_id | TEXT | False | False | session_id TEXT NOT NULL COLLATE BINARY |
| 2 | stream_id | TEXT | False | False | stream_id TEXT NOT NULL COLLATE BINARY |
| 3 | ride_key | TEXT | False | False | ride_key TEXT NOT NULL COLLATE BINARY |
| 4 | sequence | INTEGER | False | False | sequence INTEGER NOT NULL |
| 5 | kind | TEXT | False | False | kind TEXT NOT NULL |
| 6 | transport | TEXT | False | False | transport TEXT NOT NULL |
| 7 | bytes | BLOB | False | False | bytes BLOB |
| 8 | digest | TEXT | False | False | digest TEXT NOT NULL |
| 9 | length | INTEGER | False | False | length INTEGER NOT NULL |
| 10 | preparing_epoch | INTEGER | False | False | preparing_epoch INTEGER NOT NULL |
| 11 | published | INTEGER | False | False | published INTEGER NOT NULL |
| 12 | commit_id | TEXT | False | False | commit_id TEXT COLLATE BINARY |
| 13 | ordinal | INTEGER | False | False | ordinal INTEGER |
| 14 | recovered | INTEGER | False | False | recovered INTEGER NOT NULL |
| 15 | purged | INTEGER | False | False | purged INTEGER NOT NULL |
| 16 | owner_permit_id | TEXT | False | False | owner_permit_id TEXT NOT NULL COLLATE BINARY |
| 17 | lifecycle_state | TEXT | False | False | lifecycle_state TEXT NOT NULL COLLATE BINARY |
| 18 | confirmed_phase | TEXT | False | False | confirmed_phase TEXT NOT NULL COLLATE BINARY |
| 19 | preparing_invocation_id | TEXT | False | False | preparing_invocation_id TEXT NOT NULL COLLATE BINARY |
| 20 | preparation_event_id | TEXT | False | False | preparation_event_id TEXT NOT NULL COLLATE BINARY |
| 21 | publication_invocation_id | TEXT | False | False | publication_invocation_id TEXT COLLATE BINARY |
| 22 | publication_event_id | TEXT | False | False | publication_event_id TEXT COLLATE BINARY |
| 23 | publication_counter | INTEGER | False | False | publication_counter INTEGER |

#### Table `permits` — ordered columns

| cid | Name | Type | PK | Generated | Exact declaration/expression source |
|---|---|---|---|---|---|
| 0 | id | TEXT | True | False | id TEXT PRIMARY KEY NOT NULL COLLATE BINARY |
| 1 | session_id | TEXT | False | False | session_id TEXT NOT NULL COLLATE BINARY |
| 2 | stream_id | TEXT | False | False | stream_id TEXT NOT NULL COLLATE BINARY |
| 3 | creating_invocation_id | TEXT | False | False | creating_invocation_id TEXT NOT NULL COLLATE BINARY |
| 4 | writer_epoch | INTEGER | False | False | writer_epoch INTEGER NOT NULL |
| 5 | origin | TEXT | False | False | origin TEXT NOT NULL COLLATE BINARY |
| 6 | state | TEXT | False | False | state TEXT NOT NULL COLLATE BINARY |
| 7 | last_confirmed_phase | TEXT | False | False | last_confirmed_phase TEXT NOT NULL COLLATE BINARY |
| 8 | record_id | TEXT | False | False | record_id TEXT COLLATE BINARY |
| 9 | sequence | INTEGER | False | False | sequence INTEGER |
| 10 | kind | TEXT | False | False | kind TEXT COLLATE BINARY |
| 11 | candidate_length | INTEGER | False | False | candidate_length INTEGER |
| 12 | candidate_digest | TEXT | False | False | candidate_digest TEXT COLLATE BINARY |
| 13 | retained_record_id | TEXT | False | False | retained_record_id TEXT COLLATE BINARY |
| 14 | failure_kind | TEXT | False | False | failure_kind TEXT COLLATE BINARY |
| 15 | block_reason | TEXT | False | False | block_reason TEXT COLLATE BINARY |
| 16 | resolution_epoch | INTEGER | False | False | resolution_epoch INTEGER |
| 17 | reserve_record | INTEGER | False | False | reserve_record INTEGER NOT NULL |
| 18 | reserve_ride | INTEGER | False | False | reserve_ride INTEGER NOT NULL |
| 19 | reserved_payload_bytes | INTEGER | False | False | reserved_payload_bytes INTEGER NOT NULL |
| 20 | last_event_id | TEXT | False | False | last_event_id TEXT NOT NULL COLLATE BINARY |
| 21 | absence_event_id | TEXT | False | False | absence_event_id TEXT COLLATE BINARY |
| 22 | required_creator_adapter_admission | INTEGER | False | True | required_creator_adapter_admission INTEGER GENERATED ALWAYS AS (CASE WHEN origin <> 'COORDINATOR' THEN NULL WHEN state = 'REFUSED' THEN 0 WHEN failure_kind = 'CONSTRUCTION_NO_CANDIDATE' THEN 1 WHEN last_confirmed_phase IN ('BOUND', 'PREPARED', 'PUBLISHED') THEN 1 ELSE NULL END) STORED |
| 23 | row_projection | TEXT | False | True | row_projection TEXT COLLATE BINARY GENERATED ALWAYS AS (${projectionExpression(PERMIT_FIELDS)}) STORED |

#### Table `invocations` — ordered columns

| cid | Name | Type | PK | Generated | Exact declaration/expression source |
|---|---|---|---|---|---|
| 0 | id | TEXT | True | False | id TEXT PRIMARY KEY NOT NULL COLLATE BINARY |
| 1 | scope_key | TEXT | False | False | scope_key TEXT NOT NULL COLLATE BINARY |
| 2 | session_id | TEXT | False | False | session_id TEXT NOT NULL COLLATE BINARY |
| 3 | stream_id | TEXT | False | False | stream_id TEXT NOT NULL COLLATE BINARY |
| 4 | origin | TEXT | False | False | origin TEXT NOT NULL COLLATE BINARY |
| 5 | original_writer_epoch | INTEGER | False | False | original_writer_epoch INTEGER NOT NULL |
| 6 | invocation_no | INTEGER | False | False | invocation_no INTEGER NOT NULL |
| 7 | creation_counter | INTEGER | False | False | creation_counter INTEGER NOT NULL |
| 8 | related_invocation_id | TEXT | False | False | related_invocation_id TEXT COLLATE BINARY |
| 9 | core_admitted | INTEGER | False | False | core_admitted INTEGER NOT NULL |
| 10 | adapter_capture_admitted | INTEGER | False | False | adapter_capture_admitted INTEGER |
| 11 | candidate_record_id | TEXT | False | False | candidate_record_id TEXT COLLATE BINARY |
| 12 | candidate_sequence | INTEGER | False | False | candidate_sequence INTEGER |
| 13 | candidate_kind | TEXT | False | False | candidate_kind TEXT COLLATE BINARY |
| 14 | candidate_length | INTEGER | False | False | candidate_length INTEGER |
| 15 | candidate_digest | TEXT | False | False | candidate_digest TEXT COLLATE BINARY |
| 16 | canonical_permit_id | TEXT | False | False | canonical_permit_id TEXT COLLATE BINARY |
| 17 | canonical_record_id | TEXT | False | False | canonical_record_id TEXT COLLATE BINARY |
| 18 | resolution_relationship | TEXT | False | False | resolution_relationship TEXT NOT NULL COLLATE BINARY |
| 19 | resolution_invocation_id | TEXT | False | False | resolution_invocation_id TEXT COLLATE BINARY |
| 20 | disposition | TEXT | False | False | disposition TEXT NOT NULL COLLATE BINARY |
| 21 | settled | INTEGER | False | False | settled INTEGER NOT NULL |
| 22 | capture_fact | TEXT | False | False | capture_fact TEXT NOT NULL COLLATE BINARY |
| 23 | storage_status | TEXT | False | False | storage_status TEXT NOT NULL COLLATE BINARY |
| 24 | failure_observed | INTEGER | False | False | failure_observed INTEGER NOT NULL |
| 25 | failure_kind | TEXT | False | False | failure_kind TEXT COLLATE BINARY |
| 26 | failure_stage | TEXT | False | False | failure_stage TEXT COLLATE BINARY |
| 27 | failure_code | TEXT | False | False | failure_code TEXT COLLATE BINARY |
| 28 | ack_observed | INTEGER | False | False | ack_observed INTEGER |
| 29 | resolution_epoch | INTEGER | False | False | resolution_epoch INTEGER |
| 30 | reserve_record | INTEGER | False | False | reserve_record INTEGER NOT NULL |
| 31 | reserve_ride | INTEGER | False | False | reserve_ride INTEGER NOT NULL |
| 32 | reserved_payload_bytes | INTEGER | False | False | reserved_payload_bytes INTEGER NOT NULL |
| 33 | reserved_evidence_events | INTEGER | False | False | reserved_evidence_events INTEGER NOT NULL |
| 34 | reserved_evidence_bytes | INTEGER | False | False | reserved_evidence_bytes INTEGER NOT NULL |
| 35 | receipt_record_id | TEXT | False | False | receipt_record_id TEXT COLLATE BINARY |
| 36 | receipt_commit_id | TEXT | False | False | receipt_commit_id TEXT COLLATE BINARY |
| 37 | receipt_ordinal | INTEGER | False | False | receipt_ordinal INTEGER |
| 38 | receipt_length | INTEGER | False | False | receipt_length INTEGER |
| 39 | purged_discovery_event_id | TEXT | False | False | purged_discovery_event_id TEXT COLLATE BINARY |
| 40 | head_event_no | INTEGER | False | False | head_event_no INTEGER NOT NULL |
| 41 | head_event_id | TEXT | False | False | head_event_id TEXT NOT NULL COLLATE BINARY |
| 42 | purged_discovery_requirement | INTEGER | False | True | purged_discovery_requirement INTEGER GENERATED ALWAYS AS (CASE WHEN purged_discovery_event_id IS NULL THEN NULL ELSE 1 END) STORED |
| 43 | publication_discovery | TEXT | False | True | publication_discovery TEXT COLLATE BINARY GENERATED ALWAYS AS (CASE WHEN storage_status = 'PURGED' THEN 'PUBLISHED_IDENTITY_PURGED' ELSE 'NONE' END) STORED |
| 44 | row_projection | TEXT | False | True | row_projection TEXT COLLATE BINARY GENERATED ALWAYS AS (${projectionExpression(INVOCATION_FIELDS)}) STORED |

#### Table `invocation_evidence` — ordered columns

| cid | Name | Type | PK | Generated | Exact declaration/expression source |
|---|---|---|---|---|---|
| 0 | event_id | TEXT | True | False | event_id TEXT PRIMARY KEY NOT NULL COLLATE BINARY |
| 1 | invocation_id | TEXT | False | False | invocation_id TEXT NOT NULL COLLATE BINARY |
| 2 | event_no | INTEGER | False | False | event_no INTEGER NOT NULL |
| 3 | event_type | TEXT | False | False | event_type TEXT NOT NULL COLLATE BINARY |
| 4 | actor_category | TEXT | False | False | actor_category TEXT NOT NULL COLLATE BINARY |
| 5 | scope_key | TEXT | False | False | scope_key TEXT NOT NULL COLLATE BINARY |
| 6 | session_id | TEXT | False | False | session_id TEXT NOT NULL COLLATE BINARY |
| 7 | stream_id | TEXT | False | False | stream_id TEXT NOT NULL COLLATE BINARY |
| 8 | original_writer_epoch | INTEGER | False | False | original_writer_epoch INTEGER NOT NULL |
| 9 | resolution_epoch | INTEGER | False | False | resolution_epoch INTEGER |
| 10 | evidence_kind | TEXT | False | False | evidence_kind TEXT NOT NULL COLLATE BINARY |
| 11 | secondary_evidence_kind | TEXT | False | False | secondary_evidence_kind TEXT COLLATE BINARY |
| 12 | candidate_record_id | TEXT | False | False | candidate_record_id TEXT COLLATE BINARY |
| 13 | candidate_sequence | INTEGER | False | False | candidate_sequence INTEGER |
| 14 | candidate_kind | TEXT | False | False | candidate_kind TEXT COLLATE BINARY |
| 15 | candidate_length | INTEGER | False | False | candidate_length INTEGER |
| 16 | candidate_digest | TEXT | False | False | candidate_digest TEXT COLLATE BINARY |
| 17 | canonical_permit_id | TEXT | False | False | canonical_permit_id TEXT COLLATE BINARY |
| 18 | canonical_record_id | TEXT | False | False | canonical_record_id TEXT COLLATE BINARY |
| 19 | comparison_permit_id | TEXT | False | False | comparison_permit_id TEXT COLLATE BINARY |
| 20 | comparison_record_id | TEXT | False | False | comparison_record_id TEXT COLLATE BINARY |
| 21 | discovered_record_id | TEXT | False | False | discovered_record_id TEXT COLLATE BINARY |
| 22 | discovered_owner_permit_id | TEXT | False | False | discovered_owner_permit_id TEXT COLLATE BINARY |
| 23 | discovered_commit_id | TEXT | False | False | discovered_commit_id TEXT COLLATE BINARY |
| 24 | discovered_ordinal | INTEGER | False | False | discovered_ordinal INTEGER |
| 25 | discovered_length | INTEGER | False | False | discovered_length INTEGER |
| 26 | discovered_publication_counter | INTEGER | False | False | discovered_publication_counter INTEGER |
| 27 | discovered_purged | INTEGER | False | False | discovered_purged INTEGER |
| 28 | evidence_invocation_id | TEXT | False | False | evidence_invocation_id TEXT COLLATE BINARY |
| 29 | evidence_event_no | INTEGER | False | False | evidence_event_no INTEGER |
| 30 | evidence_record_id | TEXT | False | False | evidence_record_id TEXT COLLATE BINARY |
| 31 | evidence_commit_id | TEXT | False | False | evidence_commit_id TEXT COLLATE BINARY |
| 32 | comparison_result | TEXT | False | False | comparison_result TEXT NOT NULL COLLATE BINARY |
| 33 | conflict_kind | TEXT | False | False | conflict_kind TEXT COLLATE BINARY |
| 34 | block_reason | TEXT | False | False | block_reason TEXT COLLATE BINARY |
| 35 | failure_stage | TEXT | False | False | failure_stage TEXT COLLATE BINARY |
| 36 | failure_code | TEXT | False | False | failure_code TEXT COLLATE BINARY |
| 37 | observed_receipt_record_id | TEXT | False | False | observed_receipt_record_id TEXT COLLATE BINARY |
| 38 | observed_receipt_commit_id | TEXT | False | False | observed_receipt_commit_id TEXT COLLATE BINARY |
| 39 | observed_receipt_ordinal | INTEGER | False | False | observed_receipt_ordinal INTEGER |
| 40 | observed_receipt_length | INTEGER | False | False | observed_receipt_length INTEGER |
| 41 | affected_permit_id | TEXT | False | False | affected_permit_id TEXT COLLATE BINARY |
| 42 | permit_before | TEXT | False | False | permit_before TEXT COLLATE BINARY |
| 43 | permit_after | TEXT | False | False | permit_after TEXT COLLATE BINARY |
| 44 | granted_evidence_events | INTEGER | False | False | granted_evidence_events INTEGER NOT NULL |
| 45 | granted_evidence_bytes | INTEGER | False | False | granted_evidence_bytes INTEGER NOT NULL |
| 46 | result_projection | TEXT | False | False | result_projection TEXT NOT NULL COLLATE BINARY |
| 47 | purged_discovery_marker | INTEGER | False | True | purged_discovery_marker INTEGER GENERATED ALWAYS AS (CASE WHEN discovered_record_id IS NOT NULL AND discovered_purged = 1 AND candidate_record_id IS NOT NULL AND comparison_result = 'PURGED' THEN 1 ELSE 0 END) STORED |

#### Explicit indexes

| Name | Table | Ordered keys | Unique | Partial predicate |
|---|---|---|---|---|
| scopes_ride_identity | scopes | key, ride_key | True | None |
| sessions_scope_identity | sessions | id, scope_key | True | None |
| sessions_ride_identity | sessions | id, ride_key | True | None |
| streams_scope_identity | streams | id, session_id | True | None |
| invocations_namespace_identity | invocations | id, scope_key, session_id, stream_id | True | None |
| invocations_scope_identity | invocations | id, scope_key, session_id, stream_id, original_writer_epoch | True | None |
| invocations_creator_identity | invocations | id, session_id, stream_id, original_writer_epoch, origin | True | None |
| invocations_adapter_admission_parent | invocations | id, adapter_capture_admitted | True | None |
| invocations_stream_number | invocations | stream_id, invocation_no | True | None |
| permits_scope_identity | permits | id, stream_id, session_id | True | None |
| permits_candidate_identity | permits | id, record_id, stream_id, session_id, sequence, kind, candidate_length, candidate_digest | True | None |
| permits_active_identity | permits | id, state, stream_id, session_id | True | None |
| permits_phase_identity | permits | id, last_confirmed_phase, stream_id, session_id | True | None |
| permits_creator | permits | creating_invocation_id | True | None |
| permits_candidate_owner | permits | stream_id, sequence | True | record_id IS NOT NULL |
| permits_candidate_record | permits | record_id | True | record_id IS NOT NULL |
| records_scope_identity | records | id, stream_id, session_id | True | None |
| records_owner_scope_identity | records | id, owner_permit_id, stream_id, session_id | True | None |
| records_receipt_reference | records | id, commit_id, stream_id, session_id | True | None |
| records_receipt_identity | records | id, commit_id, ordinal, length, stream_id, session_id | True | None |
| records_purged_publication_identity | records | id, owner_permit_id, commit_id, ordinal, length, publication_counter, purged, stream_id, session_id | True | None |
| records_owner | records | owner_permit_id | True | None |
| records_stream_sequence | records | stream_id, sequence | True | None |
| publication_identity | records | commit_id | True | commit_id IS NOT NULL |
| publication_counter_identity | records | publication_counter | True | publication_counter IS NOT NULL |
| ride_sequence | records | ride_key, ordinal | True | ordinal IS NOT NULL |
| journal_invocation_event | invocation_evidence | invocation_id, event_no | True | None |
| journal_head_identity | invocation_evidence | invocation_id, event_no, event_id, result_projection | True | None |
| journal_scope_identity | invocation_evidence | event_id, stream_id, session_id | True | None |
| journal_invocation_scope_identity | invocation_evidence | invocation_id, event_id, stream_id, session_id | True | None |
| journal_position_scope_identity | invocation_evidence | invocation_id, event_no, stream_id, session_id | True | None |
| journal_purged_input_identity | invocation_evidence | invocation_id, event_id, stream_id, session_id, candidate_record_id, candidate_sequence, candidate_kind, candidate_length, candidate_digest, purged_discovery_marker | True | None |
| scopes_account | scopes | account_key, key | False | None |
| sessions_scope | sessions | scope_key, id | False | None |
| streams_session | streams | session_id, id | False | None |
| records_session | records | session_id, id | False | None |
| records_pending | records | session_id, stream_id, sequence | False | published = 0 |
| records_lifecycle | records | session_id, lifecycle_state, id | False | None |
| permits_stream_state | permits | stream_id, state, id | False | None |
| permits_session_state | permits | session_id, state, id | False | None |
| permits_retained_record | permits | retained_record_id | False | retained_record_id IS NOT NULL |
| invocations_session | invocations | session_id, id | False | None |
| invocations_canonical_owner | invocations | canonical_permit_id, id | False | canonical_permit_id IS NOT NULL |
| journal_session | invocation_evidence | session_id, invocation_id, event_no | False | None |
| journal_evidence_position | invocation_evidence | evidence_invocation_id, evidence_event_no, invocation_id, event_no | False | evidence_invocation_id IS NOT NULL |
| journal_discovered_record | invocation_evidence | discovered_record_id, invocation_id, event_no | False | discovered_record_id IS NOT NULL |

#### Autoindexes

| Name | Table | Key |
|---|---|---|
| sqlite_autoindex_scopes_1 | scopes | key |
| sqlite_autoindex_sessions_1 | sessions | id |
| sqlite_autoindex_streams_1 | streams | id |
| sqlite_autoindex_rides_1 | rides | key |
| sqlite_autoindex_records_1 | records | id |
| sqlite_autoindex_permits_1 | permits | id |
| sqlite_autoindex_invocations_1 | invocations | id |
| sqlite_autoindex_invocation_evidence_1 | invocation_evidence | event_id |

#### Foreign keys

All source actions are NO ACTION on UPDATE/DELETE; BINARY collation. Timing declarations are not COMMIT execution receipts.

| Child table / ordered columns | Parent table / ordered columns | Parent key | Timing |
|---|---|---|---|
| sessions (scope_key, ride_key) | scopes (key, ride_key) | scopes_ride_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| streams (session_id) | sessions (id) | PRIMARY KEY | NOT DEFERRABLE INITIALLY IMMEDIATE |
| permits (stream_id, session_id) | streams (id, session_id) | streams_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| permits (creating_invocation_id, session_id, stream_id, writer_epoch, origin) | invocations (id, session_id, stream_id, original_writer_epoch, origin) | invocations_creator_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| permits (creating_invocation_id, required_creator_adapter_admission) | invocations (id, adapter_capture_admitted) | invocations_adapter_admission_parent | DEFERRABLE INITIALLY DEFERRED |
| permits (retained_record_id, stream_id, session_id) | records (id, stream_id, session_id) | records_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| permits (last_event_id, stream_id, session_id) | invocation_evidence (event_id, stream_id, session_id) | journal_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| permits (absence_event_id, stream_id, session_id) | invocation_evidence (event_id, stream_id, session_id) | journal_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| records (stream_id, session_id) | streams (id, session_id) | streams_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| records (session_id, ride_key) | sessions (id, ride_key) | sessions_ride_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| records (ride_key) | rides (key) | PRIMARY KEY | NOT DEFERRABLE INITIALLY IMMEDIATE |
| records (owner_permit_id, id, stream_id, session_id, sequence, kind, length, digest) | permits (id, record_id, stream_id, session_id, sequence, kind, candidate_length, candidate_digest) | permits_candidate_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| records (owner_permit_id, lifecycle_state, stream_id, session_id) | permits (id, state, stream_id, session_id) | permits_active_identity | DEFERRABLE INITIALLY DEFERRED |
| records (owner_permit_id, confirmed_phase, stream_id, session_id) | permits (id, last_confirmed_phase, stream_id, session_id) | permits_phase_identity | DEFERRABLE INITIALLY DEFERRED |
| records (preparing_invocation_id, preparation_event_id, stream_id, session_id) | invocation_evidence (invocation_id, event_id, stream_id, session_id) | journal_invocation_scope_identity | DEFERRABLE INITIALLY DEFERRED |
| records (publication_invocation_id, publication_event_id, stream_id, session_id) | invocation_evidence (invocation_id, event_id, stream_id, session_id) | journal_invocation_scope_identity | DEFERRABLE INITIALLY DEFERRED |
| invocations (session_id, scope_key) | sessions (id, scope_key) | sessions_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocations (stream_id, session_id) | streams (id, session_id) | streams_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocations (related_invocation_id, scope_key, session_id, stream_id) | invocations (id, scope_key, session_id, stream_id) | invocations_namespace_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocations (resolution_invocation_id, scope_key, session_id, stream_id) | invocations (id, scope_key, session_id, stream_id) | invocations_namespace_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocations (canonical_permit_id, candidate_record_id, stream_id, session_id, candidate_sequence, candidate_kind, candidate_length, candidate_digest) | permits (id, record_id, stream_id, session_id, sequence, kind, candidate_length, candidate_digest) | permits_candidate_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocations (canonical_record_id, stream_id, session_id) | records (id, stream_id, session_id) | records_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocations (canonical_record_id, canonical_permit_id, stream_id, session_id) | records (id, owner_permit_id, stream_id, session_id) | records_owner_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocations (receipt_record_id, receipt_commit_id, receipt_ordinal, receipt_length, stream_id, session_id) | records (id, commit_id, ordinal, length, stream_id, session_id) | records_receipt_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocations (id, purged_discovery_event_id, stream_id, session_id, candidate_record_id, candidate_sequence, candidate_kind, candidate_length, candidate_digest, purged_discovery_requirement) | invocation_evidence (invocation_id, event_id, stream_id, session_id, candidate_record_id, candidate_sequence, candidate_kind, candidate_length, candidate_digest, purged_discovery_marker) | journal_purged_input_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocations (id, head_event_no, head_event_id, row_projection) | invocation_evidence (invocation_id, event_no, event_id, result_projection) | journal_head_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocation_evidence (session_id, scope_key) | sessions (id, scope_key) | sessions_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocation_evidence (invocation_id, scope_key, session_id, stream_id, original_writer_epoch) | invocations (id, scope_key, session_id, stream_id, original_writer_epoch) | invocations_scope_identity | DEFERRABLE INITIALLY DEFERRED |
| invocation_evidence (canonical_permit_id, candidate_record_id, stream_id, session_id, candidate_sequence, candidate_kind, candidate_length, candidate_digest) | permits (id, record_id, stream_id, session_id, sequence, kind, candidate_length, candidate_digest) | permits_candidate_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocation_evidence (canonical_record_id, stream_id, session_id) | records (id, stream_id, session_id) | records_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocation_evidence (canonical_record_id, canonical_permit_id, stream_id, session_id) | records (id, owner_permit_id, stream_id, session_id) | records_owner_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocation_evidence (comparison_permit_id, stream_id, session_id) | permits (id, stream_id, session_id) | permits_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocation_evidence (comparison_record_id, comparison_permit_id, stream_id, session_id) | records (id, owner_permit_id, stream_id, session_id) | records_owner_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocation_evidence (discovered_record_id, discovered_owner_permit_id, discovered_commit_id, discovered_ordinal, discovered_length, discovered_publication_counter, discovered_purged, stream_id, session_id) | records (id, owner_permit_id, commit_id, ordinal, length, publication_counter, purged, stream_id, session_id) | records_purged_publication_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocation_evidence (evidence_invocation_id, evidence_event_no, stream_id, session_id) | invocation_evidence (invocation_id, event_no, stream_id, session_id) | journal_position_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocation_evidence (evidence_record_id, stream_id, session_id) | records (id, stream_id, session_id) | records_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocation_evidence (evidence_record_id, evidence_commit_id, stream_id, session_id) | records (id, commit_id, stream_id, session_id) | records_receipt_reference | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocation_evidence (observed_receipt_record_id, observed_receipt_commit_id, observed_receipt_ordinal, observed_receipt_length, stream_id, session_id) | records (id, commit_id, ordinal, length, stream_id, session_id) | records_receipt_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |
| invocation_evidence (affected_permit_id, stream_id, session_id) | permits (id, stream_id, session_id) | permits_scope_identity | NOT DEFERRABLE INITIALLY IMMEDIATE |

### Appendix H — Current test files and exact static declarations

These declarations were not executed. Template names retain their expressions; runtime expansion and current per-case result counts are NOT ESTABLISHED, not zero. See the JSON matrices for inputs/runtime/environment/currentness and every required unrun scenario.

#### `artifacts/rahal/lib/rawEvidence/persistence/a22Inspection.node.test.ts`

SHA-256 `5c45795be4a36620f2af115e32f72af67e76a281f70a5d71f286439bd7465094`; current qualification **NOT RUN**.

```text
22: test('a22: wrong binary, extension, SQLite identity or compile-option fingerprint cannot authorize loading',()=>{
32: test('a22: missing/zero budget or incomplete source proof refuses before materialization',()=>{
45: test('a22: runtime placement and schema gate source order precede any catalog preflight',()=>{
58: test('a22: missing controllers, OOM/kill, nonzero exit or missing final cleanup receipt cannot be accepted',()=>{
68: test('a22: malformed/truncated/oversized/digest-corrupted binary and partial frames are rejected',()=>{
85: test('a22: fixed native projection inventory matches retained 9/46/8/39 cardinality source',()=>{
96: test('a22: source lease encloses direct WAL capture, worker closure, source verification and cleanup',()=>{
105: test('a22: no child, native operation or lease callback starts after unproved pre-admission',async()=>{
122: test('a22 native: exact schema limit attaches; maximum-plus-one rejects before preflight and leaves no attachment',()=>{
151: test('a22 native: every count and byte boundary is exact; failed preflight forbids capture',()=>{
222: test('a22 lifecycle: crash WAL and source MAIN/WAL/SHM survive refusal; cleanup permits another lease',async()=>{
```

#### `artifacts/rahal/lib/rawEvidence/persistence/catalogStage.node.test.ts`

SHA-256 `78a8b624cef5d131aa4f53aa05bbb84f4247c36b461a153dc9c3943ccb4b6558`; current qualification **NOT RUN**.

```text
48: test('u2-a4: trigger-free DDL can match only the pre-enforcement baseline', () => {
67: test('u2-a4: missing, accessor-backed or crossed stage tags refuse without inference', () => {
80: test('u2-a4: missing catalog rows and altered retained definitions do not match either stage', () => {
97: test('u2-a20: missing denial guards and extra historical or candidate guards are incompatible in U3', () => {
118: test('u2-a21: A20 fallback cannot satisfy the distinct operational specification', () => {
139: test('a21: exact operational design inventory remains unresolved, never installed or operationally accepted', () => {
152: test('u2-a8: malformed trigger leaves refuse in either stage before candidate policy', () => {
173: test('A30 missing nullable fields are not explicit NULL catalog evidence',()=>{
188: test('A30 missing nonnullable row fields refuse without inference',()=>{
193: test('u2-a9r: whitespace-only definitions refuse and SQLite case collisions remain incompatible', () => {
205: test('u2-a8: the old A4 fixture projection without index_list.seq now refuses', () => {
214: test('u2-a8: a full positive observation satisfies an independent projection cross-check', () => {
```

#### `artifacts/rahal/lib/rawEvidence/persistence/childEnvironment.node.test.ts`

SHA-256 `64e05cf39cd3eac25e81caf23bddb184903a6e1dcbcba2946d919d779bdd08f5`; current qualification **NOT RUN**.

```text
5: test("native environment typing preserves exactly the explicit keys, not Expo or parent variables", () => {
```

#### `artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.test.ts`

SHA-256 `0f67137a20565a97fa810c1269257c2825361029d16bb7dcb2ca6743e750c0c4`; current qualification **NOT RUN**.

```text
26: test('u2-a9r: exact definition bytes match only the supplied comparison reference', () => {
34: test('u2-a9r: missing, additional, duplicate and historical definitions refuse exact comparison', () => {
45: test('u2-a9r: target, event, timing, WHEN, body, SQL, hash, invariant and disposition are bound', () => {
64: test('u2-a9r: missing, malformed or accessor-backed definition fields cannot match', () => {
77: test('u2-a9r: retained named non-trigger predicates exist, without claiming complete transition enforcement', () => {
90: test('u2-a9r: historical exclusion, draft definitions and physical stages do not complete R3', () => {
117: test('u2-a10: each retained Journal unique index implies a guarded identity collision', () => {
155: test(`u2-a10: Journal conflict protection with recursive_triggers=${recursive}`, () => {
203: test(`u2-a10: each isolated Journal unique-key replacement refuses with recursive_triggers=${recursive}`, () => {
224: test('u2-a10: each determinate OLD/NEW denial draft compiles and rejects only its fixture mutation', () => {
255: test('u2-a10: exact supporting DDL bytes are hashed but cannot complete an unresolved specification', () => {
266: test('u2-a9r: independent fixture SQL and direct Journal denial drafts execute only in memory', () => {
364: test('a21: independent successful failure-plan derivation matches the retained reducer without executing SQL', () => {
383: test('u2-a12: every draft is byte-bound; no incomplete evidence can masquerade as an approved catalog', () => {
428: test('u2-a12: a rehashed same-name replacement or altered metadata is not the expected definition', () => {
443: test(`u2-a12: bound Candidate, Record source and settlement denials with recursive_triggers=${recursive}`, () => {
476: test(`u2-a11: retained schema binding and conflict cases with recursive_triggers=${recursive}`, () => {
545: test(`u2-a11: ordinary-failure Core/SQL vector and atomic event apply with recursive_triggers=${recursive}`, () => {
```

#### `artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.test.ts`

SHA-256 `ea01a78fe061cefdd5710f310421c62f176c04040599359a62a3b77943f730e0`; current qualification **NOT RUN**.

```text
16: test('a20: non-null immutable denial design is not a completed or installed operational oracle', () => {
40: test('a20: every actual table event is denied; G1-G10 crosswalk preserves missing successful semantics', () => {
64: test('a20: all 21 original draft bytes and individual dispositions remain independently inspectable', () => {
79: test('a20: all three historical Permit editions have recoverable exact raw bytes and DROP decisions', () => {
96: test('a20: exact stage inventory rejects missing, extra, altered, colliding and mistimed definitions', () => {
123: test('a20: wrong hashes, evidence, dispositions, completeness or stages never match the design', () => {
```

#### `artifacts/rahal/lib/rawEvidence/persistence/inspectionAdmissionA30.node.test.ts`

SHA-256 `9281949965612961d9f7211c82bbc471eec85041554fcf41a92062b851c7fde4`; current qualification **NOT RUN**.

```text
6: test('A30 U2 independent Guardian/Owner actors preserve the launcher OOM policy',()=>{
12: test('A30 U2 A24 Work subtree requires collective OOM isolation',()=>{
16: test('A30 U2 invalid/missing/unlimited controls and excessive charged memory refuse',()=>{
```

#### `artifacts/rahal/lib/rawEvidence/persistence/jsonParser.test.ts`

SHA-256 `36d4725d307b7396ca06d90905803b8bfdbf17fc92049949cc0983bdb7fb02ba`; current qualification **NOT RUN**.

```text
8: test(`duplicate decoded member rejected: ${document}`, () => assert.throws(() => parse(document), /JSON_DUPLICATE_MEMBER/));
12: test(`malformed JSON rejected: ${JSON.stringify(document)}`, () => assert.throws(() => parse(document)));
14: test('duplicate detection precedes parsing duplicate value', () => {
17: test('object scopes are independent, prototype setters are not invoked, Unicode is not normalized', () => {
23: test('escaped unpaired surrogates preserve their exact UTF-16 code units', () => {
26: test('strict UTF-8 rejects overlong, truncated, surrogate and invalid continuation encodings', () => {
31: test('input bytes, depth, tokens, containers and strings are explicitly bounded', () => {
```

#### `artifacts/rahal/lib/rawEvidence/persistence/lifecycle.test.ts`

SHA-256 `7f0ce4961f1fbb841c8b270733357e4f12d9efe3f0492df60a4d333d68495b6e`; current qualification **NOT RUN**.

```text
23: test('pure: owned slot precedes nested calls and every admitted local call has one charge', async () => {
43: test(`pure: preregistered local completion handles ${kind}`, async () => {
65: test('pure: registration failure, including insertion then failure, never dispatches', async () => {
81: test('pure: reentrant repeated Close does not wait for its synchronous ancestor or claim clean Close', async () => {
97: test('pure: elapsed drain budget alone never removes a still-capable local task', async () => {
110: test('normal coordinator close drains, records clean accounting, fences and seals COMPLETE', async () => {
127: test('construction failure is admitted known loss and requires explicit declared-loss acceptance', async () => {
141: test('missing clean-close evidence seals only as interrupted UNKNOWN with explicit acceptance', () => {
158: test('prepared storage blocks finalization and quarantine cannot be hidden as unknown capture loss', () => {
170: test('bounded coordinator refuses excess calls without consuming extra source sequence', async () => {
181: test('drain timeout preserves CLOSING without claiming finalization or cancellation', async () => {
201: test('all stream close accounting is required; multiple clean streams can seal together', async () => {
```

#### `artifacts/rahal/lib/rawEvidence/persistence/namespace.test.ts`

SHA-256 `28226d9c0d83661c606c7c7d7b9a4176c9b0f520c03b7ed88a116adc25e8a77a`; current qualification **NOT RUN**.

```text
18: test('pure: every inspection Policy field is required and a positive safe integer', () => {
29: test('pure: Policy rejects unknown, inherited and accessor configuration without invoking getters', () => {
49: test('pure: S/H preserve presence and request one snapshot/process without claiming admission', () => {
65: test('pure: incomplete, ambiguous and malformed file measurements never become absent zero-byte files', () => {
82: test('pure: S and H use checked arithmetic and enforce necessary per-operation limits', () => {
99: test('pure: inspection Policy admits exact safe endpoints without extra quota relationships', () => {
110: test('pure: every main WAL SHM measurement rejects missing invalid or unsafe bytes without coercion', () => {
128: test('pure: all three logical sizes contribute exactly and SHM addition cannot bypass overflow', () => {
154: test('pure: every inspection timing boundary and overrun refuses its own missing contract', () => {
169: test('pure: missing invalid backwards or overflowing timing candidates cannot acquire timing authority', () => {
187: test('pure: origin claims partial progress and implicit clock hooks cannot bypass timing refusal', () => {
208: test('pure: measured fragments enforce exact output boundary and deduplicate original references', () => {
227: test('pure: buffer bounds precede callbacks and cover nested live buffers not cumulative output', () => {
251: test('pure: output and live-buffer addition reject safe-integer overflow before retention or allocation', () => {
264: test('pure: invalid or missing output and buffer measurements poison the local accounting scope', () => {
288: test('pure: measured output and buffers do not imply scratch limits, physical allocation or reservation', () => {
302: test('pure: recognizable async Buffer callbacks are refused before invocation', () => {
318: test('pure: synchronous Thenable producers may have started side effects which refusal cannot undo', () => {
356: test('pure: retained 42-field order and explicit nulls exclude generated helpers', () => {
372: test('pure: projection shape rejects missing, extra, symbol, accessor and partial nullable groups', () => {
390: test(`pure: ${field} validates before accounting-only masking`, () => {
412: test('pure: canonical projection component handles UTF-8, escaping and repeat calculation', () => {
425: test('pure: reservation arithmetic never rounds overflow or releases on underflow', () => {
440: test('repository-issued IDs bind scope, streams differ and adapter claim is exclusive', () => {
450: test('raw scope/lease is not authority, action and cross-scope isolation fail closed', () => {
462: test('fencing prevents both preparation and publication by old handles', () => {
472: test('writer secrets and revoked authority cannot be reused', () => {
480: test('namespace and writer-epoch exhaustion never wrap', () => {
490: test('active-session and stream limits reject without partial allocation', () => {
498: test('metadata quota and total-stream cap fail closed independently of per-session limits', () => {
```

#### `artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.test.ts`

SHA-256 `a644451940603077db97c365208dc798caef9f5e128f59d1722d43bfeaed87f1`; current qualification **NOT RUN**.

```text
28: test('a21: every restated proposal has a complete, byte-bound individual disposition, not assumed approval', () => {
44: test('a21: fallback is independently addressable and never installed as final operational catalog', () => {
55: test('a21: strict comparison rejects every omitted/extra/altered definition and metadata field', () => {
79: test('a21: nine tables, fifteen events and all 39 unchanged timing edges have explicit dependencies', () => {
97: test('a21: private authority remains a native-owner requirement, not an actor string or JS SQL callback', () => {
106: test('a21: exact safe arithmetic refuses missing, negative and overflowing resources', () => {
```

#### `artifacts/rahal/lib/rawEvidence/persistence/qualification.node.test.ts`

SHA-256 `e1f3eda77c741dec3ef994d60f8fc96c0e6b2c36eb01aacb9881fd7ba38525fe`; current qualification **NOT RUN**.

```text
21: test('qualification uses the exact owner-approved Node binary and platform', () => {
53: test(`real subprocess crash after observed ${boundary}, reopen and recover exact bytes`, async () => {
78: test('crash inside an uncommitted transaction retains no candidate after authoritative recovery', async () => {
92: test('independent subprocess writers deduplicate identical bytes and receive the same receipt', async () => {
108: test('cross-process conflicting first candidates never overwrite the winner', async () => {
120: test('bounded cross-process lock wait fails without hidden busy retries', async () => {
142: test('crash during actual preparation rolls back the uncommitted candidate', async () => {
163: test('crash after recovery publication preserves recovery disposition and stable receipt', async () => {
183: test('crash after terminal manifest commit retains the seal and rejects late writers after reopen', async () => {
```

#### `artifacts/rahal/lib/rawEvidence/persistence/qualificationA28.node.test.ts`

SHA-256 `6cb55f594c7e5f5f6fc81903ba892d77e93fc73fb5544eda7d81fe4b1d9571e9`; current qualification **NOT RUN**.

```text
14: test('runtime_identity',()=>{
18: test('sqlite_identity',()=>{
28: test('catalog_phase',()=>{
35: test('unsupported_plans',()=>{
44: test('maximum_live_admission',()=>{
47: test('accounting_no_default_zero',()=>{
51: test('native_authority_no_host',()=>{
```

#### `artifacts/rahal/lib/rawEvidence/persistence/qualificationA29.node.test.ts`

SHA-256 `6c069a51df9412aa2504485b7511cf43d5e0b287d5e134f7baa7ac6cf50e22e9`; current qualification **NOT RUN**.

```text
42: test('runtime_and_sqlite_identity',()=>fixture(port=>{
47: test('native_object_identity',()=>fixture(port=>{
51: test('native_connection_substitution',()=>fixture(port=>{
54: test('native_handle_forgery',()=>fixture(port=>{
57: test('native_issuer_disabled',()=>fixture(port=>{
60: test('native_transaction_substitution',()=>fixture(port=>{
63: test('native_closed_binding',()=>fixture(port=>{
66: test('native_sql_bypass',()=>fixture(port=>{
70: test('native_ungranted_statement_reuse',()=>fixture(port=>{
73: test('native_ambiguous_control',()=>fixture(port=>{
76: test('core_capability_forgery',()=>assert.throws(nativeCoreIssuance29,/ISSUANCE_DISABLED/));
77: test('plan_envelope_forgery',()=>assert.throws(()=>operationForPrivateHost29({kind:'PRIVATE_OPERATION_29'}),/FORGED_OPERATION/));
78: test('registered_plan_not_authority',()=>{
83: test('unsupported_events_before_mutation',()=>{
87: test('whole_engine_refusal',()=>assert.throws(()=>requireWholeInspectionMaterialization29(1_000_000),/MAXIMUM_LIVE_UNPROVED/));
88: test('store_connection_before_open_gate',()=>{
```

#### `artifacts/rahal/lib/rawEvidence/persistence/recovery.test.ts`

SHA-256 `135b5222ede5e105fe846a6517a7b84cbcf864d8a796dea21a8b9b4d58ba49ac`; current qualification **NOT RUN**.

```text
231: test('pure: new vectors cover the exact 15-event catalog without adding an event', () => {
237: test(`pure: reducer/replay positive ${v.name}`, () => {
245: test(`pure: reducer/replay rejects forged projection ${v.name}`, () => {
251: test(`pure: reducer/replay rejects absent typed evidence ${v.name}`, () => {
257: test(`pure: reducer/replay rejects extra or wrong-typed event evidence ${v.name}`, () => {
270: test(`pure: reducer/replay rejects wrong ${key} even with matching observation`, () => {
277: test('pure: duplicate admission, gaps, duplicate positions and nondeterministic IDs fail', () => {
288: test('pure: exact committed duplicate returns prior without another charge; conflict cannot replay', () => {
296: test('pure: every Projection field is independently compared, not trusted from the stored image', () => {
305: test('pure: committed duplicate cannot borrow another Invocation identity or scope to skip Core checks', () => {
319: test('pure: P0 admission cannot import a partially bound or retained Candidate into a RESERVED Permit', () => {
328: test('pure: replay rejects noncanonical final owners and missing nonpurged byte custody without repair', () => {
348: test('pure: missing, extra, reordered, duplicate-key and type-invalid Projection images are rejected', () => {
358: test('pure: every evidenced final Permit, including non-owning D8 P1, must retain its full image', () => {
385: test('pure: final Record cannot advance, reverse, duplicate or lose evidenced custody', () => {
401: test('pure: Candidate tuple, immutable creator, original Writer and wrong Permit phase cannot change', () => {
410: test('pure: unknown cannot jump to publication; unsupported failure cannot rewrite unknown as failure', () => {
422: test('pure: observed failure remains sticky through later proven Prepare and Publish', () => {
443: test('pure: incorrect receipt, another Invocation ACK and recovery-fabricated original ACK fail', () => {
452: test('pure: double settlement, unproven releases and an intervening D9A event fail', () => {
469: test('pure: quarantine cannot reverse and a divergent final Ledger/owner/Record is never repaired', () => {
482: test('pure: D8 is a non-owning exact match, not digest equality, phase borrowing or Sequence policy', () => {
510: test(`pure: ${v.name} keeps P1 non-owning and Candidate evidence on its Invocation and Journal`, () => {
555: test(`pure: ${v.name} rejects P1-owned ${field} even when it matches the Candidate`, () => {
560: test(`pure: ${v.name} rejects invalid P1 phases, ownership, identity and retained Record`, () => {
583: test(`pure: ${v.name} preserves event NULL restrictions, P0 validation and exact custody`, () => {
608: test(`pure: ${v.name} duplicate is effect-free and conflicting event content is rejected`, () => {
623: test('pure: D8 published resolution requires the exact existing receipt without a new publication', () => {
639: test('pure: D8 does not transfer the canonical owner Invocation ACK to the resolver', () => {
650: test('pure: full Journal charge includes all 47 columns, escaped Projection TEXT and explicit nulls', () => {
668: test('pure: sequential/coexisting allocations add; exclusive complete paths use cumulative maximum', () => {
690: test('pure: event/grant arithmetic rejects invalid values, underflow and forged authorized grants', () => {
698: test('pure: allocation accounting rejects malformed text/fields instead of charging normalized evidence', () => {
715: test('pure: known accounting rows have stable identities without claiming an unknown Permit allocation', () => {
797: test('pure: duplicate Publish and recovery require consistent retained Journal identity and Ride ordinal', () => {
879: test('pure: malformed persisted Ride counters and publication ordinals fail their authoritative validators', () => {
893: test('pure: persistent Permit CHECK subset rejects D9A and missing terminal absence epoch without changing semantic D9A', () => {
907: test('pure: actual Record loader rejects semantically wrong history links even when event IDs exist', () => {
931: test('pure: actual event binding checks owner, tuple, creator, counter and receipt; recovery observation is not creation', () => {
952: test('pure: D8 retained event binds P1 without images or ownership; absence metadata cannot substitute for exclusion', () => {
972: test('pure: D8 binding aligns origin without introducing a Coordinator exclusion or choosing Sequence policy', () => {
990: test('pure: Recovery absence event identity is independent of Permit creator and cannot supply exclusion authority', () => {
1011: test('pure: retained Record metadata binds each original storage reference independently', () => {
1025: test('pure: valid persistent BOUND package is measured but cannot authorize legacy Prepare allocation', () => {
1041: test('pure: Recovery rejects legacy/incomplete and corrupt parent evidence before classifying custody', () => {
1059: test('pure: Recovery pages revalidate facts; published/purged rows never enter pending publication', () => {
1088: assert.equal(writes.some(sql => /records|rides|meta/.test(sql)), false);
1092: test('pure: selected-row loaders validate complete images, parents, receipts and Journal heads', () => {
1123: test('pure: loader absence is not NULL, malformed fields, duplicate identity or corrupt history', () => {
1150: test('pure: Recovery page reader rejects duplicate, malformed and regressing identities before dispatch', () => {
1160: test('pure: replay separately checks nonowner creator, final byte custody and repository incarnation', () => {
1171: test('pure: unavailable comparison stays unknown; purged discovery creates no owner, receipt or ACK', () => {
1212: test('absence is UNKNOWN until authoritative fencing and never reconstructs a missing callback', () => {
1222: test('prepared bytes recover in bounded pages, repeated recovery preserves receipts', () => {
1235: test('post-commit acknowledgement loss quarantines connection and reopens to original durable result', () => {
1251: test('corrupt prepared or published bytes quarantine recovery instead of repair or sealing', () => {
1263: test('surviving exact candidate may be explicitly recovered before sealing, never via initialSequence', () => {
1272: test('preparation acknowledgement loss reopens as PREPARED rather than inventing non-retention', () => {
1286: test('obsolete transport and corrupt receipt metadata are quarantined', () => {
1296: test('unauthorized reads and recovery are explicit failures, not masked as UNKNOWN', () => {
1304: test('recovery budget expiry preserves UNKNOWN and RECOVERING until a later explicit recovery', () => {
```

#### `artifacts/rahal/lib/rawEvidence/persistence/repository.test.ts`

SHA-256 `51de290a783b807711def367bfc935117accfa57751a699892ee70a79113d676`; current qualification **NOT RUN**.

```text
55: test('pure: actual Prepare and Sink guards do not promote missing legacy evidence or write any rows', async () => {
78: test('pure: duplicate Prepare and both Publish entries use actual retained loader before accepting legacy custody', () => {
112: test('pure: Record loader distinguishes purged metadata from invalid flags and missing retained bytes', () => {
152: test('pure: duplicate Prepare binds decoded Record and actual Scope to the same canonical Ride', () => {
176: test('pure: new/recovered Prepare and ordinary/recovered duplicate Publish reject corrupt Scope bindings', () => {
198: test('pure: Ride counters reject malformed identities and accessor/nonnumeric ordinals without repair', () => {
211: test('pure: direct Prepare creates Ride before Record in one transaction without allocating publication', () => {
216: assert.equal(f.writes.some(sql => /UPDATE|ordinal|publication/.test(sql.replace('next_ordinal', 'counter'))), false);
218: test('pure: existing Ride counter is preserved and failed Record requests rollback, not commit', () => {
227: test('pure: Prepare reserves both parent and Record metadata and refuses corrupt counters', () => {
237: test('pure: recovered Prepare uses the same Ride-first transaction without a Coordinator', () => {
244: test('pure: direct Sink Append prepares its Ride parent before the separate publication call', async () => {
258: test('pure: direct/recovered Publish and duplicate paths cannot repair a missing Ride parent', () => {
277: test('pure: Sink cannot convert an unusable-store error into definitive rejection', async () => {
301: test('preparation is durable but creates no publication receipt or ordinal', () => {
313: test('native: Prepare rollback removes its new Ride and Record together without advancing publication', () => {
327: test('exact duplicate returns original receipt; immutable first candidate wins conflicts', async () => {
341: test('concurrent identical and conflicting submissions preserve one stable publication', async () => {
353: test('mixed kinds have distinct identities and publication ordinal is not source sequence', () => {
363: test('quota saturation preserves exact duplicates and rejects new identities without eviction', async () => {
374: test('pending-operation backpressure refuses before extra preparation', async () => {
384: test('publication counter exhaustion rolls back record, receipt and ordinal together', () => {
395: test('digest equality alone cannot establish idempotency', () => {
407: test(`explicit resource policy ${key} rejects without truncation or evidence eviction`, async () => {
418: test(`explicit ${key} count limit reserves capacity before retaining a second identity`, () => {
427: test('publication ordinal is shared across sessions of the exact ride and excludes scope-fence churn', () => {
439: test('operation budget expiry leaves prepared retention reconcilable instead of silently retrying', async () => {
```

#### `artifacts/rahal/lib/rawEvidence/persistence/resourceProofA33.node.test.ts`

SHA-256 `07b352346fa489e4fb5fa9ad22d3397551c8bb92f7c7f6f15db26ae1edb2e5fe`; current qualification **NOT RUN**.

```text
7: test('A33 unknown whole-engine bounds cannot become zero, reserved or materializable',()=>{
16: test('A33 lifetimes sum coexistence and inclusive endpoints, not individual maxima',()=>{
22: test('A33 unknown count, payload or overhead propagates through every overlapping phase',()=>{
26: test('A33 invalid bounds, duplicate terms, crossed lifetimes and mixed domains refuse',()=>{
32: test('A33 integer arithmetic never silently rounds an aggregate above Number.MAX_SAFE_INTEGER',()=>{
41: test('A33 valid synthetic mapping remains incomplete for COW, protection and lifetime',()=>{
46: test('A33 mapping requires a causally matching original descriptor and successful exit',()=>{
52: test('A33 VMA range, result, offset and numeric identities cannot be substituted',()=>{
56: test('A33 filesystem identity mismatch remains explicit and separate, not waived by equal bytes',()=>{
62: test('A33 incomplete mapping execution never becomes a successful backing observation',()=>{
```

#### `artifacts/rahal/lib/rawEvidence/persistence/runtimeClosureA30.node.test.ts`

SHA-256 `1ac4ef2986fcc5de197d255d143a6474135a35540289bf958aa97a6731a3cec7`; current qualification **NOT RUN**.

```text
35: test('A30 collector accepts a pin in an active exact scope without opening R4',()=>{
45: test(`A30 collector rejects a stale scope after task ${tid} resumes`,()=>{
50: test('A30 collector accepts a fresh scope after resume while preserving earlier pins',()=>{
58: test('A30 collector does not invalidate another active scope for an unrelated resume event',()=>{
64: test('A30 collector cannot restore a resumed scope by replaying member evidence',()=>{
81: test(`A30 collector retires a frozen snapshot after ${change.name}`,()=>{
85: test('A30 collector rejects a newly created sharer absent from the freeze snapshot',()=>{
89: test('A30 collector accepts a fresh scope after a peer exits',()=>{
94: test('A30 collector retires overlapping scopes when resume names an older scope',()=>{
98: test('A30 collector rejects replay of a retired scope identifier',()=>{
102: test('A30 collector rejects duplicate member evidence instead of overwriting it',()=>{
106: test('A30 collector rejects a boolean all-stop claim without current scope evidence',()=>{
109: test('A30 collector refuses unknown lineage even when all listed members look stopped',()=>{
113: test('A30 collector rejects data after a terminal trace event',()=>{
116: test('A30 collector rejects nonnumeric task and resource identities',()=>{
121: test('A30 collector retires the scope on an ordinary thread-group leader exit',()=>{
124: test('A30 collector requires evidence for independently running tasks too',()=>{
132: test('A30 collector requires shared-FD peers even without shared mmspace',()=>{
139: test('A30 collector refuses non-stopped and untyped stop evidence',()=>{
146: test('A30 collector rejects concurrent shared-FD task creation and exit evidence reuse',()=>{
```

#### `artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.test.ts`

SHA-256 `ee18a7ab23c7f29eff44874d64be48b39c81f960d467bdae58392895865be16d`; current qualification **NOT RUN**.

```text
64: test('u2-a13: native backup of isolated uncheckpointed WAL and scratch-only scalar preflight', async t => {
143: test('u2-a13: aliased or replaced files refuse; scratch cleanup never adopts a replacement directory', async () => {
180: test('u2-a13: all PRAGMA/limit mismatches and logical bounds refuse before full materialization', () => {
211: test('u2-a14: one extra native catalog row refuses before the field pass; missing rows and failed conversions clean up', async () => {
267: test('u2-a14: file-backed engine limit maxima and one-over refusals use bounded scalar outputs', async () => {
294: test('u2-a14: budget reservation refuses overlapping extension before use and latches nested refusal', () => {
305: test('u2-a15: exact hard heap readback does not enforce on the pinned native build', async t => {
314: test('u2-a15: scalar preflight rejects BLOB, REAL and unsafe integer without converting them to JS', async () => {
335: test('u2-a15: authorizer sees trigger origin and does not protect a second connection', async () => {
381: test('pure: SQLite inspection preflight validates logical requirements but never permits opening', () => {
398: test('pure: SQLite opening refusal path checks supplied Policy and measurements before rejecting handoff', () => {
489: test('pure: prepared catalog requires every declared data field and rejects undeclared fields', () => {
512: test('pure: prepared catalog refuses wrong records malformed collections and duplicate named identities', () => {
545: test('pure: prepared catalog validates scalar types and interface enums without coercion', () => {
590: test('pure: prepared catalog rejects accessors before comparison without calling their getters', () => {
603: test('pure: prepared catalog preserves valid data order independence and existing mismatch semantics', () => {
666: test('pure: physical outer validation preserves matching comparisons and incomplete design guards', () => {
678: test('pure: physical closed wrappers require exact defined ordinary data fields', () => {
705: test('pure: physical collections are dense data arrays and Row containers stay ordinary', () => {
729: test('pure: physical accessors refuse before getters tokenization or serialization', () => {
746: test('u2-a8: every projected leaf must be an exact own primitive data field', () => {
786: test('u2-a8: reject the old A3V fixture and duplicate, missing, or invalid sequence and group fields', () => {
816: test('pure: physical rows reject unknown payloads and wrong scalar types', () => {
839: test('pure: physical duplicate cardinality ordering and SQL mismatch behavior are preserved', () => {
873: test('pure: physical FK group labels and row order are immaterial when tuples retain sequence', () => {
883: test('pure: physical FK tuple members and sequence positions remain significant', () => {
900: test('pure: physical FK tuple and group multiplicity splitting and merging remain differences', () => {
918: test('pure: physical FK child table is its enclosing inspection not an invented row identity', () => {
926: test('pure: independent physical index inspections and index-list rows may be reordered', () => {
933: test('pure: physical index-list tuples retain names uniqueness origin partial status and multiplicity', () => {
959: test('pure: physical ordered index keys retain every key and auxiliary tuple attribute', () => {
986: test('pure: physical index inspection names and cardinality retain their existing differences', () => {
999: test('pure: physical FK and index fixtures distinguish malformed incompatible and unresolved evidence', () => {
1012: test('pure: V2 preparation freezes nine tables, append order and unchanged 42/47/22 images', () => {
1034: test('pure: V2 preserves ordered keys, partial predicates, BINARY collation and 39 selected FK timings', () => {
1068: test('pure: matching prepared components or metadata never establish an accepted V2 edition', () => {
1085: test('pure: missing, duplicate, extra, reordered or unexpectedly generated columns and tables refuse', () => {
1099: test('pure: each index definition compares table, order, uniqueness, predicate, collation and direction', () => {
1120: test('pure: each FK compares exact tuples, parent key, timing, actions and collation', () => {
1139: test('pure: unexpected objects refuse and missing guard definitions remain unresolved, not an empty catalog', () => {
1156: test('native: V2 refusal leaves fresh paths and existing main/WAL/SHM/journal sentinels untouched',
1179: test('pure: approved U1 checks coexist with retained and D8-amended CHECKs', () => {
1191: assert.ok(!V2_UNRESOLVED.some(s => /U1_LITERAL/.test(s)));
1197: test('pure: catalog SQL refuses non-string representations before coercion or scanning', () => {
1221: test('pure: catalog SQL retains empty input comments whitespace and one terminal semicolon', () => {
1232: test('pure: catalog SQL preserves quoted content escapes expressions case and token order', () => {
1240: test('pure: catalog SQL preserves established unclosed-delimiter refusal and comment fallback', () => {
1249: test('pure: lexical input guard preserves physical comparison and existing SQL type screening', () => {
1265: test('pure: literal-aware catalog comparison preserves CHECKs, defaults and generated expressions', () => {
1278: test('pure: catalog query shapes count composite FK parts and index auxiliary rows without assuming guards', () => {
1291: test('pure: catalog accounting refuses excess measured output and buffer without claiming capacity', () => {
1304: test('pure: private-reader refuses unmeasured native output before preparing any statement', () => {
1333: test('u2-a3: source floors and effective readback fail closed', () => {
1355: test('u2-a3: storage envelope is conditional and unknown schema cardinality refuses a row step', () => {
1364: test('u2-a3: reserve an overflow probe before reading and reject incomplete or excessive observations', () => {
1402: test('u2-a3: admitted binding limit keys and their own descriptors', () => {
1423: test('u2-a3: cold retained schema and fixed projections at source-derived column width', () => {
1465: test('u2-a3: engine refuses oversized projections, SQL, values and packed records', () => {
1538: test(`native: real historical V1 ${mode} fixture refuses V2 open without changing any original file`,
1569: test('native: real private D8-aware V2 catalog matches physical definitions but cannot accept missing guards',
1784: test(`native: D8 ${published ? 'published' : 'prepared'} P0 coexists with non-owning P1; SQL truth table and ownership stay intact`,
1872: test('native: all original Permit state/phase/failure/origin CHECK outcomes are preserved',
1913: test('native: actual catalog distinguishes corrected, C2, altered, missing CHECKs and unexpected objects',
1932: test('pure: unapproved runtime refuses before touching an existing sentinel file',
1950: test(`pure: transaction disposition ${fault}`, () => {
1996: test('pure: synchronous transaction success, refused BEGIN and Thenable rejection', () => {
2110: error instanceof Error && (f.store.healthy ? /full/i.test(error.message)
```

#### `artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.test.ts`

SHA-256 `5c520ea3e15b96ad8307584aacdf1e2dda6e124b91742d41195f0da1a5d3ec07`; current qualification **NOT RUN**.

```text
52: test('u2-a16: real shared connection blocks exclusive; close, timeout and kernel death order', { timeout: 15000 }, async () => {
88: test('u2-a16: stable lock inode rejects duplicate creation, symlink and replacement', { timeout: 10000 }, async () => {
116: test('u2-a16: exclusive capture preserves crash WAL, backs up Scratch and runs isolated preflight', { timeout: 20000 }, async t => {
```

#### `artifacts/rahal/lib/rawEvidence/persistence/transport.test.ts`

SHA-256 `f2a338432955a5ba30c6513885e158009444a9b3c7b8ead7b3da4ad9b2059b7d`; current qualification **NOT RUN**.

```text
10: test('capture-event canonical golden fixture and exact fixed order', () => {
13: test('every observation and nested metadata field follows the frozen order', () => {
24: test('metadata insertion order does not affect bytes; payload entry order does', () => {
31: test('all tags, prototype distinctions, holes, Unicode and strings survive without normalization', () => {
44: test('optional device absence, explicit null and string remain distinct; undefined is invalid', () => {
51: test('control strings use exact short escapes and lowercase required hex', () => {
58: test(`finite numeric golden spelling ${n}`, () => {
64: test('stored V1 rejects whitespace, BOM, optional escapes, alternate order and duplicate keys', () => {
73: test('validation-required diagnostics repair is rejected instead of silently added', () => {
78: test('accessors and unknown envelope properties fail without invoking accessors', () => {
```

#### `scripts/p212/catalog-qualification-a361.ts`

SHA-256 `9830afed6c932c92e3355807723c7edf78651a0af832fee6efb6ebaf98f097c2`; current qualification **NOT RUN**.

```text
25: assert(/^\/tmp\/rahal-p212-(?:a361|a37|a38)-[a-zA-Z0-9_-]+$/.test(root??'')&&realpathSync(root)===root);
32: assert(/^[a-z0-9-]+\.sqlite$/.test(name));const path=join(root,name);
189: /^generated-artifacts\/p212-(?:a361|a37|a38)\/round-[a-z0-9-]+\/catalog-reader\.so$/.test(readerPath.slice(workspace.length)));
190: assert(/^[a-f0-9]{64}$/.test(readerHash)&&realpathSync(readerPath)===readerPath);
```

#### `scripts/p212/reader-regression-a405.mjs`

SHA-256 `6774ca7a64365b817265923143ab79c15e86cafeec3e9e9be031a2755f11fe7f`; current qualification **NOT RUN**.

```text
```

#### `scripts/p212/reader-regression-a407.mjs`

SHA-256 `6b4d710dd77f2d2e71752d1e27feb5fc3de5835fdd67f3e3687a1bceb3cf0350`; current qualification **NOT RUN**.

```text
```

#### `scripts/p212/regression-a402.c`

SHA-256 `d5ec1385146839ea5418f9dde06bd341bc14d288df0e86c4a441f3602a0a7b11`; current qualification **NOT RUN**.

```text
```

#### `scripts/p212/regression-a403.c`

SHA-256 `1179ea516770631bee2c4024489d608eda154f9e2343ffa6a105c75ac42604bd`; current qualification **NOT RUN**.

```text
```

#### `scripts/p212/regression-a405.c`

SHA-256 `279a730147d5b27cf6cc262b246b6d1e2a1f39ce415152e7cda7f9b4b3e85fa6`; current qualification **NOT RUN**.

```text
```

#### `scripts/p212/root-regression-a402.mjs`

SHA-256 `fda2ea14fe4cd6854db926e4b7245cd76c91cfcb17454a96e4b5cad3d4da2ed8`; current qualification **NOT RUN**.

```text
```

#### `scripts/p212/root-regression-a403.mjs`

SHA-256 `f8f0c0239f6e671f569545b6992e13b54b3d11da03d5764bd0a9b7a267dcec58`; current qualification **NOT RUN**.

```text
```

#### `scripts/p212/run-isolated-tests.mjs`

SHA-256 `9c788545f1c1932a7435196b415836100fb41f6d3cd4fb484203207023f0961f`; current qualification **NOT RUN**.

```text
25: for(const file of files)if(!/^(scripts\/p212\/|artifacts\/rahal\/lib\/rawEvidence\/persistence\/).+\.(?:test\.mjs|node\.test\.ts)$/.test(file))
```

#### `scripts/p212/runtime-qualification-a33.mjs`

SHA-256 `2ac840d7c262dabc1cb8ba7e87321e7866fb2d957100d0e2fa0f40ee0ab19540`; current qualification **NOT RUN**.

```text
```

#### `scripts/p212/runtime-recovery.test.py`

SHA-256 `44478e7709122ee96a1d8dc93c72144fa0766f85d70eabcd55a11894cfb885e9`; current qualification **NOT RUN**.

```text
21: def test_owner_corrections_match_canonical_frozen_identities(self):
32: def test_unapproved_support_stops_before_any_dynamic_load(self):
44: def test_two_tools_verify_exact_path_and_resolved_file(self):
63: def test_resume_rejects_invalid_signed_manifest_before_executable_inspection(self):
```

#### `scripts/p212/runtime-regression-a407.mjs`

SHA-256 `6acda685d1c03e2b751d627af8e29e29a2a4da8268f69504c2fb45fe6d2d4803`; current qualification **NOT RUN**.

```text
```

#### `scripts/p212/sqlite-isolation.test.mjs`

SHA-256 `7f9d4ecdbe13cd89942e385b1cfb05a9b7719dc001a3192932f8ed9a920d0a68`; current qualification **NOT RUN**.

```text
9: test('fixture boundary refuses outside, URI, traversal, relative and symlink targets before opening',()=>{
19: test('fixture boundary accepts isolated memory and a registered unique file; removes only owned objects',()=>{
```

#### `scripts/p212/vfs-regression-a405.c`

SHA-256 `7f7ba51fe098b5611ea22aac0e5bede864df922ca507d8faaf2e37fe87c88791`; current qualification **NOT RUN**.

```text
```

#### `scripts/p212/vfs-regression-a407.c`

SHA-256 `fbbd544e6be26f1b5ed02fc397ec3279959fc20c2a6fbdff16a5d6891830616e`; current qualification **NOT RUN**.

```text
```

### Appendix I — Historical compile-option observation

Historical A36.1 observation, not a newly approved set and not currently loaded. Compact JSON SHA-256 matches source assertion `152c89a47848df7dab9621b7a710ab1ae84319aac5fb1060ccc53b07b60ed139`.

```text
ATOMIC_INTRINSICS=1
COMPILER=clang-20.1.8
DEFAULT_AUTOVACUUM
DEFAULT_CACHE_SIZE=-2000
DEFAULT_FILE_FORMAT=4
DEFAULT_JOURNAL_SIZE_LIMIT=-1
DEFAULT_MEMSTATUS=0
DEFAULT_MMAP_SIZE=0
DEFAULT_PAGE_SIZE=4096
DEFAULT_PCACHE_INITSZ=20
DEFAULT_RECURSIVE_TRIGGERS
DEFAULT_SECTOR_SIZE=4096
DEFAULT_SYNCHRONOUS=2
DEFAULT_WAL_AUTOCHECKPOINT=1000
DEFAULT_WAL_SYNCHRONOUS=2
DEFAULT_WORKER_THREADS=0
DIRECT_OVERFLOW_READ
ENABLE_COLUMN_METADATA
ENABLE_DBSTAT_VTAB
ENABLE_FTS3
ENABLE_FTS3_PARENTHESIS
ENABLE_FTS5
ENABLE_GEOPOLY
ENABLE_MATH_FUNCTIONS
ENABLE_PERCENTILE
ENABLE_PREUPDATE_HOOK
ENABLE_RBU
ENABLE_RTREE
ENABLE_SESSION
MALLOC_SOFT_LIMIT=1024
MAX_ATTACHED=10
MAX_COLUMN=2000
MAX_COMPOUND_SELECT=500
MAX_DEFAULT_PAGE_SIZE=8192
MAX_EXPR_DEPTH=1000
MAX_FUNCTION_ARG=1000
MAX_LENGTH=1000000000
MAX_LIKE_PATTERN_LENGTH=50000
MAX_MMAP_SIZE=0x7fff0000
MAX_PAGE_COUNT=0xfffffffe
MAX_PAGE_SIZE=65536
MAX_SCHEMA=10000000
MAX_SQL_LENGTH=1000000000
MAX_TRIGGER_DEPTH=1000
MAX_VARIABLE_NUMBER=32766
MAX_VDBE_OP=250000000
MAX_WORKER_THREADS=8
MUTEX_PTHREADS
SYSTEM_MALLOC
TEMP_STORE=1
THREADSAFE=1
```
