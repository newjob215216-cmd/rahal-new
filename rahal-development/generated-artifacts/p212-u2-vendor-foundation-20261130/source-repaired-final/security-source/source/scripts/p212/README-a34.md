# A34 — isolated U2 source wave

No API/application entry point invokes these build/diagnostic tools. No
production runtime, database, migration, deployment or admission is selected.
U1 remains CLOSED; U2 OPEN; U3/U4 NOT ACTIVATED. Application admission CLOSED,
native materialization REFUSED, capacity NOT_RESERVED, accounting incomplete.

## Actual source changes

* The real Owner's retained `pwrite64` interposer asks the Guardian to persist a
  registered-descriptor copy intent **before** writing. It reports the actual
  partial result or errno afterward. Guardian checks identity, ordered ranges
  and source-sized coverage; complete-copy digest checks remain mandatory.
  Path text selects diagnostic messages only; it never authorizes cleanup.
  `posix_fallocate`/`posix_fallocate64` are also journaled before/after the real
  call; failed allocation records errno/uncertainty, and copy cannot precede
  successful source-sized allocation. This is not a quota/CoW guarantee.
* Private SCM message and scratch-registry ABI were extended. Registry version
  is now **2**. Old version-1 records are refused, not upgraded or reinterpreted.
  Durable copy, close uncertainty, cleaning, quarantine and release states
  retain existing source-continuity, worker reap and physical-unlink checks.
* This does not prove coverage of every write syscall, SHM mutation, checkpoint
  or actor-failure path. Unobserved writes cannot manufacture copy coverage.
  Full real Owner/Guardian lifecycle acceptance is deferred.
* Native memory-entry events now carry actual tracer mmspace/fdtable/epoch.
  Receipt validation tracks file-backed interval splits, unmap, fixed
  replacement and requested protection changes per mmspace. Failed calls do
  not release intervals. mremap, COW, anonymous allocations and missing
  post-protection validation remain explicitly unproved.
* The physical reader checks 63 schema objects: nine tables, 54 indexes
  (46 explicit + eight PK autoindexes), zero U2 triggers/views. Existing exact
  definitions, generated columns, CHECKs, FK actions/timing and comparator are
  retained. This count check is not a successful file-backed observation.
* Native-frame receipt checks bind frames to rows + 86 projections and cap
  cells by the source-derived maximum width eight.
* The binary receiver now enforces 32,768-byte cells, 65,536-byte rows and
  262,144-byte complete wire before decoding/receiver allocation. Its old
  missing cell bound was found by the new limit-plus-one case.
* R3/R5 matrices expose real local lifetimes/overlap and all ten disk terms.
  Native layout helpers measure compiler-derived **static payload only**.
  Global instance counts, allocator overhead, quotas/CoW and whole-engine
  maxima remain null. The unconditional memory-admission refusal remains.

## Tools and source binding

* `mapping-forensic-a34.py/.c`: one same-FD read-only mmap control, path and FD
  statx/mount IDs, loader maps, one map_files readlink, dual-tool runtime hashes.
  Modern-kernel unexplained mismatches remain UNKNOWN; no pathname/hash waiver.
* `runtime-snapshot-a34.mjs` and `executed-images-a34.py`: actual isolated Node
  image/ELF/PT_LOAD/build-ID/smaps ledger, supplementary and explicitly
  posthoc. No claim that Owner/Guardian/Worker were traced or COW closed.
* `prepare-sqlite-sdk-a34.py`: extracts matching SQLite 3.54.0 headers from
  source archive `263f639e…27fa2e`, selected by the preserved authenticated
  Node release manifest. No installation, package/configuration change or
  system-SQLite substitution.
* `build-check-a34.mjs`: targeted compiler/link/type/parse and directly
  affected source checks; filtered child environment, command-scoped support
  path, approved runtime hashes before/after. Nonzero/incomplete checks fail.
* `native-layout-a34.c`, `progress-build-a34.c`, `source-check-a34.ts`:
  narrow new-source checks only. No existing acceptance test was modified.
* `export-matrices-a34.ts`: expected catalog/guards, resource lifetimes, native
  layout receipt and /tmp parent metadata, never a database connection.
* `external-build-a34.py`/`capabilities-a34.c`: source-manifest-bound Ubuntu
  24.04 x64 VM runner. VM/capability/runtime mismatch stops before build or
  qualification. No privilege or security-policy changes. Only compile this
  capability probe in Replit; do not execute another unchanged ptrace probe.
  External runtime/SDK/dependency provisioning remains separate. Full native
  tracing capability and integrated qualification are not asserted by the
  subset preflight or successful build.

All generated outputs belong under ignored `generated-artifacts/p212-a34`.
The exported source package includes full changed files, a unified patch and
the complete expanded source identity for review. Prior A28/A29/A30/A33
receipts and the historical specification fixture must remain unchanged.
