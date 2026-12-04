# RAHAL P2.12 — A40.2 Code-First Closure Continuation

**Purpose:** Continue from the verified A40.1 source checkpoint. This is an implementation directive for U2. It is not a new test campaign, a design-only request, permission to weaken controls, or permission to activate U3/U4.

**Current verified source identity:** `e70ccfbfec131eea0fab8d8020ec5b5468fe5e7b2f88e84c3d173688652cfffc`  
**Current reported branch:** `chore/dev-workspace-auth-hardening`  
**Current reported HEAD:** `6f00019d0e0fe09ac8d7c4dfb4cb623ec7c81513`  
**Current gate state:** U1 `CLOSED`; U2 `OPEN`; U3/U4 `NOT_ACTIVATED`.

---

## 1. Owner instruction

Proceed with production-source implementation. Do not spend this wave repeating unchanged A39/A40.1 commands, reformatting reports, or creating another mechanism-only fixture while the production call sites remain disconnected.

The A40.1 work is a valid source checkpoint, but it is not closure. Preserve the current fail-closed behavior until the actual production path has finite, source-bound, enforceable limits and the local/provider storage layers have real authority.

Make the production paths complete first. Run only the smallest new verification needed to compile or safely validate newly changed code while implementing. Run the mandatory U2 acceptance once, after the source and call-site integration are complete. If a required external capability is absent, document the exact dependency and keep only the affected capability refused. Never invent a receipt, capacity, permission, hash, or closure state.

## 2. Verified A40.1 facts to carry forward

The A40 archive itself is internally consistent: 402 ZIP entries, no ZIP corruption, 401 payload-manifest entries with all byte counts and SHA-256 hashes matching, and 251/251 source files matching the embedded source manifest. The recomputed source identity matches the value above. The two separately uploaded R3/R5 CSVs are byte-identical to their archived copies.

The current source changes are six modified files and fifteen added files. Preserve all existing changes. Do not recreate them from memory or replace them with a parallel implementation.

### 2.1 R3 evidence

`r3-allocation-and-phase-matrix.csv` contains 200 rows: 25 production terms across eight phases (`BOOTSTRAP`, `LOAD`, `COPY`, `INSPECT`, `TRANSFER`, `COMPARE`, `RECOVER`, `TERMINATE`). Every row still reports `wholeTermFinite=False`, unknown maximum payload, unknown metadata, unknown simultaneous instances, unknown actor multiplicity, unknown exact lifetime, unknown phase peak, and no populated production hash evidence.

`sourcePolicyA40.node.h` currently declares the 25 terms with `phases=255` and `evidence=R40_SITE`, and returns `inventoryComplete=0` and `fixedEvidence=0`. That is an honest incomplete production manifest. The eight-phase evaluator in `resourceEnvelopeA40.node.h` is a useful enforcement mechanism, but its finite successful fixture is synthetic and is not the production policy.

### 2.2 R5 evidence

The ten categories are `MAIN`, `WAL`, `SHM`, `SQLiteTemp`, `WorkerFiles`, `Scratch`, `Registry`, `CleanupJournal`, `RecoveryMetadata`, and `Other`. All ten still report unknown production maximum bytes, metadata bytes, inodes, and directory entries. Local reservation is mechanism-only/partial; call-site coverage and journal integration are incomplete; provider reservation and provider release are unknown; aggregate release remains retained.

The A40 local helper is not yet wired into the Guardian production path. `local40` is declared but the Guardian does not call `r40_local_init()` or `r40_local_create()`. The `A40_CREATE_PREFLIGHT` branch deliberately refuses with `A40_CREATION_SITE_OR_RESERVATION_UNPROVED`. Existing `engine_file_reserve39()` still limits real extent reservation to the three roles MAIN/WAL/SHM. Keep this honest refusal until the production integration is real.

`providerReservationA40.node.h` defines a contract but there is no installed verifier, approved key, provider endpoint, signed reservation receipt, or release receipt. `provider40` therefore never becomes `RESERVED` in the current source.

### 2.3 Runtime, Mapping, loader, and COW evidence

The five-slot bootstrap is currently a controlled `clean:` launch route. The retained production Owner/Broker descriptor contract using fd 10/fd 80 has not been migrated and qualified end-to-end. The report also leaves all-actor/TID/OFD lifetime, clone child post-state, interpreter/DSO VMA identity, load bias, private relocation coverage, Worker preload coverage, and loader authority incomplete.

`runtimeEvidenceA40.node.ts` still emits `interpreterKernelMapping=UNKNOWN`, `anonymousForkCOW=UNKNOWN`, `moduleManifestAuthority=UNBOUND`, `loaderTamperResistance=UNPROVED`, `allActorCoverage=false`, and `runtimeClosureComplete=false`.

The retained self-process COW observation is `UNSUPPORTED` with `EPERM` and no supervisor transfer. Do not repeat an identical permission probe. It is not COW evidence.

## 3. U2 implementation order

Work in this order. These are source-integration workstreams, not a request to run each workstream as a standalone test cycle.

### Workstream A — Make the five-slot launch the real production launch contract

Target files include:

- `inspectionBrokerA27.node.h`
- `inspectionGuardianA27.node.c`
- `inspectionLeaseA27.node.c`
- `runtimeBootstrapA40.node.h`
- `runtimeTraceA28.node.c`
- `runtimeActorA40.node.c`
- `runtimeEvidenceA40.node.ts`

Required changes:

1. Trace the actual Owner → Broker → Guardian → Tracer → Worker launch path from the current source. Replace the unqualified legacy fd 10/fd 80 launch assumptions with the authenticated five-slot ABI, or implement an explicit versioned migration adapter that validates the old input and converts it to the canonical five-slot contract before any child executes. Do not leave the old and new launch paths both active without an exact admission rule.
2. Bind all five slots to their expected object type, role, generation, owner epoch, inode/device/mount identity where applicable, close-on-exec policy, and authenticated parent receipt. Reject duplicate, missing, extra, aliased, or unexpected descriptors before exec.
3. Make all child launch paths use the same bootstrap code. Include restart, recovery, worker replacement, timeout, crash, signal, and partial-launch rollback. A fixture that manually calls the bootstrap is not production coverage.
4. Track every supported actor and TID from creation through wait/reap. Preserve the exact clone3 entry ABI and add child-side post-state evidence for child_tid, parent_tid, pidfd, set_tid, exit-signal, and clear-tid outcomes where those flags are admitted. Unknown clone flags and unsupported argument sizes must be rejected before the syscall.
5. Track descriptor-table sharing and fork semantics. An unsupported `CLONE_FILES`, `CLONE_VM`, `CLONE_FS`, `CLONE_THREAD`, `exec`, or descriptor-transfer path must either be fully modelled or refused before it can create an untracked actor or descriptor. The rule must be explicit per operation, not a general “unsupported” string added after execution.
6. Complete SCM_RIGHTS lineage for the exact supported socket topology. Capture sender entry and successful syscall exit, receiver entry and successful receive, ancillary-data truncation, credentials, message identity, descriptor-generation pinning, and object identity. Refuse unknown endpoints, concurrent endpoint use, malformed control messages, truncation, or unmatched sends/receives before releasing receiver work.
7. Emit one canonical causal record format consumed by the runtime-closure assembler. The assembler must not mark an event complete merely because a helper emitted a pin record.

### Workstream B — Bind interpreter, shared libraries, addons, and module loading to actual mappings

Target files include:

- `interpreterPinA40.node.h`
- `moduleBoundaryA40.node.mjs`
- `runtimeTraceA28.node.c`
- `runtimeClosureA28.node.ts`
- `runtimeEvidenceA40.node.ts`
- `runtimeActorA40.node.c`

Required changes:

1. Keep the existing pinned path-component and final-file hash checks, but join them to the kernel-observed `exec` and `mmap` graph. For the ELF interpreter and every loaded DSO/addon, record the exact pinned file identity, ELF build identity, device/inode, mapping ranges, file offsets, protections, relocation ranges, load bias, and the process/TID/mm identity in which the mapping exists.
2. Derive and validate load bias from PT_LOAD segments and observed `/proc/<pid>/maps` or equivalent tracer evidence. Resolve every file-backed executable mapping to the pinned object. Anonymous executable mappings, JIT mappings, memfd-backed executable mappings, deleted/replaced files, and mappings with unexplained offsets must be explicitly classified and refused unless a bounded policy authorizes them.
3. Do not treat `module.registerHooks()` as a security boundary by itself. It is a synchronous in-thread loader hook API, currently documented as Release Candidate. It does not establish authority over native addons, direct native loading, every custom loader path, process tampering, or an independently created Worker that does not inherit the approved preload. Use it as one source-byte enforcement layer only. The actual process launch must install the preload before app code, verify the preload bytes against a trusted native manifest, and prove the expected preload is present in every admitted Worker.
4. Bind `root` and `rootFd` to one canonical pinned directory object. Reject a caller-supplied manifest that is not signed or hash-bound by a trusted immutable source. Prevent a caller from swapping the root FD, changing the manifest after verification, deregistering the hook, mutating the hook object, or loading an alternate copy.
5. Ensure the hook and native source reader use a one-way authority chain: Guardian-issued root identity → immutable source manifest → pinned source FD → exact byte read/hash → module evaluation. There must be no fallback to path re-open or unpinned filesystem reads after the source FD is acquired.
6. Make unknown loader routes, unsupported package formats, native addon entry points, and uninstrumented Worker launches refuse before module execution. The evidence output must distinguish path identity, source-byte identity, kernel mapping identity, and relocation identity. Do not collapse them into one “verified” bit.

### Workstream C — Complete R3 as an enforced finite resource envelope

Target files include:

- `sourcePolicyA40.node.h`
- `resourceEnvelopeA40.node.h`
- `inspectionGuardianA27.node.c`
- `runtimeActorA40.node.c`
- `runtimeTraceA28.node.c`
- `runtimeClosureA28.node.ts`
- all source allocation/creation call sites identified in the 25-term matrix and the additional discovered-sites matrix.

Required changes:

1. Replace the placeholder production manifest with a reviewed, source-bound production manifest. Do not fill UNKNOWN with zero, a test fixture value, an observed average, or an arbitrary guessed cap.
2. For every term and every phase, establish all of the following: maximum payload bytes; maximum metadata bytes; maximum simultaneous instances; maximum actor multiplicity; maximum copies/retainers; first-live phase; last-live phase; destructor/release authority; source path and function; exact source hash; and the production enforcement point that rejects an allocation before it occurs.
3. Include the actual Node/V8 heap and external Buffer backing stores, native allocators, SQLite parser/VDBE/pager/cache/mappings, stacks, thread-local state, allocator metadata, trace buffers, interval/descriptor maps, serialization/copy buffers, child process memory, kernel object charges, and recovery/termination state. A JS item-count cap is not a byte bound unless the object layout and worst-case backing allocation are also bounded.
4. Add a source-allocation inventory that is generated from the current source tree and reviewed against a fixed allowlist. Every allocation site must map to exactly one term and one allocator class. Missing, duplicate, changed-hash, unclassified, or newly added sites make `inventoryComplete=false` and admission refuse.
5. Compute peak usage by phase and by simultaneous overlap, not by summing unrelated lifetime maxima or taking an average. Include concurrent actor overlap and retained/quarantined obligations. Include bootstrap/runtime fixed cost, metadata, safety headroom, and the Guardian ledger itself exactly once. State clearly whether each is part of the charged envelope or a separately reserved fixed baseline; do not double-count or omit it.
6. Bind hard operating limits to real enforcement. For example, use only resource limits/cgroup controls that are actually delegated and proven to apply to the complete admitted process tree. A `memory.max` value or measured cgroup sample alone is not proof that every allocation was admitted before allocation. Verify the hierarchy, child inheritance, no migration escape, kernel accounting model, OOM behavior, and authority to change limits. If the platform does not delegate a necessary control, keep that dimension unadmitted.
7. Every production allocation path must call the canonical reservation issuer before allocation. Prevent bypass through alternate `Buffer`, `ArrayBuffer`, native malloc, SQLite allocation, worker creation, fork/clone, loader, queue, stack, or recovery path. If interception is not comprehensive, disable the untracked operation.
8. Preserve R39 as the sole byte issuer unless an explicit owner-approved architectural change is required. The R40 evaluator calculates and validates the envelope; it must not create a second competing ledger or report bytes reserved when R39 has not issued the obligation.
9. The finite policy may be conservative, but every value must have a derivation and an enforced cap. If a complete bound cannot be built from a source term, constrain that source term at its creation site or refuse that feature before allocation. Do not set `inventoryComplete=1` until the whole admitted surface is covered.

### Workstream D — Integrate R5 local reservation across all ten categories

Target files include:

- `localStorageA40.node.h`
- `scratchReservationA39.node.h`
- `inspectionGuardianA27.node.c`
- `inspectionLeaseA27.node.c`
- `scratchRegistryA30.node.h`
- the real copy/create/write/delete/recovery call sites for all ten categories.

Required changes:

1. Wire `r40_local_init()` into Guardian initialization using a pinned directory/object identity and a real reservation authority. Wire `r40_local_create()` into the production create path. Remove the current unconditional `A40_CREATE_PREFLIGHT` refusal only after the complete reservation and durable journal transaction exists. Do not merely change the reply to ACK.
2. Replace the MAIN/WAL/SHM-only extent path with an explicit ten-category mapping and source-token allowlist. Every create, extend, truncate, rename, link, clone, write, copy, and delete must carry the category, source token, owner epoch, object identity, and reservation generation.
3. Enforce reservation before the first side effect. No `O_CREAT`, `openat`, `mkdirat`, SQLite temp creation, journal write, file extension, reflink/clone, or remote-object operation may happen first. Route unsupported operations through refusal before the syscall.
4. Bound bytes, inodes, directory entries, file count, and metadata separately for every category. `fallocate(FALLOC_FL_KEEP_SIZE)` can reserve local file data extents where the filesystem/device honors it; it does not by itself reserve inode capacity, directory metadata, journal metadata, snapshots, remote COW blocks, replication, or provider capacity. Keep those as separate dimensions.
5. Add a durable namespace transaction journal. Its states must distinguish intent, provider/local reservation, object creation, verified identity, materialization, sync/commit, cleanup intent, local release, provider release, and final release. A crash between any two states must recover to HELD or QUARANTINED, never silently FREE.
6. Implement a single idempotent release protocol. Verify all file descriptors, hard links, mappings, SQLite handles, subprocess references, and recovery references are gone before local release. Verify the local extent is actually released before marking local capacity free. Keep provider capacity retained until an authenticated provider release receipt matches the original reservation identity and quantities.
7. Produce an explicit per-category table with independently derived maximum data bytes, metadata bytes, inodes, directory entries, concurrent object count, provider COW/snapshot/replication multiplier, and release authority. No category may inherit another category's bound.
8. Add tests only as targeted regression fixtures for new logic while coding. The ten-category helper fixture alone is not production integration evidence.

### Workstream E — Establish the external provider reservation authority

Target file:

- `providerReservationA40.node.h`
- Guardian/provider adapter and the actual Replit platform storage integration, if an approved interface exists.

Required changes:

1. Identify the actual provider/service boundary backing the workspace volume in this execution environment. Do not infer provider implementation details from a local mount name or from a public architecture article.
2. Search the platform’s documented APIs and available runtime interfaces for a supported reservation/quota operation and a durable release operation. If such an interface exists, bind the approved endpoint, issuer key, workspace, volume, mount, lease, request nonce, ten-category quantities, expiry, snapshot/COW/replication multiplier, and signed response.
3. A reservation receipt must be signed by the provider authority and bind exact quantities and identity. A local helper-generated JSON record is not a provider receipt. A release receipt must bind the original reservation hash, the released quantities, the provider object/lease identity, and the idempotency key.
4. Public Replit engineering material describes remote block storage through a vhost-user virtio-blk backend and copy-on-write disk forks. This establishes why guest-local `fallocate` is not proof of outer-provider reservation; it does not establish that a customer-facing signed reserve/release API exists. Do not claim one exists unless the actual contract is available in this workspace or from the platform owner.
5. If no supported reserve/release API is available, request the precise platform-side contract from Replit support/platform engineering and keep `OUTER_PROVIDER_RESERVATION=UNKNOWN`. Do not switch RAHAL to another storage vendor, use a fabricated endpoint/key, or call a disk quota a reservation receipt without owner authorization.
6. Until provider reservation and release can be authoritatively proven, any action whose safety depends on provider-level capacity must remain refused and the aggregate obligation retained. Do not falsely close all of R5.

### Workstream F — COW and Mapping closure without repeating the failed probe

Target files include:

- `cowObserverA40.node.h`
- `runtimeActorA40.node.c`
- `runtimeTraceA28.node.c`
- `mappingEvidenceA33.node.ts`
- `runtimeEvidenceA40.node.ts`

Required changes:

1. Do not rerun the unchanged self-process `userfaultfd` probe. The retained `EPERM` result is sufficient to establish that this exact execution context did not grant the requested capability.
2. Integrate the COW observer with the actual target process/mm and the independent tracer/Guardian FD handoff. A self-process-only helper is not enough. Define who owns the UFFD and pagemap FDs, how they are transferred, which mapping ranges they cover, how pages are initially write-protected, how writes are observed/rearmed, and how fork/exec/unmap/remap/mprotect/exit races are handled.
3. Use `PAGEMAP_SCAN` only with the documented UFFD write-protect workflow and explicit supported kernel features. Bind each scan range to the exact mapping generation and mm identity. Treat partial scans, `walk_end` before the requested end, missing regions, swapped pages, huge pages, and unsupported VMA types as incomplete coverage.
4. Prove fork-COW for the exact supported mapping classes. File-backed COW and anonymous fork-COW are distinct. A successful scan of one self-mapping does not prove anonymous fork-COW across all actors.
5. If userfaultfd/pagemap authority remains unavailable, implement a bounded no-COW execution profile: reject fork/clone paths and mapping operations that can create unobservable COW before they execute; allow only a fully identified mapping class whose semantics and lifetime are covered. Do not claim anonymous COW is proven.
6. The final evidence must enumerate each VMA class, backing identity, mapping generation, actor/mm, fork lineage, write-protect state, dirty/write observations, and unobserved intervals. Any gap blocks the relevant operation and prevents full Mapping closure.

## 4. Required production integration map

Before reporting code complete, provide one compact source map that links each of the following to its actual production call site, canonical pre-allocation reservation, enforcement mechanism, and release/destructor:

- Owner process and all child/worker processes
- Guardian and Tracer memory/stack/buffers
- Node/V8 heap, ArrayBuffer, Buffer and external backing stores
- Native addons and all native allocators
- SQLite parser, VDBE, pager cache, temporary files, mappings, and close/finalize
- Descriptor tables, OFDs, SCM_RIGHTS, inherited descriptors, and all clone/fork/exec paths
- Interpreter, DSOs, native addons, module hooks, and Workers
- All VMA types, file-backed/private mappings, anonymous mappings, COW, remap, protection changes, and unmap
- All ten R5 file/object categories and every create/write/extend/rename/delete/recovery site

A source helper that is compiled but never called by the production process is not an integration. A fixture with a synthetic finite manifest is not production policy. A local extent reservation is not provider reservation.

## 5. Scope controls and protected areas

Continue to preserve all P2.12 accepted contracts, schemas, D8/D9A/Sequence A/B decisions, and the U1→U2→U3→U4 LOCKSTEP sequence.

Do not modify Health V9, Health V2, Task #8, Phase 1, Phase 2, or their pinned source/evidence. Do not perform commits, pushes, merges, rebases, resets, reverts, cherry-picks, forced checkouts, branch changes, or any Git history/ref rewrite. Do not modify Main. Do not run migrations, deployments, API/workflow restarts, package installation, environment/configuration changes, or access live databases/R2. Do not weaken seccomp, capabilities, namespaces, privilege boundaries, assertions, refusal logic, or security controls.

Do not silently change RAHAL storage provider architecture. Do not treat RAHAL's Cloudflare R2 distinction as interchangeable with Replit's workspace block-storage backend or a database provider.

## 6. Verification policy — one final U2 acceptance, not another test loop

During implementation, run only changed-file compilation/type checks and the smallest targeted fixture needed to avoid introducing a source defect. Do not rerun unchanged A39/A40.1 test batches or the same kernel capability check if its input and execution authority have not changed.

After all production source paths and matrices are complete, run the mandatory U2 acceptance exactly once against the final source identity. It must cover the real production launcher, real Owner/Broker/Guardian/Tracer/Worker actor graph, actual module and native loading, all admitted descriptor/mapping operations, every production allocation site, all ten local storage categories, journal crash recovery, cleanup/release, and provider reservation/release authority.

The acceptance must be a consequence of completed implementation, not a substitute for it. If a required external capability is unavailable, name the external dependency and show that all dependent operations remain refused before side effects. Do not mark U2 closed when a required dimension is UNKNOWN.

Only after U2 is fully closed may U3 activate. Only after U3 is fully closed may U4 activate. Do not parallelize, speculate, or pre-activate later units.

## 7. Delivery format

Deliver actual source changes, not a plan-only document. Include:

1. Exact changed/added production source files and a concise description of each real call-site integration.
2. A completed, source-hash-bound R3 matrix with no unsupported UNKNOWN silently converted to a number.
3. A completed R5 ten-category local reservation matrix, with data, metadata, inode, entry, namespace/journal, and release dimensions separated.
4. A provider evidence record or a precise platform-side dependency request. Do not fabricate provider authority.
5. Runtime/Mapping/COW evidence that distinguishes verified scope from refused scope.
6. One final U2 acceptance receipt bound to the exact final source identity, or a precise U2 OPEN blocker record if any required evidence is unavailable.
7. Explicit gate state. Never label build success, a fixture, partial evidence, or successful compilation as unit closure.

**Execution instruction:** Start with the production integration gaps identified above. Modify the live project source within the stated authorization boundary. Do not stop after writing another plan or checkpoint summary.
