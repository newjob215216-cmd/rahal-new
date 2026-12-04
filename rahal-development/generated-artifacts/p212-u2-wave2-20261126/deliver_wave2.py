from evidence_wave2 import R,O,OLD,save,js,sha,git
from pathlib import Path
import csv
import difflib
import json
import re
import subprocess
import zipfile

P="artifacts/rahal/lib/rawEvidence/persistence/"
before=json.loads((O/"before-source.json").read_text())
after=json.loads((O/"after-source.json").read_text())
entry=json.loads((O/"before-identity.json").read_text())
ending=json.loads((O/"after-identity.json").read_text())
expected={P+n for n in ("resourceAdmissionA39.node.h","resourceEnvelopeA40.node.h",
 "localMetadataA422.node.h","metadataLifecycleWave2.node.h","inspectionGuardianA27.node.c",
 "guardianSharedA420.node.h","metadataLifecycleWave2.node.test.c","metadataWiringWave2.node.test.ts")}
changed=sorted(n for n in set(before)|set(after) if before.get(n)!=after.get(n))
assert set(changed)==expected,changed
for k in ("branch","head","parent","tree","index_sha256","staged_sha256"):assert entry[k]==ending[k],k
for f in ("refs.txt","index-entries.bin","index-flags.txt","graph.txt","staged.diff"):
 assert (O/("before-"+f)).read_bytes()==(O/("after-"+f)).read_bytes(),f
eleven=json.loads((O/"preserved-eleven.json").read_text())
assert all(sha((R/n).read_bytes())==h for n,h in eleven.items())
archives=json.loads((O/"historical-packages.json").read_text())
assert all(sha((R/n).read_bytes())==h for n,h in archives.items())
authorities=json.loads((O/"authority-bindings.json").read_text())
assert all(sha((R/n).read_bytes())==h for n,h in authorities.items())
mirrors=json.loads((O/"skill-mirrors.json").read_text())
assert len(mirrors)==8
for name,pair in mirrors.items():
 assert pair["canonical"]==pair["mirror"]==sha((R/".agents/skills"/name/"SKILL.md").read_bytes())
 assert sha((R/".github/skills"/name/"SKILL.md").read_bytes())==pair["mirror"]
preservation={"entry":entry,"ending":ending,"branch_HEAD_parent_tree_index_staged_refs_graph_unchanged":True,
 "preserved_eleven":eleven,"historical_packages_unchanged":archives,
 "canonical_mirrors_unchanged":True,"modified":changed,
 "all_other_baseline_files_unchanged":len(before)-5,"baseline_source_count":len(before),
 "ending_source_count":len(after),"protected_scope":
 "All non-target source, including Health V9/V2, Task8, API/mobile, U1/U3/U4, SQL/schema, pins and configuration."}
js("PRESERVATION.json",preservation)
def ref(file,needle):
 name=P+file;text=(R/name).read_text()
 matches=[i for i,l in enumerate(text.splitlines(),1) if needle in l]
 assert matches,(file,needle)
 return {"path":name,"line":matches[0],"needle":needle,"sha256":sha(text.encode())}

argv=__import__("evidence_wave2").prior.G+["ls-remote","--symref","origin","HEAD","refs/heads/main",
 "refs/heads/chore/dev-workspace-auth-hardening"]
try:
 result=subprocess.run(argv,cwd=R,capture_output=True,timeout=30)
 out,err,rc=result.stdout.decode(),result.stderr.decode(),result.returncode
except subprocess.TimeoutExpired:out,err,rc="","Read-only remote request timed out; not retried.\n",None
def redact(s):
 return re.sub(r'https?://[^\s\'"]+',lambda m:
  re.sub(r'[?#].*','',re.sub(r'(https?://)[^/@]+@',r'\1<redacted>@',m[0])),s)
save("remote-refs.stdout",redact(out).encode());save("remote-refs.stderr",redact(err).encode())
js("remote-refs.receipt.json",{"argv":argv,"exit_code":rc,"fetch":False,"retry":False})
# Existing v2 manifest UNION and canonical Umbrella Baseline, not a new source
# inventory format or a claim that its SHA equals a Git tree/index checksum.
missing=set();excluded={}
for i in (0,1):
 part=json.loads((O/f"before-manifest-{i}.json").read_text())
 missing.update(part.get("missing_paths",[]))
 excluded.update({k:v for k,v in part.get("excluded_paths",{}).items()
                  if v!="outside explicit source scope"})
union={"files":before,"missing_paths":sorted(missing),"excluded_paths":excluded}
canonical=lambda o:json.dumps(o,sort_keys=True,separators=(",",":"),ensure_ascii=True).encode()
js("entry-source-manifest-union.json",union)
graph=sorted(set((O/"before-graph.txt").read_text().splitlines()))
baseline={"format":"rahal-umbrella-baseline-v1","repository":"newjob215216-cmd/rahal",
 "branch":entry["branch"],"head":entry["head"],"tree":entry["tree"],
 "parent_commit_graph_sha256":sha(("\n".join(graph)+"\n").encode()),
 "staged_content_sha256":entry["staged_sha256"],
 "working_diff_sha256":sha((O/"before-working.diff").read_bytes()),
 "untracked_manifest_sha256":sha(canonical({})),
 "source_manifest_sha256":sha(canonical(union)),
 "references":{"owner_wave2_directive_sha256":
  authorities["attached_assets/Pasted--OWNER-DIRECTIVE-RAHAL-P2-12-U2-WAVE-2-Local-Metadata-A_1795667212384.txt"],
  "prior_integrated_package_sha256":json.loads((OLD/"PACKAGE_RECEIPT.json").read_text())["sha256"]}}
js("UMBRELLA_BASELINE.json",{"inputs":baseline,"sha256":sha(canonical(baseline)),
 "index_observation":entry["index_sha256"],
 "UI_identity":"Owner-designated Main Version; not inferred from branch.",
 "remote_observation":"remote-refs.stdout, a single read-only observation; no fetch or synchronization."})

diff=git("diff","--binary","--no-ext-diff","--no-textconv").decode();inventory=[]
for name in changed:
 current=(R/name).read_bytes();old=(O/"before-images"/name)
 original=old.read_bytes() if old.exists() else b""
 assert sha(current)==after[name]["sha256"]
 save("changed-source/"+name,current)
 if name not in before:
  diff+="diff --git a/"+name+" b/"+name+"\nnew file mode 100644\n"
  diff+="".join(difflib.unified_diff([],current.decode().splitlines(True),
   fromfile="/dev/null",tofile="b/"+name))
 lines=list(difflib.ndiff(original.decode().splitlines(),current.decode().splitlines()))
 inventory.append({"path":name,"status":"M" if name in before else "A",
  "before_sha256":sha(original) if name in before else None,"after_sha256":sha(current),
  "insertions":sum(l.startswith("+ ") for l in lines),"deletions":sum(l.startswith("- ") for l in lines)})
js("SOURCE_HASHES.json",inventory);save("complete-source.diff",diff.encode())
js("ABSENT_BEFORE.json",[n for n in changed if n not in before])
save("tracked.name-status",git("diff","--name-status"));save("tracked.stat",git("diff","--stat"))
for name in sorted(after):
 if name.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/")) and \
  Path(name).suffix in (".ts",".mjs",".c",".h",".py",".md"):
  save("full-source/"+name,(R/name).read_bytes())

producers=[
 {"id":"bootstrap","source":ref("localMetadataA422.node.h","static int r422_metadata_reserve"),
  "resource":"5 exact bootstrap physical objects; separate dimensional ceilings",
  "identity":"receipt epoch/namespace/generation; exact root mount/inode; object+R39 reservation",
  "reserve":"Complete bounded bootstrap holds before openat/mkdir/fallocate",
  "intent":"Existing A403 directory/journal intent (no layout changes)",
  "physical":"r422_metadata_same; FD/named edge/extent and directory verification",
  "materialize":"Existing consume for slots0..4",
  "cleanup":"Bootstrap charges retained; no terminal authority invented",
  "recovery":"A403 decoded image; unknown dimensions quarantined, no live issuer restored",
  "release":"NOT PROVEN for bootstrap graph; no release on unlink"},
 {"id":"native-files","source":ref("inspectionGuardianA27.node.c","static int engine_native_create402(const A27Message *m"),
  "resource":"MAIN/WAL and authorized fixed/dynamic Scratch file classes",
  "identity":"actual R40FilePlan/category/site/hash; Owner epoch, namespace generation; R39 ID",
  "reserve":"r422_plan → r40_local_create → R39 hook → atomic issuer commit",
  "intent":"r422_checkpoint wrapping existing durable A403 R402_INTENT before O_CREAT",
  "physical":"existing r40_local_identity + R402_OBJECT_CREATED",
  "materialize":"PHYSICAL→CONSUMED→SETTLED only after guarded durable transitions",
  "cleanup":"existing reference authority and local destructor; local retirement keeps hold",
  "recovery":"r422_recover_inventory, preserving IDs, epochs and unknown references",
  "release":"r39_destroyed hook requires exact retired identity, provider release, independent graph proof"},
 {"id":"SQLiteTemp","source":ref("inspectionGuardianA27.node.c","static int engine_native_temp420(unsigned kind"),
  "resource":"existing SQLite temp file-kind allocator (no invented aliases)",
  "identity":"same R39+R40 namespace and source token, native generation/kind",
  "reserve":"r422_plan BEFORE r420_local_create_kind",
  "intent":"same wrapped A403 transaction before O_CREAT",
  "physical":"same fixed namespace identity/FD validation",
  "materialize":"same durable materialization/settlement",
  "cleanup":"DELETEONCLOSE/Guardian delete keeps retained bytes and dimensions",
  "recovery":"quarantined immutable journal inventory",
  "release":"UNKNOWN until exact terminal provider/reference proof"},
 {"id":"SHM","source":ref("guardianSharedA420.node.h","static int r420_shared_create("),
  "resource":"native SHM memfd; bytes/metadata/inodes; source-derived ZERO directory entries for unnamed backing",
  "identity":"same namespace/epoch; distinct SHM generation and R39 obligation; actual backing identity",
  "reserve":"r422_plan+R39 hook BEFORE memfd_create; no generation consumption on refusal",
  "intent":"existing combined base/reference durable journal BEFORE physical allocation",
  "physical":"existing seals/size/block/mount verification",
  "materialize":"r422_anonymous_settled AFTER identity and committed reference image",
  "cleanup":"record intent, consume last FD once, journal descriptorClosed, then local retirement",
  "recovery":"all unknown old mapping/FD/provider dimensions retain charges",
  "release":"still requires all-holder proof and provider release; no release merely on SHM close"},
]
js("producer-lifecycle.json",producers)
def csvwrite(name,rows):
 with (O/name).open("x",newline="") as f:
  writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader()
  writer.writerows({k:json.dumps(v) if isinstance(v,(dict,list)) else v for k,v in row.items()} for row in rows)
csvwrite("producer-lifecycle.csv",producers)
categories=[]
for category in ("MAIN","WAL","SHM","SQLiteTemp","WorkerFiles","Scratch","Registry","CleanupJournal","RecoveryMetadata","Other"):
 mapping={"MAIN":"native-files","WAL":"native-files","SHM":"SHM","SQLiteTemp":"SQLiteTemp",
  "Scratch":"bootstrap","Registry":"bootstrap","CleanupJournal":"bootstrap"}
 note={"WorkerFiles":"No new actual Worker file producer constructed; metadata policy supports the category but does not prove it connected.",
  "Other":"No unrestricted Other capability; actual remaining producer/profile is unproved.",
  "RecoveryMetadata":"Existing a27_marker/root publication still needs an independently admitted RecoveryMetadata plan at its own first effect.",
  "Registry":"Embedded registry bytes remain part of existing canonical bootstrap holds; no new standalone Registry file is invented.",
  "Scratch":"Bootstrap child directory retained; sub-file creation uses native-file plan paths."}.get(category,
   "Actual native producer now has derivative metadata admission; production finite plans/provider/reference acceptance remain unproved.")
 categories.append({"category":category,"connected_path":mapping.get(category,"OPEN"),
  "status":"PARTIAL / OPEN","note":note,"terminal_release":"NOT QUALIFIED"})
js("ten-category-matrix.json",categories);csvwrite("ten-category-matrix.csv",categories)

allocation=json.loads((O/"final-allocation-inventory.json").read_text())
terms=[]
for b in allocation["bindings"]:
 native=b["id"] in ("GuardianLedger39","GuardianJournal39","EarlyGuardian")
 terms.append({**b,"disposition":"C — REFUSE REQUIRED while evidence incomplete",
  "verified_enforcement": "Actual Guardian root uses r40_reserve_request; per-term r40_reserve also independently evaluates the source envelope." if native else
   "No claim of independent pre-first-allocation enforcement for this entire term; remains local work.",
  "finite_whole_cost":None,"allocator_runtime_kernel_overhead":"UNKNOWN",
  "before_every_producer_proven":False,
  "warning":"A refusal at the actor/startup gate alone is NOT proof for every allocation site."})
js("resource-term-dispositions.json",terms)
js("resource-accounting-summary.json",{"entry_records":1047,"entry_terms":37,
 "current_records":len(allocation["sites"]),"current_terms":len(allocation["bindings"]),
 "fixed_allowlist_matches":sum(bool(s["reviewed"]) for s in allocation["sites"]),
 "complete_semantic_review":False,"whole_engine_maximum":None,
 "old_1022_25_not_used":True,
 "metadata_payload_bytes":json.loads((O/"layout-comparison.json").read_text())["after"]["layout_metadata"],
 "payload_limit_not_whole_engine_limit":True,
 "two_diagnostic_placeholders":"UNCHANGED, UNKNOWN; not replaced by finite values",
 "new_native_arena":"Existing metadata_pool422, indexed by canonical R39 obligation; not a second ledger",
 "real_first_effect_gaps":["RecoveryMetadata marker publication","remaining WorkerFiles/Other producers",
  "Node/V8/Promise/Map/Error/IPC and loader/kernel costs"]})
# Exact textual callsite trace; does NOT pretend to be an execution/CFG proof.
trace=[]
names=r"(?:r39_reserve|r39_quarantine|r39_destroyed|r40_reserve_request|r40_reserve|r422_[A-Za-z0-9_]+)"
for file in sorted((R/P).iterdir()):
 if file.suffix not in (".h",".c") or ".test." in file.name:continue
 text=file.read_text()
 for m in re.finditer(r"\b("+names+r")\s*\(",text):
  trace.append({"source":str(file.relative_to(R)),"sha256":sha(text.encode()),
   "line":text.count("\n",0,m.start())+1,"symbol":m[1],
   "lexical_only":"May include definition/prototype; producer-lifecycle.json records actual maintained callers"})
js("lifecycle-symbol-crosswalk.json",trace)
previous=json.loads((OLD/"u2-completion-matrix.json").read_text())
for row in previous:
 anchor=row["current_source"];name=anchor["path"];text=(R/name).read_text()
 anchor["sha256"]=sha(text.encode())
 anchor["line"]=next((i for i,l in enumerate(text.splitlines(),1) if anchor["needle"] in l),None)
 row["wave2_update"]="No closure claim; all protected Wave1 source preserved."
 if row["id"]=="A":
  row["progress"]="Extended existing pool to 5+R39_SLOTS; hooked canonical reserve/quarantine/terminal calls and actual file/temp/SHM producers."
  row["wave2_update"]="96 pure lifecycle cases; 6 static wiring cases; physical and complete producer/reference coverage still OPEN."
 if row["id"]=="B":
  row["progress"]="37 terms/1047 sites retained. Actual Guardian phase-specific batch and per-term reserve now independently evaluate complete source policy."
  row["wave2_update"]="No fake finite overhead; semantic costs and unconnected first-effect routes remain OPEN."
js("u2-completion-matrix.json",previous);csvwrite("u2-completion-matrix.csv",previous)

gates={"SOURCE_COMPLETE":False,"BUILD_VERIFIED":"YES — 3 affected native roots and new TypeScript only",
 "TEST_VERIFIED":"YES — 96 pure lifecycle + 6 static wiring cases only",
 "NATIVE_QUALIFIED":False,"U2_UNIT_CLOSED":False,"U1":"UNCHANGED Owner-recorded CLOSED",
 "U2":"OPEN","U3":"NOT ACTIVATED","U4":"NOT ACTIVATED",
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED",
 "capacityStatus":"NOT_RESERVED","accounting":{"complete":False}}
js("FINAL_GATES.json",gates)
blockers=[
 {"id":"R3-COSTS","party":"Local engineering / source+runtime evidence",
  "source":ref("resourceEnvelopeA40.node.h","static inline int r40_evaluate"),
  "missing":"Complete semantic maximum and actual pre-effect enforcement for every admitted Node/V8/Promise/Map/IPC/Error/SQLite/loader/kernel allocation.",
  "impact":"SOURCE COMPLETE and U2 closure blocked; 37 policy dispositions are not 1047 reviewed sites."},
 {"id":"PRODUCERS","party":"Local engineering","source":ref("inspectionBrokerA27.node.h","static inline int a27_marker"),
  "missing":"Independent RecoveryMetadata first-effect reserve/intent plan before marker creation; complete WorkerFiles/Other and remaining producer connections.",
  "impact":"Ten-category lifecycle remains incomplete; unrelated startup refusal not counted as per-site proof."},
 {"id":"TERMINAL","party":"Local engineering / native evidence","source":ref("metadataLifecycleWave2.node.h","static int r422_terminal_hook"),
  "missing":"Actual trusted all-FD/OFD/VMA/process/lease/recovery reference proof; production terminal callback remains NULL.",
  "impact":"Local close/unlink can mark local retirement only; charges cannot be released in production."},
 {"id":"RECOVERY","party":"Local engineering / accepted recovery evidence",
  "source":ref("metadataLifecycleWave2.node.h","static int r422_recover_inventory"),
  "missing":"Reconstruction of missing dimensional authority from preserved/frozen journal plus exact accepted source/provider proof; torn/unknown images remain quarantine-only.",
  "impact":"No imported recovery inventory becomes a live issuer or free resource."},
 {"id":"B03","party":"External provider","source":ref("inspectionGuardianA27.node.c","static R40Provider provider40"),
  "missing":"Actual authenticated reserve/verify/release contract, trust provisioning, workspace/volume/lease identity and metadata/COW semantics.",
  "impact":"No external capacity admission or release; no receipt fabricated."},
 {"id":"ORACLE-RUNTIME","party":"Owner / execution environment",
  "source":ref("operationalGuards.node.ts","operationallyAccepted: false"),
  "missing":"Operational G1–G10 Oracle approval and previous exact pin/backing identity reconciliation.",
  "impact":"Unaffected by this wave; pins unchanged, no runtime qualification, U2 remains OPEN."},
]
js("REMAINING_BLOCKERS.json",blockers)
save("FAILURE_CLASSIFICATION.md",b"""# Failure classification and test provenance

No executed Wave 2 check failed. Original 66-case and 6-case intermediate
receipts remain unchanged. After source-review hardening and additional
coverage, the final source has 96 pure lifecycle and 6 static wiring cases.
Do not sum intermediate cases into the final count.

Source gaps addressed: metadata was limited to five bootstrap objects; R39
issuance/quarantine/destruction had no shared metadata lifecycle binding;
phase aggregate maxima alone did not constrain current-phase requests; the
per-term reserve did not independently require a complete source envelope;
bootstrap category ceiling overflow needed rejection before physical creation.
These are source-contract findings, not claims of a reproduced live incident.

Pure cases model missing authority, four separate capacity dimensions,
overflow, wrong epoch/namespace/generation/source token, duplicate settlement
and destruction, partial creation checkpoints, failed durable cleanup,
quarantine/recovery, concurrent retained references, provider release absence,
expired authority, and SHM local retirement. Their fixture ceilings/verifier
and callbacks are NOT provider receipts or production maxima.

No physical file creation/copy/write/fsync/close/rename/unlink fault injection,
native process death, crash/reopen or physical SQLite qualification occurred.
Native acceptance for these remains NOT RUN, never PASS.
""")
report=f"""# RAHAL P2.12 U2 — Wave 2 source and focused verification

## Result
SOURCE COMPLETE: **NO (whole U2 and whole-engine accounting remain incomplete)**.
BUILD VERIFIED: **YES, scoped changed targets**.
TEST VERIFIED: **YES, pure/static only**.
NATIVE QUALIFIED: **NO**. U2 UNIT CLOSED: **NO**.
U1 unchanged; U2 OPEN; U3/U4 NOT ACTIVATED. Application admission CLOSED,
native materialization REFUSED, capacity NOT_RESERVED, accounting.complete=false.

## Baseline and authority
Latest Owner Wave2 directive (hash in authority-bindings.json) permits connected
metadata/resource source changes and focused pure/static checks, not Git writes,
physical SQLite/Native Qualification, pin edits, API/mobile changes or later units.
Owner Register and LOCKSTEP retained; all eight canonical skills applied/mirrors matched.
Prior reference HEAD b2ebd403730539759eb3a2065e4b75faba89ca0d is parent of the
entry descendant **{entry['head']}**; tree **{entry['tree']}**. Entry was clean.
The preceding eleven changes were already in that descendant and all eleven
match the prior delivered hashes exactly. No source was restored or recreated.
Main Version is Owner-designated; it was not inferred from the Git branch.

Entry and ending branch `{entry['branch']}`, HEAD/parent/tree/index/staged entries,
local refs and graph match. Index SHA256 `{entry['index_sha256']}`.
Exactly five modified and three added source files are unstaged; nothing staged.
There are {len(before)} baseline and {len(after)} ending source entries. All other
{len(before)-5} baseline entries match bytes/modes. All six prior packages remain
byte-identical. See PRESERVATION.json, raw Git observations, v2 manifests and
UMBRELLA_BASELINE.json (its fingerprint is distinct from Git/index/source SHAs).

## Connected implementation
* Existing metadata_pool422 is extended from five bootstrap slots to five plus
  R39's existing256 obligation slots. Dynamic slot index =5+canonical R39 slot;
  canonical reservation ID owns lifetime. No second issuer or metadata ledger.
* Existing R39 reserve commits only after its own atomic capacity checks AND the
  bound metadata hook. Hooks also propagate quarantine and guard terminal
  destruction. Serialized R39/A403 v2 layouts are unchanged.
* Actual Guardian ordinary-file and SQLiteTemp producers arm native source-bound
  plans before the existing allocator; SHM arms before memfd_create. Missing or
  expired authority, wrong epoch/namespace/generation/token, independent capacity
  exhaustion and overflow refuse before the affected physical effect.
* Byte extents, metadata, inode and directory-entry quantities are tracked
  separately. Bootstrap embedded Registry bytes derive from actual R39 holds;
  authentic category ceilings are not mislabeled physical reservations.
* Namespace durability wraps the EXISTING A403 callback. Intent precedes create;
  physical/consumed/settled transitions preserve the actual R39 hold, IDs and
  checkpoint. Quarantine remains charged. No close/unlink is retried.
* SHM settlement follows actual backing checks and committed reference image;
  retirement follows acknowledged reference handling, one close and durable
  descriptorClosed. Closing/unlinking never releases the aggregate charge.
* Existing R39 destructor additionally requires an exact locally retired record,
  verified provider-release state and private independent native graph authority.
  This production callback remains NULL: missing proof cannot be fabricated.
* Owner-loss/startup recovery now imports decoded metadata obligations only as
  quarantined inventory. Missing dimensions are explicitly unknown; old holder
  records are not overwritten on identity conflict, and no live issuer is restored.
* R40 phase-batch requests and per-term admission independently validate the full
  current source envelope before issuer mutation. A phase's permitted source
  quantities cannot borrow a larger, unrelated phase's peak.

## Resource status
Current inventory remains **1047 records /37 terms /1 fixed allowlist match**;
this is not a complete semantic review. The old1022/25 figures were not used.
The two diagnostic lifetimes remain unchanged unproved zero placeholders.
Policy disposition for unproved terms is C(refuse required); the term table
explicitly distinguishes that policy from still-unproved actual first-effect
enforcement. It does NOT call Node/Promise/Map/Error/IPC safe merely because a
higher startup gate currently refuses.

Compile-only symbols derive the metadata arena payload:1584→76216 bytes.
The extra source-defined arena is included in actual Guardian root payload
accounting and the existing sizeof-based native workspace term. This is NOT a
finite bound on allocator/Node/loader/kernel overhead or whole-engine memory.
R39 slot limit256 and R40 term limit64 were not increased.

## Verification
*96 selected/passed pure C lifecycle cases;0 failed/skipped/cancelled.
*6 selected/passed TypeScript static production-wiring cases;0 failed/skipped/cancelled.
*New TypeScript strict noEmit check:0 diagnostics (no production TypeScript changed).
*Affected production roots inspectionGuardianA27.node.c, inspectionLeaseA27.node.c
 and scratchCleanupA30.node.c compiled with -Wall -Wextra -Werror using final
 source bindings. Guardian linked but NOT executed; other roots compile-only.
*Compile-only original/final persisted layout sizes/offsets match:
 namespace67968,hash offset+1=67897,ledger50072,object240,reference62096,
 legacy-reference32912. Metadata arena is deliberately NOT a serialized layout.
*Final git diff --check and both final v2 source manifests passed.
No unchanged old application/cleanup batches were repeated or counted as fresh.
Raw commands, toolchain identity, stdout/stderr, exit codes and final input hashes
are included. SOURCE/build/test/native qualification are separate evidence levels.

## Remaining work and next connected scope
Independent local work remains: RecoveryMetadata marker's own first-effect plan
({P}inspectionBrokerA27.node.h::a27_marker and Guardian baseline publication),
remaining WorkerFiles/Other and Registry/recovery producer lifecycles; trusted
terminal graph authority; successful dimensional recovery where accepted proof
exists; complete per-site Node/SQLite/loader/kernel resource enforcement; and
the wider production Inspector, original→Scratch Backup and Owner predecessor.
Ten-category status is PARTIAL, not complete from enums/token coverage.
Next connected work is marker/remaining producer admission plus native reference
custody and terminal reconciliation, not a new ledger or qualification rerun.

B03's authenticated provider contract/trust provenance and operational Oracle/
runtime/backing inputs remain separate. No new Owner decision was invented.
See REMAINING_BLOCKERS.json, resource-term-dispositions.json, producer-lifecycle
and ten-category matrices, and the updated U2 completion matrix for exact
locations/hashes. No blanket external-blocker explanation replaces local work.

## Preservation/operations
All previous eleven source files, protected Health V9/V2, Task8, U1/U3/U4,
SQL/schema architecture, Node/SQLite pins, API/mobile and configuration remain
unchanged. No stage/commit/push/fetch/reset/merge/reference change, service restart,
deployment, migration, production/development DB open, R2/provider call, Native
Qualification or physical SQLite crash/reopen occurred. Only pure test programs
ran; the Guardian/Owner/Worker application entrypoints were never launched.
Git remote refs were read once without fetch. No support/provider request sent.

## Package
changed-source/ contains all eight actual changed full files; full-source/
contains relevant complete source; before-images/ plus ABSENT_BEFORE.json allow
reconstruction. complete-source.diff includes additions. SOURCE_HASHES.json,
full source manifests, protected comparisons, matrices, raw receipts and
SHA256SUMS bind the package. No historical receipt/manifest was rewritten.
"""
save("REPORT.md",report.encode())
js("verification-inputs.json",{"ending_source":after,
 "source_binding_header_sha256":sha((O/"final-source-bindings.h").read_bytes()),
 "receipts":{p.name:json.loads(p.read_text()) for p in sorted(O.glob("*.receipt.json"))},
 "final_case_counts":{"pure_lifecycle":96,"static_wiring":6},
 "mandatory_acceptance":"NOT RUN; Wave2 does not authorize physical qualification"})
# Seal only this wave's new BEFORE COPIES, never live or historical source.
for f in list((O/"before-images").rglob("*"))+list(O.glob("before-*")):
 if f.is_file():f.chmod(0o444)
members=sorted(p for p in O.rglob("*") if p.is_file() and p.suffix!=".zip"
 and p.name not in ("SHA256SUMS","PACKAGE_RECEIPT.json"))
save("SHA256SUMS","".join(sha(p.read_bytes())+"  "+str(p.relative_to(O))+"\n" for p in members).encode())
target=O/"RAHAL_P2.12_U2_WAVE2_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(target,"x",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in members+[O/"SHA256SUMS"]:z.write(p,str(p.relative_to(O)))
with zipfile.ZipFile(target) as z:
 assert z.testzip() is None
 for line in z.read("SHA256SUMS").decode().splitlines():
  digest,name=line.split("  ",1);assert sha(z.read(name))==digest,name
receipt={"path":str(target.relative_to(R)),"bytes":target.stat().st_size,
 "sha256":sha(target.read_bytes()),"ZIP_CRC_verified":True,"all_internal_SHA256_verified":True,
 "changed_paths":changed,"gates":gates}
js("PACKAGE_RECEIPT.json",receipt);print(json.dumps(receipt,indent=2))
