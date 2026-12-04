# U2 portable native qualification preparation kit

This is **preparation and capability preflight**, not a completed U2 qualification
runner. It must not report U2 acceptance. U1 remains CLOSED; U2 OPEN; U3/U4 NOT
ACTIVATED. Application admission is CLOSED, materialization REFUSED and capacity
NOT RESERVED.

## External VM

Use a disposable, standard Ubuntu 24.04 **VM**, not a container-hosted slim runner.
A standard GitHub-hosted `ubuntu-24.04` runner is only a candidate. No workflow is
installed, submitted or run by this kit. No credentials are needed for preflight.

Extract this kit into a new directory on that VM. With its system Python 3 and C
compiler available, run:

    python3 scripts/p212/vm-preflight-a33.py

The script checks every exported source/fixture hash before building or probing.
It records the image, kernel, architecture, mount table, namespaces, UID/GID,
seccomp, capabilities, Yama, exact commands, PIDs, ptrace events and exits in
`generated-artifacts/p212-a33-external-preflight/`. Its receipt explicitly says
EXTERNAL_VM_NOT_REPLIT. It neither changes security policy nor elevates privilege.
The probe requires owned-child SEIZE, interrupt/stop, pidfd_getfd and kcmp. Do not
run the full native tracer if any capability fails. A successful capability
probe does not qualify mapping, loader, FD or mmspace closure.

## Owner-corrected executable and support identities

A33 requires Node executable digest:
`adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0`.

The signed official v26.13.0 Linux x64 `.tar.xz` with the exact approved archive
digest extracts to executable digest:
`0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.

The Owner subsequently selected “Approve verified official executable.” Further
recovery therefore uses the verified official executable digest beginning
`0adde40d`. The previous A33 literal and its refused receipts remain historical
evidence, not a current executable approval requirement.

The subsequent Owner decision corrected A33's support digest to the final
Frozen Specification's existing canonical identity, not a different library:

- `/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1`
- `39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`

See `owner-canonical-support-correction.md` for the full decision and restrictions.
Recovery verifies both identities with Python hashlib and coreutils sha256sum
before Node execution. The support directory is passed only in the individual
qualification command's `LD_LIBRARY_PATH`; no global configuration changes.
The probe records actual loaded support mappings and checks both hashes again.
Historical receipts remain unchanged; only new receipts describe new outcomes.

The official headers archive verifies separately. Building the address addon
with these headers and loading it in Node 22 for focused primitive regression
is not successful approved-Node compatibility qualification. Do not infer
SQLite 3.54.0 or its Source ID from an archive name; those runtime observations
must be observed under the exact verified executable/support pair. Even a
successful compatibility receipt is not full runtime closure or U2 acceptance.

## Accepted acceptance matrix — none may be omitted/skipped

`acceptance-matrix.json` in this kit binds the complete mandatory category list,
its current state and exact source manifest. It is not a list of passing tests.
Full acceptance still requires:

- Physical catalog: all objects, ordered columns, generated expressions,
  CHECKs, indexes/autoindexes, foreign-key actions/timing and physical triggers.
- Bounded private Scratch before materialization; real file-backed MAIN/WAL/SHM
  reconstruction and original-source immutability.
- Pre-exec actual native tracing: mapping syscall entry/exit, exact original FD
  pin, resulting VMA, all task/FD/mmspace lineage and creation/exit/exec races.
- Approved Node, SQLite version/Source ID and N-API load under that exact Node.
- Source-derived whole-engine preventive memory and filesystem-specific disk
  reservation, including every simultaneous overhead/recovery obligation.
- Actual Owner/Early Guardian/broker lifecycle, registration, partial copy,
  interruption, refusal, quarantine, authorized recovery and physical release.
- All required positive/negative/boundary/concurrency tests, one final source
  identity, zero required skips and no substitute runtime.

## R4 coverage retained, not promoted to closure

The retained x86_64 tracer handles relevant mmap/mremap/munmap/mprotect/
pkey_mprotect stops, open/openat/openat2, close/close_range, dup/dup2/dup3,
fcntl duplication, FD-array producers, SCM_RIGHTS observation, execve/
execveat and clone/clone3/fork/vfork lineage. Other architecture variants
are refused, not inferred supported. io_uring syscalls are suppressed only in
the disposable traced target; this is not a host setting change.

Openat2 pointer-consumption isolation, exact clone3/SCM_RIGHTS kernel transfer
proof, pre-Owner interpreter mappings, source-loaded JS/TS, late helpers,
private COW/dirty relocations, immutable backing, device/inode translation,
VMA permission/lifetime transitions and whole-actor loader closure remain open.
The A33 collector validator rejects disconnected/replayed entry/exit/VMA
relationships and records descriptor/VMA mismatches separately. It does not
make the native observer or loader complete. `runtimeClosureComplete=false`
remains unconditional.

## Runtime security update — separate Owner decision

Upstream marks v26.13.1 (2026-11-11) a security release and its changelog includes
SQLite 3.54.1. It is not silently substituted for the exact U2 qualification
baseline. Before production runtime selection, the Owner must approve a
runtime update and requalification decision. This kit recommends neither
deploying the pinned older release nor deploying anything now.

Sources:
https://nodejs.org/en/blog/release/v26.13.1
https://nodejs.org/en/blog/vulnerability/november-2026-security-releases

## Limits of current receipts

The 49 isolated source regressions and 10 A33 source tests use Node 22.23.5.
The retained 22/22 cleanup receipt exercises the actual native controller in
a fixture, not whole Owner/Guardian or live SQLite sidecar lifecycle. Its exact
cleanup C source and controller/header dependencies were preserved, so those
cases were not repeated without a source reason.
The old real ENOSPC result applies solely to its private 1 MiB tmpfs. A33's new
reservation checks were tested with small registered files on the actual
fixture filesystem, without filling it or creating another namespace.
