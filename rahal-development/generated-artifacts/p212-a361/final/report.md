# A36.1 U2 implementation checkpoint

Branch `chore/dev-workspace-auth-hardening`, preserved HEAD `a7b5c0c679135e95d30f1d6ecaa8991b99f7d56c`.

Source identity `1aba97d6b2041c4976e069bd6e5f483caaaf519f75ea27516ba69f19ccd5e015`; 206 entries; 17 changed/new files.

**BUILD VERIFIED (affected sources only). Not SOURCE COMPLETE, TEST VERIFIED or UNIT CLOSED.**

Physical disposable catalog: `{'tables': 9, 'explicitIndexes': 46, 'primaryKeyAutoindexes': 8, 'foreignKeys': 39, 'triggers': 0}`. Exact native reader and same-engine backup executed.

Focused cases: 9 catalog/backup/native/auxiliary, five unlink helper, four emitter. Not all-actor acceptance.

Preserved: 4256 outside-boundary files, 113 Health pins, 8293 historical files.

## Remaining conditions

- U2.1 exact physical catalog: **PARTIAL** — 9 tables/46 explicit/8 PK/39 FK relationships; all definitions match on disposable main/backup; actual retained Owner path not qualified
- U2.2 phase distinction: **SOURCE_PRESERVED** — U2 empty physical operational-trigger inventory; future U3 remains not enforced
- U2.3 Safe Scratch Inspector: **OPEN** — same-engine online backup and actual native row reader verified in isolation; retained Owner pipeline/main-wal-shm fence incomplete
- U2.4 all-actor lifecycle: **OPEN** — five absence/sync/close/journal helper paths verified; full actor deaths, ENOSPC, interrupts and recovery incomplete
- U2.5 native mapping/runtime closure: **OPEN** — owned-child seize/syscall stops/pidfd_getfd available in retained probe; kcmp ENOSYS, map_files open EPERM; all-actor/COW immutable backing unqualified
- U2.6 preventive R3: **OPEN** — actual descriptor tables static payload measured; 184 phase rows retain unknown global maxima/overhead/overlap; memory admission refused
- U2.7 preventive R5: **OPEN** — exact diagnostic fixture directory/mount recorded, not a production Scratch reservation; quotas/CoW/metadata/isolated ENOSPC incomplete
- U2.8 V1/incompatible immutability: **PARTIAL** — changed catalog fixtures refused; existing V1 receipts retained, final integrated immutability qualification not rerun
- U2.9 all mandatory tests: **OPEN** — focused catalog/emitter/unlink checks only; mandatory full acceptance not run and not reported TEST VERIFIED
- U2.10 final receipt bindings: **CHECKPOINT_BOUND_ONLY** — current affected checks bound to final source/runtime; unchanged prior probe retains original binding; no final closure suite
- U2.11 protected preservation: **VERIFIED_FOR_CHECKPOINT** — all protected outside-boundary files, Health pins, historical evidence and Git boundaries unchanged
- U3 activation: **NOT_ACTIVATED** — predecessor U2 is OPEN; no U3 source implementation authorized yet
- U4 activation: **NOT_ACTIVATED** — predecessors not closed; no U4 qualification activated

## Changed files

- `artifacts/rahal/lib/rawEvidence/persistence/catalogManifestA36.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionLeaseA27.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts`
- `artifacts/rahal/lib/rawEvidence/persistence/runtimeTraceA28.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/scratchRegistryA30.node.h`
- `scripts/p212/README-a361.md`
- `scripts/p212/capabilities-a361.c`
- `scripts/p212/catalog-qualification-a361.ts`
- `scripts/p212/export-a361.ts`
- `scripts/p212/external-runner-a361.py`
- `scripts/p212/package-a361.py`
- `scripts/p212/resource-layout-a361.c`
- `scripts/p212/run-a361.py`
- `scripts/p212/trace-events-a361.c`
- `scripts/p212/unlink-lifecycle-a361.c`

U1 CLOSED; U2 OPEN; U3/U4 NOT_ACTIVATED. Admission CLOSED; materialization REFUSED; capacity NOT_RESERVED; accounting incomplete.
