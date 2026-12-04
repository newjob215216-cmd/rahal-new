# R5 deferred FK and physical catalog adversarial fixture increment

Date: 2026-11-28. **Maintained test source only. R5 OPEN; U2 OPEN.**

## Authority and exact baseline reconciliation

Authority: `Pasted-Continue-from-the-delivered-authorized-catalog-incremen_1795874652106.txt`,
SHA-256 `0ebf4b0fec74690c8b02b1521735004da891a3ed225934997142f1ec3393cf7d`.
Permitted: extend physicalCatalogFile.node.test.ts; isolated verified-runtime
fixture tests; relevant static checks. Forbidden: production/schema/Guard/pin
changes, Git writes, Main changes, actor launch, provider/live DB calls and
Native Qualification. No unresolved input prevented this test-only increment.

The actual live descendant differs from the earlier report's b47a7d4 baseline:
entry/exit **HEAD `a738d82f978701e662e8c1b1c96028c90a051c8d`**, parent `b47a7d4fcd8fb4a3c8041f07ec7f08e23431b2e5`,
tree `47a8609b5651475952252e5ec570984a7c5bcfba`, branch `chore/dev-workspace-auth-hardening`,
index SHA-256 `ec8c3b54621a5900227acd11f9a3e95288f4f4b9983dcc2dc081cc3432c0b6d9`. Read-only commit comparison shows exactly
the prior 13 paths (618 insertions, 18 deletions); all source hashes match the
prior delivery. Commit actor/UI checkpoint causation was not inferred.
No commit was made or recreated in this task.

Prior ZIP SHA-256 `4ee26ce623a15cb98c529edd420ba5b086ad5542af7a59381224472231ff1431`
was independently rechecked, with CRC and all 1,345 checksummed payload entries.
All 4,773 entry source inputs match its delivered source manifest. Entry tree
was clean, not 13 unstaged paths. The new working candidate modifies exactly
**one maintained test file**, with no new/staged source. All other 4,772 inputs
are byte/mode-identical. PREVIOUS_THIRTEEN_PATHS.json preserves original/entry/
exit hashes: 12 unchanged, one explicitly authorized test extension.

Before Umbrella: `9f2235f806d675455f1c344eb87ce94bc5d318a8bf37e86676cd3e6986cbbc8c`.
After Umbrella: `a40e53ca2bbd2bb2488b2b694276156786327884da176e4189000ce8f8fa9e0a`.
Their full inputs, manifests, diffs, refs, index entries/flags and exclusions
are included. Source/working fingerprints are not equated to Git tree/HEAD.

## Eight-skill verification

All eight canonical procedures were read in full; exact GitHub mirrors match
at entry and exit, with unchanged hashes. Authority/baseline and development
loop constrain operations; gate/native/evidence skills constrain coverage;
CI/triage skills govern reuse and the first failed assertions. No new skills,
duplicate instructions, task copies or parallel/background agents were created.

| Skill | SHA-256 | Mirror |
|---|---|---|
| baseline-and-git-integrity | `bb1ad1506aa639776fa2f6cfe26b38a5c1aaa53d99ec95ba613393c5cc2d77ba` | byte-identical |
| ci-test-orchestration | `07ceb504b651fd4a9226a7b25a091352f1bfcfb006d42faa13f9a5333ad31925` | byte-identical |
| gate-slicer | `dc8b21e258e1cb37fb87de4acf481c3f12470d16c5a81dec2863057468ac43f7` | byte-identical |
| independent-verification | `840485102443d0ab7217b85a681ebbdfd07e37c5f159ebb88a0cdab60bfcbcf5` | byte-identical |
| owner-authority | `91eb7246433792ed0dd7e14f105601d51a4453b54902a0a58c108c40f0fddc87` | byte-identical |
| p212-u2-sqlite-native | `0f02a0baa0daac804bf0b480a791d54761226470ad8214565beae52fe9f7b060` | byte-identical |
| rahal-dev-loop | `7e8d8df612389b683abb7b8a31df3004d275de9d0197561e7b415f53df3ceea8` | byte-identical |
| test-failure-triage | `46df51b909cefe1db86fe9a3d6c3a1b4ba49347cd2dd754db587a47b6093179a` | byte-identical |

## What changed

`artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts` only:

* Existing fixture has an optional connection-observation hook. Default fixture
  behavior and all six prior test call bodies remain byte-identical (AST proof).
  Hooked new cases count every explicit prepared statement/finalization and
  original-builder/Scratch/observer connection open/close.
* Added 3 real FK behavior cases using the retained schema, no synthetic tables.
* Added 10 real-DDL/data catalog adversarial cases, plus an escaping-failure
  cleanup case. Production schema strings, layouts, Guard SQL, helper semantics
  and runtime pins were NOT edited. Mutated DDL exists only in private negative
  fixtures and is deliberately rejected, never an accepted schema successor.
* Exact original-file digest is recorded after builder close and again after
  Scratch/observer close. Only existing known owned filenames are removed.
  After cleanup the private per-case directory must no longer exist.

Minimal Journal/Invocation rows use the actual retained ordered fields, existing
initial-admission projection shape and all real SQL CHECK/FK constraints.
They are ordinary isolated fixture rows, NOT production allocation facts,
signed provider receipts, publication proofs, operational Guard authority,
Current Head authority or an application admission.

## New deferred and immediate FK evidence

The actual six deferred descriptors were exported as static data under the
existing no-SQLite/no-native-construction preload. Original table declarations
and parent composite unique keys were inspected before fixture construction.

| Child tuple | Parent tuple | Coverage |
|---|---|---|
| permits(creating_invocation_id,required_creator_adapter_admission) | invocations(id,adapter_capture_admitted) | NOT_EXERCISED |
| records(owner_permit_id,lifecycle_state,stream_id,session_id) | permits(id,state,stream_id,session_id) | NOT_EXERCISED |
| records(owner_permit_id,confirmed_phase,stream_id,session_id) | permits(id,last_confirmed_phase,stream_id,session_id) | NOT_EXERCISED |
| records(preparing_invocation_id,preparation_event_id,stream_id,session_id) | invocation_evidence(invocation_id,event_id,stream_id,session_id) | NOT_EXERCISED |
| records(publication_invocation_id,publication_event_id,stream_id,session_id) | invocation_evidence(invocation_id,event_id,stream_id,session_id) | NOT_EXERCISED |
| invocation_evidence(invocation_id,scope_key,session_id,stream_id,original_writer_epoch) | invocations(id,scope_key,session_id,stream_id,original_writer_epoch) | TEMPORARY_VIOLATION_RESOLVED_COMMIT_AND_UNRESOLVED_COMMIT_ROLLBACK_RETRY |

The exercised deferred edge is
`invocation_evidence(invocation_id,scope_key,session_id,stream_id,original_writer_epoch)`
→ `invocations(id,scope_key,session_id,stream_id,original_writer_epoch)`,
using `invocations_scope_identity`. Actual PRAGMA tuple mapping independently
identified FK ID **11**. The parent invocation's immediate head-projection
back-reference also had to match the inserted journal row.

* Effective `foreign_keys=1` and `defer_foreign_keys=0` were read back, so an
  immediate edge was not globally converted to deferred behavior.
* Journal insert succeeds inside BEGIN IMMEDIATE while this actual parent
  tuple is absent. PRAGMA foreign_key_check exposes exactly the intended
  pending edge: `[{"table":"invocation_evidence","rowid":1,"parent":"invocations","fkid":11}]`.
* Before parent insertion, an independent read-only Scratch connection sees
  zero committed invocations/events. Insert matching parent and exact generated
  projection; foreign_key_check becomes empty; COMMIT succeeds. Observer then
  sees `{"invocations":1,"events":1,"next_namespace":1,"next_publication":1}`.
* Leave that parent absent and COMMIT fails specifically with
  **SQLITE_CONSTRAINT_FOREIGNKEY 787 / FOREIGN KEY constraint failed**.
  The pending edge remains in the private transaction; the observer still sees
  the original committed state. An explicit ROLLBACK clears the violation and
  restores both tables/counters. Exact-ID retry then commits exactly one
  invocation and one journal event, not duplicated rows/effects:
  `{"initial":{"invocations":0,"events":0,"next_namespace":1,"next_publication":1},"after":{"invocations":1,"events":1,"next_namespace":1,"next_publication":1},"duplicateEffects":false}`.
* The retained immediate `sessions(scope_key,ride_key)` → `scopes(key,ride_key)`
  edge, keyed by `scopes_ride_identity`, fails at INSERT with the same witnessed
  787 code, before COMMIT. No session row is visible locally or to the observer;
  rollback and valid parent-first retry yield exactly one session.

Only one of six deferred edges is behaviorally exercised. The other five
remain explicit LOCAL fixture graph/coverage work, not fabricated successful
cases and not incorrectly labeled a missing provider/Owner decision.

## Each file-backed case and result

| Case | Applicable result | Source-bound receipt |
|---|---|---|
| physical catalog: actual file/WAL/Scratch rows match both comparators, never Guard acceptance | PASS | checks-attempt1/physical-catalog.receipt.json |
| physical catalog: actual missing explicit index is incompatible | PASS | checks-attempt1/physical-catalog.receipt.json |
| physical catalog: extra non-Guard object is incompatible | PASS | checks-attempt1/physical-catalog.receipt.json |
| physical catalog: altered identity header cannot match the retained catalog | PASS | checks-attempt1/physical-catalog.receipt.json |
| physical catalog: changed FK timing is detected by complete SQL, not PRAGMA alone | PASS | checks-attempt1/physical-catalog.receipt.json |
| physical catalog: consumer failure preserves the original fixture and performs owned cleanup | PASS | checks-attempt1/physical-catalog.receipt.json |
| R5 extension: actual deferred Journal/Invocation edge resolves before COMMIT | PASS | checks-attempt2/physical-catalog.receipt.json |
| R5 extension: unresolved deferred COMMIT fails, rollback isolates effects, exact retry is unique | PASS | checks-attempt2/physical-catalog.receipt.json |
| R5 extension: actual immediate Session/Scope edge fails at INSERT, not COMMIT | PASS | checks-attempt1/physical-catalog.receipt.json |
| R5 extension: changed stored generated expression | PASS | checks-attempt1/physical-catalog.receipt.json |
| R5 extension: changed CHECK definition | PASS | checks-attempt1/physical-catalog.receipt.json |
| R5 extension: changed column nullability | PASS | checks-attempt1/physical-catalog.receipt.json |
| R5 extension: changed STRICT column type | PASS | checks-attempt1/physical-catalog.receipt.json |
| R5 extension: missing actual composite FK | PASS | checks-attempt1/physical-catalog.receipt.json |
| R5 extension: altered actual composite FK action | PASS | checks-attempt1/physical-catalog.receipt.json |
| R5 extension: extra actual index | PASS | checks-attempt1/physical-catalog.receipt.json |
| R5 extension: altered retained index direction | PASS | checks-attempt1/physical-catalog.receipt.json |
| R5 extension: incompatible application identity header | PASS | checks-attempt1/physical-catalog.receipt.json |
| R5 extension: absent required catalog metadata | PASS | checks-attempt1/physical-catalog.receipt.json |
| R5 extension: escaping consumer failure still closes all handles and preserves the original | PASS | checks-attempt1/physical-catalog.receipt.json |

There are **14 new cases + 6 revalidated base cases**. First run: 18/20 passed,
two new deferred cases failed strictly on null-prototype row container equality.
The raw values/counters were correct. Smallest repair changed only the new
counts helper to verify exact field names and return explicit scalar values.
It does not weaken values, errors, FK timing, rollback, visibility or uniqueness.
SCOPED_REPAIR_PROOF.json reconstructs that failed source into evidence and
verifies its original logged SHA; no original receipt/source is overwritten.
Second run selected ONLY those two affected cases: 2/2 passed. Other 18 successful
cases were not repeated after the correction. Both failed originals remain.

The six prior file-backed cases were rerun once because their shared fixture
acquired the observation hook and imports changed. Their call bodies did not
change. The previous 20 pure checks were NOT rerun: all their production/test
source bytes and the existing Guard-generator source closure remain unchanged.
This is byte-bound local evidence reuse, not a claim of a new hosted run.

Two source-bound typechecks passed with zero TS 5.9.3 diagnostics; diff checks
passed. Typechecking used Node22 as tooling only, never as a SQLite test engine.
No unchanged native/app/qualification suite, UFFD probe or integrated acceptance
was run. The AST preserved-six-case counter counts static top-level test calls;
the ten loop-generated cases are counted by the actual runtime results.

## Appropriate negative classifications

Changed generated expression and CHECK definitions are rejected by complete
table SQL, not guessed from PRAGMA alone. Changed nullability/STRICT type also
set COLUMN_ATTRIBUTES. Altered FK action sets FOREIGN_KEY_ATTRIBUTES. Altered
index direction sets INDEX_XINFO. Altered application ID or missing meta row is
METADATA. Extra index is UNEXPECTED_OBJECT/INDEX_LIST. Missing FK is both table
SQL and FOREIGN_KEY_ATTRIBUTES incompatibility.

Structural production comparator reports INCOMPATIBLE, operationallyAccepted=false
for every mutation. For same-cardinality observations, the actual bounded
comparator independently reports INCOMPATIBLE with the exact expected bit.
Missing FK, extra index and missing metadata change registry row counts:
bounded acquisition correctly refuses A23_BINARY_HEADER before producing a
branded observation. No rows are padded/synthesized to fake a bounded comparison.
All actual difference arrays/bitfields/refusals are in the raw logs.

## Runtime, SQLite, isolation and cleanup

Each attempt independently verified both exact regular ELF files before any
execution, using Python hashlib and sha256sum, readelf headers and resolved
path/device/inode/size. After each attempt both hashes were reverified.

* Approved executable Node26.13.0 SHA-256:
  `0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
* Support library exact path:
  `/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1`;
  resolved libatomic.so.1.2.0 identity/hash and actually loaded path recorded.
  SHA-256 `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`.
* LD_LIBRARY_PATH was command-scoped only. No global/project/Nix configuration
  or production pin was modified. Loaded support paths/hashes were measured in
  each actual approved process; exact kernel mapping backing identity is NOT
  inferred from the pathname or these hashes.
* Every fixture asserts SQLite **3.54.0**, source ID:
  `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`. New-case raw witnesses record these actual returned values.
* Both attempts used fresh random /tmp/rahal-p212-r5- roots, verified canonical
  and mode 0700. Child environment is an explicit nonsecret allowlist with no
  database/provider credentials. Existing SQLite isolation preload records all
  constructor targets and refuses paths/ATTACH/VACUUM outside the reviewed ABI.
* All observed constructors target their unique root. Both roots had only the
  registration audit left after cases; its raw content was retained and roots
  removed. Unknown files were never recursively removed.
* All 14 latest case witnesses show every tracked prepared statement and fixture
  connection closed, before/after original digests identical, and per-case owned
  directory removed, including the escaping-consumer-failure case. Deferred
  success/failure/retry used 3 connections with **38/38** and **42/42** explicit
  statements closed respectively. This is not whole-engine resource admission.

## R5 gaps and separate R4/F02 status

R5 remains OPEN. Remaining acceptance includes five unexercised deferred edges,
full relationship-specific adversarial/boundary/recovery/constraint combinations,
all mandatory incompatible/legacy-file and physical Guard catalog cases, and
complete source/resource/cleanup failure acceptance in the real trusted chain.
The existing six-edge source inventory is not six-edge behavior proof.

R4 remains OPEN, separate from these fixtures:
privateConnectionA29.node.ts:180 still throws
V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED. No trusted lease/Guardian VFS
transport/writable Owner handoff or original production database opening was
added. Provider admission, whole-engine resource accounting, mapping/COW, final
Guard Oracle and independent Current Head/Genesis/Recovery requirements are not
met by a fixture and were not changed.

R3 OPEN; R4 OPEN; R5 OPEN; F02 OPEN; U2 OPEN. U1 CLOSED preserved.
U3/U4 INACTIVE; application admission CLOSED; native materialization REFUSED;
capacity NOT_RESERVED; accounting.complete=false. No Native Qualification claim.

## Hosted CI, publication and preservation

All current local workflow and CI-architecture inputs match prior verified
bytes. Per the current directive, hosted registration was NOT re-inspected.
Previous authenticated evidence (timestamp preserved, not represented as fresh)
listed Fast/Component/Integration/Development, not Regression/U2 readiness.
No workflow was dispatched or retried; no hosted run can be claimed for this
uncommitted source. Development publication remains BLOCKED pending complete
outgoing-history review. Main, remotes and Git internals were not written.

Branch/HEAD/parent/tree/refs/graph/index bytes, staged entries/flags remained
unchanged between entry/exit; no staging or new commit. All prior 13 paths'
hashes and unchanged source context are included, with this test file the sole
authorized difference. Health V9/V2, Task8, schemas, migrations, R39, Guardian,
pins, layouts, APIs/mobile, workflows, runtime config and historical evidence
are byte/mode-identical. No application/Owner/Guardian/Worker/provider launch,
live database/R2/cloud operation, deployment, restart or Main promotion occurred.

Package contains complete one-file diff, before/after source, all input hashes,
full maintained U2 source context, previous source-bound results, first failures,
new raw receipts, per-case/FK/cleanup matrices and this report. Whole 4,773-file
source manifests are provided; this is not a copy of the full historical monorepo.
