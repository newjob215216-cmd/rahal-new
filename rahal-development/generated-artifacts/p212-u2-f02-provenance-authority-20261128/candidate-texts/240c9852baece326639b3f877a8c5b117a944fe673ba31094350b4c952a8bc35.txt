# A40.5 upstream and kernel adoption register

Purpose: identify supported implementation paths for the actual A40.4 blockers. These references guide RAHAL-owned integration. They are not proof that the current Replit workspace exposes every capability, and they are not permission to copy unreviewed code into production.

## 1. `/dev/userfaultfd` device route

Official Linux documentation describes a second way to create a userfaultfd: open `/dev/userfaultfd` and issue `USERFAULTFD_IOC_NEW`. Access is controlled by ordinary filesystem permissions. This differs from retrying the denied `userfaultfd(2)` syscall and does not require changing `vm.unprivileged_userfaultfd` or adding `CAP_SYS_PTRACE`.

- Kernel docs: https://www.kernel.org/doc/html/latest/admin-guide/mm/userfaultfd.html
- Kernel implementation: https://github.com/torvalds/linux/blob/master/mm/userfaultfd.c
- UAPI: https://github.com/torvalds/linux/blob/master/include/uapi/linux/userfaultfd.h
- UAPI structure reference (commit-pinned mirror): https://code.googlesource.com/linux/torvalds/linux/+/26ba1bf310f0ed43f249a93d0cf8a93675cd8ae8/include/uapi/linux/userfaultfd.h

A40.5 supplies `native/cowUffdDeviceA405.node.c/.h` to open the device, request the required UFFD API features, register a write-protect range and arm write protection. The helper compiles with strict GCC warnings in this handoff environment. Its compile is not a runtime permission result, and it does not itself prove fork-COW coverage.

The integrated observer must receive and bind fork/remap/unmap events, track parent/child address-space lineage, use the supported write-protect workflow and correlate a controlled private-anonymous fork/write scenario. Do not use `PAGEMAP_SCAN` alone as COW proof.

`PAGE_IS_WRITTEN` is defined for UFFD write-protect-enabled ranges. The documented workflow requires `UFFD_FEATURE_WP_ASYNC`, `UFFD_FEATURE_WP_UNPOPULATED`, registering the range in WP mode and write-protecting it before scanning.

- Kernel pagemap docs: https://www.kernel.org/doc/html/latest/admin-guide/mm/pagemap.html
- PAGEMAP_SCAN man page: https://man7.org/linux/man-pages/man2/PAGEMAP_SCAN.2const.html

## 2. OverlayFS and VMA/file device mismatch

Linux OverlayFS exposes hybrid identity behavior. Depending on upper/lower layers and `xino` configuration, `st_dev` and `st_ino` can differ or change compared with ordinary filesystem assumptions. This makes overlay-layer identity a possible explanation for a device discrepancy; it does not prove the A40.4 `0:122` versus `0:114` mismatch is harmless.

- Official OverlayFS docs: https://docs.kernel.org/filesystems/overlayfs.html
- Kernel source mirror: https://github.com/torvalds/linux/blob/master/Documentation/filesystems/overlayfs.rst

Do not normalize device IDs. Inspect actual mountinfo and overlay configuration, then bind a mapping to the exact successful exec/mmap event and pinned descriptor generation. If that causal chain is incomplete, preserve UNKNOWN/refusal.

## 3. cgroup v2 resource ceiling

The Linux cgroup v2 documentation describes `memory.max` as the primary memory hard limit, with OOM behavior when usage reaches the limit and some circumstances where usage may temporarily exceed it. Use only an already-existing finite hierarchy; do not create or edit cgroups. A cgroup ceiling is defense in depth and must cover the entire actor tree. It does not replace predictive R3 reservations or per-site semantic bounds.

- Official kernel documentation: https://docs.kernel.org/admin-guide/cgroup-v2.html

## 4. Node 26.13.0 and same-connection SQLite extension loading

The pinned Node 26.13.0 `node:sqlite` API documents `Database.loadExtension(path, entryPoint)`, wrapping `sqlite3_load_extension()` on that Database connection. `allowExtension` must be enabled at Database construction, and `enableLoadExtension(false)` can disable future loads. The extension callback receives the SQLite connection handle through the standard SQLite loadable-extension contract.

- Node 26.13.0 SQLite API: https://nodejs.org/api/sqlite.html
- `database.loadExtension`: https://nodejs.org/api/sqlite.html#databaseloadextensionpath-entrypoint
- SQLite loadable extensions: https://www.sqlite.org/loadext.html

Keep this exact target-connection mechanism separate from any VFS registration bootstrap. Do not use a second SQLite engine or private Node/V8 offsets.

## 5. SQLite VFS

A custom VFS subclasses `sqlite3_vfs`, `sqlite3_file` and `sqlite3_io_methods`. The file I/O contract includes read/write/truncate/sync/size/lock operations. WAL requires the shared-memory methods `xShmMap`, `xShmLock`, `xShmBarrier` and `xShmUnmap` when the selected locking mode uses the wal-index.

- SQLite VFS: https://sqlite.org/vfs.html
- `sqlite3_vfs`: https://www.sqlite.org/c3ref/vfs.html
- `sqlite3_io_methods`: https://www.sqlite.org/c3ref/io_methods.html
- WAL shared memory: https://www.sqlite.org/wal.html

A40.5 directs a wrapper around the exact Node-bundled SQLite VFS, with reservation checks before create/growth/truncate and full WAL shared-memory handling. Never link a separate SQLite build. Any bootstrap connection used solely to register the VFS must be reconciled with the accepted no-second-engine/no-second-authority-database contract; it is not application data or acceptance evidence. All required qualification remains file-backed.

## 6. Replit provider contract

A40.4 did not establish a supported public endpoint, trust key, per-workspace volume binding or signed reservation/release receipt. That is not proof that a private platform contract does not exist. The A40.4 `support-request.md` is the appropriate request for the official protocol, trust provenance, workspace-volume mapping, category quotas, COW/replication amplification, idempotency, release and physical reclamation semantics.

Do not infer provider reservation from guest `fallocate`, a local file pool, VM disk, cgroup ceiling or local digest.

## 7. Adoption rule

Do not copy code from floating `master`/`main` or add test frameworks as production dependencies. If any upstream source is copied or adapted, record immutable commit, license, exact file path, SHA-256, attribution and the RAHAL requirement served. Prefer translating the kernel/API contract into small RAHAL-owned components, as done for the supplied UFFD device helper.
