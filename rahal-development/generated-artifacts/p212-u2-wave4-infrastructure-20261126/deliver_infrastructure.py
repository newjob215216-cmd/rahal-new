"""Actual source plus obligation-specific, source-bound infrastructure evidence."""
from evidence_infrastructure import R,O,LAST,previous,sha,save,js,git,identity
import json,csv,io,difflib,zipfile
P="artifacts/rahal/lib/rawEvidence/persistence/"
V=O/"checks-attempt2"
before=json.loads((O/"before-source.json").read_text())
after=json.loads((O/"after-source.json").read_text())
entry=json.loads((O/"before-identity.json").read_text())
ending=json.loads((O/"after-identity.json").read_text())
expected={P+n for n in ("metadataLifecycleWave2.node.h","markerLifecycleWave3.node.h",
 "lifecycleWave4.node.test.c","metadataWiringWave2.node.test.ts")}
changed=sorted(p for p in set(before)|set(after) if before.get(p)!=after.get(p))
assert set(changed)==expected
for k in ("branch","head","parent","tree","index_sha256","staged_sha256"):
 assert entry[k]==ending[k]
for label in ("refs.txt","staged.diff","index-entries.bin","index-flags.txt","graph.txt","untracked.bin"):
 assert (O/("before-"+label)).read_bytes()==(O/("after-"+label)).read_bytes()
assert not (O/"before-staged.diff").read_bytes()
assert len(before)==len(after)==4755
def csvwrite(name,rows):
 f=io.StringIO(newline="");w=csv.DictWriter(f,fieldnames=list(rows[0]))
 w.writeheader();w.writerows({k:json.dumps(v) if isinstance(v,(dict,list)) else v for k,v in row.items()}
  for row in rows);save(name,f.getvalue().encode())
def ref(file,needle):
 path=P+file;text=(R/path).read_text()
 lines=[i for i,line in enumerate(text.splitlines(),1) if needle in line]
 assert lines,(path,needle)
 return {"path":path,"line":lines[0],"needle":needle,"sha256":sha(text.encode())}
rows=[]
for p in changed:
 old=(O/"before-images"/p).read_bytes();now=(R/p).read_bytes()
 assert sha(old)==before[p]["sha256"] and sha(now)==after[p]["sha256"]
 diff=list(difflib.ndiff(old.decode().splitlines(),now.decode().splitlines()))
 rows.append({"path":p,"status":"M","role":"test" if ".test." in p else "production",
  "before_sha256":sha(old),"after_sha256":sha(now),
  "insertions":sum(s.startswith("+ ") for s in diff),"deletions":sum(s.startswith("- ") for s in diff)})
 save("changed-source/"+p,now)
js("SOURCE_HASHES.json",rows);csvwrite("CHANGED_FILES.csv",rows);js("ABSENT_BEFORE.json",[])
save("complete-source.diff",git("diff","--binary","--no-ext-diff","--no-textconv"))
save("tracked.stat",git("diff","--stat"));save("tracked.name-status",git("diff","--name-status"))
for p in after:
 if p.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/")):
  data=(R/p).read_bytes();assert sha(data)==after[p]["sha256"]
  save("full-source/"+p,data)
archives=json.loads((O/"historical-packages.json").read_text())
assert all(sha((R/p).read_bytes())==h for p,h in archives.items())
eleven=json.loads((O/"preserved-eleven.json").read_text())
assert all(sha((R/p).read_bytes())==h for p,h in eleven.items())
for name,h in json.loads((O/"skill-mirrors.json").read_text()).items():
 assert sha((R/".agents/skills"/name/"SKILL.md").read_bytes())==h["canonical"]
 assert sha((R/".github/skills"/name/"SKILL.md").read_bytes())==h["canonical"]==h["mirror"]
auth=json.loads((O/"authority-bindings.json").read_text())
assert all(sha((R/p).read_bytes())==h for p,h in auth.items())
js("PRESERVATION.json",{"entry":entry,"ending":ending,"changed_paths":changed,
 "unchanged_non_target_source_paths":4751,"all_entry_paths_preserved":True,
 "entry_matches_previous_complete_source":True,"historical_packages_verified":archives,
 "wave1_eleven_files_byte_exact":True,"eight_skill_mirror_pairs_byte_exact":True,
 "protected":"All non-target paths, including frozen journal/provider/pins, Health, Task8, Phase1/2, API/mobile/schema, U1/U3/U4",
 "Git":"Branch/HEAD/parent/tree/index/staged content/flags/graph/refs unchanged; no Git writes",
 "remote":"Only local/tracking refs observed; network prohibited; no current GitHub synchronization claim"})
for label,folder in (("wave2",previous.prior.old.W2),("wave3",previous.prior.W3),
 ("wave4",previous.W4),("wave4-continuation",LAST)):
 old=json.loads((folder/"after-source.json").read_text())
 original_paths={r["path"] for r in json.loads((folder/"SOURCE_HASHES.json").read_text())}
 js(label+"-preservation-crosswalk.json",[
  {"path":p,"historical":old.get(p),"entry":before.get(p),"ending":after.get(p),
   "disposition":"BYTE_IDENTICAL" if old.get(p)==after.get(p) else
    "Prior authorized descendant unchanged this delivery" if before.get(p)==after.get(p) else
    "Current authorized refusal guard extension; complete before-image retained"} for p in sorted(original_paths|set(changed))])
canon=lambda x:json.dumps(x,sort_keys=True,separators=(",",":"),ensure_ascii=True).encode()
union={"files":before,"missing_paths":[],"excluded_paths":{}}
for i in (0,1):
 m=json.loads((O/f"before-manifest-{i}.json").read_text())
 union["missing_paths"]+=m["missing_paths"]
 union["excluded_paths"].update({k:v for k,v in m["excluded_paths"].items() if v!="outside explicit source scope"})
union["missing_paths"]=sorted(set(union["missing_paths"]));js("source-manifest.json",union)
untracked=[p.decode() for p in (O/"before-untracked.bin").read_bytes().split(b"\0") if p]
umbrella={"format":"rahal-umbrella-baseline-v1","repository":"newjob215216-cmd/rahal",
 "branch":entry["branch"],"head":entry["head"],"tree":entry["tree"],
 "parent_commit_graph_sha256":sha(("\n".join(sorted((O/"before-graph.txt").read_text().splitlines()))+"\n").encode()),
 "staged_content_sha256":entry["staged_sha256"],"working_diff_sha256":sha((O/"before-working.diff").read_bytes()),
 "untracked_manifest_sha256":sha(canon({p:before.get(p,{"excluded":True}) for p in untracked})),
 "source_manifest_sha256":sha(canon(union)),"references":{"authorities":auth,"historical_packages":archives}}
js("UMBRELLA_BASELINE.json",{"inputs":umbrella,"sha256":sha(canon(umbrella)),
 "index_observation_not_fingerprint":entry["index_sha256"]})
js("AUTHORITY_CROSSWALK.json",[
 {"requirement":"Continue approved Wave4 source scope","authority":list(auth)[-1],
  "permitted":"Independent refusal retention/identity guards and authorized pure/static/compile checks",
  "missing":"No final persisted settlement contract","consequence":"Do not construct a terminal record"},
 {"requirement":"Frozen format/provider/runtime preserved","authority":list(auth)[-1],
  "permitted":"Source-level feasibility analysis only for post-release persistence",
  "missing":"Owner-approved encoding, successor barrier and crash/recovery rules plus real B03",
  "consequence":"Post-release writer/recovery implementation stopped at decision boundary"},
 {"requirement":"LOCKSTEP","authority":"Canonical LOCKSTEP + latest Owner directive",
  "permitted":"U2 source only","missing":"U2 final acceptance/closure","consequence":"U3/U4 inactive"}])
def obligation(name,canonical,metadata,obj,checkpoint,physical,admission,cleanup,destructor,durable,source):
 return {"obligation":name,"actual_runtime_id":None,"actual_runtime_state":"UNOBSERVED: no actor launch, database or live journal inspection",
  "canonical_R39_source_binding":canonical,"metadata_slot_and_source_state":metadata,
  "object_epoch_namespace_generation":obj,"accepted_checkpoint":checkpoint,
  "physical_files_descriptors_mappings_holders":physical,"first_effect_admission":admission,
  "cleanup_retirement":cleanup,"missing_terminal_provider_evidence":
   "Actual B03 signed reserve/release provenance and independent current all-holder proof; not supplied",
  "production_destruction_caller":destructor,"durable_post_release_settlement":durable,"source":source}
dynamic="metadata_pool422.slots[5 + index in engine39.obligations of the exact reservation]"
checkpoint="Per-object s.accepted: context/serial/base and reference sequence+hash/object hash/epoch/ns/generation/reservation; all volatile, not a persisted independent terminal receipt"
bootcp="metadata_pool422.sequence/checkpoint/checkpointPhase + bootstrap403.work[].sha/references.work[].sha; paired pre-release source-bound checkpoints; NO bootstrap per-object accepted LOCAL_RETIRED checkpoint"
no_durable="NO approved production post-release representation/writer/recovery semantics"
obligations=[
 obligation("Settlement Refusal slot61","source_controls423.objects[61].reservation; ledger state must remain HELD (or quarantine on uncertainty)",
 dynamic+"; SETTLED; exact held dimensions; ordinary retirement and destruction now explicitly refused",
 "object=objects[61].generation; epoch=bootstrap403.epoch; ns=bootstrap403.namespaceId; generation=bootstrap403.generation",
 checkpoint,
 "SOURCE/.a27-settlement.quarantine, Guardian-owned FD objects[61].fd and borrowed Scratch mirror; A27Marker bytes; directory edge; aliases are not new holds",
 "r423_control_reserve -> r422_plan -> r39_reserve -> accepted INTENT before openat/fallocate/write/fsync",
 "No accepted successor barrier. r423_control_retire excludes slot61; metadata wrapper/retired/terminal guards pin it; authoritative metadata prevents lost-view reuse",
 "Generic r424_destroy_one exists but the canonical metadata terminal hook explicitly refuses this barrier",
 no_durable,ref("markerLifecycleWave3.node.h","static int r424_refusal_bound")),
]
for i in range(2):
 obligations.append(obligation(f"Bootstrap base journal {i}",
  f"bootstrap403.slots[{i}].reservation == metadata_pool422.slots[{i}].reservation; HELD until separate canonical terminal settlement",
  f"Fixed bootstrap metadata slot{i}, CONSUMED after provisioning; dynamic metadata slot for that R39 ID is not a bootstrap terminal record",
  f"object=(0xa403000000000000 XOR ns XOR {i+1}); actorEpoch=epoch; metadata ns/generation=receipt; journal slot generation is reservation ID, NOT namespace generation",
  bootcp,
  f"STAGE/.a403-journal-%016llx-{i}; one physical inode/FD borrowed by metadata pool/bootstrap and local_pool405; write buffer bootstrap403.work[] is root arena",
  "All five bootstrap holds before any O_CREAT; rounded base extent; exact inode/entry/metadata and Registry slice in canonical request",
  "r403_slot_same pins identity, r403_quarantine retains hold; no actual own journal-retirement/LOCAL_RETIRED/destruction path",
  "NO eligible bootstrap destructor; r424_destroy_one requires populated dynamic LOCAL_RETIRED metadata",no_durable,
  ref("localMetadataA422.node.h","for(unsigned i=0;i<5;i++)")))
for i in range(2):
 obligations.append(obligation(f"Bootstrap reference journal {i}",
  f"bootstrap403.references.slots[{i}].reservation == metadata_pool422.slots[{i+2}].reservation; HELD/quarantine",
  f"Fixed bootstrap metadata slot{i+2}; CONSUMED after provision; no own accepted terminal slot",
  f"object=(0xa418000000000000 XOR ns XOR {i+1}); epoch=receipt.epoch; ns/generation=receipt",
  "R418ReferenceImage v4 sequence/bootstrapSequence/bootstrapHash/inodes/reservations/sourceHash; pre-release hash pairing, no signed terminal provider receipt",
  f"STAGE/.a418-references-%016llx-{i}; Guardian-held FD shared by reference journal and metadata pool; work[] and actor reference records remain in root workspace",
  "Same five-hold bootstrap batch; filesystem-rounded sizeof(R418ReferenceImage), inode/entry proof before O_CREAT",
  "r418_slot_same / reference_commit / recovery quarantine exist; no own physical close/unlink/accepted terminal settlement",
  "NO eligible bootstrap destructor",no_durable,ref("bootstrapJournalA403.node.h","static inline int r418_slot_same")))
for i in range(2):
 obligations.append(obligation(f"Embedded Registry slice in base journal {i}",
  f"NO independent Registry R39 ID: category R39_REGISTRY component of base journal{i} reservation; do not double count or invent another obligation",
  f"Shares bootstrap metadata slot{i}; no standalone Registry terminal metadata slot",
  f"Shares exact base journal{i} object/epoch/ns/generation; payload=bootstrap403.registry / serialized image.registry",
  "engine_registry_write403 -> r403_record_for; both base/reference identities bind the embedded registry bytes",
  f"sizeof(A30Registry) slice in physical base journal{i}; in-memory registry30/bootstrap registry/root arena aliases; no production .a30 temp inode",
  "r422_metadata_reserve splits each rounded base extent between CleanupJournal and Registry; first hold also carries category metadata ceilings",
  "registry_save30 production macro routes into reserved A403 bytes; logical cleanup flags are not release; legacy standalone unlink is not this embedded object",
  "NO independent caller can decrement a category slice; r39_destroyed operates on the entire canonical base obligation",no_durable,
  ref("inspectionGuardianA27.node.c","static int engine_registry_write403")))
obligations += [
 obligation("Scratch namespace inode/entry/extent",
  "metadata_pool422.slots[4].reservation, assigned to bootstrap403.directoryReservation after consume; one canonical hold",
  "Fixed bootstrap metadata slot4; RESERVED before mkdir, CONSUMED after native identity/sync; no per-root terminal metadata checkpoint",
  "object=(0xa403100000000000 XOR ns), epoch/ns/generation from receipt, exact storage child directory identity",
  "A403 DIRECTORY_INTENT then ROOT/REGISTERED/BOUND paired snapshots and embedded registry root intent/removal; no final provider-settled record",
  "STAGE/rahal-v2-stage-<OwnerPID>-native; metadata slot4 FD, bootstrap.payload.fd, Guardian scratch, local40.root, scratch_pool413.root and Owner copies may alias or own distinct references",
  "Slot4 canonical hold before mkdir; consume requires accepted DIRECTORY_INTENT; directory fsync/parent fsync and identity before grant",
  "cleanup30 uses registered-object close/unlink and root rmdir intent/sync; retained metadata/payload/local/pool references still require independent proof; r39 hold not released",
  "NO eligible bootstrap-root canonical destructor",no_durable,
  ref("localMetadataA422.node.h","static int r422_metadata_consume")),
 obligation("Retained Scratch references and lease/reference aliases",
  "NO additional canonical ID proven for each alias; Scratch inode hold + live root workspace aggregate; unknown FD/OFD/kernel costs are NOT zero",
  "Fixed Scratch slot4 plus local40/registry30/reference records; aliases never become separate fake metadata reservations",
  "Exact payload dev/ino/mount plus namespace/epoch/generation; per-session reference/ticket IDs are not R39 byte reservation IDs",
  "R418 sessions/references/observations and actual bound namespace checkpoints; all-holder closure remains UNKNOWN",
  "metadata pool borrowed FD, payload FD, registry scratch, local namespace root duplicate, pool borrowed root, actual SCM_RIGHTS Owner/session descriptors and any SQLite/VMA/process references",
  "Existing actor/resource/source-envelope and canonical object paths; complete first-FD/OFD/kernel cost admission not proved",
  "Individual one-shot local closes are present, but no complete alias/OFD/VMA/actor terminal graph verifier is installed",
  "NO separate alias destructor; not an excuse to release the inode hold",no_durable,
  ref("inspectionGuardianA27.node.c","bootstrap403.directoryReservation=reservation")),
 obligation("Live root arena and bootstrap memory reservation",
  "root_reservation39, R39_MEMORY category0; engine39 holds ledger/policy/live workspace; no dynamic storage metadata claim",
  "No populated metadata slot for pure-memory root hold; r422_reserve_hook returns no metadata claim for pure memory",
  "object=state.rootIno, actorEpoch=state.ownerStart; native root state namespaces bound separately by bootstrap; guardian PID must remain actual issuer",
  "Ledger is snapshotted in A403; no accepted physical root-arena terminal record, and no durable post-release root destruction semantics",
  "engine39/bootstrap403/metadata_pool422/local pools/local40/source controls/session workspace/provider witness/checkpoint/message/registry static memory; process mappings/loader/stack/kernel not all quantified",
  "r40_reserve_request full source envelope before root request; exact known sizeof expression does NOT establish whole-engine maximum",
  "Cannot free the arena that still executes/owns the ledger and journals; no whole-engine terminal arena/issuer handoff is implemented",
  "NO root destructor; dynamic-object caller requires LOCAL_RETIRED storage metadata",no_durable,
  ref("inspectionGuardianA27.node.c","request[R39_MEMORY][0]=sizeof(engine39)")),
 obligation("Source baseline RecoveryMetadata slot62",
  "source_controls423.objects[62].reservation; HELD even after local retirement",
  dynamic+"; local state transitions SETTLED -> LOCAL_RETIRED only after accepted LOCAL_RELEASED",
  "object=monotone source control generation, epoch/ns/namespaceGeneration from source_controls423",
  checkpoint,
  "Sealed anonymous memfd, Guardian borrowed baseline_fd, sealed_baseline mapping, exact source-control object and Scratch mirror",
  "r422_plan/R39/INTENT before memfd/ftruncate/fallocate; memory plus storage dimensions",
  "release_proved one-shot munmap then r423_control_retire(slot62); no charge release from unmap/close",
  "YES r424_destroy_one -> r39_destroyed for exact locally retired object with both authorities",no_durable,
  ref("markerLifecycleWave3.node.h","static int r423_baseline_create")),
 obligation("Original Source marker RecoveryMetadata slot63",
  "source_controls423.objects[63].reservation; HELD after local retirement",
  dynamic+"; accepted LOCAL_RETIRED after cleanup intent/close/unlink/parent sync",
  "Exact source-control object/generation, epoch/ns/namespaceGeneration, named inode and parent",
  checkpoint,
  "SOURCE/.a27-inspection.quarantine, Guardian source-control FD, borrowed mirror; immutable state copied into substitute refusal before removal",
  "r422_plan/R39/INTENT before temp O_CREAT/fallocate/write/rename",
  "r423_control_retire(slot63) only after separately charged substitute barrier and pinned base/reference journals",
  "YES r424_destroy_one -> r39_destroyed with exact authorities; no in-memory-to-durable equivalence",no_durable,
  ref("inspectionGuardianA27.node.c","if(!r423_control_retire(R40_LOCAL_SLOTS-1)")),
 obligation("Legacy A39 recovery/reservation journal pair of names",
  "NO active new R39 ID demonstrated; writer r39_journal is definition-only in current native production source",
  "No new metadata slot/physical object inferred from helper declaration",
  "R39Journal ledger identity; old guardian retained and replacement guardian set -1 during read-only restore",
  "sha256 of serialized old ledger; no provider release receipt or accepted independent terminal proof",
  "SOURCE/.a39-reservations.pending and .a39-reservations are refused if retained; no live files inspected",
  "Legacy helper is not modern admitted A403 production writer",
  "Startup engine_clear39 refuses retained/torn names; r39_restore quarantines HELD and cannot become an issuer",
  "NO current production journal-object destructor established","NOT a terminal record fallback",
  ref("scratchReservationA39.node.h","static inline int r39_journal")),
 obligation("Legacy A402 namespace/cleanup journals",
  "No current independent runtime ID proven; pair would use l->journalReservations[0/1] if separately authorized/provisioned",
  "Not the active A403 bootstrap metadata route; do not count another pair merely because a binder exists",
  "R402NamespaceImage v2 exact root/epoch/sequence/ledger/object identities",
  "r402_namespace_commit explicitly rejects PROVIDER_RELEASED and FINAL_RELEASED; decode is quarantine inventory",
  "Generic namespace pair descriptors; no live instance or production binder caller established by static search",
  "Requires native provisioned descriptor/reservation identity; cannot fabricate by JS integers",
  "No accepted post-release writer or physical final pair-retirement path",
  "NO new eligible production destructor","NOT a terminal record fallback",
  ref("namespaceJournalA402.node.h","static inline int r402_namespace_bind")),
 obligation("Exclusive Source lease and retained Owner/broker handles",
  "No separate per-lease canonical ID proven; live root/actor resource policy must account actual FD/OFD multiplicity",
  "No standalone storage metadata charge for opening the pre-existing v2-store.lock read-only",
  "Source root + lock inode identity, Owner process/start identity; independent OFDs are distinct from SCM_RIGHTS aliases",
  "Marker/state binds original lock identity, not full terminal all-holder proof or persisted final release",
  "Guardian lock FD and actual retained Owner references; no fake fds invented in evidence",
  "Authenticated prelease read-only existing-lock exchange, then retained exclusive lock; full FD/actor costs still UNKNOWN",
  "Final lock close behind r424_final_allowed; never while any canonical hold active",
  "No storage charge destroyed merely by close",no_durable,
  ref("inspectionGuardianA27.node.c","{int fd=lock;lock=-1;if(close(fd))"))]
obligations.append(obligation("Native session/RPC cleanup sideband records",
 "NO separate R39 storage ID for each reference/ticket; backing-object canonical reservation plus the two reference-journal holds and root workspace must remain distinct",
 "R418 session/reference/observation records, not extra R422 physical metadata slots",
 "Exact record session/connection/ticket/source token and target namespace/generation; these protocol IDs are not canonical capacity",
 "R418 sideband snapshot tied to exact accepted bootstrap sequence/hash; terminal observations cannot mint provider or whole-graph authority",
 "Persisted in existing reference pair; actual native session descriptors/SCM_RIGHTS/OFD/VMA/SQLite holders remain independently relevant",
 "Existing guarded session/operation transitions and canonical backing-object creation; hidden per-reference/IPC costs remain UNKNOWN",
 "Individual reference transitions and quarantined recovery exist, but no complete independent graph closure/terminal settlement proof",
 "Backing dynamic destructor only after genuine proof; no independent reference-record storage destructor",
 no_durable,ref("referenceJournalA418.node.h","#define R420_REFERENCE_PREFIX")))
js("infrastructure-lifecycle-map.json",obligations);csvwrite("infrastructure-lifecycle-map.csv",obligations)
post=[
 ("Ordinary A403 writer","bootstrapJournalA403.node.h","static inline int r403_record_for",
  "Requires r403_metadata_valid and r403_provider_valid; metadata verification requires RESERVED. Phase grammar only permits existing bootstrap/bind transitions",
  "Calling it after authenticated release is rejected/quarantined; bypassing checks is prohibited"),
 ("Provider reservation check","bootstrapJournalA403.node.h","static inline int r403_provider_valid",
  "p.state==RESERVED, authenticated reservation digest and freshness/shape/volume constraints",
  "No RELEASED allocation/journal authority"),
 ("Metadata authority","localMetadataA422.node.h","static int r422_metadata_verify",
  "r422_provider_ready requires RESERVED; bootstrap slots must match actual held named files; settle calls verify again",
  "Local metadata settle cannot certify a post-release final transaction"),
 ("Object phase writer","bootstrapJournalA403.node.h","if(phase==R402_PROVIDER_RELEASED||phase==R402_FINAL_RELEASED",
  "Existing enum values are explicitly rejected by actual production namespace writer",
  "Presence of names in an enum is not approval to encode terminal semantics"),
 ("Provider receipt retention","providerReservationA40.node.h","typedef struct {",
  "R40Provider holds reservation body + digest; release witness holds parsed bodies/hashes/verifier pointer only in volatile memory",
  "Original canonical signed bytes/signatures and trust provenance are NOT durably retained by these structures"),
 ("Base layout fields","bootstrapJournalA403.node.h","R39Ledger ledger;R40LocalObject objects",
  "Frozen v2 has ledger/objects/phases/source/reservation providerReceiptHash/localReceiptHash, but no approved signed-release artifact binding/terminal all-holder/final settlement protocol",
  "Hash field repurposing or new meanings would change persisted semantics even with identical sizeof"),
 ("Reference layout","referenceJournalA418.node.h","#define R420_REFERENCE_PREFIX",
  "v4 ties references/sessions/observations to accepted bootstrap hash/sequence and physical pair identities",
  "No approved original signed release retention/successor-barrier/final-settlement meaning"),
 ("Accepted checkpoints","journalCheckpointWave3.node.h","typedef struct {",
  "R423Checkpoint is volatile derivative acceptance; not part of serialized base/reference layouts",
  "Cannot recover terminal authority or dimensional capacity from a pointer/hash after process death"),
 ("Recovery","bootstrapJournalA403.node.h","static inline int r403_recover_readonly",
  "Reads raw pair and reference binding, then normalizes to quarantine; torn/missing/mismatched accepted sideband never becomes FREE",
  "Old HELD is not restored as released capacity; no accepted post-release recovery result exists"),
 ("Canonical destruction","resourceAdmissionA39.node.h","static inline int r39_destroyed",
  "Canonical in-memory decrement after accounting and metadata terminal hook",
  "No fsync, provider evidence persistence or durable final ledger transaction follows automatically")]
js("post-release-feasibility.json",{"conclusion":"NOT REPRESENTABLE UNDER CURRENT APPROVED PERSISTED SEMANTICS",
 "distinction":"A struct has bytes for a ledger state, but no accepted grammar/provenance/recovery meaning for the requested terminal transaction. This is not a proof that every future frozen-layout design is impossible.",
 "scope_stopped":"Post-release record writer, terminal record decoding, successor-barrier retirement and final infrastructure settlement",
 "production_checks_unchanged":True,
 "traces":[{"item":a,"source":ref(b,c),"fact":d,"consequence":e} for a,b,c,d,e in post]})
decisions=[
 "An explicit Owner-approved durable terminal settlement representation/version or an explicitly approved reuse of the frozen format with fully defined new semantics. No such reuse is assumed.",
 "Exact immutable linkage to the original authenticated reservation and release canonical bytes/signatures, pinned trust provenance, workspace/volume/lease and signed hashes. Specify provider release ordering and status while local settlement still needs physical journal writes.",
 "Exact terminal record binding of source identity/hash, epoch, namespace/generation, every canonical reservation/object, dimensions/accounting, accepted pre-release base/reference sequences/hashes, and independent current all-holder proof.",
 "How both accepted pre-release base/reference checkpoints and original provider evidence remain preserved when alternating journal slots would otherwise overwrite them.",
 "A precise atomic commit/recovery/crash matrix for partial base/reference writes, fsync failure, repeated recovery, provider release without local commit, and local commit without final journal deletion. Torn/ambiguous means refusal/quarantine.",
 "The independently accepted successor startup-refusal barrier, where it is stored, how identity/provenance is verified, and how it survives each unlink/close/unmap, crash and final lease handoff.",
 "Explicit distinction between accepted fresh genesis and prior-run recovery when both Source names are absent; absence must never be interpreted as a completed settlement or evidence of returned capacity.",
 "Per-obligation bootstrap/base/reference/Registry/Scratch/arena retirement and exact canonical decrement/durable-accounting order, including how a live issuer arena terminates without accounting itself as destroyed while still in use."]
js("MISSING_OWNER_DECISIONS.json",{"status":"REQUIRED BEFORE A POST-RELEASE PERSISTED IMPLEMENTATION",
 "requirements":decisions,"not_provider_authorization":"Owner approval cannot create actual B03 contract/trust/receipts or prove all-holder closure",
 "not_a_proposal_approval":"This delivery records missing contract requirements only; no alternative architecture was selected or implemented"})
failure_states=[
 ("Before own admission","Original marker + lease retained","No O_CREAT if R39/dimensions/slot unknown","No decrement"),
 ("INTENT accepted, refusal absent","Original marker + pre-release journals retained","No marker removal","Charge retained"),
 ("O_CREAT partial/write/fsync error","Original marker + partial refusal path + journal intent","Any present refusal path refuses startup; not a valid settlement record","Quarantine, retain holds"),
 ("Barrier checkpoint accepted","Exact refusal bytes/identity/held charge+dimensions + paired journals","Physical verification after pure canonical binding","All holds retained"),
 ("Marker cleanup intent/close/unlink fails","Separate refusal + journals/lease; original marker may also remain","UNCERTAIN, no retry/release","No charge forgiveness"),
 ("Marker locally retired","Refusal + journals/lease survive","Accepted local checkpoint does not authorize canonical release alone","Marker hold remains HELD until both independent authorities"),
 ("Refusal close requested as routine cleanup","Metadata guard refuses before durable callback","No successor barrier contract; slot61 cannot locally retire","Charge/FD/path retained"),
 ("Refusal direct canonical destruction attempted","Canonical metadata terminal hook refuses even hypothetical terminal/provider fixture","No accepted successor representation","No decrement"),
 ("Lost/reset local slot view","Authoritative metadata/ledger scan refuses slot61 reissue","Absent mirror is not destroyed capacity","HELD/QUARANTINED/unknown remain retained"),
 ("Provider RELEASED but final journal absent","Retained refusal + old HELD pair","Existing RESERVED checks preserved; no synthetic final record","No durable settlement claim"),
 ("Torn or missing accepted journal sideband","Source refusal/marker and recovery quarantine","No old FREE fallback","No capacity resurrection"),
 ("Both Source names absent","Not accepted settlement evidence","Current source has no positive durable final/genesis/recovery discriminator; this part remains a required Owner contract. Existing source envelope/provider/admission refusals unchanged, not proof of terminal recovery","No newly enabled startup or closure; gap explicitly unresolved")]
csvwrite("refusal-failure-state-map.csv",[dict(zip(("state","barrier","source_behavior_or_missing_contract","accounting"),r)) for r in failure_states])
js("startup-absence-boundary.json",{
 "Owner_marker_check":ref("inspectionLeaseA27.node.c","static int marker_present"),
 "Guardian_check":ref("inspectionGuardianA27.node.c","static int engine_clear39"),
 "recovery_entry":ref("inspectionGuardianA27.node.c",'if(argc==3&&!strcmp(argv[1],"--recover"))'),
 "source_fact":"Presence/error refuses; both absent alone is not positive accepted terminal recovery. Explicit recovery reads original/refusal marker and cannot infer a lost stage binding from no marker.",
 "unresolved":"No approved positive genesis/recovery/final-settlement representation links old obligations if both Source paths disappear.",
 "preservation":"No new startup admission path was added; actual whole source envelope/provider gate remains closed. This is NOT claimed as implementation of the missing accepted-recovery discriminator.",
 "required_decision":decisions[6]})
producers=json.loads((LAST/"producer-first-effect-map.json").read_text())
for row in producers:
 source=row["source"];source.update(ref(source["path"][len(P):],source["needle"]))
 if row["producer"]=="Source settlement refusal":
  row["lifecycle"]="Canonical hold/dimensions checked before and after physical verification; ordinary cleanup/retirement/direct destruction/reuse explicitly blocked pending accepted successor"
js("producer-first-effect-map.json",producers);csvwrite("producer-first-effect-map.csv",producers)
worker=[
 ("WorkerFiles declaration","storageSitesA403.node.h","{R39_WORKER_FILES","Category maps to runtimeReceipt collector; actual production actor UNKNOWN","No eligible first physical effect identified"),
 ("Other declaration","storageSitesA403.node.h","{R39_OTHER","Same ineligible collector reference; no independent actor purpose supplied","No eligible first physical effect identified"),
 ("Post-trace collector","runtimeReceiptA29.node.ts","writeFileSync(output","Outside trace, not a Worker","JSON.stringify then writeFileSync output; unadmitted collector, not production producer"),
 ("Owner receipts","inspectionActualA27.node.ts","writeFileSync(join(out","Actual retained Owner wrapper, not Worker","Result/error JSON writes; hidden V8/serialization/FS cost UNKNOWN; cannot relabel"),
 ("Native loader","runtimeActorA40.node.c","static int source_open40","Native runtime loader","Read-only openat/path walk, not writable WorkerFiles"),
 ("Actual process/SQLite actor","inspectionProcessA24.node.ts","const db=new Database","Existing SQLite actor entry, NOT executed","SQLite connection and catalog/SHM paths, not evidence of a separate WorkerFiles purpose"),
 ("Supervisor actor creation","inspectionSupervisorA24.node.ts","const child=spawn","Existing supervisor source, NOT executed","spawn sealed child; explicit tamper branches are qualification adversarial actions, not approved WorkerFiles producers"),
 ("Production Guardian create gate","inspectionGuardianA27.node.c","static int engine_native_create402","Guardian handles authenticated Owner requests only","r403_site_request(...owner=1) refuses WorkerFiles/Other ownerRequest=0"),
 ("Dynamic pool adoption","localPoolA405.node.h","static inline int r405_pool_adopt_object413","Native identity helper, not a first-effect creator","Can adopt an already admitted object, but supplies no actual eligible actor/purpose/plan/role before effect")]
js("worker-other-producer-trace.json",[{"item":a,"source":ref(b,c),"actor":d,"first_effect_or_gap":e,
 "cost":"UNKNOWN unless independently proved","eligible_production_coverage":False}
 for a,b,c,d,e in worker])
allocation=json.loads((V/"final-allocation-inventory.json").read_text())
assert len(allocation["sites"])==1056 and len(allocation["bindings"])==37 and not allocation["errors"]
save("final-allocation-inventory.json",(V/"final-allocation-inventory.json").read_bytes())
save("historical-1053-site-inventory.json",(LAST/"historical-1053-site-inventory.json").read_bytes())
save("preceding-1056-site-inventory.json",(LAST/"final-allocation-inventory.json").read_bytes())
old=json.loads((LAST/"final-allocation-inventory.json").read_text())
js("inventory-preservation.json",{"historical_sites":1053,"preceding_current":len(old["sites"]),
 "current_sites":len(allocation["sites"]),"terms":len(allocation["bindings"]),
 "site_ids_added":sorted({s["site"] for s in allocation["sites"]}-{s["site"] for s in old["sites"]}),
 "site_ids_removed":sorted({s["site"] for s in old["sites"]}-{s["site"] for s in allocation["sites"]}),
 "fixed_allowlist_unchanged":before["scripts/p212/allocation-review-a402.mjs"]==after["scripts/p212/allocation-review-a402.mjs"],
 "fixed_allowlist_sha256":after["scripts/p212/allocation-review-a402.mjs"]["sha256"],
 "current_exact_matches":sum(s["reviewed"] for s in allocation["sites"]),
 "semantic_completion_not_inferred":True})
semantics=[
 ("Five bootstrap holds","localMetadataA422.node.h","for(unsigned i=0;i<5;i++)",
  "Guardian; five R39 obligations BEFORE four journal O_CREAT effects plus deferred Scratch mkdir",
  "Base rounded*sizeof image with Registry slice; reference rounded*sizeof image; Scratch authenticated category ceiling",
  "Actual external metadata/inode/COW/replication bounds, descriptor/kernel/allocator/page/stack/overlap costs remain UNKNOWN"),
 ("Base/reference first physical effects","localMetadataA422.node.h","for(unsigned i=0;i<4;i++)",
  "Four loop iterations: openat/fallocate/ftruncate/fsync after all holds. Borrowed descriptors are aliases, not new canonical storage reservations",
  "Four separately pinned named files, exact source-derived sizes and fs.frsize rounding",
  "Open inode/FD/OFD/filesystem transaction/journal and provider amplification costs UNKNOWN"),
 ("Scratch first physical effect","localMetadataA422.node.h","if(mkdirat(p->root.fd,s->leaf,0700))",
  "Guardian only, after slot4 hold and durable DIRECTORY_INTENT; directory/parent fsync before borrowed root grant",
  "One inode+entry plus authenticated bytes/metadata ceilings; not a measured actual provider reservation",
  "Directory growth, alias FD counts, workload/copy overlap and provider physical costs UNKNOWN"),
 ("Embedded Registry","localMetadataA422.node.h","request[R39_STORAGE][R39_REGISTRY]=R403_REGISTRY_BYTES",
  "Each base hold splits one physical extent charge; no third Registry file or fake R39 ID",
  "2*sizeof(A30Registry) category slices, category metadata ceiling applied to first base hold",
  "Complete hidden/accounting/terminal cost semantics UNKNOWN; cannot independently decrement a slice"),
 ("Live root arena","inspectionGuardianA27.node.c","request[R39_MEMORY][0]=sizeof(engine39)",
  "One canonical native memory request; actual sizeof payload sum includes arena and receipt witness",
  "Exact known static payload only; remains live through ledger/journal/control execution",
  "Full process/Node/V8/Promise/Map/Error/IPC/SQLite/loader/DSO/VMA/kernel/stack/copy/actor overlap UNKNOWN"),
 ("Source refusal","markerLifecycleWave3.node.h","static int r424_refusal_create",
  "Third ordinary RecoveryMetadata object; no reuse of HELD/QUARANTINED metadata despite lost local view",
  "sizeof(A27Marker), independently rounded bytes + metadata + inode +entry; O_CREAT after own accepted INTENT",
  "Unproved category/provider capacity, first-effect kernel costs and final successor semantics UNKNOWN")]
semantic_rows=[{"subject":a,"source":ref(b,c),"actor_and_first_effect":d,
 "known_source_expression":e,"missing":f,"whole_cost":None,"safe":False}
 for a,b,c,d,e,f in semantics]
js("infrastructure-semantic-review.json",semantic_rows)
sites=[]
for s in allocation["sites"]:
 lines=(R/s["file"]).read_text().splitlines();at=s["line"]-1
 sites.append({**s,"source_context":"\n".join(lines[max(0,at-1):at+3]),
  "actor":"Guardian" if s["file"] in (P+"localMetadataA422.node.h",P+"markerLifecycleWave3.node.h",
   P+"inspectionGuardianA27.node.c") else "Source creator known; exact runtime role/caller multiplicity unproved",
  "first_effect":s["allocator"]+"; actual source expression retained",
  "semantic_review":"See infrastructure-semantic-review.json for obligation-specific reasoning"
   if s["file"] in {r["source"]["path"] for r in semantic_rows} else
   "Source context only; full semantic cost review NOT COMPLETE",
  "whole_cost":None,"quantity_overlap":"UNKNOWN for whole reachable graph",
  "hidden_costs":"Node/V8/Promise/Map/Error/IPC/SQLite/loader/filesystem/kernel UNKNOWN as applicable",
  "safe":False,"disposition":"No unknown-to-zero conversion or allowlist upgrade; unproved effects remain refused"})
js("resource-site-dispositions.json",sites)
terms=[]
for t in allocation["bindings"]:
 matches=[s for s in allocation["sites"] if s["candidateTerm"]==t["id"]]
 terms.append({**t,"candidate_sites":len(matches),"actual_creator_inventory":[s["site"] for s in matches],
  "first_effects":[s["creator"] for s in matches],"whole_cost":None,"quantity_overlap":"UNKNOWN",
  "hidden_costs":"Node/V8/Promise/Map/Error/IPC/SQLite/loader/filesystem/kernel UNKNOWN as applicable",
  "safe":False,"status":"Source-bound continuing review, not whole-engine admission"})
js("resource-term-dispositions.json",terms);csvwrite("resource-term-dispositions.csv",terms)
categories=list(csv.DictReader((LAST/"ten-category-matrix.csv").open()))
for c in categories:
 c["infrastructure_continuation"]=(
  "Retained refusal now explicitly pinned at checkpoint/terminal/retired/reuse boundaries; canonical and dimensional binding strengthened"
  if c["category"]=="RecoveryMetadata" else
  "Exact per-object infrastructure/source lifecycle and first effects mapped; final post-release persisted contract unresolved"
  if c["category"] in ("Registry","CleanupJournal","Scratch") else
  "Actual producer remains UNKNOWN; collector/supervisor/SQLite actor not falsely relabeled"
  if c["category"] in ("WorkerFiles","Other") else "No source changes to this category; incomplete terminal authority remains")
csvwrite("ten-category-matrix.csv",categories)
blockers=json.loads((LAST/"REMAINING_BLOCKERS.json").read_text())
for b in blockers:
 src=b["source"];src.update(ref(src["path"][len(P):],src["needle"]))
 if b["id"]=="POST-RELEASE-JOURNAL":
  b["remaining"]="Current approved frozen semantics cannot authenticate/retain signed release + preserve pre-release pair + represent durable terminal commit/recovery. Existing RESERVED checks and explicit terminal-phase refusals remain unchanged."
  b["engineering_solution_or_missing_input"]="STOP this persisted implementation until explicit MISSING_OWNER_DECISIONS.json requirements are approved; also requires real B03 evidence. No field/phase reuse assumed."
 if b["id"]=="FINAL-INFRASTRUCTURE":
  b["remaining"]="Each base0/base1/ref0/ref1/embedded Registry slice/Scratch/alias/root/Source obligation mapped separately. Refusal has no accepted successor and is explicitly pinned. Own infrastructure terminal paths and durable settlement incomplete."
 if b["id"]=="BARRIER-CAPACITY":
  b["remaining"]="Canonical hold/dimensions/checkpoint prerequisite strengthened; slot61 cannot be reissued from a lost mirror while authoritative metadata HELD/QUARANTINED/unknown. Actual physical/provider capacity and successor barrier remain unproved."
blockers.append({"id":"ABSENT-STARTUP-PROVENANCE","kind":"Owner persisted contract + local future integration",
 "source":ref("inspectionLeaseA27.node.c","static int marker_present"),
 "remaining":"Both names absent is not an accepted terminal/genesis/recovery record. There is no approved positive durable discriminator for prior obligations when both Source markers disappear.",
 "engineering_solution_or_missing_input":decisions[6],
 "impact":"Do not infer completed settlement or free capacity; no new startup admission was enabled. Existing overall admission remains CLOSED but is not a substitute for the missing contract."})
js("REMAINING_BLOCKERS.json",blockers)
completion=[
 ("Refusal retention","SOURCE_CHANGED; pure/static checked","Own canonical/dimensional binding plus checkpoint/retired/terminal/reuse guards connected","No accepted successor or physical qualification"),
 ("Infrastructure inventory","SOURCE-LEVEL VERIFIED","16 separate obligation/component/alias/legacy rows, canonical IDs symbolic not invented runtime observations","Live IDs/FDs/states unobserved; launches prohibited"),
 ("Post-release durable settlement","STOPPED AT OWNER CONTRACT BOUNDARY","Exact guards/fields/writers/recovery feasibility analyzed; no RESERVED check bypass","Explicit encoding/provenance/atomicity/recovery/successor decisions + B03"),
 ("WorkerFiles/Other","INCOMPLETE","Collector, Owner, SQLite actor, supervisor, loader and Guardian create/adoption paths traced","Eligible production actor/purpose/first-effect plan absent"),
 ("Resources","INCOMPLETE","Historical1053/current1056/37 terms/fixed allowlist preserved; obligation-specific semantics advanced","Hidden costs and full first-effect accounting UNKNOWN"),
 ("U2","OPEN","Source increment + scoped compile/pure/static evidence only","SOURCE COMPLETE NO; NATIVE QUALIFIED NO; UNIT CLOSED NO"),
 ("U3/U4","NOT ACTIVATED","All implementation and qualification boundaries preserved","Predecessor remains OPEN")]
assert len(obligations)==16,len(obligations)
csvwrite("u2-completion-matrix.csv",[dict(zip(("requirement","status","delivered","remaining"),r)) for r in completion])
builds=json.loads((V/"final-native-builds.json").read_text())
assert len(builds)==2 and not any(b["executed"] for b in builds)
assert "combined selected=571 passed=571 failed=0" in (V/"final-model-tests.stdout").read_text()
assert "# pass 17" in (V/"final-wiring-tests.stdout").read_text()
assert not json.loads((V/"changed-types.stdout").read_text())["diagnostics"]
assert all(json.loads(p.read_text())["exit_code"]==0 for p in V.glob("*.receipt.json"))
assert json.loads((O/"checks-attempt1/final-model-build.receipt.json").read_text())["exit_code"]==1
bound=json.loads((O/"checks-attempt2-all-inputs.json").read_text())
assert all(sha((R/p).read_bytes())==h for p,h in bound.items())
js("current-input-verification.json",{"all_match":True,"count":len(bound),
 "input_set_sha256":sha(canon(bound)),"source_set_sha256":allocation["sourceSHA256"],
 "native_builds":[{"source":b["source"],"output":b["output"],"sha256":b["sha256"],"executed":False} for b in builds]})
js("FINAL_GATES.json",{"SOURCE_COMPLETE":False,"BUILD":"2 affected native TUs Werror + relevant strict TS",
 "TESTS":"571 pure assertions;17 static tests;not integrated acceptance","NATIVE_QUALIFIED":False,
 "U1":"CLOSED unchanged","U2":"OPEN","U2_UNIT_CLOSED":False,"U3":"NOT ACTIVATED","U4":"NOT ACTIVATED",
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacityStatus":"NOT_RESERVED","accounting.complete":False})
report=f"""# Wave 4 — retained infrastructure and frozen settlement boundary

## Result

**SOURCE COMPLETE NO — NATIVE QUALIFIED NO — U2 OPEN — U3/U4 NOT ACTIVATED.**

Four changed files: two production headers and two maintained tests.
Independent source changes strengthen the separately charged Settlement Refusal:
canonical hold/quantity/checkpoint identity is required before and after physical
revalidation; ordinary cleanup/checkpoint retirement, direct canonical destruction
and slot61 reuse remain blocked while no independently accepted successor exists.
No new persisted record, field meaning, provider contract or runtime pin was added.

## Baseline / preservation

Actual entry and ending HEAD: `{entry['head']}`.
Parent: `{entry['parent']}`.
Branch: `{entry['branch']}`.
Committed tree: `{entry['tree']}`.
Index SHA-256: `{entry['index_sha256']}`.

This is the newer direct descendant of the expected prior HEAD. All4,755 entry
source paths match the delivered continuation ending manifest. No source archive
was restored. All4,751 non-target source paths, staged/index/ref/graph/flag state,
protected Health/Task8/Phase1/2/API/mobile/schema/pins, skills/mirrors and historical
packages were preserved. The working tree now has exactly four unstaged changes.
Fresh GitHub refs were not queried; only existing local/tracking refs were read.

## Production source changes

* `metadataLifecycleWave2.node.h`: native refusal classification only REFUSES
  release; it is not a filename-derived grant. Authoritative metadata/ledger
  scanning prevents reissue from a reset/lost local view. The metadata checkpoint
  wrapper refuses ordinary cleanup/release phases for this barrier before invoking
  a durable writer. `r422_retired` and canonical terminal eligibility also refuse
  its release. Quarantine still works and retains charges.
* `markerLifecycleWave3.node.h`: slot61 reservation checks unresolved authoritative
  metadata. `r424_refusal_bound` verifies the exact held canonical reservation,
  object/epoch/ns/generation, all storage dimensions, parent/backing identity,
  accepted context/index/sequences/hashes, and current object hash. The actual
  physical verifier invokes it before reading and again after physical identity
  revalidation. Existing marker/baseline lifecycle and frozen A403 layout remain.
* Tests exercise those actual pure source functions, including missing/corrupt
  charge, namespace/checkpoint/dimension mismatch, stale contexts, lost mirrors,
  quarantined holds, ordinary cleanup and direct canonical destruction attempts.
  Mock terminal/provider success remains TEST_ONLY.

## Obligation-by-obligation lifecycle

`infrastructure-lifecycle-map.json/.csv` contains16 separate rows:
Settlement Refusal; base0/base1; reference0/reference1; embedded Registry slice0/
slice1; Scratch directory; retained Scratch aliases; live root arena; baseline;
original marker; legacy A39 journal; legacy A402 pair; Source lease/Owner handles.

Each row includes the exact canonical variable/metadata index/source state,
object/epoch/namespace/generation expression, accepted checkpoint, physical file/
FD/VMA/holder aliases, admission before first effect, cleanup, actual destructor
availability and durable feasibility. **Actual numeric runtime IDs, FD numbers
and live states remain UNOBSERVED**, not made up from fixture values: actor/DB/
journal execution or live-data inspection was prohibited.

Two important distinctions:
* Embedded Registry is a category slice within **each corresponding base-journal
  canonical obligation**, not a new independent R39 ID. No duplicate hold or
  category-only destructor was invented.
* Root arena and bootstrap metadata slots0–4 are not dynamic LOCAL_RETIRED object
  records. The dynamic production destructor cannot legitimately release them.
  Borrowed descriptor aliases are not extra storage objects; missing FD/OFD/
  kernel costs are UNKNOWN, not zero.

## Post-release feasibility — implementation stopped for this part

The existing frozen format cannot represent the requested terminal transaction
**under its currently approved semantics**. This is not a claim that no future
Owner-approved design could use the same byte layout.

Exact source traces are in `post-release-feasibility.json`:
* `r403_record_for` requires `r403_metadata_valid` and `r403_provider_valid`.
* The provider predicate and metadata ready/verify/settle require RESERVED.
* Both actual A403 object and legacy A402 writers explicitly reject
  PROVIDER_RELEASED/FINAL_RELEASED.
* Base `providerReceiptHash` binds reservation evidence, not a free release-
  receipt field. R418 sideband fields also have existing meanings.
* Accepted R423 checkpoints and the successful provider-release witness are
  volatile. Original canonical signed provider bytes/signatures and their trust
  provenance are not durably retained by these structs.
* Alternating pair writes would overwrite accepted pre-release evidence unless
  an explicit preservation/transaction protocol were approved.
* `r39_destroyed` only mutates memory. It does not write/fsync a final ledger,
  authenticate persisted release evidence, or define cold terminal recovery.

Therefore no post-release writer, terminal decoder, field reuse, provider success
receipt, successor barrier, or terminal infrastructure cleanup was invented.
Existing RESERVED predicates and frozen files are byte-identical.

`MISSING_OWNER_DECISIONS.json` states the exact required decisions: accepted
terminal encoding/version or explicitly approved semantics; retention/binding of
original signed reserve/release and trust evidence; every object/ID/dimension/
checkpoint proof; preservation of pre-release pairs; atomic/torn/crash/recovery
rules; authenticated successor refusal; positive genesis/recovery distinction
when both Source names are absent; and per-infrastructure/root-issuer retirement
and durable decrement order. Actual provider B03 and independent terminal proof
remain separate missing evidence, not supplied by an Owner decision alone.

## Settlement Refusal failure states and both-absent boundary

The barrier remains physically retained and charged. Original marker stays
through failed barrier admission/creation/checkpoint. After original-marker
retirement, the substitute, paired journals and exclusive lease remain.
Ordinary cleanup cannot retire or release slot61, even with hypothetical valid
provider/terminal fixture evidence. Resetting the borrowed local object view
cannot silently permit reissue while authoritative metadata is unresolved.

`refusal-failure-state-map.csv` covers12 intermediate/failure conditions.
File existence is only a refusal signal, never a valid settlement receipt.

**Both Source names absent is not accepted recovery evidence.** No new startup
admission was enabled, but the current source has no approved positive durable
genesis/recovery/final-settlement discriminator for prior obligations when both
paths disappear. That exact requirement remains unresolved at the persisted-
contract boundary. Existing overall startup/provider/source-policy refusals stay
closed; they are not presented as proof that this missing discriminator exists.

## WorkerFiles / Other and resource review

Neither category was closed or relabeled. Actual collector/Owner result writes,
SQLite actor source, supervisor spawn/tamper branches, native read-only loader,
Guardian Owner-request gate and dynamic pool adoption were traced. None establishes
an eligible native first-effect producer/role/purpose/cost/transport for these
two categories. Static helpers and category declarations are not production
creators. Details and line/hash bindings are in `worker-other-producer-trace.json`.

Historical1053-site and preceding/current1056-site inventories are preserved.
Current discovery remains **1056 sites /37 terms**, one exact fixed-allowlist
match; the allowlist is unchanged. All current entries have updated hashes/context/
creator/first-effect/actor/unknown-cost dispositions. Six infrastructure semantic
reviews additionally separate actual loop multiplicity, existing admission, byte/
metadata/Registry slices, alias custody and unresolved cost. None is upgraded to
whole-engine safety. Hidden Node/V8/Promise/Map/Error/IPC/SQLite/loader/filesystem/
kernel and overlapping actor costs remain UNKNOWN where unproved.

## Checks

Final source set SHA-256: `{allocation['sourceSHA256']}`.
All{len(bound)} relevant source/check inputs remained stable during final checks.

* **571 pure assertions passed**:159 maintained Wave2/3 and412 Wave4.
* **17 static wiring tests passed**,0 failures/skips.
* Relevant strict TypeScript check: **0 diagnostics**.
* **2 affected production native units compiled** with `-Wall -Wextra -Werror`;
  Guardian linked, scratch cleanup compiled only. Neither entrypoint executed.
* Frozen base/ledger/object/reference/legacy/reference metadata layouts unchanged.
* `git diff --check` passed.

Workspace Node22/TS5.9.3 and retained SDK headers are tooling, not the approved
qualification runtime. Only the explicitly permitted pure model executable ran,
with Guardian main renamed and never called. No SQLite opened.

Original failed attempt1 is retained: new test snapshot variable had an unsigned/
signed comparison, rejected by Werror. Correcting only its type preserved the
assertion. The source catalog hashes test inputs, so attempt2 regenerated the
binding header and compiled current inputs. No historical application batches
were repeated. `FAILED_ATTEMPTS.md`, raw stderr, exact argv, exit1 receipt and
input hashes preserve the original failure and construction patch limitation.

## Delivery and gate state

This ZIP contains actual current changed files, every persistence before-image,
empty absent-before record (no new source paths), full unified diff, source
manifests/hashes, entry/ending Git observations, Wave1–4 preservation comparisons,
complete relevant raw-evidence/P2.12 script source, all matrices/maps/blockers,
source/check bindings and raw original/final build/test receipts.

Source implementation is a bounded retention correction, not full settlement.
Build/test claims are scoped only. Native Qualification and integrated acceptance
were NOT RUN. **U2 remains OPEN; U3/U4 inactive; admission CLOSED; native
materialization REFUSED; capacity NOT_RESERVED; accounting.complete=false.**

No Git writes, app/actor launch, database/SQLite open, network/provider/R2 call,
migration, deployment, service restart, pin change or later-unit work occurred.

### Exact diff summary
```
{(O/'tracked.stat').read_text().rstrip()}
```
"""
save("REPORT.md",report.encode())
save("POST_RELEASE_FEASIBILITY.md",(
 "# Frozen post-release settlement boundary\n\n"
 "Current approved semantics do not define an authenticated durable terminal transaction. "
 "Do not bypass RESERVED checks or repurpose fields.\n\n"+
 "\n".join(f"- {a}: {d}. {e}." for a,b,c,d,e in post)+
 "\n\n## Exact missing Owner decisions\n\n"+
 "\n".join(f"{i+1}. {s}" for i,s in enumerate(decisions))+"\n").encode())
js("delivery-identity.json",identity())
paths=[p for p in sorted(O.rglob("*")) if p.is_file() and p.suffix!=".zip"]
save("SHA256SUMS","".join(sha(p.read_bytes())+"  "+str(p.relative_to(O))+"\n" for p in paths).encode())
target=O/"RAHAL_P2.12_U2_WAVE4_INFRASTRUCTURE_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(target,"x",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in sorted(O.rglob("*")):
  if p.is_file() and p!=target:z.write(p,str(p.relative_to(O)))
with zipfile.ZipFile(target) as z:
 assert z.testzip() is None
 for line in z.read("SHA256SUMS").decode().splitlines():
  h,p=line.split("  ",1);assert sha(z.read(p))==h
receipt={"path":str(target.relative_to(R)),"bytes":target.stat().st_size,"sha256":sha(target.read_bytes()),
 "CRC_and_internal_SHA256SUMS_verified":True,"production_paths":2,"test_paths":2,
 "SOURCE_COMPLETE":False,"NATIVE_QUALIFIED":False,"U2":"OPEN"}
js("PACKAGE_RECEIPT.json",receipt)
print(json.dumps(receipt,indent=2))
