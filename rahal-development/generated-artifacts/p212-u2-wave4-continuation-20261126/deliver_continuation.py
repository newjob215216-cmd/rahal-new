"""Deliver actual source, immutable predecessor crosswalks and scoped evidence."""
from evidence_continuation import R,O,W4,prior,sha,save,js,git,identity
import json,csv,io,difflib,zipfile,re
P="artifacts/rahal/lib/rawEvidence/persistence/"
V=O/"checks-attempt2"
before=json.loads((O/"before-source.json").read_text())
after=json.loads((O/"after-source.json").read_text())
entry=json.loads((O/"before-identity.json").read_text())
ending=json.loads((O/"after-identity.json").read_text())
expected={P+p for p in ("bootstrapJournalA403.node.h","inspectionBrokerA27.node.h",
 "inspectionGuardianA27.node.c","inspectionLeaseA27.node.c","lifecycleControllerWave4.node.h",
 "lifecycleWave4.node.test.c","markerLifecycleWave3.node.h","metadataLifecycleWave2.node.h",
 "metadataLifecycleWave2.node.test.c","metadataWiringWave2.node.test.ts","providerReservationA40.node.h")}
changed=sorted(p for p in set(before)|set(after) if before.get(p)!=after.get(p))
assert set(changed)==expected,changed
assert set(before)==set(after)
for k in ("branch","head","parent","tree","index_sha256","staged_sha256"):
 assert entry[k]==ending[k]
for name in ("refs.txt","staged.diff","index-entries.bin","index-flags.txt","graph.txt","untracked.bin"):
 assert (O/("before-"+name)).read_bytes()==(O/("after-"+name)).read_bytes(),name
assert not (O/"before-staged.diff").read_bytes()
assert all((R/p).is_file() and sha((R/p).read_bytes())==v["sha256"] for p,v in after.items()
 if v.get("type")=="file")
def csvwrite(name,rows):
 f=io.StringIO(newline="");w=csv.DictWriter(f,fieldnames=list(rows[0]))
 w.writeheader();w.writerows({k:json.dumps(v) if isinstance(v,(dict,list)) else v
  for k,v in row.items()} for row in rows);save(name,f.getvalue().encode())
def ref(file,needle):
 path=P+file;text=(R/path).read_text()
 found=[n for n,line in enumerate(text.splitlines(),1) if needle in line]
 assert found,(file,needle)
 return {"path":path,"line":found[0],"needle":needle,"sha256":sha(text.encode())}
inventory=[]
for p in changed:
 old=(O/"before-images"/p).read_bytes();new=(R/p).read_bytes()
 assert sha(old)==before[p]["sha256"] and sha(new)==after[p]["sha256"]
 rows=list(difflib.ndiff(old.decode().splitlines(),new.decode().splitlines()))
 inventory.append({"path":p,"status":"M","before_sha256":sha(old),"after_sha256":sha(new),
  "insertions":sum(x.startswith("+ ") for x in rows),"deletions":sum(x.startswith("- ") for x in rows),
  "role":"test" if ".test." in p else "production"})
 save("changed-source/"+p,new)
csvwrite("CHANGED_FILES.csv",inventory);js("SOURCE_HASHES.json",inventory)
js("ABSENT_BEFORE.json",[])
save("complete-source.diff",git("diff","--binary","--no-ext-diff","--no-textconv"))
save("tracked.name-status",git("diff","--name-status"));save("tracked.stat",git("diff","--stat"))
for p in after:
 if p.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/")):
  save("full-source/"+p,(R/p).read_bytes())
archives=json.loads((O/"historical-packages.json").read_text())
assert all(sha((R/p).read_bytes())==h for p,h in archives.items())
skills=json.loads((O/"skill-mirrors.json").read_text())
for name,h in skills.items():
 assert sha((R/".agents/skills"/name/"SKILL.md").read_bytes())==h["canonical"]
 assert sha((R/".github/skills"/name/"SKILL.md").read_bytes())==h["mirror"]==h["canonical"]
eleven=json.loads((O/"preserved-eleven.json").read_text())
assert all(sha((R/p).read_bytes())==h for p,h in eleven.items())
auth=json.loads((O/"authority-bindings.json").read_text())
assert all(sha((R/p).read_bytes())==h for p,h in auth.items())
preservation={"entry":entry,"ending":ending,"changed_paths":changed,
 "unchanged_non_target_paths":len(before)-len(changed),"source_files":len(after),
 "source_scope":"Existing v2 source-manifest policy, excludes secrets, live data, dependencies and generated/uploaded evidence",
 "all_eleven_wave1_paths_byte_identical":True,"all_eight_canonical_mirror_pairs_byte_identical":True,
 "all_historical_packages_byte_identical":archives,
 "branch_head_parent_tree_index_staged_refs_graph_flags_unchanged":True,
 "entry_exactly_matches_delivered_wave4_source":True,
 "actual_descendant":"53980160e1e8540c5f8f2d4f8ec23491ea559244, parent 68ca06450095a4aee396219d7aa83783ab8b4366",
 "protected":"Every non-target source path unchanged, including Health V9/V2, Task8, Phase1/2, U1/U3/U4, API/mobile/schema/config/pins",
 "remote":"Local/tracking refs only. No network, fetch, current GitHub synchronization claim or reference update",
 "operations_not_performed":["Git writes","application or actor launch","database/SQLite open",
  "provider/R2/network call","migrations","deployment","service restart","Native Qualification","unit acceptance"]}
js("PRESERVATION.json",preservation)
for label,folder in (("wave2",prior.old.W2),("wave3",prior.W3),("wave4",W4)):
 original=json.loads((folder/"after-source.json").read_text())
 original_changes=json.loads((folder/"SOURCE_HASHES.json").read_text())
 paths=set(changed)|{s["path"] for s in original_changes}
 js(label+"-preservation-crosswalk.json",[
  {"path":p,"historical":original.get(p),"entry":before.get(p),"ending":after.get(p),
   "disposition":"BYTE_IDENTICAL" if original.get(p)==after.get(p) else
    "Prior descendant preserved byte-exact this continuation" if before.get(p)==after.get(p) else
    "Authorized continuation extension; full entry before-image retained"} for p in sorted(paths)])
canon=lambda x:json.dumps(x,sort_keys=True,separators=(",",":"),ensure_ascii=True).encode()
union={"files":before,"missing_paths":[],"excluded_paths":{}}
for i in (0,1):
 m=json.loads((O/f"before-manifest-{i}.json").read_text())
 union["missing_paths"]+=m["missing_paths"]
 union["excluded_paths"].update({k:v for k,v in m["excluded_paths"].items()
  if v!="outside explicit source scope"})
union["missing_paths"]=sorted(set(union["missing_paths"]))
js("source-manifest.json",union)
raw_untracked=(O/"before-untracked.bin").read_bytes()
untracked=[p.decode() for p in raw_untracked.split(b"\0") if p]
inputs={"format":"rahal-umbrella-baseline-v1","repository":"newjob215216-cmd/rahal",
 "branch":entry["branch"],"head":entry["head"],"tree":entry["tree"],
 "parent_commit_graph_sha256":sha(("\n".join(sorted((O/"before-graph.txt").read_text().splitlines()))+"\n").encode()),
 "staged_content_sha256":entry["staged_sha256"],"working_diff_sha256":sha((O/"before-working.diff").read_bytes()),
 "untracked_manifest_sha256":sha(canon({p:before.get(p,{"excluded":True}) for p in untracked})),
 "source_manifest_sha256":sha(canon(union)),"references":{"authority":auth,"packages":archives}}
js("UMBRELLA_BASELINE.json",{"inputs":inputs,"sha256":sha(canon(inputs)),
 "index_is_observation_not_fingerprint":entry["index_sha256"]})
js("AUTHORITY_CROSSWALK.json",[
 {"requirement":"Continue Wave4 only; preserve descendants",
  "authority":list(auth)[-1],"classification":"Owner execution directive",
  "permitted":"Source construction and specifically pure/static/compile checks",
  "unresolved":"Final independent authority and complete settlement","consequence":"U2 OPEN"},
 {"requirement":"R39 metadata hook/provider/terminal gate not weakened",
  "authority":list(auth)[-1],"classification":"Accepted requirement",
  "permitted":"Separate predestruction from all-destroyed eligibility; actual canonical caller",
  "unresolved":"B03 verifier/trust/receipts and independent graph","consequence":"No operational destruction authority"},
 {"requirement":"LOCKSTEP","authority":"P2.12 LOCKSTEP plus latest explicit directive",
  "classification":"Accepted requirement","permitted":"U2 source only",
  "unresolved":"Mandatory acceptance deferred; U2 incomplete","consequence":"U3/U4 inactive"}])
allocation=json.loads((V/"final-allocation-inventory.json").read_text())
assert len(allocation["sites"])==1056 and len(allocation["bindings"])==37 and not allocation["errors"]
save("final-allocation-inventory.json",(V/"final-allocation-inventory.json").read_bytes())
oldallocation=json.loads((W4/"final-allocation-inventory.json").read_text())
save("historical-1053-site-inventory.json",(W4/"final-allocation-inventory.json").read_bytes())
oldsites={s["site"] for s in oldallocation["sites"]};newsites={s["site"] for s in allocation["sites"]}
js("inventory-crosswalk.json",{"prior_sites":len(oldsites),"current_sites":len(newsites),
 "prior_terms":len(oldallocation["bindings"]),"current_terms":len(allocation["bindings"]),
 "added_site_ids":sorted(newsites-oldsites),"removed_site_ids":sorted(oldsites-newsites),
 "interpretation":"Discovery only; line/context/hash changes are not semantic completion"})
rows=[]
for s in allocation["sites"]:
 lines=(R/s["file"]).read_text().splitlines();at=s["line"]-1
 rows.append({**s,"source_context":"\n".join(lines[max(0,at-1):at+3]),
  "actual_native_creator":s["creator"],"actor":"Guardian" if s["file"]==P+"inspectionGuardianA27.node.c"
   or s["file"]==P+"markerLifecycleWave3.node.h" else
   "Owner native lease" if s["file"]==P+"inspectionLeaseA27.node.c" else
   "Source creator identified; actual runtime actor/caller multiplicity not proven",
  "runtime_actor_identity":"UNKNOWN pending qualification",
  "first_effect":s["allocator"]+"; actual source expression retained above",
  "pre_effect_boundary":"r422_plan + canonical r39_reserve + INTENT" if s["file"]==P+"markerLifecycleWave3.node.h"
    else "Full per-site enforcement NOT PROVEN",
  "cost":None,"quantity_and_overlap":"UNKNOWN for complete reachable graph",
  "hidden_costs":"Node/V8/Promise/Map/Error/IPC/SQLite/loader/filesystem/kernel UNKNOWN as applicable",
  "semantic_status":"Source-context disposition, NOT completed semantic/cost review",
  "safe":False,"disposition":"REFUSE unproved effect; retain charges and uncertain custody"})
js("resource-site-dispositions.json",rows)
terms=[]
for t in allocation["bindings"]:
 sites=[s for s in allocation["sites"] if s["candidateTerm"]==t["id"]]
 terms.append({**t,"actual_creator_inventory":[s["site"] for s in sites],
  "first_effects":[s["creator"] for s in sites],"candidate_sites":len(sites),
  "quantity_overlap":"UNKNOWN for whole reachable graph",
  "implicit_costs":"Node/V8/Promise/Map/Error/IPC/SQLite/loader/filesystem/kernel unproved",
  "safe":False,"status":"Continued source-context classification, NOT complete semantic admission",
  "missing":"Exact source costs/multiplicity/overlap/actor and every first-effect enforcement"})
js("resource-term-dispositions.json",terms);csvwrite("resource-term-dispositions.csv",terms)
allow="scripts/p212/allocation-review-a402.mjs"
assert before[allow]==after[allow]
js("fixed-allowlist-preservation.json",{"path":allow,"sha256":after[allow]["sha256"],
 "unchanged":True,"current_exact_matches":sum(s["reviewed"] for s in allocation["sites"]),
 "generated_dispositions_are_not_allowlist_or_authority":True})
transitions=[
 ("Startup","engine_clear39; Owner marker_present","Any retained refusal path, bootstrap or canonical hold refuses",
  "No marker interpretation or stage substitution can bypass the refusal path","Canonical holds retained"),
 ("ACTIVE -> RETIRING","release_proved -> r424_begin",
  "Actual source/actor/registry/baseline checks; same issuer/epoch/namespace/generation","Marker + journals + lease","No decrement"),
 ("RETIRING -> LOCAL_RETIRED","source FD close; baseline unmap; r423_control_retire(slot62)",
  "One-shot effects, exact accepted LOCAL_RELEASED checkpoint","Marker + journals + lease","No decrement"),
 ("Local -> durable substitute barrier","r424_refusal_create; r424_refusal_same",
  "Admitted third RecoveryMetadata object in free slot61; exact source, bytes, inode, namespace; own intent before creation; fsync data/parent and accepted base/reference journal",
  "Original marker retained on ALL failures; new partial refusal also blocks startup","Third R39 hold RETAINED"),
 ("LOCAL_RETIRED -> MARKER_RETIRING","r424_marker_begin",
  "Physical refusal recheck and both base/ref journal pairs independently pinned before call","Separate Source refusal + journal pairs + lease","No decrement"),
 ("MARKER_RETIRING -> MARKER_RETIRED","r423_control_retire(slot63); r424_marker_done",
  "Cleanup intent before close/unlink, parent fsync, accepted LOCAL_RELEASED; baseline/marker identities distinct and exact","Separate refusal + journal pairs + lease","Both original obligations still HELD"),
 ("Terminal predestruction eligibility","r424_predestroy_allowed",
  "Exact identity; authenticated release witness; independent namespace terminal verifier; no conflicting/quarantined state","Refusal + journals + lease","UNKNOWN in production: no authorities installed"),
 ("Authenticated provider release acceptance","r40_provider_release -> provider_release424",
  "Actual original canonical bytes/signature + approved pinned verifier and exact expected contract; state alone never suffices",
  "Retained refusal; no control-plane caller/authority supplied","No accounting decrement"),
 ("Per-object metadata eligibility","r422_terminal_eligible; r424_destroy_one",
  "Exact local-retired metadata/checkpoint/quantity, independently current terminal-reference callback, exact retained context/object hash",
  "Refusal + journals + lease","Not all-destroyed gate; canonical accounting still intact"),
 ("Canonical destruction","release_proved -> r424_destroy_one -> r39_destroyed",
  "All-dimensional accounting validates; canonical metadata terminal hook rechecks; then atomic decrement",
  "Refusal + bootstrap/root/journal holds retained","Dynamic object only; duplicate/quarantined/conflicting/stale refuse"),
 ("Any partial/uncertain effect -> UNCERTAIN","release_proved:uncertain -> r403_quarantine",
  "No retry of close/unmap/unlink/checkpoint","Retained durable refusal/marker and journals; exclusive lease","No error/timeout charge forgiveness"),
 ("Final refusal/journal/root settlement","NO COMPLETE PRODUCTION PATH",
  "Must retire their own physical objects, prove all references and provider release, persist exact settlement and retain refusal through crash boundaries",
  "New refusal and all infrastructure holds deliberately retained","LOCAL + authority dependencies, incomplete"),
 ("Final all-destroyed -> unlock","r424_final_allowed -> final lock close",
  "Every canonical obligation UNUSED or DESTROYED plus authenticated release and independent terminal proof",
  "Never reached with refusal/journal/root still HELD","NOT operational; no new final release capability")]
csvwrite("lifecycle-state-transition-map.csv",[dict(zip(
 ("transition","actual_source","conditions","durable_barrier","accounting"),r)) for r in transitions])
js("CANONICAL_DESTRUCTOR_PROOF.json",{
 "real_call_chain":["Owner final message or native lost-Owner recovery","release_proved",
  "r424_destroy_one","r39_destroyed","r422_lifecycle.terminal -> r422_terminal_hook",
  "r422_terminal_eligible","canonical decrement after hook success"],
 "guardian":ref("inspectionGuardianA27.node.c","r424_destroy_one(&lifecycle424"),
 "caller":ref("lifecycleControllerWave4.node.h","return r39_destroyed(&engine39,id)"),
 "hook":ref("metadataLifecycleWave2.node.h","static int r422_terminal_hook"),
 "canonical":ref("resourceAdmissionA39.node.h","static inline int r39_destroyed"),
 "post_effect_independent_checks":"Source/namespace/generation/reservation/object/context/checkpoint, dimensions, authenticated release and current independent terminal callbacks",
 "operational_authority":"UNAVAILABLE; no production provider verifier, receipt/trust installer or terminal/cleanup authority was supplied",
 "no_test_only_transition_in_production":True,"frozen_layouts_unchanged":True})
producers=json.loads((W4/"producer-first-effect-map.json").read_text())
for row in producers:
 source=row["source"];source.update(ref(source["path"][len(P):],source["needle"]))
 if row["producer"]=="Source marker":
  row["lifecycle"]="Cleanup intent -> local physical retirement -> exact accepted journal checkpoint -> staged canonical destructor; separate admitted refusal persists"
 if row["producer"] in ("WorkerFiles","Other"):
  row["status"]="INCOMPLETE local producer/actor/cost/transport work; not inferred from post-trace collector"
producers.append({"producer":"Source settlement refusal","actor":"Guardian native",
 "source":ref("markerLifecycleWave3.node.h","static int r424_refusal_create"),
 "first_effect":"openat(O_CREAT|O_EXCL), fallocate then write/fsync after own canonical intent",
 "admission":"r422_plan -> canonical r39_reserve -> accepted A403/reference INTENT; refuses occupied slot61",
 "quantity":"Third ordinary RecoveryMetadata object, sizeof(A27Marker); independent rounded bytes/metadata/inode/entry costs remain required",
 "lifecycle":"Retained charged startup-refusal barrier; final retirement/settlement NOT IMPLEMENTED",
 "status":"Source-connected; NOT operationally admitted/qualified"})
js("producer-first-effect-map.json",producers);csvwrite("producer-first-effect-map.csv",producers)
producer_refs=[
 ("WorkerFiles/Other declarations","storageSitesA403.node.h","{R39_WORKER_FILES",
  "Points at runtimeReceipt collector; not an actual eligible native Worker allocation caller"),
 ("Collector first effect","runtimeReceiptA29.node.ts","writeFileSync(output",
  "External post-trace JSON write; not authenticated WorkerFiles/Other production authority"),
 ("Owner output/error first effects","inspectionActualA27.node.ts","writeFileSync(join(out",
  "Actual Owner wrapper creator, NOT Worker; implicit V8/serialization/FS dimensions and role transport unproved"),
 ("Pinned source loader","runtimeActorA40.node.c","static int source_open40",
  "Read-only FD/path-walk/DSO effects, not a writable WorkerFiles/Other producer")]
js("worker-other-creator-trace.json",[
 {"item":a,"source":ref(b,c),"disposition":d,"cost":"UNKNOWN","production_coverage":False}
 for a,b,c,d in producer_refs])
categories=list(csv.DictReader((W4/"ten-category-matrix.csv").open()))
for c in categories:
 c["continuation_change"]=(
  "Marker/Baseline terminal source ordering + separate admitted refusal + canonical dynamic destructor; final barrier retirement incomplete"
  if c["category"]=="RecoveryMetadata" else
  "Authenticated release witness and stricter canonical terminal eligibility; final bootstrap/journal settlement remains incomplete"
  if c["category"] in ("Registry","CleanupJournal") else
  "Actual creator/role/cost/transport NOT established; no collector relabel"
  if c["category"] in ("WorkerFiles","Other") else
  "Prior source preserved; common canonical terminal checks strengthened")
csvwrite("ten-category-matrix.csv",categories)
blockers=[
 ("FINAL-INFRASTRUCTURE","Local + external authority","inspectionGuardianA27.node.c","if(!r424_final_allowed(",
  "The original marker cycle is separated, but refusal slot61, bootstrap base/ref journals, embedded registry/Scratch and live root arena have no complete accepted final physical-retirement/destruction/durable-settlement path. Final gate correctly refuses while these remain HELD.",
  "Implement each real infrastructure retirement with accepted checkpoints and independent exact references, preserving a durable refusal until final release; never free a live arena/journal because a dynamic object was destroyed.",
  "No final lease/journal release or SOURCE COMPLETE claim"),
 ("POST-RELEASE-JOURNAL","Local + authenticated contract","bootstrapJournalA403.node.h","!r403_directory_same(&b->storage)",
  "Existing r403_record_for/metadata verification requires RESERVED provider state and retained physical journals. No post-provider-release final durable settlement record is connected; recovery still treats old HELD records as retained quarantine.",
  "Construct a source-bound authenticated terminal journal transaction within frozen layouts and exact provider semantics; do not broadly admit RELEASED providers for ordinary allocation.",
  "In-memory dynamic destruction is not durable whole-engine settlement"),
 ("BARRIER-CAPACITY","Local admission evidence","markerLifecycleWave3.node.h","static int r424_refusal_create",
  "New third RecoveryMetadata refusal requires a free non-conflicting slot61 plus independent metadata/dimension capacity. Actual file plan/provider resource facts are not supplied. Failure retains original marker and quarantines.",
  "Complete actual source-bound quantities/actor-overlap/physical metadata admission under genuine provider contract; no guessed capacity or slot eviction.",
  "Barrier construction source exists, physical creation/qualification NOT RUN"),
 ("B03","External provider","inspectionGuardianA27.node.c","static R40Provider provider40",
  "Approved authenticated Replit reserve/verify/release contract, original signed bytes, pinned trust provenance and exact workspace/volume/lease/metadata/COW/replication guarantees absent. No production release caller is installed.",
  "Owner/provider supplies verified actual contract/trust and signed operation evidence; connect the authenticated native adapter, never fixture success.",
  "Production reserve/release remains UNKNOWN; witness is only populated after real verification"),
 ("TERMINAL-GRAPH","Local + independent proof authority","lifecycleControllerWave4.node.h","static int (*terminal_authority424)",
  "Namespace and exact object all-holder graph including FD/OFD/VMA/SQLite/workers/loader/recovery is not proven. terminal_authority424, metadata terminal callback and cleanup authority remain unavailable.",
  "Complete independent native holder inventory/current proof bound to actual accepted checkpoints and identities; no close, unlink or process timeout as proof.",
  "Canonical destructor is connected but cannot operate under missing authority"),
 ("WORKER-OTHER","Local","storageSitesA403.node.h","{R39_WORKER_FILES",
  "No established eligible native production WorkerFiles/Other creator, actor role, first-effect plan/cost and lifecycle transport. Post-trace collector is not a producer.",
  "Reconcile actual intended production actor/caller and source-bound allocation purpose before connecting canonical admission/transport; missing product purpose needs explicit Owner input rather than invention.",
  "Neither category silently closed"),
 ("WHOLE-ENGINE","Local","resourceEnvelopeA40.node.h","static inline int r40_evaluate",
  "Current 1056 discovered sites (historical 1053 preserved) and 37 term dispositions are not exhaustive semantic admission; hidden costs, actor overlap and every first-effect enforcement remain incomplete.",
  "Complete actual semantic cost/overlap/multiplicity and source-bound enforcement including Node/V8/Promise/Map/Error/IPC/SQLite/loader/filesystem/kernel; preserve UNKNOWN.",
  "accounting.complete=false; capacity NOT_RESERVED; application admission CLOSED"),
 ("RECOVERY-COLD","Owner contract + qualification evidence","recoveryHandoffWave4.node.h","static int r424_recovery_handoff",
  "Cold dimensional facts absent from frozen journal layouts remain UNKNOWN; no physical recovery/crash sequence executed.",
  "Retain quarantined inventory; any new persisted dimensional semantics require explicit Owner decision and separately authorized physical evidence.",
  "No automatic recovery authority/capacity"),
 ("CATALOG-INSPECTOR","Owner + deferred acceptance","operationalGuards.node.ts","operationallyAccepted: false",
  "Operational Guard Oracle and complete physical Catalog/Safe Scratch Inspector acceptance not available.",
  "Complete remaining source-bound catalog/Inspector requirements, obtain actual Oracle authority and separately authorized acceptance.",
  "LOCKSTEP-U2-R3/R4/R5 OPEN"),
 ("RUNTIME-MAPPING","Environment + deferred evidence","sourcePolicyA40.node.h","TERM40(",
  "Exact runtime/actor/loader/backing/mapping/COW qualification is not established by local compiler success.",
  "Preserve frozen pins and device-mismatch refusal; separately authorize exact identity and native qualification.",
  "NATIVE QUALIFIED NO; U3/U4 inactive")]
js("REMAINING_BLOCKERS.json",[
 {"id":a,"kind":b,"source":ref(c,d),"remaining":e,"engineering_solution_or_missing_input":f,"impact":g}
 for a,b,c,d,e,f,g in blockers])
completion=[
 ("Runtime baseline/marker order","SOURCE_CHANGED; pure/static verified",
  "Local retirement -> independently admitted durable substitute refusal -> marker cleanup intent/physical retirement/accepted checkpoint",
  "Physical sequence NOT RUN; final substitute barrier retirement incomplete"),
 ("Canonical R39 destructor","SOURCE_CHANGED; pure/static verified",
  "Real release_proved -> r424_destroy_one -> canonical accounting validation -> metadata terminal hook -> decrement",
  "No live provider or independent terminal proof; no operational release"),
 ("Provider evidence","SOURCE_CHANGED; fixture-tested",
  "Private receipt witness bound only after successful original canonical bytes/signature verification",
  "B03 real contract/verifier/trust/receipt/control plane absent"),
 ("Final infrastructure settlement","INCOMPLETE","All-obligations final gate retained, no new unlock capability",
  "Refusal/journal/registry/Scratch/root retirement and post-release durable accounting missing"),
 ("Resource semantics","INCOMPLETE","1056 current site dispositions, original1053 preserved,37 terms; fixed allowlist unchanged",
  "Exhaustive semantic/cost review and complete first-effect enforcement NOT proven"),
 ("WorkerFiles/Other","INCOMPLETE","Actual creator traces retained, no post-trace alias",
  "Eligible actor/purpose/quantity/production transport missing"),
 ("LOCKSTEP Catalog/Inspector","OPEN","Existing source preserved","Oracle and mandatory physical acceptance unavailable/deferred"),
 ("U2","OPEN","Authorized source/pure/static/compile increment only","SOURCE COMPLETE NO; NATIVE QUALIFIED NO; UNIT CLOSED NO"),
 ("U3/U4","NOT ACTIVATED","No source or qualification changes","Predecessor remains OPEN")]
csvwrite("u2-completion-matrix.csv",[dict(zip(("requirement","status","delivered","remaining"),r)) for r in completion])
js("REGRESSION_COVERAGE.json",{
 "cases":["former all-destroyed-before-marker cycle","ordered baseline/marker local retirement",
 "failed marker retirement","failed journal checkpoint retains charge and quarantines",
 "missing provider release","state-only release and stale verified reservation refused",
 "missing/open/stale independent terminal proof","wrong object/namespace/generation",
 "metadata not LOCAL_RETIRED","premature destruction","duplicate destruction",
 "quarantined or conflicting obligations","partial retirement -> uncertainty; no retry",
 "no final unlock with any active obligation","wrong context/index/checkpoint request/object hash",
 "accounting underflow refuses before metadata mutation"],
 "scope":"Pure fixtures include real Guardian code under renamed entrypoint; Guardian main never executed",
 "authority":"TEST-ONLY successful mock verifier/terminal callbacks model a hypothetical valid sequence; not production provider or terminal authority"})
builds=json.loads((V/"final-native-builds.json").read_text())
assert len(builds)==10 and not any(b["executed"] for b in builds)
for b in builds:assert sha((V/b["output"]).read_bytes())==b["sha256"]
assert "combined selected=478 passed=478 failed=0" in (V/"final-model-tests.stdout").read_text()
assert "# pass 15" in (V/"final-wiring-tests.stdout").read_text()
assert not json.loads((V/"changed-types.stdout").read_text())["diagnostics"]
for attempt in ("checks-attempt1","checks-attempt2"):
 receipts=list((O/attempt).glob("*.receipt.json"))
 assert receipts and all(json.loads(p.read_text())["exit_code"]==0 for p in receipts)
js("CHECK_ATTEMPTS.json",{
 "attempt1":"All commands passed:443 pure assertions,15 static; preserved original current-input receipts",
 "reason_for_attempt2":"Subsequent source review strengthened checkpoint/context/object-hash/independent stale-proof checks and refusal-byte identity;5 extra negative modes",
 "attempt2":"All commands passed on final source:478 pure assertions,15 static,10 affected native builds,0 relevant TS diagnostics;frozen layouts unchanged",
 "failures":"No test/build/verification driver failure in either attempt. Read-only discovery included nonexistent guessed filenames; no source was read/changed at those paths.",
 "attempts_not_summed":True,"checks_not_run":["application suites","actor launch","SQLite/database open",
  "provider call","integrated U2 acceptance","U3/U4 acceptance","Native Qualification"]})
bound=json.loads((O/"checks-attempt2-all-inputs.json").read_text())
assert all(sha((R/p).read_bytes())==h for p,h in bound.items())
js("current-input-verification.json",{"count":len(bound),"all_match":True,
 "sha256":sha(canon(bound)),"tooling_not_qualification":True,
 "source_set_sha256":allocation["sourceSHA256"]})
js("FINAL_GATES.json",{"source_complete":False,"build_verified":"Scoped10 native TUs + relevant TS only",
 "test_verified":"478 pure assertions +15 static only","native_qualified":False,"U1":"CLOSED unchanged",
 "U2":"OPEN","U2_unit_closed":False,"U3":"NOT ACTIVATED","U4":"NOT ACTIVATED",
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacityStatus":"NOT_RESERVED","accounting.complete":False})
report=f"""# RAHAL P2.12 U2 — Wave 4 continuation

## Outcome

**SOURCE COMPLETE: NO. NATIVE QUALIFIED: NO. U2 UNIT CLOSED: NO.**
U2 remains OPEN. U3/U4 NOT ACTIVATED. U1 unchanged.
Application admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED;
accounting.complete=false.

This delivery fixes the original local marker ordering and connects an actual
canonical dynamic-object destructor. It does **not** complete the final
infrastructure settlement or create operational provider/reference authority.

## Live reconciliation and preservation

The expected reference was 68ca06450095a4aee396219d7aa83783ab8b4366.
The actual entry and ending HEAD are **{entry['head']}**, parent
**{entry['parent']}**, tree **{entry['tree']}**, on
**{entry['branch']}**. The entire 4,755-file entry source manifest exactly
matched the delivered Wave4 ending source. The newer checkpoint is preserved;
no source archive was restored.

Eleven modified paths: eight production, three tests; zero added/deleted paths.
All {len(before)-len(changed)} non-target source paths are byte/mode identical.
Branch, HEAD, tree, parent, index bytes, staged entries/diff, refs, flags and
parent graph are unchanged. Index SHA-256: `{entry['index_sha256']}`.
The working tree intentionally contains the eleven unstaged modifications.
No Git writes or network access occurred. Locally observed refs are not a fresh
GitHub synchronization result. Historical packages, Wave1 paths, eight skill/
mirror pairs and protected boundaries were verified unchanged. Wave2/3/4
authorized descendants have per-path historical/entry/ending crosswalks.

## Connected production changes

1. `release_proved` keeps startup cleanliness separate from local retirement.
   Source FD close/baseline unmap and accepted local checkpoint precede marker
   work; no canonical hold is released by those effects.
2. Before original marker removal, the Guardian admits its own separately charged
   ordinary RecoveryMetadata refusal in source-control slot61. It uses the
   existing metadata pool, issuer, object fields and frozen A403/base-reference
   journals. Exact multiplicity becomes three actual control producers, not a
   capacity claim. An occupied slot is refused, never overwritten or reclaimed.
   Its intent precedes O_CREAT; data, parent and journal durability precede
   marker retirement. Partial files also refuse startup.
3. Owner `marker_present` checks both Source refusal names before and after
   retained lease acquisition. Guardian startup also refuses the substitute
   name. Explicit recovery can read its unchanged A27Marker bytes if the original
   marker was removed. This is recovery evidence, not recovered admission.
4. Actual barrier verification checks pinned object identity, full retained
   marker bytes, metadata context, object hash, accepted namespace/generation
   and base/reference checkpoint. Marker cleanup intent, close, exact unlink,
   parent sync and accepted LOCAL_RELEASED precede MARKER_RETIRED.
5. Predestruction eligibility is now distinct from final all-destroyed
   eligibility. `release_proved -> r424_destroy_one -> r39_destroyed` is an
   actual production call chain. The caller checks exact canonical/dimensional/
   metadata/context/object/checkpoint identity, verified release and independent
   terminal proof; canonical accounting validates again before the metadata
   terminal hook, then performs its original decrement. No direct state-only
   DESTROYED transition was added.
6. Provider release gains private **volatile** provenance bound only after
   the existing original canonical bytes/signature verifier succeeds. A
   RELEASED flag, pointer or local allocation is not that evidence. No verifier,
   trust root, control-plane caller or success callback was installed.
7. Quarantine/uncertainty, the metadata hook, startup `engine_clear39`, retained
   charges and final all-obligations gate remain fail-closed. The new barrier is
   deliberately retained. There is no new capability to unlock with active
   obligations.

The source barrier introduces **no new persisted layout fields/version**.
It is a third typed object in the existing array and its file uses the existing
A27Marker representation. Frozen base, ledger, object, reference, legacy
reference and metadata arena sizes are unchanged.

## Exact diff

`complete-source.diff`, `CHANGED_FILES.csv`, `SOURCE_HASHES.json`, all eleven
actual files under `changed-source/`, and every persistence before-image are
inside the ZIP. `ABSENT_BEFORE.json` is empty because there are no new source
paths. `full-source/` contains the complete relevant raw-evidence and P2.12
script source, not a claim to transfer unrelated application/private data.

```
{(O/'tracked.stat').read_text().rstrip()}
```

## Current-input checks

Final source set SHA-256: `{allocation['sourceSHA256']}`.
All {len(bound)} source/check inputs remained unchanged through final checks.

* Pure C lifecycle model: **478 selected /478 passed /0 failed /0 skipped**,
  comprising 159 maintained Wave2/3 and319 Wave4 assertions.
* Static production wiring: **15 passed**,0 failed/skipped.
* Relevant TypeScript: **0 diagnostics**, TS5.9.3, strict/noEmit/skipLibCheck.
* **10 affected native translation units** compiled with
  `-std=c11 -O2 -Wall -Wextra -Werror`; Guardian executable was linked but
  **never launched**. Other native outputs were compile-only objects.
* Frozen layout projections compared unchanged.
* `git diff --check`: passed.

Exact argv, tool paths, compiler identity, closure hashes, stdout/stderr and
exit codes are retained in `checks-attempt2/`. Node22 workspace tooling and
retained SDK headers are **tooling**, not approved runtime/SQLite qualification.
No native addon was loaded and no SQLite connection was opened.

Attempt1 also passed on its earlier source (443 assertions/15 static).
Later review tightened exact context/hash/stale-proof checks and barrier-byte
validation, with5 additional negative modes; attempt2 binds the final source.
Both attempts are retained separately and counts are not summed. There were no
failed build/test/verification-driver attempts to overwrite. Read-only discovery
encountered nonexistent guessed filenames; no file modification resulted.

Successful hypothetical provider/terminal callbacks occur only in the pure
fixture and explicitly have TEST_ONLY names. They are not production authority.

## Producers and resource inventory

The historical **1053-site** inventory is preserved intact. Current source has
**1056 discovered sites**, reflecting the three real added creator expressions,
and **37 term dispositions**. The exact fixed allowlist is unchanged and has
one current exact match. Every current site retains file/function/creator/hash/
context/first-effect/cost/actor/overlap disposition; UNKNOWN stays UNKNOWN.
These are **not**1056 completed semantic cost reviews or whole-engine admission.

WorkerFiles/Other remain incomplete. Their declarations point at the external
post-trace receipt collector, not an authenticated native producer. Actual Owner
output/error writes and read-only native loader paths were traced and are not
reclassified as Worker allocations. Actual eligible actor/purpose/plan/cost and
native transport remain missing; no synthetic purpose, finite capacity or
post-trace authority was invented.

## Remaining blockers and exact consequences

See `REMAINING_BLOCKERS.json` for current file/line/hash, engineering solution
and missing Owner/provider input for every item.

* **Local final infrastructure path remains incomplete.** The refusal object,
  bootstrap journals/references, registry/Scratch and live root arena still lack
  their own complete physical-retirement/accepted-checkpoint/destruction/final
  durable settlement path. The original pre-marker dependency cycle is removed,
  but this is NOT full terminal release. No blanket callback or raw deletion
  substitutes for that work.
* **Post-release durable accounting is not connected.** Existing ordinary
  journal/metadata admission still requires RESERVED provider state. It was
  not broadened to admit effects from RELEASED capacity. In-memory dynamic
  destruction does not settle the old on-disk HELD ledger; recovery retains
  quarantine and does not resurrect capacity.
* **Provider B03 is external/UNKNOWN:** actual authenticated contract, pinned
  trust provenance, exact workspace/volume/lease guarantees and signed
  reserve/release evidence are absent. No production provider call was made.
* **Independent terminal/cleanup authority is unavailable.** Full actual
  FD/OFD/VMA/process/worker/SQLite/loader/recovery closure is not proved.
* **Local resource/producer work remains**, including the new refusal object's
  actual dimensional capacity, unoccupied native slot and hidden/kernel costs.
  Lack of those facts refuses construction before creation.
* Cold recovery semantics, operational Oracle, physical catalog/Inspector and
  runtime/mapping/COW evidence remain unresolved or separately deferred.

There were no database opens, application/Guardian/Owner launches, provider/R2
calls, migrations, deployments, service restarts, Git writes, acceptance,
U3/U4 activation or Native Qualification.
"""
save("REPORT.md",report.encode())
js("delivery-identity.json",identity())
paths=[p for p in sorted(O.rglob("*")) if p.is_file() and p.suffix!=".zip"]
save("SHA256SUMS","".join(sha(p.read_bytes())+"  "+str(p.relative_to(O))+"\n" for p in paths).encode())
target=O/"RAHAL_P2.12_U2_WAVE4_CONTINUATION_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(target,"x",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in sorted(O.rglob("*")):
  if p.is_file() and p!=target:z.write(p,str(p.relative_to(O)))
with zipfile.ZipFile(target) as z:
 assert z.testzip() is None
 for line in z.read("SHA256SUMS").decode().splitlines():
  h,p=line.split("  ",1);assert sha(z.read(p))==h
receipt={"path":str(target.relative_to(R)),"bytes":target.stat().st_size,"sha256":sha(target.read_bytes()),
 "CRC_and_internal_SHA256SUMS_verified":True,"production_paths":8,"test_paths":3,
 "source_complete":False,"native_qualified":False,"U2":"OPEN"}
js("PACKAGE_RECEIPT.json",receipt)
print(json.dumps(receipt,indent=2))
