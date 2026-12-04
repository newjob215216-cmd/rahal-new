# RAHAL P2.12 — A40.1 MASTER CODE CLOSURE DIRECTIVE

**Directive type:** Owner-authorized implementation wave  
**Execution target:** Replit workspace only  
**Current checkpoint:** A39.1 source identity `0f90f522b614bf5a168efb91639464cae8223c0476e4779b322af7b3612a6620`  
**Current lockstep:** U1 CLOSED → U2 OPEN → U3 NOT ACTIVATED → U4 NOT ACTIVATED  
**Primary objective:** Complete the missing production source, not another series of narrow tests.  
**Execution mode:** Code-first, source-derived, fail-closed, one final acceptance round per unit.

---

## 0. EXECUTE THIS DIRECTIVE

The Owner authorizes Replit to continue implementation in the existing P2.12 development branch and current A39.1 source lineage.

Do not return a plan-only response. Do not return another inventory that merely repeats the same OPEN items. Do not spend this wave rerunning A39.1 checks whose production inputs are byte-identical. Implement the source work described below, preserve evidence, and return an exact source diff with a new source checkpoint.

The required sequence remains strict:

1. Finish U2 implementation and prove U2 closure.
2. Only after U2 is actually CLOSED, proceed to U3 implementation and prove U3 closure.
3. Only after U3 is actually CLOSED, proceed to U4 implementation and prove U4 closure.
4. Do not activate a later unit while its predecessor remains OPEN.

This directive authorizes the sequential execution of U2, U3, and U4 without asking the Owner to re-authorize each already-specified stage. It does not authorize bypassing any closure gate, weakening an accepted contract, or claiming an unproved result.

The Owner is explicitly asking for source progress. The expected response is code, not another testing strategy.

## 1. AUTHORITATIVE BASELINE AND PRESERVATION

### 1.1 Start from the verified A39.1 checkpoint

Use the A39.1 package supplied with this directive as the current continuity input. Confirm the actual live Replit branch, HEAD, worktree, and source identity before touching source.

Expected A39.1 source identity:

`0f90f522b614bf5a168efb91639464cae8223c0476e4779b322af7b3612a6620`

Expected current branch from the A39.1 report:

`chore/dev-workspace-auth-hardening`

Expected current HEAD from the A39.1 report:

`f77792be676b16adffdae9a9ff319212500083e6`

These are baseline expectations, not permission to overwrite a different live tree. If the live source has moved, calculate the exact delta and preserve the new source. Do not reset or force it back.

### 1.2 Protected project rules

Preserve all of the following:

- “Other apps know the rider. RAHAL knows the motorcycle.”
- “Simple on the surface. Deep underneath.”
- AI explains. Core decides. Evidence proves. History remembers. Catalog defines. Algorithms calculate.
- Permanent motorcycle identity independent of account, rider, subscription, or ownership epoch.
- Ownership transfer and historical provenance rules.
- Immutable, provenance-aware motorcycle history.
- Deterministic Health. Subscription must not change Health facts, meaning, or calculation.
- RAHAL is not a marketplace.
- Commercial flow remains `Subscription → Effective Commercial State → Entitlement → Capability Access`.
- Current future tier taxonomy remains Free, Base, Crew, Drive, Apex. Do not revive Plus/Pro as current tiers.
- Preserve accepted P2.12 contracts, schemas, D8/D9A, Sequence A/B, and all previously accepted Owner decisions.
- Keep Health V9, Health V2, Task #8, Phase 1, and Phase 2 protected.

### 1.3 No history or environment mutation

No commits, pushes, merges, rebases, amendments, cherry-picks, resets, reverts, clean operations, forced checkout, branch rewrite, remote rewrite, or Main promotion.

No deployment, production migration, live database write, Health database operation, API restart, production trigger installation, credentials change, or dependency installation. Do not change environment configuration, host-level kernel settings, cgroup hierarchy, filesystem mounts, or privileges.

Do not weaken ptrace, seccomp, filesystem protections, authentication, sandbox boundaries, assertions, refusal logic, or evidence validation.

## 2. CURRENT SOURCE FACTS THAT THIS WAVE MUST FIX

The following points are confirmed in the A39.1 source, not merely inferred from a report.

### 2.1 R3 currently refuses by construction

`artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c`

`engine_admit39()` currently creates:

```c
const R39Policy unresolved={0};
```

It then asks the Guardian ledger to reserve a few categories. `r39_complete_policy()` requires every domain and category to have finite knowledge. The all-zero policy cannot meet that rule. This is an intentional refusal, not a completed R3 policy.

The call occurs before Scratch creation. Preserve that order. Replace the unresolved policy with a source-derived finite policy only after the missing allocation maxima, instance caps, metadata, lifetimes, and phase overlaps have been implemented and reviewed.

### 2.2 Existing R39 ledger is not the full R3 calculation

`artifacts/rahal/lib/rawEvidence/persistence/resourceAdmissionA39.node.h`

The ledger provides a fixed native reservation structure, ten categories, three domains, atomic batch charging, and quarantine. It does not derive the complete whole-engine maximum-live budget. It does not establish all source allocation maxima or allocator overhead. Do not mark R3 complete by filling the current `R39Policy` with estimated values.

Integrate the A40 source-derived envelope evaluator included in this package into the Guardian admission path. Do not create two independent authorities. The final Guardian must have one canonical native policy and one canonical aggregate reservation ledger.

### 2.3 Runtime inherited-FD origins remain unknown

`artifacts/rahal/lib/rawEvidence/persistence/runtimeTraceA28.node.c`

The existing inherited-FD inventory emits `upstreamOrigin:"UNKNOWN"` and `aliasEquivalence:"UNKNOWN"` for Owner-inherited descriptors. This is not closure.

Add a controlled descriptor bootstrap before the traced application starts. Use only a parent-approved whitelist whose provenance has already been established. Create controlled standard streams and control sockets where possible. Do not inherit arbitrary Owner or shell FDs and relabel them trusted.

Integrate the A40 clean-FD bootstrap reference or an equivalent implementation that:

- Duplicates every approved source FD to private temporary slots before overwriting target slots.
- Places only the explicit fixed descriptor whitelist into the child.
- Closes every other descriptor before exec with `close_range()`.
- Records the exact mapping from original descriptor generation to child descriptor slot.
- Sends a one-packet bootstrap receipt over the already-approved `SOCK_SEQPACKET` control channel.
- Lets the independent parent verify the receipt against its own pinned source identities and generation ledger.
- Refuses unsupported kernels or unverified source descriptors.

Do not infer identity from the integer FD value. The receipt is a causal edge, not a substitute for the parent's dev/inode/mount/statx pin.

### 2.4 Interpreter, DSO, relocation, and module-loader gaps remain open

`runtimeTraceA28.node.c` currently parses ELF program headers and auxiliary vector values, but it emits `PT_INTERP` with `backingBound:false`.

`runtimeClosureA28.node.ts` currently retains unresolved items including:

- `SOURCE_JS_TS_LOAD_BINDING`
- `TRUSTED_INTERPRETER_AND_EXEC_LOAD_BIAS`
- `EXACT_PRIVATE_RELOCATION_ALLOWLIST`
- `SCM_RIGHTS_PAYLOAD_SUPPLEMENTAL_NOT_KERNEL_TRANSFER_PROOF`
- `EXACT_CLONE3_ARGUMENT_AND_FD_LINEAGE_RECONSTRUCTION`

These must be addressed in production source, not renamed or filtered out.

### 2.5 Mapping COW remains unknown

`mappingEvidenceA33.node.ts` currently writes `cowPages:'UNKNOWN'` and retains unresolved descriptor-to-VMA identity, protection, COW, and lifetime items.

Implement a real kernel observation path using the A40 userfaultfd/PAGEMAP_SCAN primitive or a superior mechanism supported by the exact runtime. Do not set `cowPages` to a numeric value based on fixture output or `/proc/maps` alone.

### 2.6 R5 is currently only partial local allocation

`artifacts/rahal/lib/rawEvidence/persistence/scratchReservationA39.node.h`

`r39_extent()` supports an exact guest-visible `fallocate(FALLOC_FL_KEEP_SIZE)` range, capped at 4 MiB, for fresh empty single-link regular files. The production call site accepts role values 0–2, corresponding only to MAIN/WAL/SHM.

The ten categories remain:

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

The A39.1 R5 matrix reports all ten as NOT_RESERVED. The guest preallocation does not prove the external Replit storage provider's quota, COW reserve, metadata, snapshot, replication, or final release.

Extend source coverage across all ten categories. Keep local and outer-provider states separate.

## 3. IMPLEMENTATION PRIORITY — CLOSE U2 SOURCE GAPS

Complete these in the order below. Build the full implementation before spending time on another matrix of focused tests.

# STREAM A — RUNTIME, DESCRIPTOR LINEAGE, AND ACTOR BOUNDARY

## A1. Clean descriptor bootstrap and inherited root closure

Integrate `native/a40_runtime_fd_bootstrap.[ch]` or implement the same behavior directly in the current native launcher.

Required fixed child table:

| Child FD | Meaning | Source rule |
|---:|---|---|
| 0 | stdin | controlled, pinned input or `/dev/null` opened by Guardian |
| 1 | stdout | bounded Guardian-controlled output pipe/socket |
| 2 | stderr | bounded Guardian-controlled error pipe/socket |
| 3 | exec image | pinned, exact ELF executable FD; CLOEXEC on successful exec |
| 4 | control channel | authenticated pre-approved SOCK_SEQPACKET endpoint |

No other inherited descriptor is allowed at the exec boundary.

Before fork, the parent must:

- Pin each source FD and record its generation token, FD flags, dev, inode, mount ID, file type, access mode, and backing hash where applicable.
- Record whether any two source FDs are aliases by actual causal duplication history. Do not use pathname or integer equality as alias proof.
- Refuse any source with unknown origin or unbounded ownership.
- Create the control channel from the existing approved Guardian/Broker path.

In the child, before exec:

- Duplicate all approved source FDs to temporary descriptors first. This prevents source/target collision when the original source descriptors already occupy 0–4.
- Install the approved sources into slots 0–4.
- Set the required CLOEXEC state explicitly.
- Use `close_range(5, UINT_MAX, 0)` or an equivalently complete supported operation. If it is unavailable, do not fall back to a finite loop over a guessed maximum FD.
- Send one fixed-size receipt with child PID, all original FD numbers, all source generation tokens, and all target slots over FD 4.
- Execute the pinned ELF image through the pinned executable FD using the supported exact syscall path.

The parent must receive and validate the receipt before accepting the child as a tracked actor. The parent compares each token with its own pinned source record. Any mismatch, missing packet, duplicate packet, wrong child PID, or unapproved FD slot terminates and quarantines that actor.

For RAHAL's standard streams, prefer Guardian-created pipes or `/dev/null`. Do not silently treat inherited terminal, shell, Replit supervisor, or arbitrary standard streams as known.

## A2. Exact descriptor lifecycle model

Extend the existing FD lineage parser and event state machine to model every descriptor-creating, duplicating, transferring, mutating, and closing route used by the actual process tree.

At minimum audit and cover:

- `open`, `openat`, `openat2`
- `close`, `close_range`
- `dup`, `dup2`, `dup3`
- `fcntl(F_DUPFD)`, `fcntl(F_DUPFD_CLOEXEC)`, `F_SETFD`, and all FD flags that change inheritance
- `pipe`, `pipe2`
- `socket`, `socketpair`, `accept`, `accept4`
- `eventfd`, `eventfd2`, `epoll_create1`, `signalfd`, `timerfd_create`, `inotify_init1`, `fanotify_init`
- `memfd_create`
- `pidfd_open`, `pidfd_getfd`
- `SCM_RIGHTS` send/receive through every supported transport endpoint
- `fork`, `vfork`, `clone`, `clone3`, `execve`, `execveat`, `unshare`, and `close-on-exec` effects
- Any asynchronous FD creation path actually used by the process, including `io_uring` if present

Do not assume this list is complete until the actual source, linked libraries, Node runtime, SQLite build, and reachable syscall set have been inventoried.

For each successful operation:

- Correlate syscall entry and exit using a unique operation ID, actor PID/TID, actor epoch, and syscall sequence.
- Use the returned FD only after a successful syscall exit.
- Allocate a new FD-generation token. A reused integer FD is a new generation.
- Attach a parent edge to the exact source descriptor(s) or kernel object that created it.
- Pin the resulting object and record dev/inode/mount ID, mode, flags, socket identity, and other available kernel identity.
- For failed calls, do not create a new descriptor node.
- For missing entry/exit pairs or unobserved close, preserve an unresolved state and refuse release.

For `clone3`, copy the exact user argument structure at syscall entry while the tracee is stopped. Record the requested size, all accepted fields, flags, exit signal, stack, TLS, parent/child TID pointers, PIDFD pointer and returned values. Re-read only the fields required by the accepted ABI. Refuse unsupported struct sizes or unknown flags. Do not reconstruct clone semantics from the resulting PID tree alone.

For descriptor-table lineage, distinguish:

- shared FD table (`CLONE_FILES`)
- copied FD table
- actor task identity
- mm sharing (`CLONE_VM`)
- new process / new thread identity

A task split is not automatically an FD-table split. A new PID is not automatically a new descriptor table.

## A3. SCM_RIGHTS transport closure

Keep the existing supported `AF_UNIX SOCK_SEQPACKET` boundary if it is the approved route. Complete the production sender and receiver paths.

The receiver identity must be derived from the successful `recvmsg` syscall's output, not from the sender's numeric FD. The sender's SCM_RIGHTS payload is supporting evidence only. The receiver must independently pin the received FD and establish its new generation.

Capture and bind:

- socketpair creation lineage and both endpoint generations
- socket identity and peer relationship
- sender actor/TID, `sendmsg` operation entry and successful exit
- exact message header, control length, cmsg boundaries, SCM_RIGHTS count, and payload digest
- kernel-observed receiver operation and actual FD return values
- sender completion before receiver acceptance when that is the accepted ordering
- receiver pin and exact OFD identity after the syscall
- endpoint close, shutdown, peer exit, and actor exit

A matching payload digest is not proof of kernel FD transfer. A receiver FD integer is not proof of its donor. Correlate both with the traced kernel operation and pinned backing identity.

Do not claim support for datagrams, streams, `io_uring`, or an uncontrolled endpoint unless the same causal model has been implemented. Unsupported endpoint types or concurrent operations that cannot be uniquely paired must refuse before the operation is admitted.

## A4. Trusted executable, interpreter, loader, and DSO binding

Extend the existing ELF parser. The following evidence must be bound to pinned FDs, not trusted paths.

For the main executable:

- exact executable FD generation
- file identity: device, inode, mount ID, file type, size, hash
- ELF class, endianness, machine, type, program headers, `PT_LOAD`, `PT_DYNAMIC`, `PT_NOTE`, and build ID
- `AT_ENTRY`, `AT_PHDR`, `AT_PHNUM`, `AT_BASE`, page size, and the observed process maps
- actual load bias derived from the observed mapping ranges and ELF segment offsets

For `PT_INTERP`:

- resolve the exact interpreter through a pinned directory/file operation
- pin its file identity and bytes before accepting the executable as trusted
- parse and record its ELF segments and build ID
- correlate its `AT_BASE`/load bias with actual mappings
- refuse a path-only match or a symlink chain that was not bound to a pinned inode

For every DSO and native addon:

- capture the successful open and FD generation before mapping
- bind the `mmap` to the pinned FD and the exact ELF inode/mount identity
- record build ID, hash, load bias, PT_LOAD ranges, permissions, and later `mprotect` changes
- correlate `dlopen`/runtime loader activity with the resulting map events
- record unload and close separately; a closed FD does not imply an unmapped DSO

Private relocation policy:

Create an explicit allowlist from the exact pinned ELF dynamic tables and actual relocation records. Include architecture, relocation type, target offset, symbol/version, expected page, and whether the relocation is permitted to modify a private writable page. Include RELRO and TLS rules. Reject an unrecognized relocation, unexpected executable-page write, unapproved writable shared relocation, or unknown loader write.

No blanket permission such as “all relocations in loader mappings” is accepted. No wildcard relocation range is accepted.

## A5. JavaScript/TypeScript loader binding

Close `SOURCE_JS_TS_LOAD_BINDING` using Node's public synchronous module customization API, not private V8 internals.

Use `module.registerHooks({ resolve, load })` from the exact pinned Node v26.13.0 runtime, installed before the first application module is evaluated using the approved `--import` or `--require` preload path.

Required behavior:

- Resolve every application module to a manifest entry.
- Deny unmanifested modules and unexpected external paths.
- In the load hook, obtain the exact file bytes from a pinned, no-follow, directory-relative native file read. Hash those bytes and compare the manifest hash.
- Return the same verified bytes to Node for execution. The bytes hashed and bytes executed must be identical.
- Record canonical URL, module format, source hash, file generation, dev/inode/mount ID, and parent import edge.
- Treat built-in modules as an explicit allowlist tied to the pinned Node version.
- Treat `.node` native addons as ELF objects whose exact backing FD and mapping are independently bound in Stream A4.
- Prevent hook deregistration or reordering after the trusted hook is installed.
- Ensure every Worker inherits the preload through `process.execArgv`; do not assume synchronous hooks automatically cross Worker thread boundaries.
- For each worker, emit a loader-ready receipt before it is allowed to perform RAHAL work.

Node's current docs mark `registerHooks()` as Release Candidate. Verify behavior against the exact pinned v26.13.0 binary and preserve that Node version. Do not upgrade Node merely to make a hook API available. If the API is absent or cannot cover a reachable path, implement an explicit trusted module loader or keep that route refused.

Do not rely on asynchronous `module.register()` for this closure. Its documented caveats include gaps for custom `createRequire()` and CommonJS module graph behavior.

## A6. Mapping lineage and protection closure

Complete `mappingEvidenceA33.node.ts` and its native producer.

For every VMA, record:

- exact owning task and mmspace lineage
- start/end, offset, length, page alignment, flags, protections, sharing mode
- source FD generation and pinned dev/inode/mount identity for file-backed maps
- anonymous mapping creation route for anonymous maps
- `mmap` entry and successful return pairing
- `mremap` old/new ranges and all flags
- `mprotect`/`pkey_mprotect` changes
- `munmap` exact range and resulting VMA state
- `madvise`, `msync`, `mmap` flags, `MAP_FIXED`, `MAP_FIXED_NOREPLACE`, `MAP_SHARED_VALIDATE`, `MAP_SYNC`, `MAP_HUGETLB`, `MAP_GROWSDOWN`, `MAP_STACK`, and other reachable flags
- post-operation `/proc/<pid>/maps` and `smaps` observations
- page count, protection transitions, dirty state, file/anonymous classification, and lifetime

Use `statx` and pinned FD identity. Path equality is never file identity.

Unknown address-space lineage, missing syscall exit, missed TID, map/unmap race, descriptor pin mismatch, unsupported VMA flag, or unobserved mapping protection change makes the graph incomplete and blocks admission.

## A7. COW evidence using userfaultfd and PAGEMAP_SCAN

Integrate `native/a40_cow_observer.[ch]` or implement the same approach in the existing native actor and mapping observer.

Important architectural point: `userfaultfd` belongs to the mm that created it. Create it inside the target Node actor after exec and after its final address space is established. Pass the `userfaultfd` and matching `/proc/self/pagemap` FDs to the independent supervisor using the existing authorized SCM_RIGHTS route. Do not create the userfaultfd in the Guardian and assume it can monitor another process's mm.

Require all of the following for the selected private mapping route:

- `UFFD_FEATURE_PAGEFAULT_FLAG_WP`
- `UFFD_FEATURE_WP_UNPOPULATED`
- `UFFD_FEATURE_WP_ASYNC`
- successful `UFFDIO_REGISTER_MODE_WP` for every covered range
- successful initial write-protect of every page in that range
- successful `PAGEMAP_SCAN` support
- `PM_SCAN_WP_MATCHING | PM_SCAN_CHECK_WPASYNC` for dirty-page collection and re-arming

Capture a baseline scan before the protected interval, including `PAGE_IS_FILE`, `PAGE_IS_PRESENT`, `PAGE_IS_SWAPPED`, and available page categories. When scanning after activity, select `PAGE_IS_WRITTEN` and atomically re-arm protection. Record the exact returned regions and `walk_end`; a partial scan is not complete coverage.

For file-backed `MAP_PRIVATE` COW, the VMA must already be bound to its exact pinned backing FD and mapping offset. The observer must show that the same protected page/range was file-backed before the write and was written, then transitions to a non-file-backed/private anonymous page state. Preserve the exact page range, mapping ID, and observation interval.

For anonymous private memory inherited across `fork`/`clone`, separately prove the shared-mm or copied-mm lineage, the exact pre-write relation, the writer TID, and the post-write separation using the kernel page categories available to the current unprivileged environment. Do not pretend file-backed `PAGE_IS_FILE` transitions prove anonymous fork COW. If the kernel does not expose sufficient page-level evidence without forbidden privilege, keep that class refused.

Do not rely on PFNs. Do not enable privileged PFN access. Do not inject a CRIU parasite or arbitrary code into the tracee. Do not infer COW from `MAP_PRIVATE` alone. Do not count every dirty page as a COW page.

A successful feature probe or a single COW fixture is not full mapping closure. All reachable mapping classes and all actor pages must be either proven or explicitly excluded/refused by the admission contract.

## A8. Process, signal, death, and recovery lifecycle

Complete all actor lifecycle routes for Owner, Guardian, Tracer, Broker, Worker, Node main thread, Worker threads, SQLite callbacks, and recovery actors.

Bind:

- fork/clone/vfork events and child initial stop
- all TID births and exits
- exec transitions and executable identity changes
- stop/resume and ptrace event messages
- `waitid`/`waitpid` results and exact wait status
- SIGTERM, SIGKILL, SIGINT, SIGCHLD, fatal signal, timeout, supervisor death, worker death, and OOM events
- control-channel loss, broker loss, journal interruption, and parent death
- descriptor close and mapping destruction for each actor
- process disappearance from `/proc` only as one observation, not as proof that all kernel resources were physically reclaimed

A timeout, signal, actor death, or cleanup interruption must never release a reservation unless the actual destruction and backing release are independently confirmed. Otherwise quarantine the full affected obligation set.

## A9. Runtime closure result

The output of `runtimeClosureA28` (or its integrated replacement) must no longer append stale constant unresolved strings for facts that have become proven. Replace each with a concrete evidence-backed result. Keep any fact unresolved if its proof is absent.

The final runtime package must include:

- source-level event producer and parser
- exact schema/version for every new event
- immutable raw trace hash
- actor/TID/FD/VMA lineage graph
- executable/interpreter/DSO/module manifest
- exact supported and refused route matrix
- source file hash map
- one clear `runtimeClosureComplete` field that is true only when all reachable required routes are closed

# STREAM B — R3 WHOLE-ENGINE FINITE MAXIMUM-LIVE POLICY

## B1. Produce a source-derived allocation manifest

Use the existing `resourceProofA33.node.ts` and `resourceProofA34.node.ts` obligations as the starting inventory. Preserve every existing row. Add missing rows discovered by source and callsite inspection. Do not reduce the 19 memory obligations or ten disk obligations by relabeling them.

The manifest must be generated from actual source callsites, not measured output or a guessed constant.

Each row must contain:

- stable obligation ID
- domain: memory, storage, process/task, or other accepted accounting domain
- source path and source SHA-256
- exact function and allocation/copy callsite
- allocator or kernel resource creator
- payload maximum bytes per instance
- metadata/allocator overhead maximum per instance
- maximum simultaneous instances
- owner actor and actor multiplicity
- first live phase and last live phase, or exact non-contiguous phase set
- allocation admission function called before the allocation
- exact destruction/close function and proof emitted after destruction
- whether the allocation may coexist with a copy, serialization, transfer, recovery record, or retained diagnostic
- the evidence source for every finite bound
- an explicit proof type: source cap, native fixed-size arena, kernel-enforced cap, or other accepted deterministic bound

An unknown field is not zero. An empty string is not a bound. A test's observed peak is not a maximum. An average, percentile, filesystem sample, or `process.memoryUsage()` observation is not an allocator bound.

## B2. Required allocation classes

At minimum account for:

- Owner process runtime baseline and native bootstrap
- Node/V8 old space, young generation, code space, module cache, loader source, and parser state
- Node Buffer and ArrayBuffer allocations, external backing stores, copies, and retained references
- Native addon allocations and N-API external memory
- C/C++ allocator metadata, arena/tcache state, stack and guard pages
- Guardian fixed state, obligations, reservation ledger, journal buffers, and recovery state
- Tracer task table, per-thread state, syscall entry snapshots, event rings, path buffers, ELF parsers, and raw trace output buffers
- Broker messages, IPC payloads, SCM_RIGHTS control buffers, and duplicated transfer data
- Worker process/thread stacks and per-worker heaps
- SQLite connection state, prepared statements, page cache, lookaside, VDBE, sort/hash, temporary buffers, WAL/SHM state, backup state, and any extension-owned objects
- Catalog manifest and reader arenas, recursive freeze/copy, rows/cells, comparison buffers, sorting, serialization, and verification output
- Mapping/VMA tables, pagemap region arrays, userfaultfd messages, per-page metadata, COW interval records, and lineage graph nodes
- Filesystem/kernel page cache and socket buffers where the accepted R3 boundary includes them
- Failure/recovery buffers, retained quarantine state, signals, process termination, diagnostics, and overlap between the normal and recovery paths

The existing A33/A34 rows are not a closed universe. Continue source-driven discovery.

## B3. Phase-overlap formula

Use the accepted phases:

`BOOTSTRAP → LOAD → COPY → INSPECT → TRANSFER → COMPARE → RECOVER → TERMINATE`

For each phase `p`, calculate:

`phase_peak[p] = fixed_runtime + fixed_metadata + headroom + Σ(active_term_i[p] × maximum_live_instances_i × (maximum_payload_i + maximum_metadata_i))`

Then:

`R3_peak = max(phase_peak[p])`

Every lifetime must include exact overlap. A copied value remains live until its actual destructor, even if the source object was transferred or closed. Recovery and termination buffers must be added to the peak where they overlap with outstanding normal-path allocations.

For non-contiguous lifetimes, represent separate proven intervals or a phase bitset in the canonical manifest. Do not flatten them into an incorrectly short interval.

Use checked 64-bit or 128-bit arithmetic in native code. Overflow means REFUSED. Do not use JS Number for byte accounting above `Number.MAX_SAFE_INTEGER`.

## B4. Fixed capacities and pre-allocation admission

Convert every unbounded or data-dependent allocation into one of:

- a fixed-size native arena with an explicit maximum
- a bounded slab/slot pool
- a byte-limited buffer with a count-limited instance pool
- a streaming operation that does not retain the whole source/copy
- an allocation preflight whose byte and instance caps are source-derived and enforced before allocation

Add reserve-before-allocate hooks at the real production callsites. The reservation must include the payload and its metadata, including the new copy that is about to be created.

Apply to Node buffers and source copies, parser arrays, mapping/FD records, ELF and module bytes, SQLite buffers controlled by RAHAL, serialization, recovery, trace queues, and worker payloads.

Do not rely on post-allocation accounting. Do not reserve after `Buffer.from`, `JSON.stringify`, `.slice`, array growth, V8 object creation, `mmap`, `malloc`, SQLite page allocation, or file creation has already happened.

Where allocation happens inside a library and RAHAL cannot insert a pre-allocation gate, either:

1. establish a public library-level hard bound that covers the real allocation, or
2. move the operation behind an already-supported native boundary where the bound can be enforced, or
3. refuse that route.

Do not use monkey patches as the sole accounting authority.

## B5. Node and native runtime bounds

Pin the exact Node executable and bundled SQLite identity already accepted by the current checkpoint. Record all runtime compile options and build IDs.

Set and record the approved process-level memory limits only through existing authorized runtime mechanisms. Do not silently change the Node version or install a different allocator.

`--max-old-space-size` alone is not whole-process R3 coverage. It does not account for external Buffer backing stores, native addon allocations, stacks, SQLite, kernel memory, all copies, or other processes.

If an existing delegated cgroup v2 leaf is available, place the complete relevant process tree into it before work begins. Set/read back `memory.max`, `memory.swap.max`, and `pids.max` only within that delegated scope. Record `memory.current`, `memory.peak`, and `memory.events` as corroboration. A cgroup OOM event is failed admission and quarantine, not a successful application-level reservation.

Do not create a cgroup by escalating privilege or reconfiguring the host.

## B6. Integrate the A40 envelope evaluator

The package contains:

- `native/a40_resource_envelope.h`
- `native/a40_resource_envelope.c`
- `native/a40_reference_selfcheck.c`

The evaluator requires all eight evidence classes on each manifest term:

- source allocation site
- hard byte cap
- maximum instance cap
- lifetime proof
- phase overlap proof
- metadata bound
- destructor proof
- source hash

It calculates the maximum over the eight live phases with checked arithmetic. Fixed runtime, fixed metadata, and headroom remain outside the dynamic reservation ledger; the ledger receives only the maximum dynamic budget. It enforces each term's first/last live phase, reserves before allocation, tracks per-term bytes and instances, refuses a phase advance while an expired obligation remains held, releases only after a confirmed destructor, and quarantines unknown destruction.

Integrate it into the existing Guardian-owned R39 architecture. Do not leave the A39 unresolved constant in the active admission path. Do not mark terms finite until their evidence is present.

The self-check in this package is only a helper self-check. It does not populate RAHAL's production manifest or prove R3.

## B7. R3 closure condition

R3 may be set to FINITE only when:

- all reachable source allocation paths are inventoried
- every row has a hard maximum byte and instance cap
- all metadata and allocator overhead are included or covered by an accepted enforced bound
- every actor/thread count is finite
- all phase overlap is calculated
- all data-dependent copies and recovery overlap are included
- reservation occurs before every accounted allocation
- release requires the true destructor/close event
- unknown paths refuse before work begins
- the computed whole-engine peak fits the approved hard ceiling with headroom
- the complete relevant process tree is inside the authorized aggregate backstop, where such delegation is part of the accepted boundary

If any callsite remains unbounded, do not call R3 closed. Fix its source or refuse the route. Do not invent a finite number to satisfy the matrix.

# STREAM C — R5 PHYSICAL RESERVATION FOR ALL TEN CATEGORIES

## C1. Use one canonical ten-category model

Preserve these ten categories exactly:

| ID | Category | Required local coverage |
|---:|---|---|
| 0 | MAIN | exact DB file extent, max size, inode, metadata, and retained backup overlap |
| 1 | WAL | WAL max bytes, checkpoint/close overlap, file/metadata lifetime |
| 2 | SHM | shared-memory file/object max, mappings, inode/metadata and release |
| 3 | SQLiteTemp | temp databases, sort/hash/temp files, journal/temp lifecycle, actual SQLite temp path |
| 4 | WorkerFiles | every worker output/input/staging/transfer file and per-worker count |
| 5 | Scratch | all Scratch objects, slots, copies, spill files, and retained files |
| 6 | Registry | registry snapshots, marker files, directory slots, and copy overlap |
| 7 | CleanupJournal | current and pending journals, atomic rename overlap, fsync and retained failure copies |
| 8 | RecoveryMetadata | recovery images, manifests, quarantine records, and old/new image overlap |
| 9 | Other | all remaining approved file-backed allocations, with a bounded explicit allowlist |

No catch-all `Other` may be used to hide an unknown source path. Each `Other` item must have an exact source ID, cap, count, and expiry/destructor route.

## C2. Extend every real creation and write route

The current role parser and `engine_file_reserve39()` cover only MAIN/WAL/SHM and accept role values 0–2. Extend the production classifier and Guardian reservation path for all ten categories.

Category assignment must come from an object created by an approved source callsite and assigned a stable category token. Do not classify solely by basename, suffix, parent path, or a user-controlled file name.

For every file-backed object:

1. Reserve its category bytes, inode slot, directory entry slot, and metadata allowance before creation or growth.
2. Open relative to the approved pinned directory FD with no-follow semantics.
3. Verify regular-file type where required, device/inode/mount ID, link count, ownership, and exact file generation.
4. Preallocate the entire approved maximum range or next bounded growth extent before writes.
5. Read back exact size, blocks, mount identity, and allocation result.
6. Persist the Guardian reservation journal before the application writes data.
7. Keep the FD pinned through the operation and bind every later write/mmap to that same object generation.
8. Release only after the exact local extent, inode, directory entry, mappings, open FDs, and retained copies are confirmed destroyed.

The current four-megabyte cap in `r39_extent()` is not a universal production maximum. Replace it only with source-derived file bounds and checked `off_t` ranges. Never remove a cap without replacing it with a stronger exact bound.

## C3. SQLite and temporary-file coverage

Do not assume all SQLite storage is represented by MAIN/WAL/SHM.

Inventory the actual pinned SQLite build and each RAHAL connection path. Include:

- main DB writes and growth
- WAL growth and checkpoint overlap
- SHM state and mmap lifetime
- rollback journal or super-journal paths if reachable
- temp database, temp B-tree, sort, and spill files
- backup/restore copies and recovery images
- filesystem metadata and directory entry effects

Every path must be intercepted before allocation/write at the true file-creation or VFS operation boundary. If the existing public Node SQLite connection does not expose the required VFS interception, do not pretend that an external path scan covers it. Use a supported same-connection/native boundary already accepted by the architecture, or refuse the route.

Do not silently switch SQLite to memory-only temp storage to make R5 appear smaller. That moves a resource into R3 and requires a new Owner decision if it changes the accepted contract.

Do not link or instantiate a second SQLite engine.

## C4. Inodes, directory entries, metadata, and block rounding

R5 is not only payload bytes.

Bound and account for:

- file byte ranges and filesystem block rounding
- inode count
- directory entry count and directory block growth
- metadata/extent-tree blocks
- open but unlinked files
- hard links and alias paths
- mappings outliving descriptor close
- SQLite WAL/SHM and temporary files
- journal rename overlap (`pending` and `current` may coexist)
- quarantine and recovery copies
- snapshot/COW and delayed physical reclaim

Where supported by the existing guest filesystem and permissions, use an already-enabled project quota or equivalent to enforce file bytes and inode counts. Do not enable or reconfigure host quotas. If quotas are not enabled, use fixed pre-created slots and exact inode/entry limits where this truly bounds the namespace. Do not claim metadata reservation if neither mechanism proves it.

Use `statx` mount IDs and pinned dirfds. Use `fallocate(FALLOC_FL_KEEP_SIZE)` for supported exact ranges. Consider `FALLOC_FL_UNSHARE_RANGE` only on supported filesystems and only after the actual filesystem operation returns success. Verify the same inode and mount after allocation.

Use `fsync`/`fdatasync` and parent-directory `fsync` at the accepted durability boundaries. A successful fsync proves the filesystem's documented completion, not the remote provider's capacity or durability beyond its contract.

## C5. Local R5 and external-provider R5 must remain separate

Maintain two explicit result objects:

```text
LOCAL_GUEST_RESERVATION
  status: UNKNOWN | PARTIAL | RESERVED | RELEASED
  categories[10]: per-category bytes / objects / inodes / entries / extents
  mountId
  filesystemType
  quotaIdentity
  sourceManifestHash
  reservationJournalHash
  releaseEvidence

OUTER_PROVIDER_RESERVATION
  status: UNKNOWN | RESERVED | RELEASED
  providerId
  workspaceId
  volumeId
  reservationId
  leaseId
  categories[10]
  metadataAndInodeReservation
  COWAndSnapshotReservation
  replicationOrSnapshotReservation
  providerIssueTime
  providerExpiry
  signedReceiptHash
  verifiedSignatureKeyId
  releaseReceipt
```

Do not combine them into one Boolean.

The A40 package includes `native/a40_local_storage.[ch]` and `native/a40_r5_provider_contract.h`.

The local helper provides a ten-category guest-local extent/object ledger. It uses a pinned directory FD and mount ID, creates unique bounded objects, reserves guest-visible data ranges with `fallocate(FALLOC_FL_KEEP_SIZE)`, verifies `statx` identity and block count, and releases only after hole-punch, zero-block readback, unlink, and directory fsync. It also reserves one local inode and directory entry per created object.

The local helper deliberately reports `PARTIAL` whenever a separate metadata-byte reservation is required. Generic POSIX `fallocate` does not reserve a filesystem's metadata allocator pool. Replit must use an already-authorized filesystem quota or fixed-slot mechanism that genuinely proves metadata capacity, or keep that sub-requirement OPEN. Do not translate a data extent into a metadata reservation.

The local release API also requires a reference state from the independent native FD/VMA lineage authority. `OPEN` leaves the reservation held so references can close. `UNKNOWN` quarantines it. Do not pass a JavaScript boolean or Replit-agent claim as release proof.

The provider contract is interface-only. It intentionally does not forge a provider response or embed a made-up key.

The provider adapter may return RESERVED only after it receives and cryptographically verifies a provider-issued receipt bound to the exact Replit workspace, remote block volume, lease, all ten category quotas, metadata/inode/entry limits, COW/snapshot capacity, replication/snapshot capacity, issue/expiry period, and release semantics. The signature key must be pinned through an approved control-plane source.

A `fallocate()` success, `df`, `statvfs`, local `st_blocks`, an R2 object upload, a Replit architecture blog post, or an Agent statement is not an external-provider receipt.

The public Replit architecture material describes remote block storage and COW disks, but the reviewed material does not publish a per-workspace capacity reservation/release API. Replit must inspect only the currently available authorized workspace/provider interfaces. Do not use private credentials, exploit internal endpoints, or change project configuration to obtain provider authority.

If the provider interface is unavailable, close and prove every local ten-category requirement, deliver the provider adapter and evidence request package, but preserve:

`OUTER_PROVIDER_RESERVATION=UNKNOWN`

and:

`R5=OPEN`

Do not relabel local allocation as full R5 closure.

## C6. R5 release and recovery

Implement a complete lifecycle model for:

- normal completion
- worker failure
- owner death
- Guardian death
- tracer death
- process SIGKILL
- signal interruption during allocation
- allocation partial failure
- fsync failure
- close failure
- rename failure
- journal torn write
- provider timeout or expired lease
- provider release refusal
- delayed COW/snapshot reclaim

A local `unlink()` is not proof that open descriptors, mappings, kernel references, filesystem blocks, COW backing, or the provider lease have been released.

A provider release is not complete until the signed provider receipt confirms the exact reservation ID, volume, bytes/categories, and lease state. Retain uncertainty and quarantine until all layers confirm.

# STREAM D — INTEGRATE U2 IMPLEMENTATION AND PREPARE ITS SINGLE FINAL ACCEPTANCE

## D1. Build the source first

Complete Streams A, B, and C before final acceptance.

Do not run the A39.1 31-command collection again merely because a new report is needed. The source report already records which 16 outputs were reused and which 15 were fresh, with their input hashes. Reuse immutable evidence whenever all command input hashes remain identical.

The work sequence is:

1. Inspect and preserve current live source.
2. Implement all runtime/FD/ELF/module/COW code.
3. Implement the R3 source manifest and complete policy integration.
4. Implement the R5 ten-category local reservation path and provider adapter contract.
5. Integrate everything into the existing Guardian/Broker/Owner path.
6. Run one source/build verification pass to catch compile/type/integration faults.
7. Freeze the implementation source.
8. Run the mandatory U2 acceptance suite once against the final frozen source.
9. Generate the exact evidence package and close U2 only if every binding gate passes.

A source edit after the final acceptance suite invalidates any dependent evidence. Do not run piecemeal acceptance before the source is stable.

## D2. Preserve fail-closed gates until evidence closes them

Before U2 closure, keep:

- `applicationAdmission=CLOSED`
- `nativeMaterialization=REFUSED`
- `capacityStatus=NOT_RESERVED`
- `accounting.complete=false`

These may change only after the complete U2 evidence proves the required state. A successful compile, helper self-check, fixture, or local filesystem preallocation is not enough.

## D3. U2 closure package

The final U2 package must include:

- source diff and exact changed-file inventory
- before/after source hashes and source identity
- A39.1 baseline preservation comparison
- upstream adoption pin/license register
- clean FD bootstrap and parent receipt evidence
- all actor/TID/FD/SCM_RIGHTS lineage evidence
- executable/interpreter/DSO/module binding evidence
- mapping/COW coverage and exact refusal matrix
- complete R3 manifest, formula, policy, and Guardian admission wiring
- all ten local R5 category proofs
- external provider receipt or explicit provider boundary
- journal and release/recovery evidence
- one final mandatory U2 suite receipt
- command/input hashes, environment pins, exact exit status, and independent source review
- no Main/deployment/live DB/Git history operations statement

Do not mark U2 CLOSED unless the accepted U2 closure predicates and every required gate are actually satisfied.

## 4. SEQUENTIAL U3 IMPLEMENTATION AFTER U2 CLOSES

Do not begin U3 before U2 has a genuine CLOSED status.

Once U2 is CLOSED, continue with U3 under the Owner's authorization in this directive. Preserve the existing D8/D9A, Sequence A/B, schema, and Owner decisions.

### 4.1 Same-connection native SQLite authority

Use the existing A39.1 approved route:

- Node v26.13.0 public `Database.loadExtension(path, entryPoint)` on the actual existing `Database` connection.
- SQLite's loadable extension ABI `sqlite3 *db`, `char **pzErrMsg`, `const sqlite3_api_routines *pApi`.
- One canonical native DSO candidate containing the N-API entrypoint and SQLite extension entrypoint.
- One-use 256-bit native handshake proving both loaders reached the same DSO-global state and exact `sqlite3*` connection.
- Verify the exact native artifact SHA, file identity, pinned SQLite version and source ID.
- Disable extension loading immediately after the approved extension loads.
- No private Node/V8 pointers and no second SQLite engine.
- If the same DSO identity cannot be proven, use the accepted fallback of linking the trusted native host into the extension object itself. Do not invent a pointer bridge.

### 4.2 Complete the authority/guard implementation

Implement the remaining approved U3 production source against the existing accepted contract:

- Native trusted connection capability for the exact SQLite connection.
- Exact Core host binding and catalog/plan loading.
- Pre-commit state verification and no re-entry from the commit hook.
- G1–G10 accepted guard dispositions and enforcement.
- Required trigger/commit-path coverage without weakening existing constraints.
- No JavaScript authorizer replacement after the native authorizer.
- Any failed bind, guard install, source hash, or post-state check closes and quarantines the connection.

Do not use HMAC-only simulation, mocked connection identity, a second in-memory SQLite database, or JavaScript object identity as the authority proof.

### 4.3 U3 acceptance

Implement first. Run the single U3 mandatory acceptance suite only when the U3 source is frozen and U2 remains CLOSED. Preserve all protected U1/U2 and Health hashes. U3 remains OPEN until the exact same-connection and guard proof closes.

## 5. SEQUENTIAL U4 IMPLEMENTATION AFTER U3 CLOSES

Do not activate U4 before U3 closes.

After U3 is CLOSED, implement the accepted file-backed execution/qualification route. Do not substitute a mock database or synthetic owner.

Required U4 source work must preserve:

- two independently pinned file-backed owners
- exact per-owner connection and file identity
- canonical journal and recovery state
- independent observer and immutable evidence
- process/actor lifecycle and all relevant failure paths
- crash-point inventory that distinguishes process death from power-loss/device-cache loss
- owner concurrency and lock ownership evidence
- recovery/cleanup behavior that never releases unknown resources
- exact before/after source and file hashes

The existing U4 qualification runner and accepted scope remain authoritative. Do not broaden U4 by changing the previously accepted database or authority contract.

Implement the U4 runner and source changes first. Run its mandatory acceptance once after source stabilization. U4 is CLOSED only when the exact accepted closure predicates pass.

## 6. MOBILE ARCHITECTURE — KEEP LINUX ENGINE SERVER-SIDE

The user-facing RAHAL application must support iOS and Android, but the A40 primitives are backend Linux runtime mechanisms.

Do not attempt to run these primitives in the iOS/Android mobile app:

- `ptrace`
- Linux cgroup v2
- `/proc/<pid>/maps`, `/proc/<pid>/pagemap`, `/proc/<pid>/fdinfo`
- `userfaultfd`
- `PAGEMAP_SCAN`
- Linux `fallocate()` and Linux mount/statx control paths

The mobile app communicates with the RAHAL backend using the existing authenticated API. The backend performs trusted motorcycle identity, history, Health, descriptor, memory, and storage accounting. The app receives authorized capability outcomes and evidence summaries only.

Do not move motorcycle identity or deterministic Health authority into mobile-side AI. Do not expose raw provider receipts or internal descriptors to other users.

## 7. UPSTREAM CODE ADOPTION RULES

Use `research/A40.1_UPSTREAM_ADOPTION_REGISTER.md`.

Primary repositories and references:

- CRIU: process, FD and mapping inventory patterns only. No parasite injection or restore stack.
- Linux kernel userfaultfd/PAGEMAP_SCAN: page-level dirty/COW observation, subject to current kernel support and permissions.
- Node `module.registerHooks()`: synchronous JS/TS module loading boundary, subject to exact Node v26.13.0 verification and the documented Release Candidate status.
- cgroup v2: aggregate memory and PID backstop only, inside existing delegation.
- fio/fallocate: guest-visible extent allocation behavior only.
- LTP: selected syscall behavior references only, not RAHAL acceptance.
- crun: cgroup/OCI semantics reference only.

Do not vendor CRIU, LTP, crun, or another runtime to avoid implementing RAHAL's own boundaries. Do not add package dependencies or alter lockfiles. A source file may be copied only after exact immutable commit and license review.

## 8. TEST POLICY — NO MORE TEST TREADMILL

The Owner has explicitly rejected repetitive narrow test cycles.

Follow these rules:

- Do not repeat a command if every command input hash remains byte-identical and its prior output is valid for the same environment.
- Do not rerun 31 A39.1 commands as a substitute for implementing the missing code.
- Do not build a new test fixture every time one source function changes.
- Do not use test-only code to claim a production capability.
- Do not split one final acceptance into many repeated cycles.
- Do not skip the mandatory final acceptance suite.
- Use one integration/build pass after the major source work is complete, then freeze source and run the binding final acceptance once per unit.
- If the frozen final suite fails, report the exact defect, make the corrective source change, and rerun only the acceptance commands invalidated by the changed inputs. Do not rerun unrelated suites.

Implementation status and proof status must remain separate:

- `SOURCE_IMPLEMENTED`
- `BUILD_VERIFIED`
- `FINAL_ACCEPTANCE_VERIFIED`
- `UNIT_CLOSED`

A unit is not closed by the first three alone.

## 9. REQUIRED REPLIT DELIVERY FORMAT

Return one integrated A40.1 implementation report, not a series of repetitive progress posts.

It must include:

### A. Source changes

- exact file list: created, modified, unchanged
- exact source diff summary per file
- exact current branch/HEAD and worktree status
- exact new source identity and hash manifest
- preserved baseline and protected-file comparison

### B. Runtime/Mapping

- inherited FD origin and alias table
- child bootstrap receipt evidence
- supported syscall route table and refused routes
- SCM_RIGHTS causal graph
- clone3 exact argument coverage
- executable/interpreter/DSO and relocation evidence
- JS/TS module-loader manifest and Worker preload results
- VMA coverage and COW page transitions
- explicit unsupported kernel/permission classes

### C. R3

- complete source-derived allocation manifest
- all 8 phases and overlap calculation
- every per-term byte and instance maximum
- allocator/runtime/SQLite/native metadata treatment
- pre-allocation hook list and exact source callsites
- release/destructor mapping
- calculated R3 peak, headroom, hard ceiling, and cgroup backstop (if available)
- every remaining unknown or refused path

### D. R5

- all ten category maxima and reservations
- bytes, inodes, entries, metadata and CoW accounting
- file FD/mount/inode identities
- local guest reservation state
- external provider reservation state
- authenticated provider receipt and release evidence, or exact public/API boundary if unavailable
- quarantine and crash recovery state

### E. U2/U3/U4 lockstep

- U1 status
- U2 status and exact closure predicates
- U3 activation status, which must remain NOT ACTIVATED until U2 closes
- U4 activation status, which must remain NOT ACTIVATED until U3 closes
- final P2.12 state
- exact gates and their authority evidence

### F. Acceptance

- commands actually run, with input hashes
- outputs reused without rerun and their exact matching input hashes
- final suite version and environment identity
- no invented PASS values
- no history or Main changes

## 10. STOP CONDITIONS

Stop and report a precise blocker only when an action would require:

- an external provider capacity API that is not exposed to the workspace
- an Owner decision that changes an accepted contract or chooses a new provider
- permissions not available in the existing Replit environment
- an actual unknown source path that cannot be bounded or refused
- a source baseline mismatch that could cause destructive overwrite

Do not stop implementation of unrelated local source merely because an external provider receipt is unavailable. Complete the guest-local ten-category R5 implementation, R3, Runtime, and Mapping work. Deliver the outer-provider adapter and exact boundary separately.

Do not ask the Owner to repeat already-set decisions. Do not quietly change the P2.12 contract to make a gate pass.

## 11. SUCCESS DEFINITION

A40.1 succeeds as an implementation wave when it delivers real production source progress across Runtime/Mapping, R3, and all ten local R5 categories, and then proceeds sequentially through U2, U3, and U4 without violating the accepted lockstep.

Full U2 closure requires every U2 obligation, including external provider obligations where the accepted contract requires them, to be proven. If Replit's outer block provider has no authoritative customer-facing reserve/release interface, the local implementation can be complete while U2/R5 remains OPEN. State that plainly. Do not relabel it CLOSED.

Full P2.12 closure requires U1, U2, U3, and U4 to be genuinely CLOSED in sequence. This directive does not authorize a false closure statement.

**Do the implementation. Return source, hashes, and evidence. Do not return another test-only plan.**
