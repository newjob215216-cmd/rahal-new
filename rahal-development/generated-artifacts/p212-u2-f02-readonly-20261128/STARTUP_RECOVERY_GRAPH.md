# F02 — connected startup, recovery and retirement graph

All paths below are relative to
`artifacts/rahal/lib/rawEvidence/persistence/` unless explicitly stated.
Line numbers bind to the copied `source/` files and `source-input-hashes.json`.
These are static control-flow findings, not execution receipts. No function
listed here was invoked by this audit.

## 1. Entry boundary and caller coverage

`all-symbol-occurrences.json` records every textual occurrence of the requested
functions in the audited maintained `artifacts/rahal` and `scripts` sources,
including definitions, declarations, tests and packaging scripts. Text matches
are not all calls; the production calls are distinguished below.

- `marker_present`: only two actual calls, both inside `guarded_acquire`.
- `engine_clear39`: one production call in `engine_admit39`; script/model callers
  are not production entry points.
- `r403_recovery_open`: one production call, the explicit `--recover` branch.
- `r403_recover_base_raw`: called by `r403_recover_readonly`.
- `r418_reference_recover`: called by `r403_recover_readonly`.
- `r403_recover_readonly`: called by `r403_recovery_open` and
  `quarantine_recovery`.
- `r403_recovery_observer`: installed in Guardian main as
  `r424_recovery_handoff`; reset and invocation are in `r403_recover_readonly`.
- No production call connects normal `engine_clear39` to the new-format
  `r403_recovery_open` inventory scan.

The connected native entry is `inspectionGuardianA27.node.c::main`.
`inspectionRunA27.node.py` is a retained qualification/fixture orchestrator,
not a production authorization service. Its bootstrap command at 134–145 and
explicit recovery command at 182–191 reach the actual native entry. The
`scratchCleanupA30.node.c` inclusion of Guardian main and `scripts/p212`
model inclusions are test harnesses, not independent startup authority.

**Do not generalize the Guardian main guard to “no process ever has any physical
effect.”** The Python harness creates cgroups and writes controls at 79–91
before launch. The tracer creates output files and native objects at
`runtimeTraceA28.node.c:741–811` before executing the admitted image
(817–827). ELF loading also precedes C main. These independent costs/effects
are not certified by F02 or by the later Guardian refusal.

## 2. Actual normal startup order

The handshake has two concurrent **source actors**, not a single completed
parent call followed by a child call. N04 describes the parent's waiting
receive loop spanning Owner N05–N07. The exact causal order is:
parent launch → Owner PRELEASE send → parent authenticate/read-only ACK →
Owner first marker check → retained acquire/flock → second marker check →
Owner HELLO/FD send → parent authenticate HELLO → cold broker exec → new main
guard → broker source baseline → aggregate/bootstrap admission. No runtime
concurrency experiment was run.

| Step | Exact source and lines | Condition, result and next call | Effects if reached |
|---|---|---|---|
| N01 | `inspectionGuardianA27.node.c:643–653`; `sourcePolicyA40.node.h:14–30,74–91`; `resourceEnvelopeA40.node.h:44–65` | Main obtains `production_manifest40`, evaluates it, and returns **78** on non-OK, before mode dispatch. Actual terms have SITE only, at most HASH added; inventoryComplete=0 and fixedEvidence=0. No accepted complete policy exists in this source. | Current source branch writes the refusal message to stderr only after main entry; no source/lock/journal opens by the subsequent main body. This is source proof, not an executed binary observation. |
| N02 | `inspectionGuardianA27.node.c:696–715` | Only after N01 success, `--bootstrap` requires argc=17, verifies controls, becomes subreaper, seals the exact supplied host/extension/support/preload, and creates credentialled Owner socketpair. `need` failure goes through `need` at 28–42. | `/proc`/cgroup reads, process controls, sealed memfds and sockets. These precede checking Source markers. |
| N03 | `inspectionGuardianA27.node.c:716–751` | Seal pinned runtime, duplicate private channel, prepare bounded environment/FD table and call `r416_actor_exec`; require positive actor identity and preserve uncertain `r418_launch` custody. | Process/FD/cgroup/exec effects. No claim that absence checking authorizes these. |
| N04 | `inspectionGuardianA27.node.c:752–793`; `preleaseWave4.node.h:8–23` | Receive exact private credentials, parent/epoch and framed PRELEASE request. Reply READ_ONLY; correlate next HELLO to same root, Owner and epoch. | IPC only in this portion; prelease ACK is explicitly not capacity or Source-write permission. |
| N05 | `storeOwnership.node.ts:71–88`; `inspectionLeaseA27.node.c:141–164` | Actual native acquire checks private seqpacket supervisor peer, parses identity, sends PRELEASE, then invokes first `marker_present`. | IPC and read-only root/marker metadata observations. |
| N06 | `inspectionLeaseA27.node.c:134–139` | `open` root failure =>1. `fstatat` first marker exists or error other than ENOENT =>1. Only if first absent, inspect second identically. Both ENOENT =>0. It reads **no marker body or recovery evidence**. Nonzero => `A27_QUARANTINED`. | Opens/closes read-only directory; stat only. No create/unlink, no R39 issuance. |
| N07 | `inspectionLeaseA27.node.c:165–177`; `storeLease.node.c:39–87` | Call retained acquire: calloc lease, open exact existing directory and `v2-store.lock` O_RDONLY (no O_CREAT), validate identities, acquire exclusive NOWAIT/wait-budget flock. Second `marker_present` before active state/HELLO. If nonzero, fail while intentionally retaining acquired lease. | Memory allocation, existing FDs, flock; not a journal or initial-state proof. |
| N08 | `inspectionLeaseA27.node.c:177–187`; `inspectionGuardianA27.node.c:794–805` | HELLO transfers exact lock/root SCM_RIGHTS; parent validates root, clamps and cold-reexecutes same sealed image as `--broker`. New main runs N01 **again**. | Descriptor transfer, limits and exec; no marker-body acceptance. |
| N09 | `inspectionGuardianA27.node.c:806–835` | Broker reconstructs volatile state; records owner/broker start, pins roots and lock, logs KCMP result (not an admission predicate here), rejects rollback journal, pins and hashes MAIN/optional sidecars, requires total<=4MiB, sets baseline=1. | Read-only opens/hash reads and process controls; no accepted prior-generation recovery is imported. |
| N10 | `inspectionGuardianA27.node.c:182–202,411–428` | `engine_admit39`: existing early reservation can be reused once only via root-held/control-ready checks. Fresh path calls `engine_clear39`: refuse settlement marker/stat errors, nonzero volatile bootstrap phase, legacy pending/current journals/stat errors, or in-memory HELD/QUARANTINED. Otherwise returns **1**. It does not check original A27 marker itself, staging A403/A418 journals, accepted genesis/recovery or lineage. | Legacy current journal may be restored **as quarantine inventory**, but clear still returns0. Clear=1 itself issues no capacity. Missing information about erased/lost historic obligations remains missing. |
| N11 | `inspectionGuardianA27.node.c:189–231` | Re-evaluate production envelope, optionally initialize engine39 from evaluated policy, require policy OK, then R39 root reservation. Call `r403_bootstrap_provision`. Failure quarantines root reservation. | Fresh `r39_init` initializes a zero ledger; it is not a reconstruction of prior charges. This conditional path lacks the F02 binding but is currently blocked at N01 and the policy check. |
| N12 | `bootstrapJournalA403.node.h:303–334`; `localMetadataA422.node.h:48–54,138–205` | Validate issuer, finite policy, identities/source and all callbacks; derive exact requirements; call actual metadata reserve. Reserve first requires provider-ready and current source binding; derives five canonical R39 holds before physical creation. F01 predicate at 290–300/334 checks minima without dropping external ceilings. | Counter/metadata changes only after authority checks and all five R39 reservations. Provider40 is uninstalled/UNKNOWN in actual Guardian source (143–145); no actual provider trust/receipt supplied. |
| N13 | `localMetadataA422.node.h:206–228` | Four journal creates occur **inside metadata reserve**, before that callback returns to A403 consumer. O_CREAT|O_EXCL, preallocate/truncate/fsync, exact metadata verify. | This is the first durable-file creation in this bootstrap path, not the later consumer loop. All five local holds and provider-ready checks precede it; no genesis/recovery binding precedes it. EEXIST refuses a colliding name but cannot authenticate an absent or differently named prior generation. |
| N14 | `bootstrapJournalA403.node.h:335–393` | Consume exact journal capabilities, set RESERVED, recheck provider and all category ceilings, duplicate storage FD, validate actual base/reference FDs, mark references ready, commit twice. | Initial alternating base/reference writes and fsync. On failure quarantine, no charge forgiveness. |
| N15 | `bootstrapJournalA403.node.h:230–284,200–228` | Base write sequence+1, alternate slot, fsync; require exact reference snapshot/sequence/hash/object consistency and reference write; require metadata settle. | Durable base/reference checkpoint; failure is not a valid ACK or fallback to old FREE. |
| N16 | `inspectionGuardianA27.node.c:836–854`; `markerLifecycleWave3.node.h:37–83,125–159` | Bind Source controls, install private marker writer, reserve own marker hold + durable intent, create temporary marker, allocate/write/fsync, rename to original A27 marker + parent fsync, commit; reserve/create/seal baseline memfd; map baseline read-only; only then ready ACK. | Original marker physical creation is later than initial bootstrap journal creation. Interrupted bootstrap before this point can therefore leave no Source refusal markers. No record here distinguishes that from genesis. |
| N17 | `inspectionLeaseA27.node.c:106–119`; `inspectionGuardianA27.node.c:925–930,968–980,249–278`; `bootstrapJournalA403.node.h:435–452` | Scratch request requires separate aggregate admission, actual Source controls and metadata/provider validity; commit DIRECTORY_INTENT before consuming slot4, create/pin exact child Scratch, register then bind namespace, same-engine native metadata binding. | Only after durable intent does `r422_metadata_consume` create Scratch. Local holds, accepted journals and provider gates remain required. F02 does not change them. |

`guarded_acquire` is reached through the installed native lease export replacement
in `inspectionLeaseA27.node.c:204–220`; the retained Owner caller uses the
inherited verified helper at `storeOwnership.node.ts:76–79`.
`inspectionActualA27.node.ts:66–76` is a **fixture driver** using the inherited
helper, not independent product genesis authority. Fixture MAIN/lock creation,
fixture SQLite opens and test cgroup operations do not establish first-run
authorization for the native Guardian.

## 3. Actual explicit/cold recovery order

| Step | Exact source and lines | Condition and result | Effects / authority limit |
|---|---|---|---|
| R01 | `inspectionGuardianA27.node.c:643–653` | Same N01 guard applies before `--recover`; actual source returns78. | No recovery opened or executed by audit. Later steps are conditional source analysis. |
| R02 | `inspectionGuardianA27.node.c:654–663` | Open exact root; try A27 marker first. Fall back to refusal marker **only** if opening first returns ENOENT, not if malformed/unreadable. Require regular 0600, exact A27Marker size, owner, nlink1; read exact body; check magic/version/baseline/terminated paths. | Markers are not cryptographically authenticated genesis/settlement tokens. A27Marker contains owner/broker epochs and root/stage/lock/source identities, not a trusted source-build/generation/checkpoint authorization. |
| R03 | `inspectionGuardianA27.node.c:663–679` | Require stored source path equals argv, old owner/broker not live, exact Source/stage identities, existing lock identity and exclusive flock, clamp limits, pin/hash Source files with absence rules. | Existing opens/flock/limits only at this stage. PID absence is necessary in source, not accepted authority to transfer ownership. The audit grants no RECOVER capability. |
| R04 | `inspectionGuardianA27.node.c:680–681`; `bootstrapJournalA403.node.h:592–613` | `r403_recovery_open` gets expected owner/epoch/namespace/generation from **the stored old marker's ownerStart** and current build hash. Require empty b phase and positive IDs/current source hash; initialize observer object, validate directory, open both exact journal names read-only NOATIME/NOFOLLOW; validate file/mount. | No issuer/provider/FD authority is restored. These comparisons do not prove that a self-consistent old marker plus old journals is latest globally accepted generation. |
| R05 | `bootstrapJournalA403.node.h:614–626` | Both base ENOENT and no errors: require both matching reference names ENOENT =>0. Orphan reference/stat error=>-1. Any base present path sets b.phase QUARANTINED; partial/bad/decode failure=>-1; fully decoded quarantine inventory=>1. | Return0 is “no matching-format files,” not acceptance of fresh state. It does not scan differently named namespaces or certify inventory completeness. |
| R06 | `bootstrapJournalA403.node.h:567–587,457–489` | readonly resets observer first; both base slots must decode exact-size/digest/identity/source/site/epoch/namespace/generation and adjacent sequences, matching reservation/object/inode arrays; choose latest. | No torn-newer fallback. Frozen v1 decoding produces inventory only. These are integrity/consistency predicates, not independent issuer authorization. |
| R07 | `bootstrapJournalA403.node.h:510–552` | Open/reference-pin exact pair; both missing and no other bad =>0; one missing or invalid=>-1; two valid must be adjacent and bind latest base sequence/hash, same owner Guardian history, reservations/inodes, and every live reference/object/ticket count. | j.uncertain=1 even on success. Base/reference conflict cannot yield accepted dimensional handoff. |
| R08 | `bootstrapJournalA403.node.h:573–587`; `recoveryHandoffWave4.node.h:12–68`; `metadataLifecycleWave2.node.h:335–375` | references>=0 may invoke observer. Observer always clears previous evidence on reset, validates raw v2/v4 exact hashes/pair, imports only quarantine metadata inventory; preserves dimensions only with separately retained exact object/checkpoint evidence. Returns1 for inventory even with legacy NULL reference; `recovery424.accepted` then remains0. | Reader success is **not** admission. Base ledger Guardian set-1, HELD→QUARANTINED, object FDs=-1; ref/session inventory normalized/quarantined. Raw hashes keep historical meaning and are not recomputed as new accepted authority. |
| R09 | `inspectionGuardianA27.node.c:682–691` | Any nonzero journal result, positive or negative, sets recovery blocked and registry not writable; only positive valid-size registry is copied; **returns78**. | No release, cleanup, restore-to-live or legacy fallback. Negative and decoded-positive are logged separately. |
| R10 | `inspectionGuardianA27.node.c:693–694`; `scratchRegistryA30.node.h:403–472`; `inspectionGuardianA27.node.c:471–486` | Only exact zero journal result tries legacy registry. Missing registry returns1; invalid refuses; valid existing registry can open Scratch/objects or fsync directory in already-removed cases. Next `release_proved` requires sealed_baseline and exact live accepted Source checkpoint, which a cold process has not restored. | Legacy no-file fallback does not establish free capacity or final release. Potential fsync/read/FD/lock effects must not be called “no effects”; no accepted final unlock path follows from missing recovery evidence. |

**Sideband absence is not sideband conflict:** both absent can return a successful
*legacy inventory* decode (`references=0`); partial/invalid/conflicting returns
failure. No operational acceptance may be inferred from either return value.
An orphan sideband with both base files absent is explicitly refused.

### Additional connected source constraint: in-process reference FD access mode

`localMetadataA422.node.h:209` creates reference journals O_RDWR;
`r422_metadata_consume` at 231–249 returns the same FD to
`bootstrapJournalA403.node.h:349–356`. No read-only conversion is performed
there. `r418_reference_recover:517–520` reuses a nonnegative retained FD.
For reference version4, `r420_reference_decode:498–500` calls
`r416_journal_read(..., readonlyOnly=1)`, whose
`journalCompatibilityA416.node.h:27–29` rejects O_RDWR.

Thus a valid reference file with the still-retained production O_RDWR FD
can fail the **in-process Owner-loss inventory decode**, independently of
its bytes; cold recovery opens O_RDONLY and does not have that particular
access-mode contradiction. This is a source-derived refusal condition,
not a tested regression or authorization to close/reopen/change recovery
custody. It does not free charges or grant admission. It is retained as an
additional investigation finding, not silently assumed to be successful
reference recovery.

## 4. In-process Owner loss, cleanup and marker retirement

| Step | Exact source and lines | Order and effect |
|---|---|---|
| L01 | `inspectionGuardianA27.node.c:601–641` | Quarantine services; optionally persist already-owned registry quarantine. If bootstrap reached journals, call readonly decode/handoff then quarantine live HELD charges and block registry recovery. Reap actual Owner, kill/drain children under existing custody, verify Source. Wait for observer command R; C is not recovery authority. No audit execution or Owner RECOVER grant occurred. |
| L02 | `inspectionGuardianA27.node.c:430–448`; `localStorageA40.node.h:208–238` | Actual cleanup reference callback is NULL. Existing HELD object cannot pass NONE proof; uncertainty quarantines and retains charge. Local unlink/punch/close, even if independently authorized, does not decrement R39. Cleanup loop finally returns0 rather than certify provider release. |
| L03 | `inspectionGuardianA27.node.c:471–504`; `lifecycleControllerWave4.node.h:12–24` | Release first rejects registry recovery blocked and UNCERTAIN/RETIRING/MARKER_RETIRING. Require exact sealed baseline, source/object/reference/drain proofs; begin lifecycle refuses QUARANTINED. Close Source/baseline references once; commit local retirement without freeing holds. |
| L04 | `inspectionGuardianA27.node.c:505–519`; `markerLifecycleWave3.node.h:183–252,161–177` | **Before original marker retirement**, independently reserve/intent/create/write/fsync settlement refusal object; verify exact bytes, identity, canonical dimensions/hold/checkpoint and both base/reference slots; enter marker retirement; only then close/unlink/fsync original marker and commit its local retirement. Intermediate uncertainty retains refusal and quarantines. |
| L05 | `lifecycleControllerWave4.node.h:36–67,74–104`; `inspectionGuardianA27.node.c:525–544` | Marker-retired is local state, not destroyed accounting. Require refusal same + independent terminal callback (currently NULL) + authenticated provider release provenance + no quarantined/unknown states, then each eligible actual destructor. Final gate requires all obligations UNUSED/DESTROYED before last lock close. |
| L06 | `metadataLifecycleWave2.node.h:14–31,172–215`; `providerReservationA40.node.h:61–92`; `resourceAdmissionA39.node.h:112–144` | Refusal has no accepted successor: cannot terminal-release/reuse slot61; QUARANTINED cannot be destroyed. Provider RELEASED flag alone is insufficient: only canonical authenticated release sets volatile provenance. Destructor validates accounting + terminal hook before decrement. Root/bootstrap/refusal obligations prevent final unlock. |

No production unlink/retirement path for `R424_REFUSAL` was found in the audited
source. No production installer for `terminal_authority424`, provider verifier/
reservation or metadata terminal verifier was found. Those absent authorities
remain UNKNOWN, not inferred from comments, tests or field assignments.
