from evidence_wave3 import R,O,W2,save,js,sha,git,identity,G
from pathlib import Path
import json,csv,difflib,re,subprocess,zipfile
P="artifacts/rahal/lib/rawEvidence/persistence/"
V=O/"checks-attempt3"
before=json.loads((O/"before-source.json").read_text());after=json.loads((O/"after-source.json").read_text())
entry=json.loads((O/"before-identity.json").read_text());ending=json.loads((O/"after-identity.json").read_text())
expected={P+n for n in ("bootstrapJournalA403.node.h","guardianServiceA415.node.h",
 "guardianSharedA420.node.h","inspectionBrokerA27.node.h","inspectionGuardianA27.node.c",
 "localMetadataA422.node.h","metadataLifecycleWave2.node.h","metadataLifecycleWave2.node.test.c",
 "metadataWiringWave2.node.test.ts","namespaceJournalA402.node.h",
 "journalCheckpointWave3.node.h","markerLifecycleWave3.node.h")}
changed=sorted(p for p in set(before)|set(after) if before.get(p)!=after.get(p))
assert set(changed)==expected,changed
for k in ("head","parent","tree","branch","index_sha256","staged_sha256"):assert entry[k]==ending[k]
for name in ("refs.txt","staged.diff","index-entries.bin","index-flags.txt","graph.txt"):
 assert (O/("before-"+name)).read_bytes()==(O/("after-"+name)).read_bytes()
eleven=json.loads((O/"preserved-eleven.json").read_text())
assert all(sha((R/p).read_bytes())==h for p,h in eleven.items())
archives=json.loads((O/"historical-packages.json").read_text())
w2receipt=json.loads((W2/"PACKAGE_RECEIPT.json").read_text())
archives[w2receipt["path"]]=w2receipt["sha256"]
assert len(archives)==7 and all(sha((R/p).read_bytes())==h for p,h in archives.items())
authorities=json.loads((O/"authority-bindings.json").read_text())
assert all(sha((R/p).read_bytes())==h for p,h in authorities.items())
mirrors=json.loads((O/"skill-mirrors.json").read_text())
for name,hashes in mirrors.items():
 assert hashes["canonical"]==hashes["mirror"]
 assert sha((R/".agents/skills"/name/"SKILL.md").read_bytes())==hashes["canonical"]
 assert sha((R/".github/skills"/name/"SKILL.md").read_bytes())==hashes["mirror"]
def ref(file,needle):
 p=P+file;text=(R/p).read_text()
 matches=[i for i,l in enumerate(text.splitlines(),1) if needle in l]
 assert matches,(file,needle)
 return {"path":p,"line":matches[0],"needle":needle,"sha256":sha(text.encode())}
def csvwrite(name,rows):
 with (O/name).open("x",newline="") as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader()
  w.writerows({k:json.dumps(v) if isinstance(v,(dict,list)) else v for k,v in r.items()} for r in rows)
def redact(s):
 return re.sub(r"https?://[^\s'\"]+",lambda m:
  re.sub(r"[?#].*","",re.sub(r"(https?://)[^/@]+@",r"\1<redacted>@",m[0])),s)
save("origin-redacted.txt",redact(git("remote","get-url","origin").decode()).encode())
argv=G+["ls-remote","--symref","origin","HEAD","refs/heads/main","refs/heads/chore/dev-workspace-auth-hardening"]
try:
 result=subprocess.run(argv,cwd=R,capture_output=True,timeout=30)
 out,err,rc=result.stdout.decode(),result.stderr.decode(),result.returncode
except subprocess.TimeoutExpired:out,err,rc="","Read-only remote request timed out; not retried.\n",None
save("remote-refs.stdout",redact(out).encode());save("remote-refs.stderr",redact(err).encode())
js("remote-refs.receipt.json",{"argv":argv,"exit_code":rc,"fetch":False,"retry":False,
 "timing":"Available local/tracking refs captured at entry; fresh remote read at delivery.",
 "authority":"Read-only baseline observation only; no synchronization claim"})
latest=identity()
for k in ("head","parent","tree","branch","index_sha256","staged_sha256","status"):assert latest[k]==ending[k]
js("delivery-identity.json",latest)
preservation={"entry":entry,"ending":ending,"changed":changed,
 "all_other_baseline_paths_unchanged":len(before)-10,
 "baseline_source_count":len(before),"ending_source_count":len(after),
 "wave1_eleven_unchanged":eleven,"seven_historical_archives_unchanged":archives,
 "skills_and_mirrors_unchanged":True,"Git_head_parent_tree_branch_index_staged_refs_graph_unchanged":True,
 "protected_scope":"All non-target source: HealthV9/V2, Task8, U1/U3/U4, Phase1/2, SQL/schema, pins, API/mobile/config.",
 "wave2":{"entry_matched_entire_ending_manifest":True,
  "extensions":[{"path":r["path"],"wave2_sha256":r["after_sha256"],
   "current_sha256":sha((R/r["path"]).read_bytes()),
   "disposition":"UNCHANGED" if sha((R/r["path"]).read_bytes())==r["after_sha256"]
     else "Preserved architecture, extended/corrected by explicit Wave3 authority"} for r in json.loads((W2/"SOURCE_HASHES.json").read_text())]}}
js("PRESERVATION.json",preservation)
union={"files":before,"missing_paths":[],"excluded_paths":{}}
for i in (0,1):
 m=json.loads((O/f"before-manifest-{i}.json").read_text())
 union["missing_paths"]+=m["missing_paths"]
 union["excluded_paths"].update({k:v for k,v in m["excluded_paths"].items() if v!="outside explicit source scope"})
union["missing_paths"]=sorted(set(union["missing_paths"]))
canon=lambda x:json.dumps(x,sort_keys=True,separators=(",",":"),ensure_ascii=True).encode()
js("source-manifest.json",union)
inputs={"format":"rahal-umbrella-baseline-v1","repository":"newjob215216-cmd/rahal",
 "branch":entry["branch"],"head":entry["head"],"tree":entry["tree"],
 "parent_commit_graph_sha256":sha(("\n".join(sorted((O/"before-graph.txt").read_text().splitlines()))+"\n").encode()),
 "staged_content_sha256":entry["staged_sha256"],
 "working_diff_sha256":sha((O/"before-working.diff").read_bytes()),
 "untracked_manifest_sha256":sha(canon({})),"source_manifest_sha256":sha(canon(union)),
 "references":{"owner_wave3_sha256":authorities["attached_assets/Pasted-You-are-continuing-RAHAL-P2-12-U2-in-the-Owner-designat_1795696056736.txt"],
  "wave2_package_sha256":w2receipt["sha256"]}}
js("UMBRELLA_BASELINE.json",{"inputs":inputs,"sha256":sha(canon(inputs)),
 "index_observation_not_fingerprint":entry["index_sha256"]})
diff=git("diff","--binary","--no-ext-diff","--no-textconv").decode()
inventory=[]
for p in changed:
 new=(R/p).read_bytes();previous=(O/"before-images"/p)
 old=previous.read_bytes() if previous.exists() else b""
 assert sha(new)==after[p]["sha256"]
 save("changed-source/"+p,new)
 if p not in before:
  diff+="diff --git a/"+p+" b/"+p+"\nnew file mode 100644\n"
  diff+="".join(difflib.unified_diff([],new.decode().splitlines(True),fromfile="/dev/null",tofile="b/"+p))
 rows=list(difflib.ndiff(old.decode().splitlines(),new.decode().splitlines()))
 inventory.append({"path":p,"status":"M" if p in before else "A",
  "before_sha256":sha(old) if p in before else None,"after_sha256":sha(new),
  "insertions":sum(r.startswith("+ ") for r in rows),"deletions":sum(r.startswith("- ") for r in rows)})
js("SOURCE_HASHES.json",inventory);csvwrite("CHANGED_FILES.csv",inventory)
save("complete-source.diff",diff.encode());js("ABSENT_BEFORE.json",[p for p in changed if p not in before])
save("tracked.name-status",git("diff","--name-status"));save("tracked.stat",git("diff","--stat"))
for p in sorted(after):
 if p.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/")):
  save("full-source/"+p,(R/p).read_bytes())
allocation=json.loads((V/"final-allocation-inventory.json").read_text())
oldAllocation=json.loads((W2/"final-allocation-inventory.json").read_text())
save("wave2-allocation-inventory.json",(W2/"final-allocation-inventory.json").read_bytes())
oldSites={s["site"]:s for s in oldAllocation["sites"]};newSites={s["site"]:s for s in allocation["sites"]}
added=[newSites[k] for k in sorted(set(newSites)-set(oldSites))]
removed=[oldSites[k] for k in sorted(set(oldSites)-set(newSites))]
js("allocation-record-crosswalk.json",{"wave2_records":len(oldSites),"current_records":len(newSites),
 "terms":len(allocation["bindings"]),"added":added,"removed":removed,
 "retained_site_keys":len(set(oldSites)&set(newSites)),
 "review_warning":"Discovery keys and fixed allowlist review are NOT complete semantic/cost proof."})
dispositions=[]
for t in allocation["bindings"]:
 dispositions.append({**t,"semantic_status":"Partial semantic classification; whole cost UNKNOWN",
  "required_policy":"C — refuse where incomplete; never interpret unknown as zero",
  "cost_bound":None,"runtime_allocator_kernel_overhead":"UNKNOWN",
  "enforcement":"Actual R39 metadata hooks and R40 gates exist; every first-allocation route for this whole term NOT PROVEN",
  "safe":False})
js("resource-term-dispositions.json",dispositions);csvwrite("resource-term-dispositions.csv",dispositions)
js("resource-site-dispositions.json",[{**s,"semantic_review":"Retained discovery; full semantic review incomplete",
 "cost_bound":None,"actual_per_effect_enforcement":"NOT PROVEN for complete reachable graph",
 "required_behavior":"REFUSE before effects until missing facts are accounted and enforced"}
 for s in allocation["sites"]])
semantic=[
 {"producer":"Marker publication","source":ref("markerLifecycleWave3.node.h","static int r423_marker_write"),
  "allocator":"openat/fallocate/write/renameat","phase":"Source baseline before Owner admission",
  "payload":"sizeof(A27Marker), filesystem-rounded bytes; metadata/inodes/entries independently required",
  "multiplicity":"One named marker; shares two existing control slots with sealed baseline",
  "first_effect":"o->fd=openat(parent,...)", "admission":"r423_control_reserve→r422_plan→canonical r39_reserve→accepted durable INTENT",
  "identity":"SOURCE root dev/ino/mount; exact native marker address, token, epoch, namespace/generation, object/reservation",
  "settlement":"Actual accepted A403 base + reference pair; physical identity then publish/fsync then materialize/sync",
  "failure":"No automatic unlink/close retry; canonical obligation and uncertain object quarantined",
  "retirement":"r423_control_retire after existing source/actor checks; consumed fd, exact edge removal, accepted LOCAL_RELEASED",
  "terminal":"NONE enabled; provider/all-holder proof missing",
  "cost_unknown":"Filesystem/kernel/allocator and complete actor baseline; R40_ALL not supplied",
  "status":"Source connected; not physical-qualified or fully admitted"},
 {"producer":"Sealed baseline","source":ref("markerLifecycleWave3.node.h","static int r423_baseline_create"),
  "allocator":"memfd_create/ftruncate/fallocate/write/seal; existing Guardian mmap",
  "phase":"Source baseline before exposure","payload":"sizeof(A27Marker), page-rounded physical allocation",
  "multiplicity":"One anonymous baseline, one existing read-only mapping",
  "first_effect":"o->fd=memfd_create(...)","admission":"Own canonical memory+storage hold and accepted INTENT before memfd",
  "identity":"Exact RecoveryMetadata source token/object/epoch; native anonymous backing stat identity",
  "settlement":"Actual base/reference record hashes; physical checkpoint then sealed materialization",
  "failure":"Retain fd/charge; quarantine without retry",
  "retirement":"Unmap and one-shot control FD close, then accepted LOCAL_RELEASED",
  "terminal":"External VMA/actor/provider closure not independently proven",
  "cost_unknown":"VMA/page table/descriptor/Node/loader/kernel costs; mmap's full first-allocation proof incomplete",
  "status":"Known backing payload admitted in source; NOT complete mapping/resource admission"},
 {"producer":"WorkerFiles/Other source mappings","source":ref("runtimeReceiptA29.node.ts","writeFileSync(output"),
  "allocator":"writeFileSync from actual retained post-trace receipt collector",
  "phase":"Outside traced actor closure (explicit source diagnostic)",
  "payload":"Unbounded JSON.stringify/collector graph; not a proved native production plan",
  "multiplicity":"UNKNOWN actual production roles","first_effect":"Collector output creation",
  "admission":"No authenticated Guardian producer transport here",
  "identity":"Site declarations point to collector; cannot relabel its file to claim production category completion",
  "settlement":"No complete ten-category native lifecycle established",
  "failure":"Unresolved; do not admit or count safe from a later startup refusal",
  "retirement":"UNKNOWN","terminal":"UNKNOWN","cost_unknown":"Node/JSON/FS/process closure",
  "status":"OPEN local work; no synthetic category implementation added"},
]
js("producer-first-effect-map.json",semantic);csvwrite("producer-first-effect-map.csv",semantic)
checkpointAnalysis={
 "namespace_legacy":ref("namespaceJournalA402.node.h","return r423_accept"),
 "namespace_production":ref("bootstrapJournalA403.node.h","return r423_accept(l,o,requested"),
 "production_record_writer":ref("bootstrapJournalA403.node.h","static inline int r403_record_for"),
 "reference_writer":ref("bootstrapJournalA403.node.h","static inline int r418_reference_commit"),
 "wrapper":ref("metadataLifecycleWave2.node.h","static int r422_checkpoint_with"),
 "SHM_binding":ref("guardianSharedA420.node.h","static int r423_shared_checkpoint"),
 "actual_source_fact":"Normal A403 record_for ALREADY calls metadata settle after reference commit, so bootstrap sequence often coincides. That coincidence does not prove intended object/transition; legacy A402 and separate reference-only writes have distinct ownership.",
 "new_binding":"Private accepted serial, namespace sequence and reference sequence; exact object reservation/generation/namespace/epoch/requested+actual phase; accepted base/reference hashes and complete object/SHM-record hash.",
 "layout":"No new persisted field. R423Checkpoint and R422 accepted/knownDimensions are volatile derivatives.",
 "models":"Checkpoint callback advances R40Local.journalSequence, leaves metadata pool sequence at91; true Boolean/stale/wrong object/gen/namespace/transition/content refused.",
 "remaining":"Standalone reference-only recovery/death commits do not mint terminal authority. Physical fsync/record pairing/readback/recovery acceptance NOT RUN."}
js("journal-checkpoint-ownership.json",checkpointAnalysis)
categories=json.loads((W2/"ten-category-matrix.json").read_text())
for c in categories:
 c["status"]="PARTIAL / OPEN"
 if c["category"]=="RecoveryMetadata":
  c["connected_path"]="Marker + sealed baseline through actual Guardian canonical R39/R422/A403 flow"
  c["note"]="Independent first-effect holds/intents wired; reference/cost/provider/retirement ordering and physical evidence remain unclosed."
 if c["category"] in ("WorkerFiles","Other"):
  c["note"]="Actual mapped source is a post-trace receipt writer; no authenticated admitted native producer plan. No enum/token coverage counted."
js("ten-category-matrix.json",categories);csvwrite("ten-category-matrix.csv",categories)
custody=[{"dimension":d,"status":"PARTIAL / UNKNOWN",
 "evidence":e,"release":"REFUSED; native terminal and cleanup callbacks remain unavailable"}
 for d,e in [
 ("Descriptor","One-shot source/control descriptor consumption; exact object identity; close failure retains charge"),
 ("OFD","Existing per-reference native fresh-OFD graph retained, not globally qualified"),
 ("Mapping","SHM map/reference record hashes bound; external VMA/COW inventory not closed"),
 ("Process","Existing session/child custody retained; no complete all-process proof"),
 ("Lease","Source lease remains gated by engine_clear39 and unknown external release"),
 ("Worker","WorkerFiles/Other admission/actor coverage incomplete"),
 ("Recovery","Inventory-only, no restored live issuer; missing dimensions unknown"),
 ("Provider","Real authenticated release/reservation trust contract not supplied")]]
js("reference-custody-matrix.json",custody)
dimensions=[{"dimension":d,"known_bit":b,"accepted_evidence":"Exact retained accepted image hash/sequence/object/phase, plus independent source-bound quantity",
 "cold_or_stale":"UNKNOWN + quarantined; never infer from combined bytes",
 "production_limit":"Existing decoder quarantines/normalizes object fields; matching pre-normalization evidence handoff remains to be completed, so known-dimension recovery is NOT claimed operational."}
 for d,b in [("rounded bytes",1),("metadata",2),("inodes",4),("entries",8)]]
js("dimensional-recovery-matrix.json",dimensions)
matrix=json.loads((W2/"u2-completion-matrix.json").read_text())
for row in matrix:
 a=row["current_source"];text=(R/a["path"]).read_text()
 a["sha256"]=sha(text.encode());a["line"]=next((i for i,l in enumerate(text.splitlines(),1) if a["needle"] in l),None)
 row["wave3_update"]="No gate closure; protected source unchanged."
 if row["id"]=="A":row["wave3_update"]="Marker/baseline first effects connected, actual record binding added. Full producer/reference/dimensional-recovery coverage still OPEN."
 if row["id"]=="B":row["wave3_update"]="Baseline1047 preserved; current1053/37, fixed allowlist1. Whole-engine costs/enforcement incomplete."
js("u2-completion-matrix.json",matrix);csvwrite("u2-completion-matrix.csv",matrix)
blockers=[
 {"id":"RESOURCE","kind":"Local","source":ref("resourceEnvelopeA40.node.h","static inline int r40_evaluate"),
  "missing":"Complete semantic producer/cost/overlap/pre-first-effect proof for1053 current records/37 terms; diagnostic terms remain unproved",
  "solution":"Source-bound costs and per-producer admission including stack snapshots, Node/V8/IPC/Map/Error, SQLite, loader and kernel costs"},
 {"id":"WORKER-OTHER","kind":"Local","source":ref("runtimeReceiptA29.node.ts","writeFileSync(output"),
  "missing":"Actual admitted producer identity and guarded storage/cleanup transport, not post-trace collector tags",
  "solution":"Connect actual actor producer to existing Guardian issuance after exact native roles/plans/costs are proved"},
 {"id":"RECOVERY-DIMENSIONS","kind":"Local","source":ref("metadataLifecycleWave2.node.h","static int r422_recover_inventory"),
  "missing":"Accepted pre-normalization image evidence handed from actual recovery decoder; cold facts absent from frozen layout remain unknown",
  "solution":"Preserve authenticated raw-image witnesses separately from normalized quarantine inventory without new persisted semantics"},
 {"id":"TERMINAL","kind":"Local + external evidence","source":ref("metadataLifecycleWave2.node.h","static int r422_terminal_hook"),
  "missing":"Exact complete FD/OFD/VMA/process/lease/worker/recovery/provider graph; terminal and cleanup callbacks remain NULL",
  "solution":"Independent native graph reconciliation plus authenticated provider release; no local-close substitute"},
 {"id":"RETIREMENT-ORDER","kind":"Local + provider contract","source":ref("inspectionGuardianA27.node.c","static int engine_clear39"),
  "missing":"Existing release_proved requires engine_clear39 before local source retirement, while bootstrap/holds are retained",
  "solution":"Complete accepted lifecycle controller separating local retirement from aggregate/provider release, preserving source lease until all proofs"},
 {"id":"SOURCE-PRELEASE","kind":"Local / authority boundary","source":ref("inspectionGuardianA27.node.c","A403_PRELEASE_SOURCE_CONTROL_UNRESERVED"),
  "missing":"Full prelease Source-control handshake/producer path; legacy Owner marker write now correctly denied",
  "solution":"Connect authenticated prelease provisioning before Owner-side source effects, not re-enable bare marker creation"},
 {"id":"B03","kind":"External provider","source":ref("inspectionGuardianA27.node.c","static R40Provider provider40"),
  "missing":"Authenticated reserve/verify/release protocol, trust root and workspace/volume/metadata/COW guarantees",
  "solution":"Actual verified provider contract/provenance; no locally generated receipt or allocation equivalence"},
 {"id":"ORACLE-RUNTIME","kind":"Owner / environment","source":ref("operationalGuards.node.ts","operationallyAccepted: false"),
  "missing":"Operational Guard Oracle approval and retained exact runtime/mapping/backing reconciliations",
  "solution":"Explicit approved inputs and later separately authorized qualification; pins remain untouched"},
]
js("REMAINING_BLOCKERS.json",blockers)
gates={"SOURCE_COMPLETE":False,"BUILD_VERIFIED":"Scoped affected components only",
 "TEST_VERIFIED":"158 pure assertions +10 static tests, no physical acceptance",
 "NATIVE_QUALIFIED":False,"U2_UNIT_CLOSED":False,"U1":"UNCHANGED",
 "U2":"OPEN","U3":"NOT ACTIVATED","U4":"NOT ACTIVATED","applicationAdmission":"CLOSED",
 "nativeMaterialization":"REFUSED","capacityStatus":"NOT_RESERVED","accounting":{"complete":False}}
js("FINAL_GATES.json",gates)
builds=json.loads((V/"final-native-builds.json").read_text())
for build in builds:
 assert not build["executed"] and sha((V/build["output"]).read_bytes())==build["sha256"]
 assert all(sha((R/p).read_bytes())==h for p,h in build["inputs"].items())
js("current-input-verification.json",{"final_attempt":"checks-attempt3",
 "source_set_sha256":allocation["sourceSHA256"],"changed_sources":inventory,
 "native_builds":builds,"pure_binary_sha256":sha((V/"final-model").read_bytes()),
 "binding_header_sha256":sha((V/"final-source-bindings.h").read_bytes()),
 "typecheck":json.loads((V/"changed-types.json").read_text()),
 "receipt_policy":"Original failed/intermediate receipts preserved. Final stable source was unchanged between verification, ending manifest and packaging.",
 "sdk_headers":{str(p.relative_to(R)):sha(p.read_bytes()) for p in [
  R/"generated-artifacts/p212-a34/sqlite-sdk/sqlite3.h",
  R/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node/node_api.h"]}})
save("FAILURES_AND_LIMITS.md",b"""# Original failures and provenance

1. construction-syntax: confirmed compiler diagnostic -Wmisleading-indentation
in the new release_proved block. Braces were corrected without suppressing
diagnostics. Original stdout/stderr/receipt retained. This intermediate syntax
attempt did not capture a complete source-input hash snapshot; it is NOT used
as current-input build evidence.
2. first focused model: selected157, passed155, failed2. Confirmed production
defect: MATERIALIZED and LOCAL_RELEASED checks were accidentally both imposed
in anonymous_settled, making the positive path impossible. Corrected by
placing the distinct guard in each actual lifecycle function. Assertions were
not weakened. Original failure and corresponding build/input hashes retained.
3. checks-attempt2:157/157 pure,10/10 static; then source review added canonical
generation seeding/non-aliasing, representable extent guard, exact SOURCE
mirror cleanup routing, and source-known cardinality. This is intermediate
success, NOT added to final totals.
4. checks-attempt3:158/158 pure,10/10 static;0 TS diagnostics;10 native units
compiled; frozen layouts equal. These are the final current-input results.

No crash/reopen, physical fsync/readback/recovery, SQLite file/anchor open,
Guardian/Owner/Worker entrypoint, provider/R2 or native acceptance was run.
Fixtures are test data, not authenticated provider or terminal authority.
Pure exact-image recovery tests do not demonstrate the currently normalized
production decoder handoff. That specific local source integration remains open.
""")
report=f"""# P2.12 U2 Wave3 — connected source implementation and evidence

## Status
SOURCE COMPLETE:NO. BUILD VERIFIED:scoped only. TEST VERIFIED:pure/static only.
NATIVE QUALIFIED:NO. U2 UNIT CLOSED:NO.
U2 OPEN; U3/U4 NOT ACTIVATED; admission CLOSED; materialization REFUSED;
capacity NOT_RESERVED; accounting.complete=false. U1 unchanged.

## Authority, workspace and reconciliation
The current Owner directive authorizes Wave3 A–F source work and focused pure/
static/compile checks, not runtime/DB/Git/provider actions. The actual Decision
Register and LOCKSTEP were read and their distinctions preserved. All eight
canonical procedures were read/applied and exact mirrors left unchanged.
The current Owner explicitly designates Main Version; runtime REPL_ID matches
this conversation's project ID. No separate Main/New Task UI-state API exists
here: that UI flag is not independently proven or inferred from the Git branch.

Wave2 ZIP checksum {w2receipt['sha256']} matched. Entry source matched its entire
ending manifest. Live HEAD {entry['head']} is a direct descendant of the Wave2
reference {entry['parent']}. Tree {entry['tree']}. Entry was clean.
No archive was overlaid. All eleven Wave1 source files remain byte-exact.
Six Wave2 files are explicitly extended/corrected, and its two resource-issuer/
envelope files remain unchanged. See the per-file preservation comparison.

## Actual implementation
1. a27_marker now delegates only to a Guardian-private writer. Actual Guardian
baseline publication provisions the existing R39/bootstrap authority before
the marker, then independently reserves the marker itself and a sealed
RecoveryMetadata baseline. Each own durable intent precedes O_CREAT/memfd.
Legacy Owner/cleanup callers cannot bypass this with a raw marker path.
2. Existing A403 objects/phases carry these two typed control records, including
their canonical IDs, physical identities and transitions. Source and Scratch
remain distinct verified parents. SOURCE records are mirrored into the same
64-slot inventory; two slots are reserved, leaving at most62 for Scratch.
No new persisted fields, issuer, journal, standalone Registry or provider trust.
The extra R40Local is a borrowed native SOURCE view of these same obligations,
not an independent namespace/capacity authority.
3. File allocation, write, rename, source-directory durability and settlement
are wired through the original journal pair. Anonymous baseline gets its own
memory/storage charge, page-rounded extent, backing verification and seals.
Source-derived cardinality is two actual producers, not a finite overhead cap.
4. Canonical object generation is seeded above already inventoried R39 objects
and handed into the subsequent Scratch counter, avoiding Root/Source/Scratch
aliasing. Overflow/unrepresentable extents refuse before physical allocation.
5. SOURCE descriptor cleanup has a dedicated exact-parent lifecycle; Scratch
cleanup skips ONLY byte-exact, ID-matched SOURCE mirrors. Source and baseline
handles are consumed before close/unmap uncertainty; failures retain custody/
charges instead of retrying close or silently removing evidence.
6. Native accepted checkpoints bind actual writer sequence, independent
reference sequence, object/reservation, Owner epoch, namespace/generation,
requested/actual transition and base/reference/object-content hashes. R402
publishes after its own committed record; production A403 publishes after
the real base/reference pair and metadata settlement. SHM hashes the actual
accepted shared-object record and connects map/lock/unmap reference snapshots.
7. Recovery treats four dimensions independently. Exact retained checkpoint/
image identity is required; stale/mismatched/missing facts remain unknown and
quarantined. No recovered inventory becomes a live issuer or free capacity.
The production normalized-image handoff still needs integration; the pure
exact-image positive is NOT reported as operational dimensional recovery.

## Journal ownership finding
The reported concern needed a source distinction: normal r403_record_for
already calls metadata settle after reference commit, so the metadata sequence
often coincides with the base sequence. It is still not an object checkpoint.
Legacy r402_namespace_commit and separate reference writes own different
counters. New tests keep metadata.sequence fixed91 while the journal owner
advances; a true Boolean, nonzero stale value, wrong object, namespace,
generation, phase or object-content witness is rejected.

## Producer/category/resource findings
Marker and sealed-baseline source are connected, not physical-qualified.
All ten categories remain PARTIAL/OPEN. WorkerFiles/Other declarations point
to runtimeReceiptA29's actual post-trace writer, outside the traced closure;
this was classified, not relabeled as an admitted production worker.
Registry remains embedded/bootstrap metadata; no standalone file invented.
Existing MAIN/WAL/SHM/SQLiteTemp paths retain their Wave2 admission design.

Wave2 discovery1047/37 is retained. Current discovery:{len(allocation['sites'])}
records/{len(allocation['bindings'])} terms; added{len(added)}, retired{len(removed)}
site keys. Fixed allowlist match count remains1. All current records and all37
term dispositions are included. Discovery is not semantic review completion.
Unproved term costs and two diagnostic terms remain UNKNOWN; no numeric cap
invented. Private arena payload151672 bytes is source-derived, not a bound on
whole-engine Node/V8/Promise/Map/Error/IPC/SQLite/loader/filesystem/kernel cost.
Complete independent pre-first-allocation enforcement remains unproved.

## Final verification
158 pure lifecycle assertions passed;10 static wiring tests passed;0 failures,
skips or cancellations in final attempt. New negative checks cover missing/stale/
mismatched/wrong-generation checkpoints and SHM reference sequence/identity.
Strict relevant TypeScript diagnostics:0. All10 affected native translation
units compiled with Wall/Wextra/Werror; Guardian linked but NOT executed.
No application/native addon was loaded. Tooling Node/TypeScript are recorded
as tooling, never the approved qualification runtime.
Frozen persisted sizes:base67968,hash offset+1=67897,ledger50072,object240,
reference62096,legacy reference32912; unchanged. Volatile metadata pool grew
76216→151672 bytes. git diff --check and both ending v2 manifests passed.
First failed checks and intermediate successes remain separate; not summed.
See FAILURES_AND_LIMITS.md and current-input-verification.json for provenance.

## Remaining blockers
Local: WorkerFiles/Other actual producer transport; full resource semantic/cost/
first-effect coverage; raw accepted-image versus normalized recovery handoff;
complete native reference graph; source-prelease integration; full Inspector/
Backup/Owner/physical catalog acceptance; retirement/controller ordering.
Specifically, engine_clear39 still refuses retained bootstrap/holds before
release_proved reaches local source retirement. Wired retirement is not claimed
reachable end-to-end under the present unresolved controller/provider state.
Standalone reference-only death/recovery transitions cannot mint terminal
proof. Production terminal and cleanup callbacks remain unavailable.
External/Owner: actual B03 provider trust/reserve/verify/release contract and
volume/metadata/COW guarantees; operational Guard Oracle and outstanding exact
runtime/mapping/backing inputs. No provider identity or approval fabricated.
Exact sources, engineering solutions and consequences are in REMAINING_BLOCKERS.

## Preservation and operations
Exactly12 source paths:10 modified+2 added, including2 test files.
All other {len(before)-10} baseline paths match bytes/modes. Branch/HEAD/parent/
tree/index/staged entries/local refs and graph match. Index SHA256:
{entry['index_sha256']}. All seven previous archives and eight skill/mirror pairs
remain unchanged. Protected HealthV9/V2, Task8, U1/U3/U4, Phase1/2, schema,
Node/SQLite pins, API/mobile/config untouched.
No stage/commit/push/fetch/reset/rebase/merge/ref updates or Git guard bypass.
No services restarted, deployments/migrations, DB/SQLite opens, provider/R2
access, crash/reopen, actor entrypoint or qualification. One read-only GitHub
ref observation; no synchronization claim. Current tree intentionally contains
the12 unstaged changes; it is not called clean.

## Package
Full changed-source/, relevant full-source/, complete unified diff including
additions, all before-images, absent-before records, SHA256 manifests, Git
observations, workspace/authority bindings, original and final raw receipts,
input hashes, producer/journal/resource/dimension/custody/category/U2 matrices
and blockers are included. Package checksum is outside the ZIP to avoid a
self-referential digest. Every internal file is verified against SHA256SUMS.
"""
save("REPORT.md",report.encode())
js("AUTHORITY_CROSSWALK.json",[
 {"requirement":s,"authority":"Current Wave3 Owner directive "+refid,"permitted":op,
  "unresolved":missing,"consequence":impact} for s,refid,op,missing,impact in [
 ("Source wave","§2A–F","connected local U2 source only","remaining local coverage","SOURCE COMPLETE:NO"),
 ("Verification","§3","pure/static/compile only","physical acceptance not authorized","NATIVE QUALIFIED:NO"),
 ("Preservation","§4","twelve scoped source paths; preserve predecessor architecture","none observed in protected bytes","no Git/runtime/DB writes"),
 ("Capacity/terminal","§2D/E","retain unknown obligations and unavailable callbacks","B03 and exact native graph evidence","no release or capacity claim"),
 ("LOCKSTEP","§3–5 + Owner Register","U2 only","U2 acceptance unperformed","U3/U4 inactive")]])
for f in list((O/"before-images").rglob("*"))+list(O.glob("before-*")):
 if f.is_file():f.chmod(0o444)
members=sorted(p for p in O.rglob("*") if p.is_file() and p.suffix!=".zip" and
 p.name not in ("SHA256SUMS","PACKAGE_RECEIPT.json"))
save("SHA256SUMS","".join(sha(p.read_bytes())+"  "+str(p.relative_to(O))+"\n" for p in members).encode())
target=O/"RAHAL_P2.12_U2_WAVE3_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(target,"x",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in members+[O/"SHA256SUMS"]:z.write(p,str(p.relative_to(O)))
with zipfile.ZipFile(target) as z:
 assert z.testzip() is None
 for line in z.read("SHA256SUMS").decode().splitlines():
  h,p=line.split("  ",1);assert sha(z.read(p))==h,p
receipt={"path":str(target.relative_to(R)),"bytes":target.stat().st_size,
 "sha256":sha(target.read_bytes()),"changed_paths":changed,"gates":gates,
 "CRC_and_all_internal_SHA256_verified":True}
js("PACKAGE_RECEIPT.json",receipt);print(json.dumps(receipt,indent=2))
