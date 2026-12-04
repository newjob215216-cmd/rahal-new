# RAHAL P2.12 U2 — connected producer and lifecycle implementation

## Delivery status

**SOURCE_CHANGED, COMPILED and FOCUSED_COMPONENT/FILE_BACKED_TESTED. Not whole-campaign source-completion certification, native qualification or UNIT CLOSED.**

This delivery contains 13 changed production files and seven new test/fixture files. It fixes actual production connections across the canonical R39 issuer, storage creation and deletion, descriptor/mapping observation, supported SQLite lifetimes, Backup teardown, provider cold/warm metadata custody and Owner error propagation. It does not replace these implementations or regenerate their accepted inventories.

The Owner's requested exhaustive local completion is **not established** by this delivery. In particular, complete native role/site coverage, the positive trusted Core issuer, native all-holder/MM/OFD-to-terminal coverage and exhaustive operational producer coverage cannot honestly be certified from the implemented changes and focused receipts. These are explicitly distinguished from missing external evidence in `LOCAL_COMPLETION_LIMITS.json` and the A/B/C columns of `RESIDUAL_DEPENDENCY_MATRIX.json`. They have not been relabelled external-only to satisfy a reporting requirement.

## Authority and baseline reconciliation

| Requirement | Authority | Permitted operation and outcome |
|---|---|---|
| Continue accepted source, no restoration | Current Owner directive, BASELINE and §13 | Independently captured live descendant; no archive overlaid |
| Actual resource/storage/SQLite/provider changes | Current directive §§1–9 | Connected production corrections below |
| Local compile and new fixtures | Current directive §12 | Strict current builds and new focused cases only |
| No qualification, Git writes, network or production operation | Current directive §§12–13; canonical LOCKSTEP | No commits, pushes, provider calls, actors, APIs or gate changes |
| Separate source from missing evidence | Current directive §§10 and 14 | Explicit non-completion limits; no unsupported external-only or PASS classification |

The directive names historical HEAD `6ef7787487cca239837987a0b5f3fcbd10954976`. Actual entry and delivery HEAD is its direct descendant:

- HEAD **`6af307a68de1b1517e25660ed97b7e6a47acf779`**.
- Parent **`6ef7787487cca239837987a0b5f3fcbd10954976`**.
- Branch **`chore/dev-workspace-auth-hardening`**.
- Committed tree **`a46081a971532aa26820653b094a37261c24effd`**.
- Entry index SHA-256 **`d89df325ff1ec4121fb4d6612dcf74de748e76e0038a707165f0783742ad9edd`**.

All **4,852** eligible entry source files match the accepted prior delivery's source manifest byte-for-byte. Entry tree was clean. The direct descendant was preserved, not reset to the directive's historical identity. No remote request was made, and this report does not claim current GitHub synchronization.

## Production implementation

### 1. Resource producer/consumer and native accounting

The actual canonical `r39_reserve`, quarantine and terminal hooks previously allowed recursive mutation during a pending atomic transition. A synchronous lifecycle callback could reserve the not-yet-committed slot, recursively destroy a charge or recurse through quarantine. The existing issuer now rejects recursive mutation, effect authorization, lifecycle replacement and initializer reset during these callbacks. This adds no ledger, slot, issuer or frozen persisted field.

The new four-byte callback guard is included explicitly in the actual Guardian warm/cold root payload request. It is not hidden outside the existing resource obligation. It is a synchronous callback guard, **not** a claim that the issuer is a general multithreaded allocator.

The actual observer budget's `perform`, `apply` and `snapshot` paths now check closure and poison after the callback. Previously a callback could poison its family and still return a result that the budget exposed as successful. Consumed event/byte allowance remains retained; no error refund or physical GC is inferred.

The actual retained-quarantine recovery consumer now admits its parent and staging descriptor acquisitions through the existing budget family. Both independent descriptor closes are still attempted when acquisition or observation fails. Unknown cleanup cannot authorize release, deletion or overwrite.

The same **130 semantic site identities** and **28 memory terms** remain. All retain their honest unbounded/no-production-approval classifications. The runtime source binding set expands from 28 to **30 current inputs**, explicitly adding the changed canonical R39 header and provider journal dependency. This is dependency coverage, not regenerated historical inventory or site approval. Thirteen catalog inputs are retained. The populated production resource consumer, all 130 source relationships, and a 28-term multi-contribution classification matrix are included as actual JSON.

Logical event, interval, arena and row ceilings are not finite physical V8/SQLite/kernel maxima. Hidden allocator cost, process multiplicity, approved native role grants and physical destruction remain distinct.

### 2. Genuine storage lifecycles and Guardian charges

The actual canonical category producer now captures the newly created object's ownership before the durable callback. It checks the same complete object, root descriptor and physical backing identity **before preallocation**. Previously a callback-mutated descriptor, identity or extent could reach a destructive/materializing syscall before the later identity check.

The actual shared category cleanup/delete path similarly checks original object/root identity, physical identity and the still-HELD canonical obligation **after reference/journal callbacks and before hole punching or unlinking**. The check does not flatten categories or turn local close into capacity release. The code is reached by the existing genuine MAIN/WAL/temporary category paths.

The ten original category definitions and their distinct native plans remain unchanged. No WorkerFiles or Other dummy producer is added. Actual fixed journals, Registry, RecoveryMetadata, Scratch and retained source controls keep their accepted distinct identity and terminal obligations. The updated ten-row matrix includes actual source content/hashes, not empty placeholders.

New owned-file tests call these actual producer/destructor functions. A callback-mutated create extent is refused before blocks are allocated; a mutated cleanup extent leaves the file, bytes and charge retained; a normal local release leaves the R39/global obligation charged. Their finite policies and bookkeeping callbacks are explicitly component controls, not production grants.

### 3–4. Holder, descriptor, mapping and MM custody

The actual descriptor observer previously deleted an entire known descriptor table when a new syscall entry arrived without the old exit. It now retains the exact table entries and their origins/generations as uncertain, and retains the superseded operation's actor/table/epoch/operation identity. A subsequent duplication cannot treat that uncertain donor as trusted.

The actual exec consumer retains a pending descriptor operation instead of silently deleting it. Old table history is not discarded or interpreted as proof of kernel close. The snapshot copies its private retained-operation history before freezing, so producing a receipt does not freeze the observer's own mutable history.

These are observations within the existing budgeted descriptor/mapping architecture, not another holder registry or authority. Previously accepted immutable mapping origin, inherited MM custody, invalidation retention, successful/failed unmap distinction and all-holder terminal refusals remain. No new mount/device/UFFD/COW probe was run; exact device mismatch and anonymous mount-zero refusals are preserved.

### 5. Supported SQLite and Owner boundaries

The actual Owner read adapter now places `native.readPrepare` inside its existing cleanup scope. A native call can acquire its phase/reference and then fail while returning to JS. That error must still reach native quarantine; both the original and quarantine errors are preserved. No SQL prepare runs after such a failed native admission return.

The actual private mutation caller similarly includes its native prepare within the existing parent retirement catch. Statement close still precedes native reference consumption; preparation failure cannot bypass the owned parent error path.

Two real N-API result helpers previously returned an uninitialized `napi_value` if `napi_get_undefined` or `napi_get_boolean` failed. They now initialize the output and refuse both failed and missing outputs. Six new fault controls execute the actual helpers. The native host is compiled, not loaded or production-qualified.

The trusted Core issuer remains disabled. No JS setter, test capability, object-to-sqlite-pointer inference or positive production opener is introduced.

### 6. Physical R5 and Backup

Actual Backup teardown now holds a local retirement re-entry guard. Recursive SQLite callbacks cannot cause the same teardown to consume partially retired state as completion. Independent statement, Backup and destination cleanup still runs once; a recursive outcome is retained as uncertainty, not treated as global release.

New real file-backed tests create the **unmodified retained production schema**, invoke the actual same-engine Backup copy/finish/retire helpers through a test-only public extension API and verify the copied retained table plus integrity. A genuine `sqlite3_close(SQLITE_BUSY)` destination remains retained. The borrowed original source remains a separate parent obligation. Fixture-only cleanup of the explicit BUSY blocker is not a production retry or destruction receipt.

The actual owned read adapter is also exercised with real native statement prepare/step/finalize through the unchanged, receipt-bound accepted public extension. Controlled interruption/close errors test negative ordering separately; they are labelled controlled errors, not observed production interruption or authenticated admission.

Existing deferred-FK COMMIT, rollback/retry, WAL reader/checkpoint and 86-query receipts are included as actual retained evidence, not rerun. The previously documented fixture-only `defer_foreign_keys` pragma is not misrepresented as a schema-declared deferred constraint. No SQL or Guard definition changed.

### 7. Provider and cold journal

The existing A432 journal now revalidates both descriptor pins after authentication and checkpoint callbacks, before taking its OFD locks, after each lock callback and before successful bind. A descriptor-inheritance flag changed by a callback cannot be accepted as a healthy initialized store.

Cold authentication now holds the existing store operation guard across native verification. Recursive authentication/load cannot replace the record being authenticated. The same two-bank records, idempotency keys, signed outcome replay and existing intent state machine are retained.

The actual provider API, trust roots and capacity/release receipts remain unavailable. Test authentication is isolated in the executable, never installed in Guardian. Five new pin/cold callback cases make **zero live provider calls** and submit no provider requests.

### 8–9. Owner/Core and connected defects

Owner cleanup and native error propagation were connected as above; no positive issuer was fabricated. The production supplier/whole-engine activation boundary remains disabled. A complete positive trusted Core supplier is not claimed merely because the local negative controls pass.

All affected defects are fixed directly in production callers and existing canonical authorities. No alternative terminal authority, actor registry, journal, source inventory or generic catch-all storage producer was added.

## Verification and original failures

- Final strict Guardian executable, combined same-engine Reader/VFS DSO and native N-API host builds: passed, with current source facts.
- Strict transitive TypeScript: **zero diagnostics**.
- New JavaScript tests: **12 passed**.
- Native Backup retirement: **4 new controls**.
- Native canonical R39 callbacks: **13 recursive mutations refused** across four callbacks; charge/counter invariants checked.
- Provider pin/cold callback cases: **5 passed**, 101 assertions, no historical batch.
- Actual category creation/destruction: **3 owned-file cases passed**.
- Actual N-API result helpers: **6 controls passed**.
- Populated model: **130 unchanged IDs, 28 terms, 30 runtime inputs, 13 catalog inputs**.
- `git diff --check`: passed.

One original provider test attempt aborted. Its phase selector removed CLOEXEC during bind, earlier than its intended checkpoint case. This exposed the real bind-time integration gap: the old load precondition refused invalid pins without setting uncertainty, and bind could still appear successful. The bind path is corrected and the test now contains separate bind, checkpoint, cold verification and recursive authentication controls. The original failed command, stderr, exit code and both owned fixture banks remain included. They are not overwritten or relabelled PASS. `TEST_RESULT_CLASSIFICATION.json` distinguishes the production defect and fixture phase-selection issue.

After that correction, all stable-group receipts passed. A later connected native result-helper defect was fixed and independently compiled/tested; only its affected final builds/type/static checks were run. Earlier unchanged successful new controls were retained, not rerun as historical batches.

Workspace Node and compiler identities, source/header dependency hashes and raw logs are included. Workspace Node is development tooling, **not frozen Node native qualification**. No hidden SQLite symbol, second engine, engine shutdown, allocator study, kernel probe, production actor or production Store open was used.

## Remaining implementation versus missing authority

The nine residual groups are split into A local implementation assessment, B interface/activation boundary, and C unavailable authority/qualification evidence. **The matrix is deliberately not represented as external-only.**

The unchanged disabled native Core prepare boundary, incomplete exhaustive whole-engine native role/site coverage and uncertified all-holder/MM/OFD and ten-category coverage remain visible. These source-completion limitations cannot honestly be called unavailable evidence alone. The exact files, current hashes and lines are in the residual and local-completion-limit matrices.

Genuine unavailable evidence includes:

1. The actual authenticated native resource/profile grant and complete actor multiplicity/physical allocation contract.
2. A supported public pre-initialization allocator handoff for the governed exact SQLite engine; the accepted unsupported boundary was not reinvestigated.
3. The real governed trusted Core supplier and production role provenance.
4. Qualified native actor/loader/MM/OFD/backing/COW lifetime/destruction evidence, including unresolved exact device/mount identities.
5. Actual authenticated Replit provider reserve/release contract, trust roots, quantities, same-intent reconciliation and terminal receipts.
6. Operational Guard Oracle approval and actual qualified Inspector/physical catalog acceptance.
7. Mandatory integrated U2 acceptance and independent review after the source and prerequisites are complete.

No fixture or successful compile is used to assert any of these conditions.

## Preservation and package integrity

HEAD, parent, branch, committed tree, index checksum, staged entries/flags/diff, refs and parent graph are unchanged. All eligible baseline source outside the 13 modified production paths is preserved byte-for-byte. Seven new test/fixture files are added; no source file is deleted.

Health V9/V2, Task #8, APIs/mobile, existing SQL and Guard definitions/approvals, runtime pins, protected workflows and frozen A402/A403/A418 layouts are unchanged. No commit, push, merge, deployment, migration, API restart, hosted CI, live provider/DB/R2 access or gate-record edit occurred.

The package contains every eligible final source file, all changed files, exact immutable before-images, complete incremental and cumulative diffs, populated matrices, actual retained prior evidence, source/tool/runtime identities, current build receipts and raw success/failure logs. Both diffs are independently reconstructed in memory against original source bytes. Every ZIP member is CRC and SHA-256 verified.

**U1=CLOSED; U2=OPEN; U3/U4=INACTIVE; admission=CLOSED; native materialization=REFUSED; capacity=NOT_RESERVED; accounting incomplete.**
