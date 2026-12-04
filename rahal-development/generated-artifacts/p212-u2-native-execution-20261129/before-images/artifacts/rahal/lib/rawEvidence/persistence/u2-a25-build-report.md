# P2.12 U2-A25 — Implementation and focused qualification report

**Outcome: partial implementation and executed focused evidence, not A25 acceptance or R4 closure.**
The controlled shared-inode experiment and aggregate-only OOM model executed successfully.
The full runtime backing-identity inventory is **REFUSED**, and the retained Node source-owner/native-guardian path does not yet have an integrated, separately bounded simultaneous owner domain.
No application observation was admitted. U3 is a separate, non-installable, refused candidate.

All receipt paths below are relative to `native-artifacts/a25/` beside this report.
The delivery archive contains the report, new source, exact machine-readable contracts, successful receipts and retained failures. Large retained Node/system binaries are referenced by hash, not duplicated.

## 1. Actual entry and exit Git state

Entry reconciliation preceded source editing; see `entry.json`.

| Item | Entry | Exit |
|---|---|---|
| Branch | `work/p212-unit-1-d8` | unchanged |
| HEAD | `09fb9ebc155de0fee3469338b62cd2d8b71c61fd` | unchanged at verification |
| HEAD tree | `4f6b6535202213d69c3778ea20d42d432c78e4de` | unchanged at verification |
| Main | `978ffe9ff76cbf2bde0c049baba7c40f2aabffcf` | unchanged |
| Working tree | clean | seven new implementation/test source files and this report |

The exact final status is in `exit-verification.json`; the source files are:
`inspectionChargeA25.node.c`, `inspectionContractA25.node.ts`,
`inspectionFocusedA25.node.ts`, `inspectionSourceA25.node.ts`,
`inspectionMappingProbeA25.node.ts`, `inspectionMappingA25.node.ts`,
`inspectionInventoryA25.node.ts`.
No manual Git mutation, workflow operation, deployment, production database operation or task-state mutation was performed. Health Task #8 was not completed or changed.

## 2. A24 source and artifact hash verification

Entry and exit checks matched all 14 recorded A24 source files, seven retained artifacts and ten resolved dependency files. The A24 ZIP has 77 entries, passes CRC and every manifested entry hash:

`1e98e93e8e11c7b2ee63064815a2f3ff680f3fdcf12392ffc0da5faa1c059cfb`.

The approved executable remains Node `v26.13.0`, SHA-256
`0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
Its retained `libatomic.so.1` remains
`39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`.
The A23 support and capture extension are reused with their retained pins; no Node or SQLite rebuild occurred.

Entry also reconciled 15 original A23 sources against their retained historical reference, preserved A23 products/receipts, and twelve retained A21 checks. A24 and its archive were not rewritten to accommodate A25. See `entry.json`, `exit-verification.json` and retained A24 `delivery-manifest.json`.

## 3. Exact shared-memfd experiment design and receipts

`inspectionChargeA25.node.c` adds a separate native model executable, reusing A24's SHA/cgroup helpers without dispatching its old entry. `inspectionFocusedA25.node.ts` runs under the exact approved Node and pinned A23 sealer. It seals the model executable before execution.

The model cold-execs its owner inside a new bounded owner leaf; creates an 805,306,368-byte work aggregate with unchanged Supervisor and Worker leaves; first writes a **16,777,216-byte** memfd in Supervisor; writes the deterministic 64-KiB pattern repeatedly across the entire extent; hashes the entire content; and applies/read-backs seal mask **15** (`WRITE|GROW|SHRINK|SEAL`). No writable shared view exists when the seal is applied.

Worker inherits the same descriptor at fork. Supervisor and Worker independently hash/fstat it. Synchronised commands exercise one/two Supervisor views, a Worker view, eight remaps, mutation/growth/shrink/protection-upgrade rejection, missing seals, a second inode, a writable unsealed negative control, private COW, Supervisor exit, retained Worker readability and last close.

Receipts: `sharing.json`, `sharing.ndjson`, `sharing.stderr`, `command.txt`.
Final memfd content SHA-256:
`789ae1e03031156ab4fb0c19892b9197f8097298f66876e59cf1a63dc6cc0db2`.
All raw process/cgroup phases are retained; this is not an application catalog inspector.

## 4. Before-and-after cgroup counter deltas

The stable sharing phases record:

| Phase | work `file` | work `shmem` | work `file_mapped` |
|---|---:|---:|---:|
| Before Supervisor fork | 0 | 0 | 0 |
| Written and sealed | 16,777,216 | 16,777,216 | 0 |
| One Supervisor mapping | 16,777,216 | 16,777,216 | 16,777,216 |
| Two Supervisor mappings | 16,777,216 | 16,777,216 | 16,777,216 |
| Supervisor and Worker | 16,777,216 | 16,777,216 | 16,777,216 |
| Repeated remapping | 16,777,216 | 16,777,216 | 16,777,216 |
| Supervisor exited; Worker retained | 16,777,216 | 16,777,216 | 16,777,216 |
| Last shared descriptor/view released | 0 | 0 | 0 |

The owner-copy phase can overlap Supervisor's first writes; it is not a synchronised zero-artifact baseline. The pre-fork phase is the baseline.
`anon`, `kernel`, `memory.current`, `memory.peak`, both event files and each leaf are separately retained. Rstat/stock accounting and page-table allocation can change current/kernel values without creating another backing-file allocation.
Never sum `file + shmem`: shmem is included in file.

## 5. Same-inode and mapping-offset evidence

`sharing.json.records[].sharedIdentity` records device, inode, full size, rounded size, seal mask, full hash, PIDs and role AS baselines. The final archived receipt is authoritative for that run's actual inode; no earlier run's number is used as an oracle.

The raw relevant smaps sections include actual VMA ranges, permissions, byte offsets, inode and the `rahal-a25-shared` name. Both Supervisor views and the Worker view use offset zero and the same full extent. The driver checks the observed inode in both processes' mapping sections. Identity is scoped to the specific run; PIDs and inode numbers are not durable cross-run identities.

The separate mapping-only Node probe also compares the complete six-artifact `{fd,device,inode,size,rounded,sha256,seals}` records across Supervisor and Worker. It uses a **new mapping-probe bundle**, not the retained A24 inspector bundle.

## 6. RSS, PSS and memcg charge reconciliation

The final sharing receipt illustrates overlapping process accounting (KiB):

| Phase | Supervisor RssShmem | Worker RssShmem | Supervisor Pss_Shmem | Worker Pss_Shmem |
|---|---:|---:|---:|---:|
| One Supervisor view | 16,424 | 40 | 16,397 | 13 |
| Two Supervisor views | 32,808 | 40 | 16,397 | 13 |
| Both processes | 32,808 | 16,424 | 10,935 | 5,474 |
| Supervisor exited | — | 16,424 | — | 16,404 |

Small non-test inherited/shared pages are included in process totals. These are mapping/sharing diagnostics, not allocation ledger entries. The exact test-file charge stays 16 MiB, counted once in the enclosing memcg. VAS describes reservations/address mappings, not resident or charged bytes.

Linux permits `MAP_PRIVATE|PROT_WRITE` COW even when the backing memfd has `F_SEAL_WRITE`. The negative control demonstrates this; it does **not** falsely claim seals prohibit COW. The original inode/hash remains unchanged and private allocations remain under the model's finite Worker limits. An API/authority rule excluding unapproved COW in the real inspector remains unqualified. Consequently the complete shared-memory acceptance list is not closed.

## 7. External DSO and dependency inventory

`runtime-inventory.json` contains 22 path entries, hashes, canonical paths, stat device/inode, sizes/rounded extents, ELF build IDs where present, dynamic dependency lists, UID/mode, actual mapping records and explicit unknowns. It includes the lease helper and A23 support separately from the six memfd artifacts.

`mapping-probe.json` directly samples actual approved Node Supervisor/Worker, native guardian, source owner and seed mappings without invoking A24's PFN-reading process code. Its six newly sealed artifacts total **150,466,560 bytes**, not A24's **150,618,112**: its mapping-only JS bundle differs. No equality with A24's six-product total is asserted.

The sampled paths/dynamic dependency chains introduced no undeclared ELF path or missing declared dependency binding. This is weaker than complete backing identity.

**REFUSED:** 1,858 mapping segments across repeated snapshots remain unbound, representing 35 scope/device/inode identities. Live `stat`/open-path devices can disagree with the VMA backing device despite equal inode numbers and expected path hashes. Examples retained in `live-identity-*.json`: Nix libc path device `0:83` versus mapped `0:81`, approved Node path `0:7a` versus mapped `0:73`. The cause is not established; this report does not assume a namespace/overlay explanation proves equivalence.

One direct, non-PFN attempt to open the current process's mapped-file link returned `EPERM`; see `map-files-access.json`. No repeated PFN or kpagecgroup attempt occurred.

The inventory conservatively lists observed full-file extents, deduplicated by device/inode **within evidence scope**. Its all-experiments union is not simultaneous use, a reservation, or a complete resource budget. Unsealed same-user-writable images are identified, not called immutable. Unknown backing classes remain explicit. Full external shared-file binding is **not complete**.

## 8. Guardian and owner resource limits

The **new native model**, not the retained Node owner path, has a cold owner leaf, finite AS, memory/swap/PID controls, inherited FD ceiling 64 and exact membership/readback checks. Supervisor is forked before owner AS clamping; Worker is forked before Supervisor clamping. This avoids regressing inherited-hard-limit ordering.

Working margin is explicitly derived:

`8,388,608 stack + 3 × 1,048,576 source/Scratch/tmpfs page-cache + 6 × 65,536 fixed buffers + 64 × 4,096 FD/control allowance = 12,189,696 bytes`.

The sharing/aggregate owner baseline is 2,744,320 bytes; exact soft/hard AS and final memory cap are **14,934,016**. The ENOSPC owner baseline is 2,703,360; its cap is **14,893,056**. Swap is zero; owner pids.max is 4. Full model root limit is work aggregate plus the actual derived owner cap: **820,240,384** for sharing/aggregate. Controls, ancestry headroom and cold-bootstrap/final readbacks are retained.

Worker remains **536,870,912 / 16 PIDs**; Supervisor remains **268,435,456 / 24 PIDs**; work aggregate is **805,306,368 / 48 PIDs**. Both roles install exact own-baseline + 268,435,456 AS limits. Pressure fixtures explicitly reserve VAS before installation and fault existing reservations afterward.

The model owner is outside the work OOM group. It survives work-aggregate OOM, retains its native lease, reaps actual descendants and cleans its fixture.
**Not implemented/qualified:** integrating this owner domain into the retained Node source-copy/coordinator and native guardian. The mapping probe expressly records that its real source owner lacks a dedicated simultaneous per-run domain. Model qualification does not fix that boundary.

## 9. Aggregate-only memory boundary test

`aggregate.json` executes parent-only pressure without increasing either old leaf limit. To make parent enforcement independently testable when its cap equals the sum of leaf caps, the model:

1. Writes the sealed 16-MiB file under the original bounded Supervisor leaf.
2. Moves that process to the Worker leaf, removes the now-empty old Supervisor cgroup while its charged file remains live, and recreates the Supervisor leaf with unchanged controls.
3. Starts Worker/Supervisor with pre-reserved pressure VAS and faults respectively 502/250 MiB.

The retained old charge remains under the work ancestor while current leaves stay below their own limits. This intentionally controlled retired-cgroup charge is disclosed, not omitted from the parent ledger.

Final work peak: **805,306,368**; full-root peak: **808,501,248**.
Supervisor peak: **263,188,480 < 268,435,456**.
Worker peak: **525,844,480 < 536,870,912**.
Work `memory.events.local`: `oom=1`, `oom_group_kill=1`; both leaves have local `oom=0`; owner and full root have local `oom=0`.

Leaf `oom_kill` is nonzero because those processes are victims of the ancestor group kill; it is not evidence of leaf-initiated OOM. Both actual descendants were reaped with signal 9. No observation was accepted. The bounded model owner verified original bytes, deleted Scratch, checked no children, and reacquired exclusivity after cleanup.

This qualifies the **work-aggregate model boundary and arithmetic enclosing root**, not an independently crossed top-root OOM and not the actual A24 Node-owner pipeline.

## 10. Scratch-copy memory and page-cache accounting

The native model copies a deterministic 1-MiB binary source using 64-KiB buffers to a preallocated 1-MiB Scratch file. It is not mislabeled MAIN/WAL or a SQLite inspection.
Owner `file` grows from zero to **2,097,152** while work-file/shmem remains separately attributable. Owner `file` is **zero** in the post-deletion phase for all three model cases. Dirty/writeback counters and all aggregate counters are preserved in the raw stat strings.

The separate mapping probe actually traverses retained synthetic MAIN/WAL reserve/copy and owner verification/cleanup, but its Node owner resource domain remains unqualified. The source primitive tests reserve/copy MAIN/WAL with pinned A23 support and do not copy operational SHM. A disposable SQLite reader reconstructs only private Scratch SHM.

**Not a full proof:** neither the model binary copy nor the real mapping-probe owner establishes integrated real MAIN/WAL copying, dirty-page/writeback peak and abnormal deletion under a qualified simultaneous Node-owner/guardian cap.

## 11. U3 catalog stage contract

`inspectionContractA25.node.ts` exports a frozen, read-only candidate; it exposes no database, attachment, installer or writer API. `prepareA25U3Inspection()` unconditionally refuses with
`A25_U3_FINAL_INVENTORY_T_O_PROFILE_AND_PREFIX_BINDING_UNBOUND`.

The contract preserves nine exact table declarations/generated expressions, 46 explicit indexes, eight PK autoindexes, 39 exact FK rows/timing and metadata. Final comparison must additionally check exact headers and every approved object; reject missing/extra objects, unexpected views, duplicate definitions and altered bodies.

For each proposal, the JSON records exact name/target/event/timing/WHEN/body, canonical SQL/SHA-256, G references, event-schedule references, Core requirement, effects, FK evidence, replay/ambiguous-commit rules, historical draft reconciliation, disposition, and explicitly unbound final physical presence.

`A20_FAIL_CLOSED_FALLBACK`, `U3_OPERATIONAL_GUARD_SPECIFICATION` and the new `U3_ENFORCED` candidate remain distinct. No existing gate or U2 transport was changed.

## 12. Exact 28-proposal physical disposition matrix

Authoritative full matrix: `proposal-matrix.json` (all canonical SQL, full hashes and per-record evidence), not a trigger-count oracle.
**Every row is currently uninstalled; every final physical presence and final trigger requirement remains UNBOUND pending R3 LOCKSTEP.**
The current records propose SQL triggers; table CHECKs alone do not enforce DELETE or Journal UPDATE prohibitions. Core/loader/transaction guards are complementary, not assumed substitutes for direct-SQL protection.
Current non-materialization is because U3 is not activated, not approval of final absence.

| Proposal | Retained classification |
|---|---|
| v2_meta_insert_guard | unresolved-surface denial |
| v2_meta_update_guard | unresolved-surface denial |
| v2_meta_delete_guard | permanent denial |
| v2_scopes_insert_guard | unresolved-surface denial |
| v2_scopes_update_guard | unresolved-surface denial |
| v2_scopes_delete_guard | permanent denial |
| v2_sessions_insert_guard | unresolved-surface denial |
| v2_sessions_update_guard | unresolved-surface denial |
| v2_sessions_delete_guard | permanent denial |
| v2_streams_insert_guard | unresolved-surface denial |
| v2_streams_update_guard | unresolved-surface denial |
| v2_streams_delete_guard | permanent denial |
| v2_rides_insert_guard | unresolved-surface denial |
| v2_rides_update_guard | unresolved-surface denial |
| v2_rides_delete_guard | permanent denial |
| permits_insert_guard | unresolved-surface denial |
| permits_update_guard | unresolved-surface denial |
| permits_delete_guard | permanent denial |
| v2_records_insert_guard | unresolved-surface denial |
| v2_records_update_guard | unresolved-surface denial |
| v2_records_delete_guard | permanent denial |
| v2_invocations_insert_guard | unresolved-surface denial |
| v2_invocations_update_guard | conditional ordinary failure |
| v2_invocations_delete_guard | permanent denial |
| v2_invocation_evidence_insert_guard | conditional ordinary failure |
| v2_invocation_evidence_update_guard | permanent denial |
| v2_invocation_evidence_delete_guard | permanent denial |
| v2_invocation_evidence_apply_projection | conditional ordinary failure |

Exactly **3 conditional + 10 permanent + 15 unresolved**, not 28 approved triggers. The narrow conditional lane is admitted-Invocation, reference-free, zero-grant ordinary Writer failure; it does not authorize general successful operations or initial admission.

Historical Permit insert and both update editions remain dropped evidence, with exact source ranges/hashes and reasons preserved in the contract/matrix and unchanged protected source bundle. They reference obsolete fields and are not reused as retained-V2 authority.
**Unresolved:** a final record-by-record physical/alternative-enforcement decision with approved explicit non-materialization reasons. This report does not invent the missing R3 decisions.

## 13. U3 schema cardinality formula and unresolved values

U2 remains `1 + 9 + 46 + 8 = 64`.

`U3_SCHEMA_LIMIT = 1 + 9 + 46 + 8 + T + O = 64 + T + O`.

`T=null`, `O=null`, `schemaLimit=null`. The 39 FK relationships are not independent sqlite_schema objects.
If all 28 proposals became approved physical triggers and O were zero, 92 would be illustrative only. No U3 numeric limit is chosen.
Exact-boundary/one-over/missing/duplicate/altered-final-definition fixture tests are specified but **not executed** because no accepted final inventory/profile exists.

## 14. U3 binary and IPC envelope definition

Candidate ABI name: `RAHAL25/U3-CANDIDATE/1`; **not implemented or accepted**.
The existing 86-entry U2 registry is retained verbatim with its digest. Candidate append IDs 86–88 cover complete schema, exact trigger definitions, and authority/effect/event/FK/replay/disposition bindings.

A real incompatibility remains explicit: U2's schema projection enumerates all 63 baseline objects with fixed cardinality. A U3 acquisition adapter cannot silently reuse that cardinality against added objects. Any baseline-subset acquisition plus an appended complete-catalog check requires explicit review; no fabricated prefix rows or silent V1 reinterpretation is allowed.

Final row cardinalities, payload/frame maximums, LENGTH and SQL_LENGTH are **null**. Derivation must include exact strings and every binding using checked arithmetic; separate envelope identity/stage/nonce, counts/lengths, reserved-zero fields, incremental digest, bounded reads and exact EOF are specified. No inheritance of 262,144 as a U3 proof occurs.
Absent inventory refuses before inspection payload allocation/attachment. U2 `RAHAL22/V1`, 86 projections, schema cap 64 and existing SQL limits remain unchanged.

## 15. Source/journal/ENOSPC/lease test results

`source-primitives.json` executes nine cases on factory-created disposable V2 stores with the real retained native lease helper. These are **primitive/model tests, not a claim of complete retained-owner fault qualification**.

| Required area | Executed result and scope |
|---|---|
| MAIN replacement during held lease | Controlled copy injection; original pinned bytes preserved; exact continuity validator refuses replacement |
| WAL replacement during held lease | Same for WAL; replacement inode evidence retained |
| Journal appearance | Actual identity loader refuses present journal |
| Journal removal | **Counterexample, not safety PASS:** sampled absence matches after transient appearance/removal |
| Journal identity change | Both observed present-journal samples refuse; no approved journal-bearing state |
| Source path/inode substitution | Native lease verification refuses substituted root; source-file continuity also refuses; originals restored by test teardown |
| Genuine reservation ENOSPC | Native `posix_fallocate` in private 1-MiB tmpfs returns errno 28 after a competing 512-KiB reservation; request 768 KiB; target size/blocks zero; private mount discarded |
| Active contention during copy | Actual second native exclusive acquisition times out while MAIN/WAL is copied |
| Active contention while inspecting | Separate actual SQLite Scratch reader holds statements/transaction; native exclusive contender times out |
| After DB close before ACK | Parent checks actual `/proc/worker/fd`, continued lease contention and actual child exit/reap before cleanup/release |
| Guardian termination | Sibling lease-holder model killed/reaped; surviving owner holds same native OFD; caller boolean refused |
| Owner/coordinator termination | Sibling lease-holder model killed/reaped; surviving guardian holds same OFD until actual worker absence, Scratch deletion and source-byte checks |
| Aggregate resource refusal with Scratch present | Native binary-copy/OOM model, not real Node MAIN/WAL owner integration |
| Abnormal death cleanup | Actual model victims reaped, original byte hashes preserved, synthetic Scratch deleted, exclusive reacquisition tested |

The termination models use direct children of the test observer so actual reaps are observable; they do not prove the retained A24 guardian's complete descendant graph. ENOSPC is a real kernel error, not mocked errno/FSIZE/global-disk filling, but the retained NAPI preflight-to-fallocate race is **not** end-to-end qualified.
All successful negative/lease models preserve original source bytes; replacement tests intentionally change pathnames and retain the original inodes. No partial Scratch observation is accepted. No source-loader sampled absence is promoted into historical no-journal proof.

## 16. Protected-path verification

`sha256sum --check --quiet generated-artifacts/u2-a11-receipts/protected.sha256`
completed with exit **0** for **4,270 paths**, matching entry verification.
No measured protected file was subsequently edited. New implementation and this report are entirely under the allowed persistence directory; receipts/build products are in its existing ignored native-artifacts structure.
Frozen DDL/index/FK/timing inputs, Main, Health V9, Phase 1/2, D8/D9A, Sequence A/B and Close policy were not changed.

## 17. Tests executed, not executed and retained failures

Executed separately under exact approved Node:

- `inspectionFocusedA25.node.ts`: three native cases, each child code 0; final phases 11/6/3; U3 refusal assertion executed.
- `inspectionMappingA25.node.ts`: mapping-only bounded Supervisor/Worker probe and native drain/Scratch cleanup, code 0; **not a catalog observation**.
- `inspectionSourceA25.node.ts`: nine primitive/model cases completed; journal-removal observation explicitly classified as a limitation.
- `inspectionInventoryA25.node.ts`: collector completed; `knownFileCoverageComplete=false` is the substantive result.
- Scoped strict TypeScript 6 check of all five entrypoints and transitive imports: exit 0. Native C builds with `-std=c11 -O2 -Wall -Wextra -Werror`.

Host Node was used only to run the static TypeScript compiler. No comprehensive U2 run, application open, production write, U3 trigger installation, R5 qualification or accepted final U3 boundary fixture was executed.

Retained failed attempts include initial C formatting diagnostics; aggregate assertion incorrectly treating victim-leaf oom_kill as a leaf-limit crossing; ENOSPC dispatch assertion; TypeScript actor inference diagnostic; inventory collection after temporary data deletion; backing-device mismatch both after the run and live; and direct mapped-file `EPERM`. These were not relabeled behavioral PASS. Successful native/primitive runs do not erase the inventory refusal.

The final report's metric-extraction helper also initially used the wrong smaps key; reading the correct retained `smaps_rollup` field fixed the report extraction, not a native test.
Runner scopes are not summed into a fabricated combined qualification.

## 18. Exact remaining R3, R4 and R5 blockers

**R3:** accepted final physical guard inventory/dispositions; unresolved successful-operation rules outside the narrow lane; trusted authority/connection schedule; replay and ambiguous-COMMIT obligations; explicit approved alternatives/non-materialization; U3 prefix acquisition semantics.

**R4:** unknown exact backing identities for external/runtime mappings; unsealed mutable retained support/lease images; no integrated dedicated simultaneous limits for real Node source owner/native guardian and MAIN/WAL copy/cache/writeback; unqualified real abnormal owner/guardian death graph; no real-inspector exclusion of unapproved private COW; no complete per-run resource ledger/profile. Top-root OOM is not independently crossed. Native/sibling models do not satisfy all 13 shared-memory acceptance items.

**R5:** retained whole-stack native/disk/authority/lease qualification and final accepted profiles remain missing. This work does not run or close R5.

## 19. Final gate values

| Gate | Final value |
|---|---|
| R3 | OPEN / NOT COMPLETE |
| R4 | REFUSED / NOT COMPLETE |
| U2 | OPEN |
| applicationAdmission | CLOSED |
| nativeMaterialization | REFUSED |
| capacityStatus | NOT_RESERVED |
| accounting.complete | false |
| U3 | NOT ACTIVATED |
| U4 | NOT ACTIVATED |
| Full shared-memfd acceptance | REFUSED / NOT COMPLETE |

The unconditional A22 application admission function is unchanged.
No mission or project-task completion was claimed.

## 20. Next task based on actual evidence

Continue implementation, not numerical U3 cap selection: integrate the cold bounded owner/guardian design with the **actual** MAIN/WAL reserve/copy, retained native lease and descendant-drain path. Replace unbound external runtime mappings with sealed, inside-group-populated artifacts (the brief's option A), or obtain an exact descriptor-level bridge to the real mapped backing files; do not equate differing devices on pathname/hash alone.

Then repeat the precise source/journal/ENOSPC/death/aggregate cases on that integrated path, capture cache/writeback through deletion, and qualify a complete simultaneous ledger. Keep R4 refused while either identity or owner scope is missing.
Separately resolve R3's exact physical dispositions and U3 prefix acquisition before deriving T/O, envelope maxima or final-fixture boundaries. Health Task #8 remains protected.
