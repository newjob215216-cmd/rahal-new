# A37.1 U2 implementation checkpoint — not unit closure

Branch: `chore/dev-workspace-auth-hardening`. Preserved HEAD: `f43ebd0d60c6932ea0ff706464f51e291e93276a`.

Source SHA-256: `87aa4f5c4370b590ceeb118645e9c8a70ad070bd4a991d3a3b24c19d3f6bfc4e` (215 entries).

16 changed/new files, complete current source files and both diffs included.

U1 CLOSED; U2 OPEN; U3/U4 NOT_ACTIVATED. U2 SOURCE COMPLETE=false; BUILD VERIFIED=true for affected sources only; TEST VERIFIED=false; UNIT CLOSED=false.

Application admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED; accounting incomplete.

## Implemented and tested

Bounded registry I/O, creation-parent durability, ambiguous-close quarantine, released-root recovery identity, incomplete FD-scan refusal, retained Owner numeric-FD close handling, and native reader byte checks.

Focused checks: 18 registry cases, one repeated ambiguous-close case, five unlink cases, five same-engine reader boundaries, nine catalog/backup/native/auxiliary cases, progress/emitter checks. Strict C and affected-storage TypeScript checks passed. See exact commands and raw stdout/stderr.

## Remaining conditions

- **U2.1 PARTIAL**: 9/46/8/39 actual diagnostic definitions; retained Owner path unqualified.
- **U2.2 SOURCE_PRESERVED**: U2 observed zero triggers; final retained actor phase suite unqualified.
- **U2.3 OPEN**: bounds and known-valid extension refusal tested; retained MAIN/WAL/SHM fence, restart and recovery incomplete.
- **U2.4 OPEN**: 18 registry cases plus ambiguous-close/helper regressions; not actual all-actor lifecycle.
- **U2.5 OPEN**: owned-child subset available; kcmp ENOSYS and map_files EPERM; all-actor causal/COW closure unqualified.
- **U2.6 OPEN**: 184 R3 phase rows retain unknown overhead/maxima/overlap; additional Owner error retention explicitly unknown.
- **U2.7 OPEN**: path statx observed; outer quota/CoW/physical allocation unproved; no bounded guest ENOSPC.
- **U2.8 PARTIAL**: V1/unknown/truncated registry immutability focused tests; full integrated fixture suite incomplete.
- **U2.9 OPEN**: mandatory suite not run because source incomplete; focused successes are not acceptance.
- **U2.10 CHECKPOINT_BOUND_ONLY**: new receipts bind current source; no final closure identity.
- **U2.11 VERIFIED_FOR_CHECKPOINT**: 4256 protected/113 Health/8293 historical files and A361 generated payloads unchanged.
- **U3 NOT_ACTIVATED**: predecessor U2 open; no U3 changes.
- **U4 NOT_ACTIVATED**: predecessors not closed; no U4 changes.

## Limits and preservation

- column_bytes may allocate inside SQLite before explicit column_text; R3 remains unproved.
- TCG not boot-tested; no installed QEMU, no /dev/kvm; standard installer prohibited by config/restart boundary.
- kernel capability exit 77 is unresolved required evidence, not a PASS.
- research partially reviewed, no upstream code adopted; no guest image signature verified because no image used.
- initial harness failure retained; first successful regression predates final source and is not final-source acceptance.
- no all-actor lifecycle, final 39-edge transaction suite, complete R3/R5 derivation or full mandatory acceptance.

All 4,256 protected, 113 Health and 8,293 historical files rehashed. A361 archive and generated payloads preserved. No commits, pushes, migrations, deployments, API restarts, live DB access, policy changes, or U3/U4 activation performed.

## Changed files

- `artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/scratchProgressA34.node.h`
- `artifacts/rahal/lib/rawEvidence/persistence/scratchRegistryA30.node.h`
- `artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts`
- `scripts/p212/README-a37.md`
- `scripts/p212/catalog-qualification-a361.ts`
- `scripts/p212/checkpoint-a37.py`
- `scripts/p212/close-uncertainty-a37.c`
- `scripts/p212/export-a37.ts`
- `scripts/p212/package-a37.py`
- `scripts/p212/path-preflight-a37.c`
- `scripts/p212/progress-boundaries-a37.c`
- `scripts/p212/reader-boundaries-a37.ts`
- `scripts/p212/registry-io-a37.c`
- `scripts/p212/run-a37.py`
