# A39.1 Code starter and source map

This companion is an implementation brief for Replit. It does not replace the master directive or the accepted P2.12 contracts.

## 1. New same-connection route for U3

The prior blocker was that the Node-API addon could identify a JavaScript `Database` object but could not safely obtain Node's private `sqlite3*`. The public Node SQLite extension loader offers a supported route worth implementing first.

Node's `Database.loadExtension(path, entryPoint)` calls `sqlite3_load_extension()` on that existing Database connection. SQLite calls the selected extension initializer with the exact `sqlite3*` connection and its extension API table. The existing RAHAL A28 authority extension already follows that SQLite loadable-extension pattern.

The strongest candidate is one canonical ELF shared object that contains both:

- the Node-API module initializer and private native host methods; and
- the SQLite extension initializer that receives the exact SQLite connection handle.

Load the same canonical file through Node `require()` and through `Database.loadExtension()`. On the normal POSIX dynamic-loader path, opening the same shared object again through `dlopen()` returns the same loaded object handle. Replit must still prove this in the exact Node 26.13.0 runtime with a DSO-global one-use handshake. If the same module-global state is not shared, the extension load must refuse. The fallback is to compile the trusted native host implementation directly into the SQLite extension object and keep all authority operations in that extension.

### Bootstrap shape for the implementation

```ts
import { Database } from 'node:sqlite';
import { createRequire } from 'node:module';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, realpathSync, statSync } from 'node:fs';

interface NativeBridgeA39 {
  armSqliteExtensionLoad(nonce: Uint8Array, artifactDigest: string): void;
  finishSqliteExtensionLoad(nonce: Uint8Array): object;
  abortSqliteExtensionLoad(nonce: Uint8Array): void;
  invalidateConnection(connection: object): void;
}

function verifyNativeArtifact(path: string, expectedSha256: string): string {
  const canonical = realpathSync(path);
  const st = statSync(canonical);
  if (!st.isFile()) throw new Error('A39_NATIVE_ARTIFACT_NOT_REGULAR');
  const actual = createHash('sha256').update(readFileSync(canonical)).digest('hex');
  if (actual !== expectedSha256) throw new Error('A39_NATIVE_ARTIFACT_HASH_MISMATCH');
  return canonical;
}

export function openGuardedConnectionA39(
  databasePath: string,
  nativeArtifactPath: string,
  expectedSha256: string,
): { database: InstanceType<typeof Database>; connection: object } {
  const artifact = verifyNativeArtifact(nativeArtifactPath, expectedSha256);
  const requireFromArtifact = createRequire(artifact);
  const native = requireFromArtifact(artifact) as NativeBridgeA39;
  const nonce = randomBytes(32);
  const database = new Database(databasePath, {
    defensive: true,
    allowExtension: true,
  });

  try {
    // One-use native handshake. The SQLite extension initializer must consume
    // this exact nonce and bind the sqlite3* it receives from SQLite.
    native.armSqliteExtensionLoad(nonce, expectedSha256);
    database.loadExtension(artifact, 'sqlite3_rahal39_authority_init');
    database.enableLoadExtension(false);
    const connection = native.finishSqliteExtensionLoad(nonce);
    if (!connection) throw new Error('A39_NATIVE_CONNECTION_NOT_BOUND');
    return { database, connection };
  } catch (error) {
    try { database.enableLoadExtension(false); } catch { /* close below */ }
    native.abortSqliteExtensionLoad(nonce);
    try { database.close(); } catch { /* quarantine; never infer release */ }
    throw error;
  }
}
```

This is intentionally a bootstrap shape, not a complete authority implementation. Replit must implement the N-API bridge methods and SQLite extension entry point in native source, bind the real `Rahal28TrustedHost` equivalent, and verify the exact connection/runtime binding. Do not merely paste this TypeScript and call U3 complete.

Mandatory details:

1. The compiled object must not embed or link a second SQLite engine. It must use the `sqlite3_api_routines` table supplied by the actual `node:sqlite` connection's extension loader.
2. The extension initializer must verify SQLite 3.54.0 and the exact pinned source ID.
3. The N-API side must expose an opaque native `Connection` capability backed by the exact `sqlite3*` obtained in the extension initializer. Do not use `Database` JS object identity as the native authority proof.
4. Use a one-use random 256-bit handshake that is held in native module state, consumed exactly once, and erased on success/failure. It is a loader-binding nonce, not an authorization token for a database operation.
5. Use the same canonical absolute path, exact SHA-256, and file identity for both loader calls. Protect the artifact path against replacement between hash verification and load.
6. Immediately disable extension loading after the one approved extension loads. If any part fails, close and quarantine the connection.
7. Do not call JavaScript `Database.setAuthorizer()` after the native extension installs its authorizer.
8. The native host must load the canonical plan and verify post-state from trusted Core state. A successful extension load alone is not authority.
9. The commit hook must not re-enter SQLite. Validate post-state before COMMIT; the commit hook only approves or vetoes the pre-established native phase.
10. The same shared-object handshake must be proven. If the platform loads a second copy or isolates loader namespaces, fail closed and use the fallback of linking trusted host implementation directly into the extension object.

## 2. Proposed source map

Reconcile these locations against the live A38.1 tree before editing. Names below are suggested new modules; merge into an existing current module when that is cleaner and preserves the existing source contract.

| Current source area | A39.1 implementation destination | Result required |
|---|---|---|
| `runtimeTraceA28.node.c` / inspection trace family | `runtimeSupervisorA39.node.c/.h` | Child-before-exec ptrace supervisor; per-thread syscall/event state machine |
| `inspectionMappingA27.node.c`, `mappingEvidenceA33.node.ts` | `runtimeLineageA39.node.ts` | Causal FD/VMA/COW graph with unknown/refusal propagation |
| `inspectionBrokerA27.node.h`, `inspectionGuardianA27.node.c` | Guardian/Broker A39 integration | Actual descriptor transfer, monotonic progress, confirmed close, quarantine |
| `resourceProofA34.node.ts` | `resourceAdmissionA39.node.ts/.c` | Aggregate maximum-live reservations and cgroup binding where delegated |
| `scratchRegistryA30.node.h`, scratch cleanup/progress files | `scratchReservationA39.node.c/.h` | Aggregate reservation across all 10 R5 terms; confirmed release only |
| `catalogLimitsA38.node.h`, `catalogReaderA28.node.c` | Existing A38 modules plus A39 native integration | Preserve 11 limits and pre-materialization boundaries |
| `authorityA28.node.c/.h` | `authorityA39` extension/host | Same SQLite connection authorizer, hooks, exact Core host callbacks |
| `connectionHostA29.node.c` | `connectionBridgeA39.node.c` | Node-API + SQLite extension shared-object bridge; opaque native connection |
| `privateConnectionA29.node.ts` | `privateConnectionA39.node.ts` | Private Database/Statement lifecycle, no direct DML or external handle escape |
| `operationLoaderA28`, `operationRegistryA29`, repository loaders | `authorityHostA39` native loader integration | Native independent plan loading and post-state verification |
| `guardCatalog.node.ts`, `guardSpecification.node.ts`, A38 guard-phase artifacts | U3 guard installer | Final approved guard dispositions and G1–G10 installation |
| U4 qualification runner | `u4FileRunnerA39` | Two file-backed owners, crash/failure/recovery matrix and independent observer |

## 3. Runtime/Mapping implementation contract

Use an owned child from before exec. Track each thread separately. Maintain explicit syscall entry/exit pairing and event-message handling. Use the kernel's fork/vfork/clone/exec trace events. The graph must account for descriptor-producing, duplicating, transferring, closing, inheriting, and mapping syscalls.

At a successful `openat/openat2`, `socket`, `memfd_create`, `pipe`, `dup*`, `fcntl(F_DUPFD*)`, SCM_RIGHTS receive, or inheritance event, record the returned descriptor and exact parent edge. A failed or unpaired syscall cannot create an identity node.

For a successful mmap, record the entry arguments and returned address, attach it to the exact descriptor lineage, then verify the region in `/proc/<pid>/maps`/`smaps` and statx identity of the pinned backing descriptor. Record MAP_PRIVATE/MAP_SHARED and every remap/protection/unmap. Do not require `map_files` if the causal proof is complete, but do not claim identity using pathname equality.

A missed thread, missed clone, unknown descriptor creation route, uncontrolled task, or unobserved writable mapping must invalidate the graph and refuse the operation.

## 4. R3 implementation contract

Create a single resource budget that includes every phase, actor, live buffer, copy, parser value, native structure, SQLite allocation class, mapping, trace queue, and retained uncertainty state. Charge before allocation. Release only after confirmed destruction. Keep unknown capacities unknown.

Use delegated cgroup v2 only if already available. Create a dedicated leaf inside the delegated subtree, place the complete engine process tree there before work begins, set/read back `memory.max`, `memory.swap.max`, `memory.oom.group`, `pids.max`, and capture `memory.peak`, `memory.current`, and `memory.events`. Treat cgroup OOM as a quarantined failure, not as normal backpressure.

The cgroup is aggregate enforcement, not the sole proof of the predictive maximum. The complete R3 formula must fit below the configured ceiling with explicit headroom and all overlap accounted for. If the cgroup hierarchy is not delegated, do not invent global limits or claim R3 closure.

## 5. R5 implementation contract

Keep a single aggregate quota for MAIN/WAL/SHM/SQLiteTemp/WorkerFiles/Scratch/Registry/CleanupJournal/RecoveryMetadata/OtherBoundedArtifacts. Include block rounding, extents, inodes, directory entries, metadata, CoW, backup, recovery, quarantine, and peak overlap.

Reserve actual file ranges before writes using `posix_fallocate()` or `fallocate(FALLOC_FL_KEEP_SIZE)` where supported. Consider `FALLOC_FL_UNSHARE_RANGE` for CoW extents only when supported and verified on the actual filesystem. Pin file descriptors and use directory-relative operations. Use parent-directory fsync for namespace durability. A successful preallocation is limited to the filesystem layer on which the call succeeds.

A Replit guest/remote-disk boundary must remain explicit. The public architecture article describes remote block storage and CoW but is not a per-workspace quota receipt. Do not equate guest preallocation with provider-side physical reservation.

## 6. Use the upstreams by purpose

| Upstream | Use | Do not do |
|---|---|---|
| CRIU | Process tree, FD, VMA, COW lineage design | Do not import privileged parasite injection or checkpoint/restore |
| LTP | Syscall semantics and regression patterns | Do not treat LTP as RAHAL acceptance |
| xfstests | Filesystem/Quota/ENOSPC cases | Do not run destructive/root-only tests on live workspace |
| CrashMonkey/Ace | Bounded crash point design | Do not claim power-loss proof from SIGKILL |
| libfiu | Deterministic syscall/I/O fault injection in disposable harness | Do not preload into production |
| QEMU | Full guest model if existing environment supports it | Do not repeat unavailable installs or confuse user-mode and system emulation |
| Node SQLite loadExtension | Same-connection extension initializer | Do not use private V8/Node handle extraction |

Resolve each upstream to a full immutable commit SHA and review its license before any code is copied. Do not use moving branch tips in the build.
