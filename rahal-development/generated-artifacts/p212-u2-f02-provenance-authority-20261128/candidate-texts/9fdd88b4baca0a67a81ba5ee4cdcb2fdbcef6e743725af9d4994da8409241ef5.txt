# RAHAL P2.12 — A40.15
## Owner Execution Directive: Full Production Wiring, U2 → U3 → U4 Closure, and Complete Source Delivery

**Authority:** RAHAL Owner  
**Execution mode:** IMPLEMENT IN THE LIVE WORKSPACE — NOT PLAN-ONLY  
**Supersedes:** A40.14 only where this directive explicitly changes execution order and adds newly identified source blockers. All accepted LOCKSTEP v1.0 requirements, Owner Decision Register decisions, protected-file boundaries, and existing P2.12 scope remain in force.

---

# 0. Owner instruction and required outcome

The Owner is not requesting another architecture proposal, diagnostic report, or sequence of small test-only deliveries.

The required outcome is a connected production implementation in the existing RAHAL P2.12 workspace, followed by sequential closure:

1. Finish and close **U2** against LOCKSTEP v1.0.
2. Only after U2 is genuinely CLOSED, activate, implement, and close **U3**.
3. Only after U3 is genuinely CLOSED, activate, implement, qualify, and close **U4**.
4. Deliver the actual source ZIP, complete source delta, full technical report, raw command outputs, hashes, and exact unresolved blockers.

Do this in one continuous implementation programme in the existing workspace. Do not pause after each discovery to request another plan approval. When one prerequisite is implemented, continue to its dependent workstream.

The Owner wants the complete loop connected. A declaration, enum, interface, stub, URI string, test fixture, synthetic callback, or passing isolated unit case is not a production integration.

**Implementation-first does not mean bypassing safety or inventing authority.** It means implement every locally solvable production path first, keep genuinely unavailable external capabilities isolated, and do not use an external dependency as an excuse to leave unrelated local code unwired.

## 0.1 Last independently reviewed source checkpoint

The last delivered source package available for this directive is:

- `RAHAL_P2.12_A40.13_SOURCE_AND_CHANGE_PACKAGE.zip`
- SHA-256: `d545efa0f4f3aec9f66f75ea1622ee399eae8f99458a76f0d85ff2e47d841d3b`
- Size: `2,552,156` bytes
- Previously reported branch: `chore/dev-workspace-auth-hardening`
- Previously reported HEAD: `7c59aac9f2cfea7d4b951fe0d8e9b1685333d0ec`

A40.14 is the accompanying implementation handoff. The checkpoint above is historical. At actual execution entry, inspect the live branch, HEAD, index, tracked/untracked state and all current changes. A newer live descendant takes precedence. Do not copy the archive over the live workspace or restore older source.

Last documented unit state from the supplied A40.13 delivery:

- U1: CLOSED
- U2: OPEN
- U3: NOT ACTIVATED
- U4: NOT ACTIVATED
- Official completion: 25%

Recalculate status from the live source and accepted receipts. Do not assume the historical state is still the live state.

## 0.2 Execution order update

A40.14 instructed the operator to stop before U4. The Owner now explicitly authorizes the following sequential order, which supersedes that one stopping instruction only:

**U1 → U2 → U3 → U4.**

U3 must not be activated until U2 is genuinely CLOSED. U4 must not be activated until U3 is genuinely CLOSED. Do not report a later unit as active or closed early.

---

# 1. Replit operating procedure

Use the existing project and one primary Agent conversation operating on the live workspace.

- Use the strongest standard build mode available in the current Replit UI. Current Replit documentation describes Power as the mode for complex, production-level work; Max is not shown in the current standard mode guide. If the UI exposes a newer stronger mode in this workspace, identify it and use it.
- Enable Code Optimizations so Agent reviews and improves its implementation.
- Use Turbo only if it is available and the Owner accepts its additional cost. Speed must not replace source review.
- Use Build mode, not Plan-only mode.
- Do not split tightly coupled Guardian, C VFS, native extension, TypeScript Owner opener, and SQLite files into independent Task Board tasks. Task Board work runs in isolated project copies and does not update the main workspace until changes are applied. Keep these coupled changes in the primary live workspace.
- App/browser testing is not a substitute for native build, SQLite file-backed qualification, Guardian process integration, or U4 crash/recovery qualification.

Do not spend the run producing another plan. Read this directive, inspect the live source, implement, and continue through the ordered gates.

---

# 2. Immutable boundaries

1. Stay in the existing repository, workspace, task, and branch.
2. Preserve the exact live branch and HEAD found at task entry. No checkout, reset, restore, rebase, merge, commit, push, branch switch, or history rewrite.
3. Preserve all existing A40.8–A40.14 changes unless a specific source line must be changed to complete the approved design. Never overwrite live files with archived copies.
4. No Main integration, promotion, deployment, migration, API/service restart, production database access, live R2 access, Health V9 change, or Task #8 change.
5. No Replit configuration, secrets, environment variables, package manifests, dependency versions, or lockfile modifications.
6. No `sudo`, privilege escalation, kernel patching, invented credentials, invented endpoints, fabricated reservation receipts, or local booleans used as external authority.
7. Do not retry denied UFFD routes while the environment and permission conditions remain unchanged.
8. Keep Linux-only Guardian/VFS/native mapping code outside Android and iOS application targets. Mobile uses the portable RAHAL API/domain layer; do not add the Linux Guardian implementation to mobile binaries.
9. Preserve unresolved decisions D9A, Sequence Policy A/B, and unresolved Close semantics. Do not invent or silently select a resolution.
10. Preserve all accepted Owner Decision Register decisions and LOCKSTEP v1.0 gates. Do not weaken them to make a status green.
11. Keep AI read-only for Health, motorcycle identity, installed components, and core history. Do not change motorcycle identity, History, Catalog, entitlement, or AI authority boundaries.
12. No synthetic Guardian callbacks, fixtures, mocks, test-only issuers, boolean authority flags, fake provider replies, bypass switches, or fixture data may grant production authority.
13. A local test may use an isolated test root, but it must exercise the same production native code, same protocol, same admission mechanism, and same SQLite engine. Test setup may not impersonate an unavailable provider or manufacture a production receipt.
14. Do not leave known code errors in place merely because a separate external provider is unavailable. Finish every independent local implementation task.

If a required external authority truly does not exist or cannot be reached, isolate that one capability, implement a safe explicit refusal for it, and continue all unrelated work. Report the exact external owner, missing API/contract, and consequence. Do not convert it into a fabricated local success.

---

# 3. Newly identified source blockers that must be addressed

These are additional concrete blockers found by inspecting the A40.13 source ZIP. They must be added to the A40.14 worklist; do not omit them because they were not prominent in the earlier handoff.

## 3.1 The production resource manifest makes Guardian startup unreachable

In `sourcePolicyA40.node.h`, `production_manifest40()` currently returns:

- `inventoryComplete = 0`
- `fixedEvidence = 0`
- `R403_NATIVE_WORKSPACE_BYTES` defaults to zero
- production terms are initialized with `R40_SITE` evidence and frequently zero/unknown payloads
- full allocator, metadata, actor, lifetime, overlap, destructor, and hash evidence is not complete

`inspectionGuardianA27.node.c` evaluates `production_manifest40()` and `r40_evaluate()` at startup before the normal bootstrap/recovery route. The incomplete manifest returns `A403_ACTOR_SOURCE_ENVELOPE_UNPROVED` and exit status 78. This means bootstrap and recovery cannot be reached merely by implementing the later VFS request loop.

**Required solution:** derive the complete production inventory from the actual source/build graph and runtime owners. Populate finite, source-bound terms for all required dimensions. Obtain measured runtime readbacks where the design requires them. Every term must have an enforceable maximum and a verified terminal disposition. Unknown is not zero. Do not set `inventoryComplete` or `fixedEvidence` to 1 as a manual switch. If a resource cannot be bounded, either implement a hard cap/refusal for its path or keep that exact capability unavailable; do not pretend the entire inventory is complete.

Recovery and bootstrap must use the same valid inventory/admission rules. Do not add an exception that lets `--recover` skip the gate.

## 3.2 The Guardian actor launcher is blocked by the current fork/COW policy

`inspectionGuardianA27.node.c` currently invokes `r402_route(SYS_fork, ...)` and then `fork()`. `restrictedProfileA402.node.h` classifies `fork`, `vfork`, `clone`, and `clone3` as `R402_FORK_COW`. The current route therefore refuses the launch with `A402_OWNER_FORK_REFUSED_UNOBSERVABLE_COW_NO_KERNEL_PROBE`.

The A40.14 design relies on a parent Guardian and a separate Owner process communicating over the existing socketpair. That design is not reachable while the actor launcher is rejected.

**Required solution:** implement an approved exec-first actor-launch path that preserves the process-separation and identity guarantees without claiming unobserved COW. Inspect the exact libc/kernel process-launch implementation actually used. `posix_spawn()` is a candidate, not an assumed bypass: it may internally use clone/vfork/fork and must be checked against the active syscall tracer. Prefer a narrow launcher/supervisor design that creates the Guardian and Owner as separately exec'd actors and maps only explicitly approved inherited descriptors. Bind the exact executable image, argv, environment allowlist, FD table, PID/start epoch, namespace, and channel peer. Add only the exact process-launch syscall form needed, bound to that launcher and exact arguments. Do not broadly permit clone/fork. Do not claim the current COW proof exists. If no supported launch form can satisfy the existing kernel restriction, identify the precise incompatibility and keep the affected actor capability refused rather than weaken the COW boundary.

## 3.3 The A27 event loop has no A413 VFS request dispatcher

The existing parent loop in `inspectionGuardianA27.node.c` receives `A27Message` and branches over the existing A27/A30/A34/A39/A40 message types. Unknown types fall through to `need(0, "unknown-message")`. There is no A413 request/reply dispatcher servicing SQLite VFS operations.

**Required solution:** extend the existing Guardian-owned `AF_UNIX` `SOCK_SEQPACKET` channel with an explicit, versioned A413 frame protocol and an event-loop demultiplexer. Do not cast an A413 frame to `A27Message`. Maintain backward compatibility for existing A27 messages. Validate framing, protocol version, frame size, correlation ID, actor/namespace epochs, object and source-site identity, operation ticket, payload bounds, and descriptor count/purpose. Account for and close every received FD on every success and rejection path. Serialize synchronous SQLite callback requests safely and prevent deadlock/starvation in the Guardian loop. A timeout, lost reply, duplicate, out-of-order packet, or connection loss is an ambiguous operation and must quarantine its obligations.

## 3.4 The current VFS is a parent-VFS pass-through, not Guardian-owned file I/O

In `guardianVfsA405.node.h`, the current `xOpen` stores `f->real` and calls `parent->xOpen(...)`. The resulting file methods delegate protected operations to the parent file's methods, including read, write, truncate, sync, size, lock, unlock, reserved-lock, file-control, and SHM. Delete/access also delegate to the parent VFS.

That means the current wrapper does not make Guardian the owner of protected physical I/O. A registered wrapper alone does not meet the intended Guardian data path.

**Required solution:** refactor protected VFS file objects to contain opaque Guardian object handles, not a parent `sqlite3_file` for protected data. Implement synchronous bounded A413 RPC for protected operations. Guardian retains the actual MAIN/WAL/Scratch file descriptors and performs the physical operations after checking actor epoch, namespace, category, source-site token, reservation, operation ticket, offset, length, and cleanup obligations. The Owner must not receive protected database FDs and then perform unmediated physical I/O. The parent VFS may be used only for explicitly approved non-storage utility methods such as randomness/time/sleep/error reporting if safe and documented. Do not delegate protected file operations to the parent VFS.

## 3.5 The VFS classifier and `xOpen` do not cover all required SQLite file classes

The current category classifier hardcodes only the four names `catalog.sqlite`, `catalog.sqlite-wal`, `catalog.sqlite-shm`, and `catalog.sqlite-journal`. The current `xOpen` path accepts only a limited MAIN/WAL/MAIN_JOURNAL subset and rejects SQLite temp DB, temp journal, transient DB, subjournal, super-journal, and delete-on-close paths.

**Required solution:** create a canonical source-site/category registry for all ten LOCKSTEP storage categories and every SQLite open flag combination actually emitted by the approved SQLite runtime. Explicitly implement or safely refuse, with a reasoned category disposition, main DB, WAL, SHM, rollback journal, temp database, temp journal, transient database, subjournal, super-journal, delete-on-close, and any other flags present in the exact engine. Add actual production callers for WorkerFiles, Scratch, Registry, CleanupJournal, RecoveryMetadata, and Other. No category is integrated because it exists in an enum or matrix. Every supported caller must acquire native authority and follow its full open/read/write/lock/sync/close/settlement lifecycle.

## 3.6 The current syscall profile conflicts with writable SHM mapping

`restrictedProfileA402.node.h` currently rejects any `MAP_SHARED | PROT_WRITE` mapping as `R402_PRIVATE_WRITE`. The Guardian VFS design requires WAL shared memory through `xShmMap`, which needs a valid shared mapping. `mmap_size=0` disables database/WAL file mmap; it does not remove the independent WAL SHM requirement or other Node/runtime mappings.

**Required solution:** create a narrow, stateful mapping admission path for only a Guardian-issued SHM object. It must verify a pinned FD identity (device/inode/mount or stronger exact object identity), Guardian-issued object/lease ID, size cap, exact offset/length, allowed protection, `MAP_SHARED`, actor/namespace epoch, and registered map/unmap lifecycle. The syscall observer must bind the request to that FD and its identity at syscall entry; a lexical path or arbitrary FD number is insufficient. Do not globally permit writable shared mappings. If the current policy architecture cannot safely implement this path, propose an alternative SHM mechanism that satisfies the accepted SQLite VFS contract and Owner decisions. Do not claim this requirement is met by `mmap_size=0`.

## 3.7 The native extension anchor has unbounded hashing and a TOCTOU window

`guardianAnchorA413.node.ts` uses `readFileSync(path)` to hash the entire shared object. It validates the path with `realpathSync`/`lstatSync`, then later passes the path to `loadExtension`. This creates an unbounded allocation and a possible path-replacement race between validation and `dlopen`. The similar native-host artifact check in `privateConnectionA29.node.ts` also hashes a complete file through `readFileSync`.

**Required solution:** open the extension image once with a no-follow, read-only FD; `fstat` and enforce an exact finite size; hash through bounded streaming reads on that FD; recheck the same device/inode/size/metadata; and keep the FD pinned while the DSO remains loaded. Use an FD-pinned loader path such as `/proc/self/fd/N` only after verifying the exact Node/SQLite/dlopen behavior in the retained runtime. Verify the loaded DSO identity against the pinned FD using loader/link-map evidence, not only a path string or `dladdr` pathname. Never allocate the complete binary merely to hash it. If the selected `node:sqlite` loader cannot load a pinned FD safely, implement an approved fd-backed native loading boundary without creating a second SQLite engine or using unsupported Node internals.

## 3.8 The current local reservation/create routes are explicit refusals

The A40.13 Guardian currently refuses:

- `A403_PRELEASE_SOURCE_CONTROL` with `A403_PRELEASE_SOURCE_CONTROL_UNRESERVED`
- `A40_CREATE_PREFLIGHT` with `A40_CREATION_SITE_OR_RESERVATION_UNPROVED`
- `A30_SCRATCH_CREATE` with `A403_OWNER_MKDIR_ROUTE_UNSUPPORTED`

**Required solution:** implement the local prelease, namespace/source-token, create, Scratch-create, reservation, durable metadata, and recovery paths from the accepted source model. Use real native reservation IDs, bounded local capacity, verified source-site/caller identity, and cleanup/recovery obligations. Do not simply remove the refusal branches or return success. The local path must distinguish local physical capacity from remote R2/provider capacity.

## 3.9 The Owner wrapper still has unconditional U2 and U3 stops

The current `privateConnectionA29.node.ts` has an unconditional `throwBeforeOpening29()` before database opening. It also throws `A29_APPLICATION_ADMISSION_CLOSED_AFTER_POST_VERIFICATION` after the post-state has been read and compared, so the supported operation does not reach its complete admission/settlement path.

The current `sqlite.node.ts` `requireV2OpeningPrerequisites()` always throws. `SqliteStore.usable` initializes to false and the supplied source shows no legitimate `this.usable = true` transition. Transactions therefore remain unavailable even after a connection exists. The `checkpoint()` path also remains an explicit refusal pending the approved maintenance plan.

**Required solution:** replace the unconditional refusal points only with real native-issued single-use admissions and verified lifecycle transitions. Do not delete the throws or flip `usable` from false to true as a shortcut. U2 admission requires trusted source pinning, coherent Scratch, complete physical observation, Guard Catalog match, connection-profile verification, resource/capacity admission, and cleanup ownership. U3 application mutation requires the actual authoritative Core/Writer issuer, Coordinator permit origin, Invocation/Journal/Permit/Record state, accounting, and settlement witness. A successful post-state read is not permission to commit or release.

## 3.10 U3 is already constrained by code and accepted decisions beyond the U2 opener

Do not wait until U2 is closed to discover these U3 defects. Design and implement them only after U2 closes, but inspect their source now and prepare the exact source map:

- `privateConnectionA29.node.ts` currently ends its compiled operation with `A29_APPLICATION_ADMISSION_CLOSED_AFTER_POST_VERIFICATION`.
- `sqlite.node.ts` never reaches a usable Store state in the supplied source.
- Direct SQL mutation is intentionally denied and must remain denied unless invoked through the supported authoritative operation path.
- `CORE_DISPATCH_PREVENTED` is a separate outcome classification. Coordinator Permit Origin is not CORE_WRITER Authority.
- The required atomic linkage is `E = INVOCATION_FAILURE_OBSERVED`, `S = INVOCATION_SETTLED`, and `W = Accounting and Settlement Witness`. Do not create disconnected retry/release events.
- The Database Generation Gate is repository-wide. Preserve atomic `T_RESERVE`, guarantees A/B, the seven-dimensional independence requirement, one unresolved Namespace allocation at a time, and no Stream/Session allocation while `T_RESERVE` is ambiguous. Do not claim guarantee C.
- Each OFD lock holder must obtain an independent Open File Description through a fresh open of the same identity-verified file. Do not use a dup-shared descriptor as independent ownership. Do not assume `flock` proves the accepted interlock on every platform.
- Physical Adapter Method Entry Exclusion prevents entry after the approved physical prevention point. Do not claim it preempts already-entered asynchronous work.
- Nested synchronous invocation is allowed only inside the protected invocation tree that began before Fence Intent, with explicit `T_ENTRY`, shared lock, and frame linkage. Do not substitute generic AsyncLocal ambient context.
- Keep Fence Intent distinct from final Fence COMMIT. `FENCE_DEFERRED` is not final; `FENCE_COMMITTED` is final.
- Recovery requires explicit Repository Control `RECOVER`. Missing PID, expired heartbeat, or timeout alone cannot transfer recovery authority.
- Copy/Restore/Clone must preserve identity and lineage.
- When an existing Candidate or Publication is found under another canonical permit, use the accepted `RESOLVED_EXISTING` meaning for the Initial Permit. Do not call it `REFUSED` or construction failure, and do not transfer existing content to the new permit.
- Keep B4 reserves separate: Initial Permit Holds, Outcome Reserve, Recovery Reserve, Physical Emergency Capacity. Do not count Initial Hold twice inside Outcome Reserve and do not sum mutually exclusive outcomes as simultaneous consumption. Do not release reservations before B4 accounting and witness completion.
- Preserve protected Phase 3 scope at 17 files. Do not modify these protected files: `transport.ts`, `jsonParser.ts`, `transport.test.ts`, `jsonParser.test.ts`.
- Keep the exact accepted Phase 3 source boundary. Do not use the Owner Decision Register as authority to expand an implementation scope that LOCKSTEP has not approved.

---

# 4. Workstream A — Establish a valid Guardian actor and resource envelope

Before implementing the VFS RPC, make the existing Guardian startup and actor model reachable through approved code.

## A1. Resource manifest and admission

Complete the source-derived manifest described in §3.1. Cover at minimum:

- Guardian process/static/stack/heap and bootstrap journal
- Owner process, Node/V8 heap, external buffers, module/DSO image and extension loader
- SQLite pager, parser, VDBE, statements, cache and allocator metadata
- native contexts, N-API references and Externals
- A27/A413 frames, payload buffers and received descriptors
- Guardian file descriptors, object tables, tickets, reservations and cleanup obligations
- SHM objects, leases, maps and lock state
- Scratch source/backup files, page counts and transient copies
- registry, recovery metadata and cleanup journal
- workers, tasks, independent processes and concurrent actors
- kernel-backed resources that are in accepted R3/R4 scope

For every term, identify source path, creator, allocator, admission point, payload/maximum, simultaneous-overlap phase, metadata cost, lifetime, destructor, and source/runtime hash. Apply the required complete evidence dimensions, not just a source-site marker.

Enforce real caps at allocation/admission time. Include Node/V8 heap options only if the current runtime actually reads them; include cgroup v2 and RLIMIT values only after readback. Include SQLite limits before statement/reader/materialization work. Include descriptor and process caps. Do not infer free capacity from a configured limit alone.

For each unknown cost, implement a strict path-specific refusal or a hard cap which makes the term finite. An unknown must never be represented as zero.

## A2. Actor launch and syscall profile

Resolve the fork/COW launch blocker without broadening the syscall policy to default-allow. Establish the actual Owner and Guardian process relationship using an exec-first, exact-image-bound actor creation method supported by the current runtime and kernel. Pin and pass the approved channel endpoints and descriptors. Verify process start epochs, UIDs/GIDs, namespace and descriptor table after exec.

Audit whether `runtimeTraceA28.node.c` and `restrictedProfileA402.node.h` are applied to the actual production Owner process. If they are, enumerate the exact Node v26.13.0 startup, loader, native extension, SQLite, Guardian IPC, thread, futex, event, clock, entropy, memory, and file syscalls required by the observed production path. Build a source/runtime-hash-bound allowlist with FD/path/type/length/resource constraints. Do not allow broad write, open, mmap, clone or ioctl families. If a path is not actually traced, document the exact launch and enforcement path; do not imply the profile is active when it is not.

The syscall policy must permit the exact native VFS/Guardian operation path to function without creating a bypass around the same Guardian authority. Any new writable mapping rule must be scoped to the specific Guardian-issued SHM object as described in §3.6.

## A3. Prelease and local create

Implement and connect `A403_PRELEASE_SOURCE_CONTROL`, `A40_CREATE_PREFLIGHT`, and `A30_SCRATCH_CREATE`. These paths must create/validate exact local source and namespace reservations, enforce finite local capacity, persist required metadata, and create cleanup/recovery obligations before object creation. The operations must be idempotent and must distinguish refusal, reservation, creation, adoption, settlement, and ambiguous outcomes.

Do not use a successful directory existence check or JS path as a capacity reservation. Do not treat R2/remote-provider capacity as local filesystem capacity.

---

# 5. Workstream B — Implement the real A413 Guardian transport

Use the existing Guardian/Owner process channel, not a new daemon or network listener.

## B1. Existing channel

A40.13 contains an `AF_UNIX` `SOCK_SEQPACKET` socketpair in `inspectionGuardianA27.node.c`, with the Owner endpoint intended to be inherited as FD 20. The environment variable `RAHAL_A27_SOCKET=20` is a launch hint, not authority. The Guardian parent retains the peer endpoint.

Confirm the actual live launch/descriptor handoff after fixing §4. Do not trust the environment variable or an Owner-supplied root path as identity.

## B2. Implement the weak supplier

`guardianRegistrationA413.node.h` declares weak hidden `rahal_guardian_transport_bind413(...)`, but A40.13 has no supplier definition. Implement and link the supplier into the same shared-object image as `r405_vfs_register405`.

The supplier must:

- validate the inherited FD and `SO_TYPE == SOCK_SEQPACKET`
- validate peer credentials, PID/start epoch, UID/GID and expected parent/child relationship
- bind the actual Guardian-created channel identity, not any arbitrary socket
- receive namespace/root identity and descriptors only through the authenticated protocol
- verify device/inode/mount/namespace/generation/actor epoch as applicable
- retain the exact approved `sqlite3_api_routines` table pointer
- bind every `R405VfsHost` callback to actual native production functions in the same DSO
- retain all uncertain references, reservations, tickets, SHM leases and cleanup obligations

A peer credential check alone is not reservation or operation authority. Every VFS request must be authorized by the Guardian's actual namespace, object, source-site, reservation and ticket state.

## B3. A413 framing and dispatcher

Implement a separate A413 protocol over the same socketpair, and a clear demultiplexer in the Guardian parent loop. Existing A27 exact-size message framing must remain valid.

Every A413 frame must bind:

- magic, version, frame length and operation code
- monotonic sequence and request correlation ID
- Owner PID/start epoch and Guardian PID/start epoch
- namespace ID/generation
- category and exact source-site token
- object/file ID and generation
- reservation ID, operation ticket ID, cleanup obligation ID
- offset, byte count and maximum payload
- expected descriptor count and purpose for each descriptor
- result class and error code

Reject truncated, oversized, padded, unknown-version, unknown-op, stale, replayed, duplicate, out-of-order, unexpected-FD, extra-FD and missing-FD frames. Validate ancillary data and close all received descriptors on every rejection path. Do not cast A413 frames into A27 structs.

Use bounded payload and queue sizes. Give each synchronous SQLite callback a bounded deadline and one outstanding correlated result per operation stream unless explicit multiplexing is correctly implemented. No reply or a lost reply is ambiguous. Quarantine the reservation/object/ticket; never report a clean rollback or release without proof.

Add protocol version negotiation and explicit compatibility rejection. Do not silently downgrade to A27-only behavior.

## B4. Guardian owns physical file I/O

Guardian retains the protected MAIN/WAL/Scratch file descriptors. VFS file objects in Owner retain only opaque native handles, identity and current lock/lease state. Do not return protected database FDs to Owner.

Implement the Guardian RPC handlers for:

- open / create / adopt / close
- read / write / truncate / size
- sync file / sync directory
- delete / access checks
- lock / unlock / check reserved lock
- file control with a strict allowlist and correct output-parameter handling
- WAL lifecycle and SHM map/lock/unmap lifecycle
- reservation and operation ticket acquisition / settlement
- cleanup and explicit recovery operations

For bulk reads/writes, use bounded copied payloads or sealed, purpose-tagged anonymous payload FDs. Such payload FDs are not the protected database FDs. Validate exact lengths, seals, offsets and transfer direction.

Treat I/O result ambiguity conservatively. A Guardian-side write that completed but whose reply was lost must not be blindly repeated. Use operation IDs and durable/idempotent Guardian-side request handling where the operation semantics permit it.

---

# 6. Workstream C — Refactor and complete Guardian SQLite VFS

## C1. Remove protected parent-VFS delegation

Refactor `guardianVfsA405.node.h` so protected file operations use the A413 opaque-handle/RPC model. Eliminate parent VFS `xOpen` and parent file-method delegation for protected MAIN, WAL, journal, Scratch, and other protected files.

No protected file may fall through to the default OS VFS. No silent fallback to a real path is permitted. If a category is unsupported, fail closed with an explicit category/result, and do not label that category integrated.

Parent VFS calls may remain only for explicitly allowed non-storage utility methods after each one is reviewed. Record the exact allowlist.

## C2. Exact SQLite VFS semantics

Implement and review callback behavior against the exact approved SQLite 3.54.0 headers/source and VFS contract:

- `xOpen`: classify every actual SQLite open flag combination; return an initialized `sqlite3_file` with stable method table and opaque Guardian handle.
- `xRead`: return `SQLITE_IOERR_SHORT_READ` when fewer bytes are available and zero-fill the unread tail exactly as SQLite specifies.
- `xWrite`: check signed/unsigned overflow, offset, byte count, file maximum, current reservation and operation ticket before dispatch.
- `xTruncate`: enforce object-specific maximum and record resulting size.
- `xSync`: map flags and durability semantics correctly; distinguish file sync from directory sync where applicable.
- `xFileSize`: return a Guardian-authorized size, not a cached guess.
- `xLock` / `xUnlock` / `xCheckReservedLock`: preserve SQLite lock ordering and independent Open File Description semantics required by the Owner decisions. Implement actual kernel/Guardian lock ownership, not a process-local boolean.
- `xFileControl`: explicitly enumerate accepted opcodes, validate pointer layouts and output parameters, reject unsupported operations. Do not blindly pass pointers across a process boundary.
- `xSectorSize` / `xDeviceCharacteristics`: report only properties actually provided by the Guardian storage path.
- `xDelete` / `xAccess`: route to Guardian and preserve delete-on-close and directory synchronization semantics.
- `xShmMap` / `xShmLock` / `xShmBarrier` / `xShmUnmap`: implement the narrow, pinned Guardian-issued shared-memory path or an accepted equivalent. Do not substitute a process-local buffer for cross-process WAL shared memory.
- `xFetch` / `xUnfetch`: keep protected database/WAL mmap disabled; return no file mapping for protected DB/WAL and correctly implement fetch/unfetch contract.
- `xRandomness`, time, sleep and error reporting: use a documented safe parent utility path or native implementation, not storage fallback.

Configure and read back `PRAGMA mmap_size=0` for protected database and WAL connections, apply any corresponding SQLite file-control setting, and verify `xFetch` cannot expose a protected file mapping. This does not satisfy or eliminate the distinct WAL SHM mapping contract.

## C3. File classes and ten categories

Build one explicit source-derived category registry for all ten required categories:

1. MAIN
2. WAL
3. SHM
4. SQLiteTemp
5. WorkerFiles
6. Scratch
7. Registry
8. CleanupJournal
9. RecoveryMetadata
10. Other

For each category provide:

- exact production caller(s) and source location
- canonical identity/path construction
- allowed SQLite/open flags or native file operations
- issuer and authority source
- maximum file/object/page/descriptor count
- reservation and ticket path
- Guardian physical owner and RPC operations
- read/write/truncate/sync/lock semantics
- close, cleanup, settlement and recovery lifecycle
- quarantine behavior after ambiguous results
- caller-specific positive and negative acceptance cases

Implement every active production caller. `WorkerFiles` and `Other` must not remain dynamic test adoption callbacks. `Registry`, `CleanupJournal`, `RecoveryMetadata` and Scratch must have actual read/write/reopen/recovery flows.

For SQLiteTemp, explicitly cover TEMP DB, temporary journal, transient DB, subjournal, super-journal, rollback journal, delete-on-close and any additional open flags observed in the exact SQLite version. Do not map all temporary objects to one generic path without isolation and lifecycle rules.

No OS VFS file operation from an unclassified caller may bypass Guardian. Unknown path or flag combinations must be refused and reported as a concrete missing source-site mapping.

## C4. Narrow SHM mapping admission

Resolve the conflict between `R402_PRIVATE_WRITE` and SQLite WAL shared memory. A valid writable shared mapping is permitted only for an exact Guardian-issued SHM backing object and lease.

At mapping admission, verify:

- FD is in the Guardian-issued descriptor ledger
- exact device/inode/mount or stronger object ID
- exact namespace and actor epoch
- Guardian SHM object ID and lease ID
- fixed maximum backing size
- offset and length within reservation
- `MAP_SHARED` and only the exact allowed protection bits
- no executable mapping
- no `MAP_FIXED` replacement or untracked alias
- map/unmap and lock/unlock lifetime accounting

The tracer must inspect the actual syscall and descriptor identity. Do not use a static flag-only allowance. Do not permit general writable `MAP_SHARED`. If the kernel path cannot prove the backing object, retain refusal for SHM-dependent admission and state the exact reason. Do not retry UFFD.

---

# 7. Workstream D — Safe extension image loading and VFS registration

## D1. Bound and pin the native extension image

Correct `guardianAnchorA413.node.ts` and the similar artifact check in `privateConnectionA29.node.ts`:

- open the exact DSO with no-follow/read-only flags
- verify regular-file type and fixed maximum size before hashing
- hash incrementally through the pinned FD
- recheck inode/device/size/metadata
- keep the FD pinned while the DSO is process-resident
- load by a verified FD-backed path or approved native loader route
- inspect the loaded link-map/ELF image identity and tie it to the pinned FD/hash
- prevent path replacement between verification and load
- quarantine if load identity cannot be established

Do not use `readFileSync(path)` to materialize the full DSO into a JS allocation.

## D2. Registration anchor and same-engine contract

Use one registration-only memory anchor with no RAHAL application data. The anchor must:

1. Construct only the approved in-memory Node SQLite connection.
2. Enable extension loading only for this single registration action.
3. Load the exact pinned DSO and exact entry point.
4. Authenticate the existing Guardian channel through the same native extension image.
5. Install the complete R405 host binding.
6. Call the real `r405_vfs_register405(&host)` through the exact `sqlite3_api_routines` table supplied by the approved engine.
7. Return `SQLITE_OK_LOAD_PERMANENTLY` only after complete authenticated installation and VFS registration.
8. Disable extension loading and close the memory anchor deterministically.
9. Keep the permanently loaded image and its resources accounted for during process lifetime.

Do not report successful registration merely because the function symbol exists or the URI string can be constructed.

The actual Owner file-backed connection must use the explicit named URI `vfs=rahal-guardian-a405`. On the opened handle, verify `SQLITE_FCNTL_VFS_POINTER` identifies the exact registered VFS, the selected VFS name, and the protected connection profile. No default-VFS replacement is permitted.

## D3. Same SQLite engine

Use the retained approved Node v26.13.0 runtime and its exact embedded SQLite engine/API table. Verify:

- runtime version and exact executable hash
- SQLite version and exact Source ID
- the extension receives the same engine API table used by the actual Owner connection
- only one SQLite engine/DSO is active for this storage path
- no second `dlopen` copy, system SQLite, alternate native dependency, or hidden Node/V8 layout is introduced

The recorded approved SQLite Source ID in the prior source baseline is:

`2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`

Reconfirm it from the actual live runtime; do not rely on this historical literal if the accepted runtime baseline has legitimately changed.

---

# 8. Workstream E — Trusted Scratch Inspector, Backup, and Owner admission

## E1. Replace the fixture with the real Inspector

`storeOwnership.node.ts` contains fixture-oriented ownership inspection. A fixture is not the production trusted Inspector.

Implement LOCKSTEP-U2-R4 as a real native/Node integration using the approved runtime and exact Guardian authority:

1. Acquire a trusted Inspection Lease that prevents source writes, checkpoints and path replacement during the accepted interval.
2. Pin source identity without symlink traversal or replaceable path assumptions.
3. Verify source actor/owner, device/inode/mount/object identity, WAL/SHM relationship and source generation.
4. Create a coherent SQLite-native backup into a separate Guardian-managed Scratch destination.
5. Ensure the destination connection itself selects Guardian VFS. Source VFS selection does not automatically protect the destination.
6. Before opening for inspection, enforce exact maximum bytes/pages, object count, WAL size and Scratch reservation.
7. Open only the Scratch copy for inspection. Never grant writable application authority to the source.
8. Apply and read back the approved connection profile, including `trusted_schema=OFF`, foreign-key mode, query-only/defensive settings and all LOCKSTEP-required limits.
9. Apply SQLite limits before inspection statements/queries/materialization.
10. Preflight row counts, column counts, aggregate bytes, maximum cell/blob/text sizes and every relevant result dimension before any `.all()` or unbounded materialization.
11. Build the complete bounded `V2PhysicalObservation` only after the preflight succeeds.
12. Compare it against the complete expected schema and guard catalog.
13. Close statements and inspection connections, settle or quarantine the lease, and clean Scratch through Guardian.
14. Verify the original source files and required identity/hashes are unchanged.
15. Issue a native, single-use admission receipt tied to the exact source identity, Scratch identity, catalog hash, runtime, Source ID, resource profile and cleanup obligations.

If any preflight limit cannot be proven before materialization, refuse safely. Do not use an iterator after unbounded array allocation as a substitute for preflight.

## E2. Backup implementation

Inspect the exact retained Node v26.13.0 implementation of `sqlite.backup()` and the exact URI parsing/open flags used for the destination. Public documentation for a destination path does not prove that the destination URI selects the named Guardian VFS.

If the built-in backup path cannot guarantee destination VFS selection, implement the backup using SQLite Backup API functions from the exact already-approved `sqlite3_api_routines` table:

- open/obtain the source connection under the trusted lease
- open the destination connection explicitly with `SQLITE_OPEN_URI` and the named Guardian VFS
- verify destination VFS pointer before backup writes
- use `sqlite3_backup_init/step/finish` or the exact available equivalent
- handle BUSY/LOCKED, interruption, partial result, ambiguous finish and cleanup without false success
- verify the Scratch database and WAL state after completion

Do not create the destination using raw `open(O_CREAT|O_EXCL)` before Guardian authorization. Do not open a second SQLite engine.

## E3. Owner opener

Replace the unconditional `throwBeforeOpening29()` and `requireV2OpeningPrerequisites()` only after the real Trusted Scratch Inspector and admission issuer exist.

The Owner opener must consume a single-use native admission object bound to the exact source and Scratch inspection receipt. It must verify:

- Guardian host installed and live
- named VFS registered in the same engine
- actual file-backed connection selects the named VFS
- `SQLITE_FCNTL_VFS_POINTER` matches
- original source ownership/continuity and Scratch observation match
- Guard Catalog and schema are accepted
- connection profile is actually read back
- resource/capacity and cleanup obligations are active
- runtime and SQLite Source ID match

No JavaScript option, environment variable, plain string token or boolean can create this admission.

Only then open the actual Owner connection. Keep the original path protected according to the accepted writable handoff. Never silently redirect to a different identity or use an unsafe legacy V1 opener.

The Store `usable` state must be driven by successful native connection and admission, then cleared only by verified close/quarantine. Do not merely flip a field to true.

---

# 9. Workstream F — Complete Guard Catalog and physical schema acceptance

Implement LOCKSTEP-U2-R3/R5 from the accepted SQL source and the Owner Decision Register.

## F1. Non-null complete Guard Catalog

Resolve `V2_EXPECTED_PHYSICAL_CATALOG.guards = null` by extracting the actual guard definitions from accepted SQL source. Do not change null to an empty array. If the SQL source legitimately requires zero guards for a specific object, the reason and expected count must be source-backed and explicit; do not assume this.

Every guard record must include:

- exact name
- target table
- timing
- event set (`INSERT`, `UPDATE`, `DELETE` as applicable)
- exact WHEN expression
- exact SQL body
- canonical definition hash
- invariant/constraint enforced
- retain/replace/drop disposition with reason
- source file and accepted source revision

The comparator must detect missing, extra, same-name-different-body, wrong-table, wrong-event, wrong-timing, changed-WHEN, changed-body and changed-hash cases.

## F2. Physical schema

Compare the real Scratch observation to the exact accepted physical schema:

- 9 tables
- exact columns and order, types, nullability, defaults and generated columns
- exact CHECK constraints
- 46 explicit indexes
- 8 primary-key autoindexes
- 39 foreign keys
- actual FK timing and deferrability
- full triggers/guards

Do not rely only on `foreign_key_list` to claim deferred commit behavior. That runtime behavior belongs to U3/U4 acceptance.

## F3. V1 and incompatible files

Prove V1 and incompatible files remain byte-for-byte unchanged. No initializer, schema upgrade, auto-repair, `trusted_schema` mutation, or hidden writable open is permitted on those paths.

---

# 10. Workstream G — Complete local resource and storage admission

Complete RESOURCE-U2-R3 and the accepted resource requirements using source-derived inventory and runtime enforcement.

Separate four kinds of resource state:

1. **Configured limits** — upper bounds set in policy.
2. **Observed usage** — actual measured usage at the point of admission.
3. **Local reservation** — capacity actually reserved from local storage/memory/descriptor budgets.
4. **External provider reservation** — independently authenticated remote capacity, only when the accepted architecture requires it.

Do not present one as another.

Implement and verify:

- Native context and N-API reference limits
- DSO/module image and extension-anchor lifetime
- Node/V8 heap and external backing-store budgets
- SQLite page/cache/SQL/statement/column/variable limits
- Guardian request frame/payload/queue bounds
- file descriptor/process/thread limits
- MAIN/WAL/SHM/SQLiteTemp/WorkerFiles/Scratch/Registry/CleanupJournal/RecoveryMetadata/Other object/byte/page limits
- local storage reservation, quota or preallocation where supported
- concurrent actor and overlap limits
- cleanup and recovery capacity
- cgroup v2 and RLIMIT readback where those mechanisms are used

The Owner Register B4 accounting categories must remain separate:

- Initial Permit Holds
- Outcome Reserve
- Recovery Reserve
- Physical Emergency Capacity

Do not double count initial holds inside outcome reserve. Do not sum mutually exclusive terminal outcomes as if they occur simultaneously. Do not release any reservation before accounting and its required witness are complete.

Do not use Cloudflare R2 public marketing or a generic Replit storage description as proof of a tenant-specific provider reservation API. Identify the exact provider contract only if the approved P2.12 scope actually requires it. If no such API is available, keep that remote capability separately UNKNOWN and finish all local SQLite/Scratch/resource work that does not require it.

---

# 11. U2 final implementation and acceptance

Do not stop after the Guardian socket handshake, VFS registration, one SELECT, or one successful file read.

U2 implementation is complete only when all applicable items are connected:

- valid Guardian actor and source/runtime resource envelope
- real A413 authenticated transport and parent event-loop service
- same-engine VFS registration
- Guardian-owned protected physical I/O
- correct SQLite callback semantics and all ten category callers
- WAL and separately authorized SHM lifecycle
- SQLiteTemp and delete-on-close handling
- local prelease/create/Scratch/Registry/CleanupJournal/RecoveryMetadata flows
- trusted Scratch Inspector and Guardian-routed backup destination
- actual Owner connection with one-use native admission
- complete non-null Guard Catalog
- exact 9/46/8/39 physical schema comparison
- finite whole-engine resource accounting with hard admission enforcement
- original V1/incompatible-source immutability
- deterministic cleanup, quarantine and recovery ownership

After source stabilizes, perform **one final mandatory U2 acceptance pass** covering LOCKSTEP-U2-R3/R4/R5 and all applicable RESOURCE-U2 gates. Do not rerun previously passing unchanged A40.8–A40.14 batches.

If a final acceptance case fails:

1. identify the failing source path and exact invariant
2. fix the production implementation
3. rerun that failed case and only its necessary dependencies/regression cases
4. when the source has stabilized again, rerun the smallest complete final U2 acceptance set

Do not label U2 CLOSED while any mandatory requirement is incomplete, waived, skipped, unsupported, or falsely represented.

---

# 12. U3 — Implement and close after U2

Activate U3 only after U2 is genuinely CLOSED and its acceptance receipts bind to the final U2 source hash/runtime.

Use the exact accepted SQL source, completed physical Guard Catalog and actual Owner connection. Do not invent G1–G10 definitions; derive each from the approved source contract and LOCKSTEP.

Implement:

1. Translate G1–G10 into actual SQL enforcement.
2. Tie every guard to its direct SQL bypass case and exact protected table/transition.
3. Block direct Repository mutation paths which bypass the approved application/Coordinator/Core route.
4. Complete authoritative loaders.
5. Complete Invocation, Journal, Permit and Record relationships.
6. Complete Prepare → Ride → Publish.
7. Complete accepted D8 enforcement.
8. Complete replay and duplicate-publication prevention.
9. Complete B4 accounting and reservation lifecycle.
10. Implement only supported Close flows; preserve unresolved Close semantics.

## U3 operation path and authority

Implement actual application mutation paths using the production Core/Writer issuer. Keep these concepts separate:

- Coordinator Permit Origin
- CORE_WRITER Authority
- `CORE_DISPATCH_PREVENTED`
- Invocation outcome
- settlement and accounting witness

The operation path must atomically and consistently bind:

- E: `INVOCATION_FAILURE_OBSERVED`
- S: `INVOCATION_SETTLED`
- W: Accounting and Settlement Witness

No disconnected release, retry, second write, or cleanup may settle an operation without that linkage.

The current `A29_APPLICATION_ADMISSION_CLOSED_AFTER_POST_VERIFICATION` refusal must be replaced by a correct production operation/settlement path, not simply deleted. A post-state query is not commit authority. A `usable` flag is not Writer authority. Never enable DML by toggling a JS property.

## U3 accepted behavior

Preserve and implement all Owner Decision Register choices:

- repository-wide Database Generation Gate and atomic `T_RESERVE`
- one unresolved Namespace allocation at a time
- A/B guarantees and seven-dimensional independence; no claim of C
- no Stream/Session allocation while `T_RESERVE` is ambiguous
- independent OFD ownership through fresh opens of the same verified object
- Physical Adapter Method Entry Exclusion only at its accepted entry point; no claim that already-entered asynchronous work is preempted
- Nested synchronous invocation within a pre-Fence-Intent invocation tree using explicit `T_ENTRY`, shared lock and frames; no generic ambient context
- Fence Intent separated from final Fence COMMIT; `FENCE_DEFERRED` is not final, `FENCE_COMMITTED` is final
- explicit Repository Control `RECOVER`; PID disappearance/heartbeat timeout alone does not authorize recovery
- Copy/Restore/Clone identity and lineage preservation
- `RESOLVED_EXISTING` for accepted duplicate-permit situations; no reassigning existing content
- separate B4 reserve buckets without double counting or summing mutually exclusive outcomes
- atomic E/S/W accounting and settlement witness
- fixed 17-file Phase 3 scope and no edits to `transport.ts`, `jsonParser.ts`, `transport.test.ts`, `jsonParser.test.ts`

## U3 final acceptance

For each supported operation, perform the final required acceptance set:

- valid positive application path
- direct SQL bypass denied
- incomplete/conflicting/malformed inputs denied
- meaningful rollback after each approved write point
- independent connection behavior
- independent observer proves wait/result/settlement state
- replay has no duplicate effect
- actual COMMIT-time deferred-FK behavior
- B4 accounting and E/S/W witness complete
- no skipped mandatory case

Do not infer deferred behavior from schema metadata alone. Observe the actual COMMIT result.

Only after all U3 requirements pass on the final source may U3 be CLOSED.

---

# 13. U4 — Native file-backed qualification after U3

Activate U4 only after U3 is genuinely CLOSED.

Use the accepted exact runtime and actual file-backed SQLite databases. Current recorded target:

- Node.js `v26.13.0`
- Linux x64
- SQLite `3.54.0`
- exact accepted SQLite Source ID as verified from the final runtime

Use a separate isolated qualification root and production code paths, not `:memory:` or a synthetic storage model.

U4 must include:

1. exact runtime, executable, native DSO and SQLite Source ID identity
2. real MAIN/WAL/SHM files opened through Guardian VFS
3. independent processes and connections against the same canonical identity
4. concurrent writes and locking behavior
5. ambiguous COMMIT result and recovery decision
6. process stop/crash at specified transition points
7. database reopen and recovery
8. no missing or duplicate committed effects
9. WAL/SHM/file inspection and before/after hashes
10. source, runtime, policy and receipt identities bound to every result
11. cleanup/quarantine and explicit recovery behavior

A process kill is not proof of power-loss durability. Do not claim power-loss proof unless the test actually controls and observes that failure class. If physical power-loss testing is not available in the environment, state it as a distinct unverified failure model rather than substituting process termination.

If U4 finds a production defect, fix it in the production source, rerun only the failed case and necessary dependent regressions, then run the final U4 acceptance once against the stabilized source.

U4 may close only when every LOCKSTEP-U4 criterion is satisfied and receipts bind to the final tested source/runtime.

---

# 14. Test and iteration policy

The Owner explicitly rejects repetitive unchanged diagnostic batches.

During implementation:

- compile changed native components
- run focused checks required to validate a change
- run type/syntax checks relevant to changed TypeScript
- inspect actual source call paths and actual process/SQLite behavior
- preserve raw outputs from newly executed commands
- do not replay unchanged historical A40.8–A40.14 tests merely to produce another report

After each unit's implementation stabilizes, run one mandatory final acceptance for that unit. U2, U3 and U4 acceptance are different suites and must be separated in the report.

A failure does not justify an endless suite loop. Fix the production code, rerun the failed case plus minimal necessary regressions, and only repeat the final bounded acceptance when the source has changed.

A passing isolated check must not be represented as full end-to-end integration or unit closure.

---

# 15. Mandatory complete delivery — do not return report-only

At the end of every material delivery, attach an actual downloadable source ZIP. Do not provide only a Replit workspace path, a summary, a screenshot, an agent memory entry, or a list of filenames.

Required primary archive name:

`RAHAL_P2.12_A40.15_SOURCE_AND_CHANGE_PACKAGE.zip`

If U2, U3 and U4 complete in one run, also include the entire final chain in that same archive. If the platform limits one archive's size, attach numbered complete parts with a manifest and SHA-256 for every part; do not silently omit files.

## 15.1 ZIP contents

The archive must contain:

### A. Complete relevant source

- complete P2.12-relevant source tree with every required dependency source file
- every changed/new production source file in full, not just snippets
- build scripts/configuration needed to reproduce the approved build, excluding secrets and prohibited Replit configuration changes
- native headers and generated source-binding manifests used by the final build
- exact SQL schema, accepted guard definitions and relevant migrations/source files (without executing migrations)
- actual production caller maps for all ten storage categories
- actual A27/A413 protocol structs, dispatcher, sender, receiver and Guardian handlers
- actual VFS callback implementation and native Owner admission code
- actual Scratch Inspector, backup and catalog comparator implementation
- U3 SQL and application/Coordinator/Core implementation if U3 is reached
- U4 runner and native qualification source if U4 is reached

### B. Complete source delta and baseline

- full unified diff from the live entry baseline to the final delivered source
- complete changed/added/deleted file inventory
- entry and exit branch/HEAD
- entry and exit index/worktree status
- SHA-256 manifest for every source file included
- source hashes of every file used by U2/U3/U4 acceptance
- protected-file comparison proving the required protected files did not change
- no commit is required or permitted

### C. Build and qualification material

- compiler, linker, Node, SQLite, OS/kernel and architecture identity
- exact build commands and complete raw stdout/stderr/exit codes
- exact focused and final acceptance commands and complete raw output
- no truncated logs; if logs are large, include the complete raw files and a concise index
- U2/R3/R4/R5 acceptance report and raw output
- U3 final acceptance report and raw output if activated
- U4 final native qualification report and raw output if activated
- process identities, FD/OFD and namespace observations where required
- actual SQLite VFS pointer and connection-profile readback
- actual file-backed DB/WAL/SHM identities and hashes before/after U4
- Guardian RPC operation ledger and descriptor disposition summary, with sensitive values redacted but structural evidence retained
- resource manifest, runtime readbacks, caps, usage and admission decisions
- Scratch and cleanup receipts and original-source immutability results

### D. Full technical report

Include a file named:

`A40.15_FINAL_EXECUTION_REPORT.md`

The report must contain:

1. Executive result and exact unit statuses.
2. Actual live entry baseline and final source identity.
3. Every production source component implemented.
4. Every previous source defect addressed, with file/function/old behavior/new behavior.
5. End-to-end Owner → Guardian → native host → A413 transport → VFS → SQLite → Scratch/Backup → Owner admission flow, with exact call graph and source paths.
6. For each of ten categories, actual production caller, authority issuer, physical owner, lifecycle and final status.
7. Actual same-engine proof and VFS selection proof.
8. Exact Backup source and destination connection behavior.
9. Guard Catalog inventory and physical schema comparison.
10. Whole-engine resource inventory and enforcement map.
11. U3 G1–G10 and operation matrix if U3 is reached.
12. U4 native test matrix and results if U4 is reached.
13. All failures, fixes, retries and why each retry was necessary.
14. Every unresolved blocker, including blockers discovered during implementation but not listed in this directive.
15. Whether each blocker is local code, environment/kernel, external provider, runtime limitation, or unresolved Owner decision.
16. Concrete mitigation/solution attempted for every blocker, alternative considered, and why it was accepted or rejected.
17. Exact remaining work and the unit gate it prevents.
18. Preservation statement for branch, HEAD, protected files, Main, Task #8 and Health V9.
19. Artifact index with relative paths, file sizes and hashes.

### E. Every newly discovered blocker

The report must include a section titled:

`NEWLY DISCOVERED BLOCKERS NOT LISTED IN A40.15`

Do not omit a blocker because it was not known when this directive was written. For each newly discovered blocker include:

- exact source file and symbol/line range
- current behavior and failure mechanism
- scope affected (U2/U3/U4)
- whether it blocks the full unit or only one optional capability
- concrete engineering solution
- implementation status and source diff reference
- exact proof still missing, if any

If no new blockers are found after full source review, explicitly say none were found and list the source areas inspected. Do not use this section to hide known blockers.

### F. Delivery manifest

Include:

- ZIP exact byte size
- ZIP SHA-256
- ZIP integrity result
- source file count and changed file count
- raw log count
- report path
- entry and final HEAD
- unit status table

Do not claim the archive is attached until the attachment is visible in the Replit response. Do not state that a local generated artifact was delivered unless it is actually attached.

## 15.2 Also provide the changed code directly in the report

For every changed production file, include its repository-relative path and a short explanation of the exact changes. The ZIP must contain the complete file. The report must not replace source code with excerpts. Where a source file is central to the integration, include the relevant full function or exact patch section in the report for rapid review, but keep the complete code in the ZIP.

## 15.3 Partial delivery rule

If the complete U2→U3→U4 sequence cannot finish in one run, still attach a valid, complete current source ZIP and report. State exactly which unit is closed, which remains open/not activated, and every concrete blocker. Continue all independent local implementation tasks before stopping. Never present a partial delivery as final P2.12 closure.

---

# 16. Status language — exact and non-negotiable

Report these labels separately for each unit:

- `SOURCE COMPLETE`
- `BUILD VERIFIED`
- `TEST VERIFIED`
- `UNIT CLOSED`

Definitions:

- SOURCE COMPLETE: all mandatory source requirements for that unit are implemented and connected; no required path is a stub, refusal-only function, test fixture, or TODO.
- BUILD VERIFIED: the final changed production components and required project build succeed for the recorded source/runtime.
- TEST VERIFIED: all mandatory unit acceptance cases pass on the same final source hash/runtime, with no skips.
- UNIT CLOSED: every LOCKSTEP and accepted Owner requirement for that unit is satisfied and receipts bind to the tested final source/runtime.

A build does not equal test verification. A test does not equal unit closure. A source package does not equal unit closure. An external capability marked UNKNOWN cannot be counted as closed if it is mandatory to that unit.

Official progress follows the accepted unit closure scale only:

- U1 alone CLOSED = 25%
- U1 + U2 CLOSED = 50%
- U1 + U2 + U3 CLOSED = 75%
- U1 + U2 + U3 + U4 CLOSED = 100%

Do not invent interim official percentages.

---

# 17. Final P2.12 boundary

Do not declare P2.12 fully CLOSED until:

- U1 CLOSED
- U2 CLOSED
- U3 CLOSED
- U4 CLOSED
- all required receipts bind to the final tested source hashes and runtime identity
- no mandatory tests are skipped
- protected files remain unchanged
- no unauthorized schema change occurred
- no unresolved required accounting or unsupported active mutation remains
- no fabricated authority, reservation, mapping identity, COW proof, cleanup authority or recovery permission exists
- no Main integration, commit, push, merge, deployment or migration occurred
- no unauthorized Health V9 or Task #8 change occurred

The final report must map each closure criterion to the exact implementation, test result and archive path that satisfies it.

---

# 18. Start execution now

Begin with the actual live workspace. Do not copy the source ZIP over it.

1. Capture live branch, HEAD, index/worktree status and current source hashes.
2. Inspect A40.13/A40.14-relevant live files and identify any newer descendant changes.
3. Build the production dependency/call graph for Guardian launcher, resource manifest, A27 channel, A413 transport, VFS, SQLite anchor, Owner opener, Scratch, backup, physical catalog and resource policy.
4. Implement the actor/resource gate and the real Guardian transport.
5. Refactor VFS protected I/O to Guardian-owned RPC and complete the ten storage categories.
6. Implement pinned extension loading, actual VFS registration, Scratch Inspector, backup destination and Owner admission.
7. Complete the physical Guard Catalog and whole-engine resource accounting.
8. Complete U2 and run its one final mandatory acceptance.
9. Only after U2 closes, implement and close U3.
10. Only after U3 closes, implement and run U4 native file-backed qualification.
11. Attach the actual A40.15 source ZIP and complete final report.

Do not reply with a plan instead of implementation. Do not stop at the first new blocker. Solve every locally solvable blocker and continue. For a truly external or environment-level blocker, isolate it precisely, complete all independent work, and provide the exact evidence and concrete next action.

**The required deliverable is connected production code and sequential, truthful unit closure — not another cycle of repeated diagnostic reports.**
