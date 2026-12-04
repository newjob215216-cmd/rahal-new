# RAHAL P2.12 — connected original MAIN, Backup and Owner lifecycle

## Status and scope

U1=CLOSED; **U2=OPEN**; U3/U4=NOT ACTIVATED. Application admission=CLOSED;
native materialization=REFUSED; capacity=NOT_RESERVED; accounting incomplete.
This is a source-construction delivery, **not completion of every U2 requirement
or an acceptance/qualification receipt**. Remaining source/runtime coverage and
authority dependencies are identified below rather than classified as PASS.

The live entry commit is `d75c259cae18a9385db2662112c5cc0b50dc8613`, whose direct
parent is the directive's accepted `d35796131ab22785effcada0581636b0017291e0`.
Branch: `chore/dev-workspace-auth-hardening`. All 4,825 eligible entry source
files match the previous accepted delivery's after-manifest exactly. No archive
was restored. Six added files and ten modified files form this increment.

## Actual production changes

1. Added a private native original-source interface produced by the pinned
   Owner lease image. Its grant comes from the existing authenticated Guardian
   channel, canonical baseline checkpoint, original logical namespace and
   resource/custody state. MAIN's object identity is its actual inode, not the
   Scratch directory. Original and Scratch namespace identities must differ.
2. Connected Guardian's namespace query and wrapper-bound/retired observations
   to the existing original-source custody records. No second terminal registry,
   new provider issuer or persisted-layout replacement was introduced.
3. Added a read-only original-file role to the same registered VFS. It wraps
   SQLite's **public** same-engine Unix VFS in an opaque, SQLite-aligned buffer;
   it does not inspect unixFile, V8, Node or private SQLite layouts. The actual
   Unix open is enclosed by the existing Owner SCM_RIGHTS handoff. The SQLite
   wrapper, engine API table, native descriptor, grant and connection are
   associated by the real file-control pointer, not a filename/JS descriptor.
4. Original MAIN/WAL cannot be created, truncated, deleted or opened writable
   by this path. Original rollback-journal absence must be established by
   Guardian; an existing journal refuses rather than silently bypassing recovery.
   MAIN mmap fetches are disabled. Original SHM delegates read-only mapping and
   requires the pinned Owner's kernel/backing proof before returning a pointer.
   Raw kernel device mismatch still refuses; no pathname/hash/device translation
   repairs it. Failure attempts owned unmapping and retains uncertainty.
5. Same-image provenance is checked for the native interface callbacks; the
   parent Unix VFS open callback must belong to the same engine image. A verified
   native module without an original role may install Scratch-only functionality;
   failed/uncertain original authentication is distinct and refuses installation.
6. Replaced the unconditional production Backup binding refusal with actual
   original and Scratch role binding. Pre-open destination information is only
   a namespace preflight, explicitly **not** a fabricated file reservation.
   Immediately after actual destination opening, its private live R405 slot,
   reservation, generation, token, category and connection cookie are captured
   and checked by the existing strict pair predicate. Post-copy verification
   compares against this actual acquired target, not the pre-open skeleton.
7. Added real source snapshot establishment before destination effects.
   `BEGIN` alone is deferred. The existing bounded scalar owner reads the
   authenticated source catalog and requires actual `SQLITE_TXN_READ`; later
   binding must still observe that transaction. Existing 32-page stepping,
   interruption, progress bounds and backup_finish implementation are preserved.
8. Connected the Owner entry to native Scratch creation/preflight, memory-only
   VFS registration, a read-only original URI, native Reader initialization,
   the existing bounded row/canonical Guard comparator, rollback and close.
   No raw database or arbitrary SQL escapes this opener. The catalog consumer
   is deferred to avoid a schema/connection/observation ESM initialization cycle.
   Canonical admission precedes that import, its Promise, and the constructor.
9. Added source-wrapper close notification to the existing Backup state, so it
   no longer retains/dereferences a retired borrowed sqlite3 pointer. Unknown
   close effects remain unknown. The native Owner separately verifies correlated
   local wrapper/fd observations after SQLite close. This is necessary because
   SQLite can return successful close despite a VFS retirement error.
10. Replaced the local unconditional Backup-terminal stub with a query to the
    existing Guardian holder/provider/destruction controller. Added native
    production cleanup and finalization callers. Public ordinary release still
    refuses production handles. The dedicated finalizer requires actual local
    source-close observations, actual Scratch cleanup and the existing
    authenticated Guardian FINAL ACK before calling the retained lease release.
    No local close or JavaScript completion flag grants global retirement.
11. Refreshed only the three changed existing runtime source bindings. The
    historical allocation inventory was not regenerated. New import/constructor
    effects remain behind canonical preventive admission. This does not claim
    complete per-allocation/native-parser interception or finite resource proof.

## Physical catalog and storage connection

The connected call sequence is:

`prepareProductionStoreInspection29 -> beginProductionInspectionSession ->
prepareProductionInspection -> native productionScratchR4/preflight ->
inspectOriginalMain436 -> prepareGuardianRegistration413 -> same VFS original
role -> catalog Reader -> authenticated native dual-handle Backup -> existing
bounded physical catalog acquisition -> existing retained Guard comparator ->
owned cleanup/native close checks -> productionCleanupR4 -> productionFinalizeR4
-> existing Guardian independent-release controller`.

The physical data path is SQLite Backup, **not filesystem copying**. Scratch
continues using protected Guardian RPC; the original role never relabels it.
The R5 matrix records all ten existing category paths separately, including
source-scoped WorkerFiles/Other restrictions. This increment does not constitute
a ten-category lifecycle acceptance or proof that every actor/category edge is
complete. Existing creator/reference/recovery implementations are preserved.
No dummy WorkerFiles/Other producer was added to make the matrix look complete.

## New verification, not historical retesting

- Four affected native builds passed with `-Wall -Wextra -Werror`: Guardian,
  combined Reader shared object, Owner lease object and Owner lease shared object.
  Guardian/Reader link with undefined-symbol enforcement; Owner N-API shared
  loading requires host-supplied N-API symbols, recorded in the ELF symbol log.
- **14 new file-backed/Owner-boundary tests passed** using the unchanged actual
  RAHAL retained V2 SQL, not a generic application table. They cover real Unix
  opens, actual fd association, read-only behavior, changed-grant refusal,
  refusal of production authority from the fixture, journal absence, delete
  refusal, uncertain retirement, close notifications, deferred versus pinned
  snapshots, original-byte preservation and canonical A22 pre-effect refusal.
- **9 new custody transition cases passed** in a component executable whose
  Guardian entry point is renamed and never invoked. Wrong peer/fd/root/serial,
  duplicate events, premature fd retirement, pending transfer and malformed
  phases do not mint clean closure. Synthetic state is not production authority.
- Affected TypeScript compilation passed with zero diagnostics.
- Current runtime binding hashes and `git diff --check` passed.

The raw witness returned `sqlite_close_rc=0` both for `native_known=1` and
`native_known=0`, with exactly one callback. The new native close check is not
replaceable by a successful JavaScript/SQLite close.

Development Node/SQLite are not the frozen production qualification identity.
Required frozen Node remains 26.13.0 and SQLite remains 3.54.0. Current-input
dependency hashes, SDK/header hashes, toolchain identity and outputs are included.
Native production compilation explicitly uses the **retained prior site table**
as a compile input; it was not regenerated or represented as current complete
allocation/source qualification. The complete current source hash manifest is
separate. No positive authenticated production session, Guardian/Owner daemon,
live database, provider/R2 call, hosted CI, U2 acceptance or U3/U4 qualification
was launched.

## Remaining requirements and exact dependency classes

The populated JSON matrices contain machine-readable source locations.

| ID | Remaining condition | Missing implementation/input/evidence and impact |
|---|---|---|
| D1 | Whole-engine R3 accounting is incomplete | Existing runtime review still explicitly lacks complete next-definition SQLite parser/VDBE pre-effect interception, all V8/native/kernel allocation coverage and measured overlap/lifetime maxima. The new preventive gates do not substitute for these hooks. A qualified, same-engine runtime integration/observer contract and source-bound finite evidence are still required. R3 is not closed. |
| D2 | Runtime/actor/alias closure is unproved | Complete duplicated/inherited descriptor, OFD, VMA, DSO, Worker/Broker and COW coverage is not established by local wrapper observations. `terminal_authority424` remains a genuine missing native authority boundary. Whole-mm mutation fencing is an independent prerequisite, not established by the new backing comparison. Parent resources remain retained. |
| D3 | External capacity contract is UNKNOWN | No actual authenticated Replit reservation/release protocol, trust provenance and verified terminal receipts have been supplied. Local allocation and journal receipts are not remote reservations. The existing controller must refuse without that contract. |
| D4 | Full R5 category lifecycle proof remains incomplete | The original/Backup/Owner chain now reaches the existing backend, but this is not proof of every creation/copy/transfer/concurrent/recovery/death/cleanup edge for all ten categories. Source-scoped WorkerFiles/Other must use actual qualified producers; metadata-pool refusal is not permission to synthesize them. Their complete producer/actor coverage remains unestablished. |
| D5 | Operational Guard Oracle approval is absent | Existing retained Guard/schema/relationship definitions and comparison are unchanged. A development baseline match does not invent operational Oracle approval or grant application admission. |
| D6 | Current native artifacts and integrated acceptance are unqualified | New binaries have current-input build receipts, not permission to replace frozen runtime pins. The actual frozen runtime must supply accepted image/ABI/source identities and the prerequisite authority; final integrated U2 acceptance remains outstanding. U3/U4 cannot activate. |

These conditions are not all merely missing test execution. D1/D2/D4 include
source/runtime coverage not established as complete. This report deliberately
does **not** assert that every independent U2 source requirement is finished.

## Failures and preservation

Failed new checks are retained alongside the successful current checks:
unbound-catalog compilation exposed an unused existing metadata helper;
the initial fixture used the wrong permanent-load macro spelling;
the first new module import exposed the ESM initialization cycle;
and the first disposition-handler build used a nonexistent socket variable.
The latter was corrected to use the existing common reply path rather than
sending an extra reply. No failed receipt was converted to PASS or erased.
Tool-level patch-context failures did not restore or overwrite historical files.

The accepted journal/recovery/metadata-close/Backup-step/finish components were
not rebuilt as substitute implementations and their unchanged historical test
batches were not run. Unrelated eligible source bytes/modes, branch, HEAD,
parent, refs, index bytes/entries/flags, staged bytes and history graph are
checked against the before capture. Protected SQL/Guards, API/mobile, Health,
Task #8, runtime pins and frozen A403/A402/A418 layouts remain unchanged.

No staging, commits, pushes, reset/restore, alternate index, deployments,
migrations, configuration changes, live-system operations or API restarts.
`preservation.json` gives the exact comparisons and accepted archive hash.

## Package contents

Complete changed files; complete relevant P2.12 source tree; immutable
before-images/absence markers; incremental and cumulative unified diffs;
in-memory diff reconstruction verification; baseline/current full eligible-source
manifests; changed-file and content-hash inventories; populated integration,
resource and dependency matrices; raw successful/failed command logs and
receipts; exact current native include dependencies and build/runtime identities;
the retained compile-only site table; SDK inputs; and preservation results.
The ZIP's external sidecar and delivery message give its exact size and SHA-256.
