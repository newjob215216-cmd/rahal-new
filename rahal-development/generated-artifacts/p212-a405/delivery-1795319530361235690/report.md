# A40.5 source implementation — U2 OPEN

Non-empty production source diff: **17 changed/new files**.
Baseline source `b12682fbfbca24a10f042619b8ff128e52578265611e38104e330d27ff90f7b8`.
Final source `626d00f27706564125be2d0eb722f58cac78a76a0f360e0acce12d1d2ec94ddb`; `chore/dev-workspace-auth-hardening` at `493375679a32d2786b49e4634e012e9235d9fe33` preserved.

## Implemented and focused checked
- Exact supplied UFFD header; new RAHAL-owned .c implementation because the handoff .c was absent.
- Device-only UFFD creation, required-feature negotiation, bounded WP registration and once-only owned-FD cleanup.
- Existing observer now uses device creation, bounded event retention, fork/remap/unmap/remove invalidation and quarantine.
- One actual new device attempt returned **ENOENT (2)**. No repeated denied syscall or second device attempt.
- Real Guardian/Owner copy/allocation packets now bind canonical category/path, offsets and exact entry/exit ranges.
- Failed, short, mismatched or overflowing transitions retain intent/charges and quarantine.
- Actual journal/Scratch pins enter a 64-slot native object pool. This is NOT complete metadata reservation.
- One atomic catalog-reader workspace replaces reader heap allocation; competing/repeated loads refuse.
- Same-engine VFS wrapper covers open/write/truncate/sync/delete, locking, SHM methods and bounded file slots.
- Raw parent-file/VFS pointers, arbitrary file-control paths, anonymous temporary files and xFetch mappings refuse.
- VFS registration uses the actual SQLite extension API table, no second SQLite library/engine/connection.
- The registered VFS image is process-resident using SQLite's permanent-load contract; it is not falsely freed at Database close.
- Actual pinned Node addon loading and pinned SQLite 3.54.0/Source-ID reader loading used disposable file-backed fixtures.

## Explicitly unfinished
The private VFS Guardian host is not installed and the actual production connection is not yet selected through it.
Selecting the wrapper without that authority refuses; this is not successful R5 workflow qualification.
The physical-object pool does not reserve future filesystem metadata or replace missing reserve/verify callbacks.
All 839 original sites remain semantically OPEN; fixed new arenas do not supply Node/V8/SQLite/libc/kernel maxima.
All ten categories still require positive production lifecycle and real local/provider reference-closure evidence.
Actual Owner/Broker/Worker/loader/OFD/mapping integration and memory-COW proof remain OPEN.
The retained mapping mismatch remains refused. No library device normalization was introduced.
Real external provider reservation/release stays UNKNOWN; no client, key, receipt or local-to-remote equivalence was fabricated.

## Evidence boundaries
Focused results are not mandatory integrated acceptance or unit closure.
U1 UNIT CLOSED; U2 OPEN; U3/U4 NOT ACTIVATED.
applicationAdmission=CLOSED; nativeMaterialization=REFUSED; capacityStatus=NOT_RESERVED; accounting.complete=false.
The first focused receipt binds its own earlier exact source; the latest receipt binds the final source above.
The earlier device result is retained, not rerun. Synthetic C event/VFS fixtures test component transitions only,
not real kernel events, provider receipts, useful production workflows or acceptance.
R3/R5/runtime matrices are populated with current source hashes and explicit remaining obligations.
Catalog matrices are historical evidence, retained byte-for-byte, not new acceptance.

## Preservation
All 4,256 protected files, 113 Health pins, 8,293 historical files and 103 A403 retained files matched.
Current source edits are intentionally uncommitted; the working tree is not clean.
No commit/push/history mutation, configuration/dependency/env change, restart, deployment, migration,
Main promotion, live database/R2 access, cgroup or host-policy change occurred.
Prepared support material is retained, not represented as submitted.

The full unified diff includes every untracked new source file as well as tracked modifications.
The ZIP includes the complete current source set, both focused input snapshots/receipts/logs/builds,
Owner handoff, populated matrices, manifests and the exact historical A404 archive.
This delivery is actual source progress, **not completion of the requested end-to-end implementation**.
