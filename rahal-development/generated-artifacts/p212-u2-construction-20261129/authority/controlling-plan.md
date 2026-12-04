# RAHAL P2.12 U2 — Local Gaps and Execution Start

Date: 2026-11-28

## Decision

Cancel the former four-workstream Task Board dispatch. Work sequentially in the current Main Version development workspace, one source-writing task at a time. Preserve the production boundary and U1 → U2 → U3 → U4 order. No production deployment, migration, or U3/U4 activation.

## Latest concrete source work to retain

### 1. 2026-11-28 authorized catalog / Inspector increment

Reported workspace HEAD: `b47a7d4fcd8fb4a3c8041f07ec7f08e23431b2e5` (historical report identity; not a substitute for a fresh live HEAD).

Actual helper: `artifacts/rahal/lib/rawEvidence/persistence/catalogColumnAttributes.node.ts::catalogColumnAttributes`.

It prevents `IS NOT NULL` predicates embedded in a stored generated expression from being misread as a column-level NOT NULL constraint. Both structural and bounded catalog comparators consume the adapter. The actual file-backed fixture suite checked 9 tables, 46 explicit indexes, 8 autoindexes and 39 FK relationships, plus selected missing-index, extra-object, header, FK-timing and cleanup-failure cases.

Reported evidence: 16 helper/catalog pure tests, 2 current Guard-view tests, 2 bounded comparator parity tests, and 6 file-backed fixtures passed; strict scoped TypeScript had zero diagnostics. The fixture batch ran on Node 26.13.0 / SQLite 3.54.0 with recorded executable and support-library hashes. It was fixture evidence only, not trusted Inspector/production admission or full R5 acceptance.

### 2. Row-reader cleanup increments already delivered

The row-reader cleanup, reentrant lifecycle follow-up, and exact SQLite error-equivalence changes already have source/evidence packages. Reuse only where current hashes still match. Do not repeat the work or promote callback-stub tests into SQLite runtime proof.

### 3. R3 trace applied by Owner

Verify the two applied files against their package hashes:
- `scripts/p212/guard-test-trace.node.ts` — `fb80f79ff30491abffa9c120d4bb63e5b128eb28ab9b410b1f0ab2804bb9c110`
- `scripts/p212/guard-test-trace.node.test.ts` — `c31163ae3d97e661b34fbf0ceffec2dcf6f6ce91663ac4c8311bb8ad92b01d02`

Do not repeat R3 generation/tests if present and unchanged. R3 remains open for exact Owner approvals and the Permit DELETE source/oracle name conflict. Trace coverage is not physical SQL enforcement.

## Remaining local implementation gaps

### L1 — Whole-engine semantic resource model / A22

- Bind reachable source allocation sites to producer, actor, multiplicity, maximum payload, lifetime, overlap, first-effect admission and destructor/cleanup retainer.
- Continue from the real CatalogArena / row-decoding path using `resourceProofA33.node.ts`, `resourceProofA34.node.ts`, `resourceCatalogProofA34.node.ts`, `inspectionMemory.node.ts`, `inspectionBudget.node.ts`, `sourcePolicyA40.node.h`, catalog acquisition/reader paths and the maintained allocation inventory.
- Test stale source bindings, wrong producer binding, missing pre-effect admission, maximum simultaneous live bytes, teardown overlap and the rule that UNKNOWN remains non-admissible.
- Inventory counts (1,022 current / 1,081 union in A40.22; later discovery counts differ) are not semantic completion. Do not convert unknown runtime/kernel/allocator costs to zero. Keep canonical A22 refusal until the entire required maximum-live ledger is proven.

### L2 — Ten storage-category lifecycle integration

Current source matrices identify incomplete producer/callback/lifecycle/cleanup/recovery/terminal disposition for MAIN, WAL, SHM, SQLiteTemp, WorkerFiles, Scratch, Registry, CleanupJournal, RecoveryMetadata and Other. Scratch/Registry/CleanupJournal have only a bootstrap subset in the A40.22 report. MAIN/WAL/SHM and other categories are not end-to-end complete.

For each category bind the actual caller, identity (epoch/namespace/generation/object/inode/mount), R39 reservation, first effect, exact holder set, close/cleanup, owner-death recovery and terminal disposition. No synthetic producer. WorkerFiles/Other remain deny-only until a real producer and authority are evidenced.

### L3 — Metadata pool and temporary aliases

A40.22 implemented a real but limited bootstrap subset: five bootstrap holds, four journal files preallocated/pinned/identity-checked, and a Scratch directory plan consumed after durable DIRECTORY_INTENT. Remaining local work: all dynamic metadata object pools, parent-child temp aliases, exact per-object identity, owner-death/cold recovery, complete cleanup and independent terminal reuse proof. A bootstrap subset is not a complete pool.

### L4 — SHM and all-holder lifecycle

Retain the A40.21/A40.22 SHM callback and backing-selection fixes if current hashes prove them present. Still need complete metadata settlement, exact backing-object mapping/COW identity, all-holder release proof across Owner/Guardian/Worker/Broker/descriptors/OFDs/VMAs/SQLite/loader, and terminal reclamation. Never erase charges when descriptors close; never treat local retirement as provider release.

### L5 — Trusted Inspector / Owner / Guardian / Worker composition

The production opener refusal in `privateConnectionA29.node.ts` remains intentional. The R4 actual-inspection path was fixture-bound. Remaining local work: a real source-root/MAIN/WAL/SHM identity chain, authenticated one-use capability, trusted Guardian-launched Inspector/Worker, role-specific sessions and descriptor custody, exact close/reap, and source/resource/catalog/profile/namespace proof before admission consumption. Build source and pure tests without launching positive production actors or opening SQLite through the refused production path.

### L6 — Same-engine Backup and Scratch

The existing `storeOwnership.node.ts` route is not yet the required dual-handle flow. Complete the original read-only MAIN handle plus separately authorized writable Scratch handle, coherent Backup, page/byte/checkpoint consistency, effective profile and limit readback, Scratch identity/registry and cleanup. Fixture-only preparation can proceed, but must not be represented as a production trusted handoff.

### L7 — R5 remaining physical catalog acceptance

Reuse the 9/46/8/39 baseline and six deferred relationship evidence when current hashes/runtime bindings match. The 6 new file-backed fixtures already cover baseline comparison and selected negatives. Remaining local tests from the R5 acceptance matrix:
- V1/legacy/incompatible-file refusal with original bytes AND device/inode/size/mode/mtime/ctime preserved.
- Every relationship-specific negative and recovery edge; real deferred FK COMMIT failure/rollback/retry with `defer_foreign_keys=0` and FK enforcement retained.
- Full ordered columns, generated expressions, CHECK SQL, explicit indexes, autoindexes, index_xinfo, every FK tuple/action/timing, catalog metadata.
- Profile/SQLite-limit readback before query/materialization, WAL/Scratch cleanup after success and failure, exact owned-object cleanup.
- Do not finalize physical Guard equality before R3 exact Owner decisions; do not claim trusted source/Scratch acceptance before R4.

### L8 — Final R3 acceptance

The 76-candidate trace and canonical register exist. Remaining: exact G1–G10 definition/disposition approvals, the 75 missing approvals, and resolution of the Permit DELETE name conflict. Keep `operationallyAccepted=false`; no Guard install or U3 SQL enforcement.

### L9 — Current Head / Genesis / Recovery control plane

Owner-approved architecture now requires independent append-only evidence, authoritative Current Head, monotonic generation/sequence, atomic CAS and anti-rollback. First inspect the existing trusted control plane and produce the smallest bounded design. Do not introduce a new Registry/Admission Arbiter or alter A403/A402/A418 persisted layouts without the required design review and specific approval. This is an adjacent F02 dependency, not a reason to halt independent R3/R4/R5 work.

## External / Owner inputs (not reasons to stop local work)

1. B03: real provider reserve/verify/release contract, authenticated trust provenance, resource/workspace/volume binding, idempotency, recovery and signed original receipts; manual provider account, permission and cost authorization.
2. Host/runtime: availability of the exact approved Node 26.13.0 and support-library artifacts at production pin declarations; reconcile the rotated source literals against the Owner-approved pins rather than silently choosing a near-match.
3. Kernel/host: admissible exact mapping/backing-object and COW evidence, mount/filesystem identity, and required kernel capabilities. Obtain platform support where Replit's host does not expose required facts.
4. Owner decisions: exact operational Guard definitions/dispositions and Permit conflict resolution; specific persisted terminal-settlement design approval if A403/A402/A418 must change.
5. Owner design review: smallest existing-control-plane reuse / Current Head plan before a new persistent registry or authority service is implemented.

## CI and publication

The last reviewed hosted Development run `45697699126` was for the old remote SHA `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`, not the newer local candidate. The Nov 28 catalog report recorded local HEAD `b47a7d4fcd8fb4a3c8041f07ec7f08e23431b2e5` as 22 commits ahead of GitHub Development, with publication held for outgoing-history review. This is historical, not current live state.

After fresh Main reconciliation, inspect every outgoing commit and the complete diff. Push only to the Development branch through the normal supported path, and only if the complete outgoing set is authorized and the update is a normal fast-forward. Never push Main or deploy. Trigger/await existing Fast + Component + Integration + Development aggregation on the exact pushed SHA; retrieve raw artifacts and verify SHA/tree/lockfile. Do not call ordinary Actions a Native Qualification or U2 acceptance. If the outgoing history is not cleanly publishable, keep local implementation moving and report that exact publication blocker rather than stopping source work.

## Sequential implementation loop

1. Read live Main/Development/remote refs, HEAD, parent, tree, index, clean/dirty status and source manifest. Preserve current work; no reset/restore.
2. Verify the two R3 trace hashes and reuse prior R3, row-reader, A40.21/A40.22, catalog and fixture evidence only when exact source/runtime inputs match.
3. Manually invoke/load all eight skills for the P2.12 session and verify `.agents/skills` against `.github/skills` byte-for-byte.
4. Build one small source slice in Main, starting with L1 CatalogArena/row-decoding semantic resource binding. Include a failing test first where feasible, implement the smallest change, run focused regression/type/compile checks, then independently inspect changed callers and diff.
5. Update one concise live local-gap matrix. Do not stop after inventory: after each slice, continue to the next currently unblocked local gap in dependency order.
6. Use Replit checkpoints as recovery snapshots. Publish only reviewed intended code to GitHub Development, trigger matching Actions, and verify exact SHA-bound artifacts.
7. Keep provider, exact Owner approval, host-runtime, and kernel items in an external-input queue while local work continues.

## Status

R3: trace source complete/test verified, gate OPEN for exact approvals/conflict/physical enforcement.
R4: OPEN; A22 admission REFUSED; Inspector/Backup/ten-category/metadata/holder lifecycle incomplete.
R5: baseline fixture-verified, full adversarial/deferred-COMMIT/legacy/identity and R4 trusted-chain acceptance OPEN.
U2: OPEN. U3/U4: INACTIVE.
