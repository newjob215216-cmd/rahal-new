# RAHAL P2.12 U2 — F02 read-only startup and recovery audit

## Finding and disposition

**F02 remains OPEN — ACCEPTED_EVIDENCE_MISSING.**

The source does not supply an authenticated, durable association that establishes
“both Source refusal markers absent” as an authorized initial state or accepted
recovery state. The exact negative rule is already approved; it does not need
to be re-decided. The mechanism/accepted proof binding that would satisfy it
has not been recovered.

There is also an important independent refusal: the current actual Guardian
main evaluates an incomplete whole-engine manifest and returns **78 before
normal bootstrap, broker or explicit recovery mode dispatch**. Real provider
authority is independently unavailable. Therefore this audit does **not** prove
that a current production invocation can create files, admit the application,
unlock, return capacity or release the provider. It proves a missing connected
startup-authority binding that must not be hidden by those other blockers.

**No implementation was performed.** No source, tests, project documentation,
configuration, Git state, historical evidence or runtime data was modified.
Only fresh ignored audit evidence was written in this delivery directory.
No tests, compilers, application/Guardian/Owner/worker processes, SQLite opens,
provider/network calls, Actions, qualifications, deployments or restarts ran.
Existing workspace services were not operated by the audit.

## 1. Baseline discrepancy reconciled, not recreated

The directive expected HEAD `36cd603c75dbfaad1b19e5d3d118af932c2d43db` and
three unstaged F01 paths. That was **not** the observed state at audit entry.

| Identity | Actual entry state; preserved through audit |
|---|---|
| Workspace | `/home/runner/workspace`, existing Owner-designated direct-Main workflow; Git branch name is not independent proof of a Replit UI identity |
| Branch | `chore/dev-workspace-auth-hardening` |
| HEAD | `b47a7d4fcd8fb4a3c8041f07ec7f08e23431b2e5` |
| Parent | `36cd603c75dbfaad1b19e5d3d118af932c2d43db` |
| Committed tree | `b84c67d97d375e8d8478284994a149007c9c0eaa` |
| Index SHA-256 | `b8608181bdce027cde635a27661f969c4edb72ddb4223fb244932d9c24c6da2a` |
| `ls-files -v` SHA-256 | `5535c3dca418b50edd2bebae10f35df6730bf9a19ce316ca8f8c53b9613f90cd` |
| Staged diff | Empty |
| Unstaged diff | Empty |
| Untracked nonignored paths | None |
| Working tree | **CLEAN**, not the earlier three-unstaged-file state |
| Descendant subject | `Update bootstrap journal and expand lifecycle and wiring test coverage` |

The observed HEAD's **entire immediate-parent binary/full-index diff equals
the delivered F01 `complete.diff` byte-for-byte**, with exactly those three
paths, 139 insertions and 9 deletions. Its parent is exactly the expected HEAD.
All **4,763** audited live input hashes equal the delivered F01 after-image
hashes. This is an exact source-continuity reconciliation, not an inferred
semantic similarity.

The actor/interface that created the already-existing descendant is **UNKNOWN**.
Commit metadata alone does not prove a Replit Git Pane operation or a platform
checkpoint actor. This audit did not create it, did not reset to its parent and
did not recreate an unstaged patch.

`baseline-reconciliation.json` preserves both expected and actual identities.
`before.json`, raw stage entries, flags, refs, parent graph, starting diffs and
`preservation.json` bind the observed entry/exit state. Initial preflight rejected
the expected exact-Git assertion; the subsequent read-only reconciliation proved
the exact descendant. That observation is not a failed application test and
was not suppressed or turned into a fabricated baseline match.

### Exact local refs

These are local observations only; no remote was contacted or refreshed:

| Ref | Exact object |
|---|---|
| `refs/heads/chore/dev-workspace-auth-hardening` | `b47a7d4fcd8fb4a3c8041f07ec7f08e23431b2e5` |
| `refs/heads/main` | `39183659a636ebbf50ef2870305c199a32eb3969` |
| `refs/heads/replit-agent` | `fa07f44e177e62869a8115a092ff2fe7e5660a6c` |
| `refs/heads/subrepl-acme7kqg` | `ee70a7eaa1cf5cfc75938bf585e4ff30fc18295a` |
| `refs/remotes/gitsafe-backup/HEAD` | symbolic to `refs/remotes/gitsafe-backup/main`, resolving to live HEAD |
| `refs/remotes/gitsafe-backup/main` | `b47a7d4fcd8fb4a3c8041f07ec7f08e23431b2e5` |
| `refs/remotes/gitsafe-backup/main-old-20260927-6679c4528ba57b0c487441ba4761ec15b8afa24f` | `6679c4528ba57b0c487441ba4761ec15b8afa24f` |
| `refs/remotes/origin/HEAD` | symbolic to `refs/remotes/origin/main`, resolving to `f53eabb3c6a552b603d9d169a146281a765d2f86` |
| `refs/remotes/origin/main` | `f53eabb3c6a552b603d9d169a146281a765d2f86` |
| `refs/replit/agent-ledger` | `fa07f44e177e62869a8115a092ff2fe7e5660a6c` |

This is **not** a GitHub synchronization claim. Local tracking refs are not a
new authenticated remote observation.

## 2. Exact F01 preservation

Prefix: `artifacts/rahal/lib/rawEvidence/persistence/`.

| File | Preserved SHA-256 |
|---|---|
| `bootstrapJournalA403.node.h` | `5a3c218fc5e283fc7ecdcd65e5e1b0138943adf224d6c04f75ad2807dded5871` |
| `metadataLifecycleWave2.node.test.c` | `2f39c50d36c41c773dd0f35309b17442a9657cc8fce4553f040ff8d847756672` |
| `metadataWiringWave2.node.test.ts` | `71a30a801094a4083cf16e00fcb072d8ee8d171803f6a494a54c7db73d13e26e` |

- Delivered F01 archive: **5,823,182 bytes**,
  SHA-256 `5186b069c8d24f69aecac75ce740fa689769cdbf3b1c3c4d5e4eda9172f6aa12`.
- Its ZIP CRC and all 362 internal checksum entries were independently read
  and verified; no archive was restored over source.
- Exact reviewed F01 full diff SHA-256:
  `65f1542bb640838c2c60489658548903bee42ec97477bbbbe99cb360d2ab889f`.
- Current working diff is empty (SHA-256
  `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`);
  it is **not** falsely reported as the reviewed nonempty patch.
- All 4,763 audited source inputs and 2,865 retained historical/F01 evidence
  inputs remain byte-identical.
- F01 remains source-level corrected, **not runtime qualified**. Historical
  F01 check results were not rerun and do not qualify F02.

## 3. Eight canonical skills

Read in full and independently verified byte-identical to their `.github/skills`
mirrors: `owner-authority`, `baseline-and-git-integrity`, `gate-slicer`,
`independent-verification`, `ci-test-orchestration`, `test-failure-triage`,
`p212-u2-sqlite-native`, `rahal-dev-loop`.

`skills.json` contains exact canonical/mirror paths and SHA-256 for each.
All eight were available. Core authority/baseline/verification/native skills
govern this read-only trace; CI/triage/gate/development skills were read as
required but grant no tests, implementation, Git writes or qualification.

## 4. Complete graph and matrix

The delivery includes the actual contents, not empty links:

- **STARTUP_RECOVERY_GRAPH.md**: normal entry N01–N17, explicit recovery
  R01–R10, in-process loss/retirement L01–L06. Every row identifies exact
  source path, line range, branch condition/result and effects.
- **RECOVERY_MATRIX.md**: all A–J requested states, eight required evidence
  columns and only the Owner-specified result classifications.
- **all-symbol-occurrences.json**: definitions and all textual callers across
  the audited maintained source/tooling, distinguishing tests and harnesses.
- **numbered-source-excerpts.txt** and 257 complete copied, byte-bound
  `source/` inputs for independent review without executing code.

### Key distinctions established by the actual code

1. `inspectionLeaseA27.node.c:134–139` is an **existence/error predicate**.
   Both ENOENT returns0. It does not decode, hash or authenticate either marker,
   inspect journals, or receive any accepted initial/recovery proof.
2. Its two calls bracket acquiring the existing exclusive lock (164–167).
   A second-check failure intentionally keeps the lock held. Neither call
   authorizes creation or frees a charge.
3. `inspectionGuardianA27.node.c:411–428` tests settlement refusal, volatile
   bootstrap phase, legacy R39 files and in-memory holds. It never calls
   `r403_recovery_open`, never checks a trusted initial-state record and never
   scans the staging new-format journal inventory before fresh bootstrap.
4. Initial journal creation happens inside actual
   `localMetadataA422.node.h:206–228`, called from metadata reserve at
   `bootstrapJournalA403.node.h:332`; it is not delayed until the later
   `authority->consume` loop. Five R39 holds and provider readiness precede it.
   Original Source marker creation occurs later, at Guardian 836–840.
5. `r403_recovery_open` **0** = both matching base and reference names absent;
   **1** = decoded quarantine inventory; **-1** = partial/malformed/conflicting
   pair. No return means accepted operational recovery or free capacity.
6. Complete absence of references can be accepted as legacy inventory
   (`r418_reference_recover=0`), whereas one missing or invalid reference
   refuses. A NULL reference may make readonly decode succeed, but
   `recovery424.accepted=0`; it is not a fully accepted v2/v4 raw pair.
7. For any **nonzero** new-format recovery result, actual explicit recovery
   blocks registry writes/recovery and returns78. Both valid and invalid
   inventory remain nonadmitting; invalid never falls through to old FREE.
8. A hash-valid and internally consistent old marker+pair does not prove the
   latest authorized generation. Cold expected epoch/namespace/generation
   derive from the candidate old marker itself (Guardian 680–681).
   Cross-pair consistency is not independent anti-rollback authority.
9. In-process valid recovery handoff clears previous accepted-use masks,
   quarantines metadata/ledger/ref inventory and invalidates historical FDs.
   Separately retained exact checkpoint quantities are not a new live issuer.
10. Source marker retirement is distinct from settlement refusal retirement.
    The latter has no approved successor or production unlink/destruction
    route, and ordinary cleanup cannot make its R39 charge reusable.
11. A further source-only refusal was identified: in-process recovery retains
    the actual O_RDWR reference journal FDs, but version4 reference decode
    requires O_RDONLY. The exact connected FD provenance and rejecting check
    are recorded in the graph. Cold recovery's O_RDONLY opens differ.
    No FD was opened, closed, converted or tested to investigate this.

## 5. Both-markers-absent evidence analysis

| Required independent binding | Available actual source facts | What is missing |
|---|---|---|
| Owner / issuer authority | Private supervisor credentials bind an actor; W4I and ODR constrain authority | No accepted durable authorization attesting initial or recovered state for that actor/storage lineage; process credentials do not attest historical absence |
| Namespace | New bootstrap namespace is passed from ownerStart; journal names include namespace | No independently accepted current namespace and proof that differently named prior namespaces have no outstanding obligations |
| Generation | Volatile bootstrap and stored journals compare generation | No trusted latest-generation anchor or accepted transition establishing that a candidate is current, rather than erased/replayed |
| Source identity | Build source hash and exact site hashes checked in journal paths | No accepted initial/recovery authorization bound to that source; normal empty-marker check does not consume it |
| Storage identity | Descriptor/stat/statx checks bind current root/stage inode/mount | No authenticated durable association proving prior storage/namespace replacement, restore or rollback has not removed evidence |
| Journal sequence | Base adjacent slots and reference sequence/hash comparisons | No accepted independently fresh checkpoint tying the absence case to last authoritative state or proving no earlier journals ever existed |
| Recovery state | Inventory decode and volatile recovery424 exist | No accepted durable initial/recovery outcome that grants new issuance in the both-absent branch |

Consequently the same local observations can occur after legitimate initial
setup, marker deletion, storage rollback, incomplete bootstrap before marker
publication, lost journal state, interrupted marker creation, lost inventory,
namespace replacement, or source/generation replacement. The predicate has no
input that distinguishes those histories.

Directory existence, an empty directory scan, missing PID, elapsed time,
process exit and marker ENOENT do not supply the missing evidence. O_EXCL on a
newly derived journal name can protect that *name* against overwriting; it
cannot establish that a missing or other-generation history had no charges.
No Genesis record, token, receipt, lineage anchor or authority transition has
been introduced by this audit.

## 6. Resource and effect restrictions — what can and cannot be proved

| Restriction | Actual source proof / location (persistence prefix) | Conclusion and limit |
|---|---|---|
| UNKNOWN must not become available capacity | `resourceEnvelopeA40.node.h:44–65`; Guardian main 643–652; sourcePolicy 74–91 | Current whole-engine UNKNOWN refuses. **Not sufficient to prove** the both-absent predicate distinguishes unknown prior history from genesis; F02 remains missing. |
| Preserve existing HELD / QUARANTINED | Guardian 411–428; `resourceAdmissionA39.node.h:112–144`; `journalCompatibilityA416.node.h:57–65` | Existing in-memory holds block fresh clear; quarantine does not decrement; recovered inventory cannot mutate as live issuer. Lost/deleted evidence is not reconstructed merely by these checks. |
| Do not bypass R39 before creation | `localMetadataA422.node.h:138–211`; `markerLifecycleWave3.node.h:55–83,125–158,183–194` | Own canonical holds precede bootstrap/control physical creation. This does not prove no prior run obligations were lost. |
| Ambiguous recovery must not authorize physical creation | Guardian 682–691; `bootstrapJournalA403.node.h:567–626` | Explicit new-format recovery does not authorize create. **Normal both-absent path lacks the accepted classification/binding**, even though independent current gates refuse. Cannot issue an unconditional all-future-path compliance claim. |
| Local retirement is not destroyed | `localStorageA40.node.h:208–235`; `markerLifecycleWave3.node.h:161–177`; `metadataLifecycleWave2.node.h:172–212` | A verified local unlink/close can be local retirement only; charge retained until canonical terminal hook. Ambiguous reference state quarantines. |
| Provider release cannot be fabricated | `providerReservationA40.node.h:61–92`; `lifecycleControllerWave4.node.h:59–104` | Canonical authenticated release is necessary; assigning RELEASED alone does not create volatile provenance. Production provider installation/receipt absent. No provider call performed. |
| Reference consistency cannot be skipped on new-format path | `bootstrapJournalA403.node.h:168–198,510–587` | Partial/conflicting reference pair refuses; both absent is explicitly legacy inventory, not all-reference closure. Normal startup lacks linkage to this recovery inspection. |
| Accepted checkpoints retain order | `bootstrapJournalA403.node.h:200–284`; `metadataLifecycleWave2.node.h:335–375`; handoff 12–68 | Base write, reference bind and metadata settle required before ACK; raw handoff before normalization, no stale known masks. Independent latest-checkpoint/freshness remains unproved for rolled-back coherent storage. |
| No final unlock from missing/ambiguous evidence | Guardian 471–544; lifecycle 59–104 | Registry blocked/uncertain states, missing baseline, NULL terminal callback, provider evidence and remaining canonical holds block final lock close. Cold legacy path cannot supply the live sealed-baseline/accepted-control state. |
| Do not retire settlement refusal on local cleanup | `metadataLifecycleWave2.node.h:14–31,172–195`; marker lifecycle 183–252 | No accepted successor; refusal cannot ordinary-terminal-release or reuse its slot. No production unlink route found. |

Read-only opens, flock and control/limit changes are real effects if a reviewed
conditional runtime branch is invoked. Legacy registry recovery can also fsync
a directory before later release refusal. These must not be misreported as
“no effects” simply because there is no successful final cleanup.
None were invoked in this investigation.

## 7. Exact Owner authority versus proposals and facts

| Requirement / statement | Actual reference and status | Permitted operation now | Unresolved input / consequence |
|---|---|---|---|
| Audit only; preserve F01; no runtime/source/Git changes | Current uploaded directive, sections1–9, copied exactly as `authority/current-directive.txt` | Read-only source/Git/archive inspection and requested evidence delivery only | No F02 repair or qualification permission |
| Both markers absent must not permit startup without accepted recovery evidence | Owner W4I §4, original `attached_assets/Pasted-Continue-the-already-Owner-approved-Wave-4-source-work-_1795722322516.txt:70–83`; recovered copy is byte-identical | Assess existing source against **already approved prohibition** | Missing connected accepted binding, not an undecided prohibition |
| Explicit RECOVER plus Repository Control; PID/timeout/heartbeat not enough | Owner Decision Register dated **9 November2026**, §6 “Recovery”, PDF pp4–5; recovered text `authority/ODR.txt:250–267` | Read and assess governing direction | Original explicit operational capability, current lineage/freshness and concrete proof still needed; this audit grants no recovery |
| Preserve lineage across copy/restore/clone; no counter rollback | Same ODR §6 “Copy / Restore / Clone”, recovered text263–267 | Authority comparison only | Internally matching journal hashes do not establish anti-rollback |
| Reserve before effects; keep dimensions/references and charges while uncertain | W2 §§3,6–7 (original matched loose upload; full copy supplied); W3 §2A–D | Static source lifecycle verification only under current directive | Missing external provider/terminal/dimensional facts not synthesized |
| Preserve pre-release checkpoints and identity; torn post-release must refuse; no invented schema/RESERVED bypass | W4I §3,46–68 | Analyze, not alter persisted semantics | F05 post-release representation remains unresolved; not solved by F02 |
| New independent Genesis and lineage anchor | `authority/DRAFT.txt` §Decision8,295–329; **PROPOSED — AWAITING OWNER REVIEW**,7–13 | Read-only identification as proposal, **not** authority | No source change, schema or anchor/trust-source approval inferred |
| Gate/source progress is not qualification | ODR §12; current directive224–232; `replit.md` | Report exact limits | No source/test claim closes R3/R4/U2 or activates U3/U4 |

Exact authority hashes:

| Record | SHA-256 |
|---|---|
| ODR recovered PDF | `689ea4577b45bbba7cae6b0d3c1f8767bc05b59dd5326038bd8814234bfc39db` |
| ODR recovered text | `afac67fa481604c7957ce2411717e4d5f0aecdf3089faa81ba4abfa5bc398ad9` |
| W2 | `03bab8434e39ede11d178fc6f70537ed9dea8f5e908f4d25cee677ae858c9174` |
| W3 | `91ba33686f3613d5980a28c2bc6991807b67af7c913cd9958f189fba8dba8ab0` |
| W4I | `ec298102fac32e01b9a6983b7b9ed84820643a9ec0fe0476a94a00a44a3cb72f` |
| Unapproved terminal/recovery draft | `50d11932eb77400c752ada3ffd8a7df3d169dc0794cd81aeca13f883258b2c15` |

The ODR PDF and text were independently read/hashed as retained recovered
evidence. A matching loose PDF upload was not established in this scan; no new
external authenticity attestation is claimed. The read text, not an agent
report's paraphrase, governs the conclusions. Some earlier register quote line
numbers differ from this exact extracted copy; the line ranges above bind to
the delivered text.

## 8. Missing records, decision and evidence — precisely bounded

1. **Missing evidence:** accepted authenticated current initial/recovery
   authority with all seven bindings in §5. No existing durable record in the
   reviewed connected production flow is consumed by the both-absent predicate.
2. **Missing source enforcement:** normal startup does not establish that
   binding before the first potential bootstrap file create. This is not
   permission to insert an invented token/record or blanket workaround.
3. **Missing Owner-level mechanism, only if no existing accepted record can be
   supplied:** identify the authoritative issuer/trust provenance and durable
   representation/location of initial-state versus prior-run recovery evidence,
   its current-generation/checkpoint/rollback binding, and the exact transition
   permitting fresh issuance. This precise question is unresolved. The
   already-approved rule “absence alone is insufficient” is **not** being
   requested again. The draft §Decision8 does not answer it authoritatively.
4. **Original records not recovered:** exact original A10 §6, A20 §13,
   A21 §§4–10 with originating approval provenance. Current scan covered
   **116 loose uploaded txt/md records** and **14 uploaded ZIP central
   directories**, plus the recovered canonical records. No original-name
   archive candidate or new accepted absence-authority record was identified.
   Nested archive bodies, arbitrary unnamed PDF scans and remote records
   were not exhaustively searched; **global nonexistence is not claimed**.
   Those original Guard authority gaps remain F03, not a fabricated new F02
   decision or operational Guard Oracle approval.
5. **Independent unresolved requirements:** real authenticated provider
   reservation/release/trust provenance, complete whole-engine source-resource
   bounds, all-holder terminal proof and accepted durable post-provider-release
   settlement remain absent. No local allocation or decoded snapshot replaces
   them; this audit does not attempt F03/F05 or resource implementation.

The specification fixture's “initial permit state” matches are about
repository-issued permit state-machine constraints, not an independent
authorization for missing Source markers. They do not define a new native
Genesis/recovery trust source.

## 9. Evidence, verification and final state

- All eight skill mirrors verified; F01 archive CRC/checksums, exact
  parent-to-descendant patch, three current hashes and all audited source
  after-images verified read-only.
- No application/fixture/model/static test suite or compilation ran.
- No runtime/SQLite/provider/native/Actions/acceptance result was generated.
- Raw source, exact line excerpts, symbol occurrences, original authority
  copies, input inventories, Git before/after and preservation records are
  included. Search candidates are explicitly not authority.
- `SHA256SUMS.json` and `SHA256SUMS` bind every other packaged evidence/input
  file; they exclude themselves and the final ZIP to avoid circular hashing.
  ZIP digest/size are provided separately in the delivery card/response.
- This is a scoped audit, not a complete filesystem snapshot or a claim that
  local chmod/checksums are immutable storage.

**Final disposition:** F01 source correction preserved; F02 OPEN; R3 OPEN;
R4 OPEN; U2 OPEN; U3/U4 INACTIVE; application admission CLOSED;
native materialization REFUSED; capacity NOT_RESERVED;
accounting.complete=false; development publication BLOCKED.

No stage, commit, push, fetch, reset, restore, amend, merge, rebase, cherry-pick,
branch switch or Git-internals modification was performed. The initial
already-committed F01 descendant, clean tree and index were preserved.
