# A38.1 U2 checkpoint — NOT directive completion

Branch `chore/dev-workspace-auth-hardening`; preserved HEAD `a7928c5808299898fe308ddf5925ef358bef295c`.

Source identity `15e09462dbf0468bb808cb6778276e414febd17648150112de29dcc548be3289` (226 entries). 17 changed/new files.

**U1 CLOSED; U2 OPEN; U3/U4 NOT_ACTIVATED; P2.12 OPEN.** Source incomplete; affected build verified only; full TEST VERIFIED=false; UNIT CLOSED=false. Admission CLOSED, native materialization REFUSED, capacity NOT_RESERVED, accounting incomplete.

## Source changes

Native SQLite catalog profile now installs and reads back 11 limits before Reader allocation/private scratch ATTACH; begin refuses profile drift without silently restoring a modified limit. No global hard-heap or whole-engine admission is claimed. Actual Guardian copy-progress now persists transferred-descriptor close uncertainty and refuses acknowledgement/release. Broker receives SCM_RIGHTS with close-on-exec, accounts for padding and closes visible received rights on malformed/truncated messages, including zero-byte payloads. A cleanup close error remains EIO, never a confirmed release. These are not full tracer lineage.

## Executed checks

{
  "registry": 18,
  "ambiguousClose": 1,
  "unlink": 5,
  "copyProgressClose": 6,
  "brokerRights": 10,
  "readerBoundaries": 5,
  "readerProfileAndTypes": 15,
  "catalogBackupNativeAuxiliary": 18,
  "progressAndEmitter": "auxiliary checks; see raw output"
}

Strict C builds and scoped storage TypeScript, Python parse and git diff --check passed on the final source. Capability exit 77 is retained as unavailable evidence, not test PASS. Historical failed attempts remain unchanged. See executed-commands.csv and raw stdout/stderr for every command and return code.

## Mandatory remaining conditions

- **U2.1 PARTIAL**: 18 physical catalog/backup/native/auxiliary cases; retained Owner and all 39 FK COMMIT routes still unqualified
- **U2.2 SOURCE_PRESERVED**: U2 observed zero triggers; final retained actor phase suite unqualified
- **U2.3 OPEN**: 11 exact-connection limit readbacks/drift cases, 4 type/giant-value cases; no complete retained MAIN/WAL/SHM path
- **U2.4 OPEN**: 6 actual copy-progress close cases and 10 real-process SCM_RIGHTS transport cases; not all-actor acceptance
- **U2.5 OPEN**: kcmp ENOSYS; map_files open EPERM; SCM_RIGHTS broker hardening is not full causal transfer/mapping/runtime closure
- **U2.6 OPEN**: 11 preventive SQLite connection caps installed/read back before scratch ATTACH; 184 rows plus added obligations still have unknown global maxima/overhead
- **U2.7 OPEN**: All 10 R5 terms retain unknown physical/quota/COW bounds; outer remote storage reservation/release NOT_PROVEN
- **U2.8 PARTIAL**: V1/unknown/truncated registry immutability focused tests; full integrated fixture suite incomplete
- **U2.9 OPEN**: Complete mandatory integrated suite NOT_RUN: source incomplete and mandatory proofs unresolved
- **U2.10 CHECKPOINT_BOUND_ONLY**: Final affected-source check receipts and archive binding only, not unit closure
- **U2.11 VERIFIED_FOR_CHECKPOINT**: Complete baseline protected, Health, historical and A37/A361 retained inventories rehashed
- **U3 NOT_ACTIVATED**: predecessor U2 open; no U3 changes
- **U4 NOT_ACTIVATED**: predecessors not closed; no U4 changes
- **U3.1 Guard catalog NOT_ACTIVATED**: Predecessor U2 remains OPEN
- **U3.2 Same-connection native authority NOT_ACTIVATED**: Predecessor U2 remains OPEN
- **U3.3 Loaders/G1-G10 NOT_ACTIVATED**: Predecessor U2 remains OPEN
- **U4.1 Concurrency NOT_ACTIVATED**: Predecessor U2 remains OPEN
- **U4.2 Transaction/replay NOT_ACTIVATED**: Predecessor U2 remains OPEN
- **U4.3 MAIN/WAL/SHM NOT_ACTIVATED**: Predecessor U2 remains OPEN
- **U4.4 Failures/death NOT_ACTIVATED**: Predecessor U2 remains OPEN
- **U4.5 Crash semantics NOT_ACTIVATED**: Predecessor U2 remains OPEN
- **U4.6 Final acceptance NOT_ACTIVATED**: Predecessor U2 remains OPEN

## Environment and proof boundaries

No /dev/kvm; no QEMU system binary in inspected PATH/store. Nix eval attempted its own store-schema migration and failed with Permission denied; no retries/installs. Meson/pkg-config/ninja prerequisites unavailable. Pinned QEMU/Nix closure not realized; TCG boot NOT_TESTED. No guest image allocated; safe authoritative outer quota/COW budget unknown. This is not a platform-wide impossibility assertion. kcmp remains ENOSYS and map_files backing open EPERM. Causal all-actor descriptor, VMA, private COW and loaded interpreter closure remain incomplete. Guest-only capacity would not prove Replit remote reservation or reclamation.

R3 retains unknown base/overhead/instance/overlap quantities and an unknown peak. All 10 R5 physical terms remain unproved. No finite preventive whole-engine budget or reservation was fabricated. The mandatory integrated acceptance suite is NOT_RUN because source is incomplete; focused successes cannot close U2. Consequently U3/U4 were not started.

## Security/reference review

Official Node 26.13.1 security/SQLite 3.54.1 delta retained separately; qualification stays 26.13.0/3.54.0. Production upgrade requires a separate Owner decision and affected requalification. Six pinned upstream projects contributed reference material only. Release/issue/PR/advisory samples are bounded and not a security clearance; no upstream framework executed/imported.

## Preservation

{"protected": 4256, "health": 113, "historical": 8293}; 878 retained A37/A361 files rehashed. Complete historical A37 archive included unchanged. No Git writes, project configuration changes, workflow/API restarts, application migrations, deployment, live DB/credentials, policy changes or privilege escalation. Nix internal store-schema attempt disclosed separately.

## Changed files

- `artifacts/rahal/lib/rawEvidence/persistence/catalogLimitsA38.node.h`
- `artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c`
- `artifacts/rahal/lib/rawEvidence/persistence/inspectionBrokerA27.node.h`
- `artifacts/rahal/lib/rawEvidence/persistence/scratchRegistryA30.node.h`
- `scripts/p212/README-a38.md`
- `scripts/p212/broker-rights-a38.c`
- `scripts/p212/catalog-layout-a38.c`
- `scripts/p212/catalog-qualification-a361.ts`
- `scripts/p212/copy-close-a38.c`
- `scripts/p212/export-a38.ts`
- `scripts/p212/package-a38.py`
- `scripts/p212/preflight-a38.py`
- `scripts/p212/reader-boundaries-a37.ts`
- `scripts/p212/reader-limits-a38.c`
- `scripts/p212/reader-profile-a38.ts`
- `scripts/p212/research-a38.py`
- `scripts/p212/run-a38.py`
