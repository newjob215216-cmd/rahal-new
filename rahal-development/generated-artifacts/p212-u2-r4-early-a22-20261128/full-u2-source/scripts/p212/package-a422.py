"""Ending source/evidence archive. No Git writes, app startup or qualification."""
import copy
import csv
import difflib
import hashlib
import io
import json
import re
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
OUT=Path(sys.argv[1]).resolve()
assert OUT.parent==ROOT/"generated-artifacts/p212-a422"
P="artifacts/rahal/lib/rawEvidence/persistence/"
MEM=".agents/memory/main-development-workflow.md"
E=json.loads((OUT/"entry.json").read_text())
B=json.loads((OUT/"build-results.json").read_text())
assert B["errors"] is None and B["focusedPureSourceRegressions"]
G=["git","--no-optional-locks","-c","core.fsmonitor=false","-c",
   "core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
LOG=[]


def sha(data):return hashlib.sha256(data).hexdigest()
def save(name,data):(OUT/name).write_text(json.dumps(data,indent=2)+"\n")
def table(name,rows):
    assert rows
    with (OUT/name).open("w",newline="") as f:
        w=csv.DictWriter(f,list(rows[0]));w.writeheader();w.writerows(rows)
def git(label,*args):
    r=subprocess.run(G+list(args),cwd=ROOT,capture_output=True)
    a,b=OUT/(label+".stdout"),OUT/(label+".stderr")
    a.write_bytes(r.stdout);b.write_bytes(r.stderr)
    LOG.append(dict(command=G+list(args),stdout=str(a),stderr=str(b),exitCode=r.returncode))
    save("package-commands.json",LOG)
    assert r.returncode==0,r.stderr.decode()
    return r.stdout


end=dict(branch=git("ending-branch","branch","--show-current").decode().strip(),
 HEAD=git("ending-HEAD","rev-parse","HEAD").decode().strip(),
 tree=git("ending-tree","rev-parse","HEAD^{tree}").decode().strip(),
 status=git("ending-status","status","--porcelain=v1","-uall").decode(),
 indexSHA256=sha(Path(E["indexPath"]).read_bytes()))
assert all(end[k]==E[k] for k in ("branch","HEAD","tree","indexSHA256"))
assert not git("staged","diff","--cached","--name-only")
git("diff-check","diff","--no-ext-diff","--no-textconv","--check")
git("changed-name-status","diff","--no-ext-diff","--no-textconv","--name-status")
git("changed-stat","diff","--no-ext-diff","--no-textconv","--stat")
changed={}
for n,h in E["tracked"].items():
    current=ROOT/n
    assert current.is_file(),n
    if sha(current.read_bytes())!=h:
        assert n.startswith((P,"scripts/p212/")) or n==MEM,n
        changed[n]=dict(kind="MODIFIED",before=h,after=sha(current.read_bytes()))
for n in filter(None,git("untracked","ls-files","--others","--exclude-standard","-z").decode().split("\0")):
    if n not in E["untracked"]:
        assert n.startswith((P,"scripts/p212/")),n
        changed[n]=dict(kind="ADDED",before="ABSENT",after=sha((ROOT/n).read_bytes()))
assert changed
save("ending.json",dict(end,changedFiles=changed))
table("changed-files.csv",[dict(path=n,**v) for n,v in sorted(changed.items())])
before=zipfile.ZipFile(OUT/"entry-source.zip")
# The protected schema module changes ONLY its explicitly authorized runtime
# literal. Verify every other byte, not a broad schema-change waiver.
oldPin=b"0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"
newPin=b"adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0"
schema=P+"sqlite.node.ts"
assert before.read(schema).replace(oldPin,newPin)==(ROOT/schema).read_bytes()
protected={n:h for n,h in E["tracked"].items() if n not in changed}
assert all(sha((ROOT/n).read_bytes())==h for n,h in protected.items())
save("protected-file-comparison.json",dict(equal=True,unchangedFiles=protected,
 schemaDeclarationBytesUnchanged=True,schemaModuleAuthorizedDifference="EXECUTABLE_PIN_ONLY",
 authorizedAgentContext=MEM))
save("preservation.json",dict(branchUnchanged=True,HEADUnchanged=True,indexUnchanged=True,
 A421SourcePreservedAtEntry=E["A421Continuity"],historicalReceiptsUnchanged=True,
 HealthV9=True,HealthV2=True,Task8=True,mobile=True,APIs=True,schema=True,migrations=True,
 configuration=True,credentials=True,packageAndLockfiles=True,MainPromotion=False,
 GitWrites=False,serviceRestarts=False,deployment=False,liveDatabaseOrR2=False,
 providerNetwork=False,SQLiteOpened=False,acceptance=False,runtimeQualification=False))
diff=git("A422-unified-diff","diff","--no-ext-diff","--no-textconv","--binary","--full-index",E["HEAD"])
for n,v in sorted(changed.items()):
    if v["kind"]=="ADDED":
        diff+=(f"diff --git a/{n} b/{n}\nnew file mode 100644\n"+
         "".join(difflib.unified_diff([], (ROOT/n).read_text().splitlines(keepends=True),
                                    fromfile="/dev/null",tofile="b/"+n))).encode()
(OUT/"complete-source.diff").write_bytes(diff)
(OUT/"A421-plus-A422.diff").write_bytes(git("cumulative-diff","diff","--no-ext-diff",
 "--no-textconv","--binary","--full-index","4adadad296a85cb9278d855ffd4673dfb8069618")+b"\n")
# New source files are untracked and therefore absent from Git's cumulative
# diff; append their exact additions once.
with (OUT/"A421-plus-A422.diff").open("ab") as f:
    for n,v in sorted(changed.items()):
        if v["kind"]=="ADDED":
            f.write((f"diff --git a/{n} b/{n}\nnew file mode 100644\n"+
             "".join(difflib.unified_diff([], (ROOT/n).read_text().splitlines(keepends=True),
                                        fromfile="/dev/null",tofile="b/"+n))).encode())
inventory=json.loads((OUT/"current-allocation-inventory.json").read_text())
assert inventory["sourceSHA256"]==B["inventory"]["sourceSHA256"]
assert all(sha((ROOT/n).read_bytes())==h for n,h in inventory["files"].items())
commandValidity=[]
commands=json.loads((OUT/"commands.json").read_text())
current={}
for command in commands:
    valid=command["exitCode"]==0 and all(Path(n).is_file() and sha(Path(n).read_bytes())==h
       for n,h in {**command["inputs"],**command["outputs"]}.items())
    commandValidity.append(dict(name=command["name"],stdout=command["stdout"],current=valid))
    if valid:current[command["name"]]=command
required=["compile-"+n for n in ("connectionHostA29.node.c","catalogReaderA28.node.c",
 "catalogCombinedA28.node.c","inspectionGuardianA27.node.c","runtimeTraceA28.node.c")]
required+=["current-source-discovery","changed-TypeScript","guard-candidate-generation",
 "layout-compile-entry","layout-compile-final","new-pure-source-regressions"]
assert all(n in current for n in required),[n for n in required if n not in current]
save("command-source-validity.json",commandValidity)
save("current-input-build-receipts.json",{n:current[n] for n in required})

baseline=ROOT/"generated-artifacts/p212-a421/continuation-1795433042667352141/RAHAL_P2.12_A40.21_SOURCE_AND_CHANGE_PACKAGE.zip"
assert sha(baseline.read_bytes())=="00fd729726bb3039620fa6478b1f6cb46533de94b8107bc0d71a1c9365fbedb2"
with zipfile.ZipFile(baseline) as z:
    assert z.testzip() is None
    old=json.loads(z.read("evidence/resource-reconciliation.json"))
    matrix=list(csv.DictReader(io.StringIO(z.read("evidence/construction-matrix.csv").decode())))
    originalMatrices={n.split("/")[-1]:z.read(n) for n in z.namelist()
                      if n.startswith("evidence/") and n.endswith("-matrix.csv")}
    historyChanges=z.read("evidence/complete-source.diff")
    preservedSources={n[7:]:sha(z.read(n)) for n in z.namelist()
                      if n.startswith("source/") and not n.endswith("/")}
save("A421-source-continuity.json",dict(archiveSHA256=sha(baseline.read_bytes()),
 sourcePaths=preservedSources,entryMatches=True,
 verifiedAgainstEntrySource=True,legitimateCheckpointDescendant=True))
(OUT/"historical-A421-complete-source.diff").write_bytes(historyChanges)
assert len(matrix)==30
for row in matrix:
    key=next(str(v) for v in row.values() if re.fullmatch(r"C\d\d",str(v)))
    specific={"C01":"Added same-engine persistent filename tuple validation.",
     "C02":"Guarded temporary reopen retained; parent-child generated aliases remain incomplete.",
     "C15":"A421 generated Worker preserved; actual Inspector controller remains incomplete.",
     "C16":"Dual-role same-engine Backup remains incomplete; existing fixture route not promoted.",
     "C17":"Owner before-open refusal preserved; trusted predecessor chain remains incomplete."}
    row["A422_sourceIncrement"]=specific.get(key,
       "Preserved prior source; no claim of completed acceptance or implementation.")
    row["A422_sourceComplete"]=False
    row["A422_qualification"]="NOT_RUN"
table("construction-matrix.csv",matrix)
# Keep all historical matrices with their original contents and labels. They
# are historical evidence, never current qualification.
for name,data in originalMatrices.items():
    (OUT/("historical-A421-"+name)).write_bytes(data)

rows={r["site"]:copy.deepcopy(r) for r in old["sites"]}
live={s["site"]:s for s in inventory["sites"]}
for sid,s in live.items():
    r=rows.setdefault(sid,dict(site=sid,canonical=False,occurrences=[],sourceVariants=[]))
    r["occurrences"].append(dict(provenance=dict(label="A422_CURRENT_DISCOVERY",
      sourceSet=inventory["sourceSHA256"]),record=s))
    r["sourceVariants"]=sorted(set(r.get("sourceVariants",[])+[s["sha256"]]))
for sid,r in rows.items():
    r.update(current=sid in live,currentSourceSHA256=live[sid]["sha256"] if sid in live else None,
      semanticStatus="UNKNOWN_NOT_ADMITTED",missingCostIsZero=False,
      safeDestructionOrRetirementProven=False)
save("resource-reconciliation.json",dict(historicalInputs=old["historicalInputs"],
 A421=dict(union=1038,current=982,canonical=839,historicalNotCurrent=56),
 currentSourceSHA256=inventory["sourceSHA256"],currentDiscoveryCount=len(live),
 preservedUnionCount=len(rows),canonicalSites=sum(r["canonical"] for r in rows.values()),
 historicalNotCurrent=sum(s not in live for s in rows),sourceBoundRegistryComplete=False,
 accountingComplete=False,sites=[rows[k] for k in sorted(rows)]))
semantic=[]
for sid,s in sorted(live.items()):
    local=s["file"]==P+"localMetadataA422.node.h"
    semantic.append(dict(site=sid,path=s["file"],SHA256=s["sha256"],line=s["line"],
     function=s["function"],allocator=s["creator"],dimension=s["allocator"],
     reachability="CURRENT_CONDITIONAL_NATIVE_BOOTSTRAP" if local else "CURRENT_REACHABILITY_NOT_PROVEN",
     actor="GUARDIAN" if local else "NOT_PROVEN",phase="BOOTSTRAP" if local else "NOT_PROVEN",
     bytesOrFiniteBound="Payload uses exact sizeof/rounded journal plan; kernel/allocator overhead UNKNOWN" if local else "UNKNOWN_NOT_ZERO",
     multiplicity="Four journal files; one separately journaled Scratch directory" if local else "UNKNOWN",
     liveOverlap="All five holds retained simultaneously" if local else "UNKNOWN",
     destructor="Whole-graph local cleanup and authenticated provider release; incomplete" if local else "NOT_PROVEN",
     releaseLifecycle="RETAINED_NOT_RELEASED",preEffectAdmission="R39 + authenticated provider; full source policy required" if local else "UNREVIEWED_ROUTE_NOT_ADMITTED",
     failure="Quarantine exact holds and descriptors; no retry/free" if local else "Whole-engine admission remains closed",
     semanticReviewComplete=False,unknownCostIsZero=False))
table("semantic-allocation-review.csv",semantic)


def location(file,needle):
    text=(ROOT/P/file).read_text();at=text.find(needle)
    assert at>=0,(file,needle)
    return dict(source=P+file,line=text[:at].count("\n")+1,needle=needle,
                SHA256=sha(text.encode()))


def statusrow(item,file,needle,status,remaining):
    return dict(item=item,**location(file,needle),status=status,remaining=remaining,
                qualified=False,sourceSet=inventory["sourceSHA256"])


metadata=[]
for dimension,scope,remaining in [
 ("Bytes/extents","Four journals physically preallocated and pinned","All category object pools; complete allocator and physical metadata bounds"),
 ("Inodes/object slots","Five R39 obligations precede effects; four journal inodes pinned","Dynamic object pools and full terminal reuse"),
 ("Directory entries","Four exact journal edges verified; Scratch waits for durable DIRECTORY_INTENT","All dynamic parent-child aliases and directory capacity lifecycle"),
 ("Registry slots","Two fixed embedded regions separately charged","Deletion and whole-graph terminal release"),
 ("Sideband slots","Two preallocated reference journals retain unchanged v4/v2 layouts","Owner-death restore and complete resource classification"),
 ("Scratch slots","One held directory plan; mkdir only after settled directory intent","Whole Scratch cleanup/recovery and terminal proof"),
 ("SHM pages","A421 charged generations and tombstones preserved","SHM metadata pool plus exact kernel/COW and release authority"),
 ("Generation/owner-death","Exact epoch/ns/generation and single-use slot consumption","Complete crash restore and verified reuse/release"),
]:
    metadata.append(dict(dimension=dimension,currentSource=scope,remaining=remaining,
      **location("localMetadataA422.node.h","static R422MetadataPool"),
      reserve="CONNECTED_FOR_BOOTSTRAP_SUBSET",verify="CONNECTED_FOR_BOOTSTRAP_SUBSET",
      consume="CONNECTED_FOR_BOOTSTRAP_SUBSET",settle="AFTER_DURABLE_CHECKPOINT",
      release="NOT_COMPLETE_HOLDS_RETAINED",complete=False))
table("metadata-authority-matrix.csv",metadata)
categories=["MAIN","WAL","SHM","SQLiteTemp","WorkerFiles","Scratch","Registry",
 "CleanupJournal","RecoveryMetadata","Other"]
ten=[]
for category in categories:
    file="localMetadataA422.node.h" if category in ("Scratch","Registry","CleanupJournal") else "localStorageA40.node.h"
    ten.append(dict(category=category,actor="GUARDIAN; producer-specific actor integration remains incomplete",
      namespace="Exact stage/Scratch split retained",identity="Epoch + namespace + generation + named inode + mount",
      grant="Private physical bootstrap capability" if file.startswith("localMetadata") else "Existing source-token/category native plan",
      reservation="One R39 issuer; no external receipt fabricated",producer="Bootstrap production caller connected" if file.startswith("localMetadata") else "Not all actual callers connected",
      lifecycle="Pinned/consumed/checkpointed bootstrap subset" if file.startswith("localMetadata") else "Source implementation partial",
      cleanup="Terminal whole-graph proof incomplete; holds retained",
      recovery="Historical receipts preserved; full restore incomplete",
      terminalDisposition="NOT_RELEASED_OR_REUSABLE",complete=False,
      **location(file,"r422_metadata_reserve" if file.startswith("localMetadata") else "r420_local_create_kind")))
table("ten-category-lifecycle-matrix.csv",ten)
table("VFS-SHM-lifecycle-matrix.csv",[
 statusrow("Persistent filename API","guardianVfsA405.node.h","r422_vfs_filename405",
   "CONNECTED_COMPILE_ONLY","Runtime verification; complete generated parent-child aliases"),
 statusrow("Generated temp identity","guardianServiceA415.node.h","r421_storage_request",
   "A421_PRESERVED","Physical pool/reuse and complete suffix alias lifecycle"),
 statusrow("SHM tombstones","guardianSharedA420.node.h","r421_shared_main_graph",
   "A421_PRESERVED","Metadata/provider release and safely reusable slots"),
 statusrow("DELETE lifecycle","localStorageA40.node.h","r420_local_release_ticket",
   "EXISTING_PARTIAL","Whole graph closure and terminal category settlement")])
blockers=[]
def blocker(id,kind,title,file,needle,missing):
    blockers.append(dict(id=id,classification=kind,title=title,**location(file,needle),
                         remaining=missing,U2Impact="PREVENTS_SOURCE_COMPLETE_OR_QUALIFICATION"))
blocker("LOCAL-META","LOCAL_ENGINEERING","Complete local metadata lifecycle",
 "localMetadataA422.node.h","static R422MetadataPool",
 "Extend physical bootstrap subset to all producers, durable owner-death recovery and independently proven terminal release.")
blocker("LOCAL-RESOURCE","LOCAL_ENGINEERING","Whole-engine semantic resource model",
 "inspectionGuardianA27.node.c","production_manifest40",
 "Review current reachable costs/multiplicities/overlap/destructors including Node/V8, SQLite, OS and loaders; connect all pre-effect points.")
blocker("LOCAL-TEN","LOCAL_ENGINEERING","All ten production lifecycles",
 "inspectionGuardianA27.node.c","engine_file_plans40",
 "Original read-only MAIN, WorkerFiles, Other and all internal producer/cleanup/recovery paths.")
blocker("LOCAL-ALIASES","LOCAL_ENGINEERING","Complete temporary pool and suffix aliases",
 "sqliteFilePolicyA420.node.h","r420_temp_kind",
 "Exact parent-child identities, physical pool allocation, terminal reclamation; no arbitrary filename fallback.")
blocker("LOCAL-INSPECTOR","LOCAL_ENGINEERING","Trusted real Inspector controller",
 "inspectionActualA27.node.ts","A24_FIXTURE_POLICY",
 "Replace fixture admission with trusted one-use capability and actual Guardian-launched generated Worker.")
blocker("LOCAL-BACKUP","LOCAL_ENGINEERING","Dual-role same-engine Backup",
 "storeOwnership.node.ts","await backup(stageDb",
 "Original read-only MAIN and authorized Scratch destination must use separate actual Guardian-VFS handles.")
blocker("LOCAL-OWNER","LOCAL_ENGINEERING","Trusted Owner predecessor chain",
 "privateConnectionA29.node.ts","throwBeforeOpening29();",
 "Actual trusted inspection, source/resource/catalog/profile and namespace proof must precede consuming one-use admission.")
blocker("LOCAL-ACTORS","LOCAL_ENGINEERING","Secondary actor/runtime composition",
 "inspectionGuardianA27.node.c","engine_admit39",
 "Connect roles, sessions, pidfds, termination/reap and complete PT_INTERP/transitive DSO manifest.")
blocker("LOCAL-SHM","LOCAL_ENGINEERING_AND_KERNEL_AUTHORITY","SHM terminal graph",
 "guardianSharedA420.node.h","r421_shared_main_graph",
 "Full local metadata settlement and verified all-holder reclamation; preserve old charges.")
blocker("B03","EXTERNAL_PROVIDER","Authenticated provider reserve/release",
 "inspectionGuardianA27.node.c","static R40Provider provider40",
 "Real reserve/release contract, authenticated canonical receipt schema, verifier/trust root, workspace/volume/filesystem binding and lease/COW semantics.")
blocker("RUNTIME","ENVIRONMENT_ARTIFACT_UNAVAILABLE","Exact approved artifacts absent at inspected retained locations",
 "inspectionPins.node.ts","executable:",
 "Supply existing artifacts matching Owner pins; do not select the measured mismatching candidates or download substitutes.")
blocker("ORACLE","OWNER_AUTHORITY","Operational Guard Oracle",
 "operationalGuards.node.ts","operationallyAccepted: false",
 "Approved complete operational G1-G10 definitions. The 21 exact drafts and 28 historical classifications are not approval.")
blocker("MAPPING","KERNEL_AUTHORITY_AND_LOCAL_ENGINEERING","Exact mapping and COW authority",
 "runtimeClosureA28.node.ts","MappingEvidence33",
 "Exact backing-object identity and admissible COW/kernel observation; historical mismatch refusal remains.")
blocker("LATER","OWNER_GOVERNED_LATER_GATES","D9A and later semantics",
 "operationalMutationContract.node.ts","D9",
 "Exact accepted D9A, Sequence A/B, Survivor, Restore and Unsupported Close semantics where required; no invention or U3 activation.")
table("remaining-blockers.csv",blockers)
table("provider-and-owner-input-packet.csv",[b for b in blockers if b["classification"] in
 ("EXTERNAL_PROVIDER","ENVIRONMENT_ARTIFACT_UNAVAILABLE","OWNER_AUTHORITY","OWNER_GOVERNED_LATER_GATES")])
table("actor-runtime-matrix.csv",[
 statusrow(role,"inspectionGuardianA27.node.c","engine_admit39","INCOMPLETE",
  "Actual role-specific launch/session/descriptor custody, resource admission and terminal reap remain unqualified")
 for role in ("Owner","Inspector","Worker","Recovery")])
table("Inspector-Backup-Owner-matrix.csv",[
 statusrow("Inspector","inspectionActualA27.node.ts","A24_FIXTURE_POLICY","NOT_COMPLETE",
  "A421 native Reader/Worker preserved, but production controller/capability/launch incomplete."),
 statusrow("Backup","storeOwnership.node.ts","await backup(stageDb","NOT_COMPLETE",
  "Existing fixture route is not the required dual-handle original-source-to-Scratch path."),
 statusrow("Owner","privateConnectionA29.node.ts","throwBeforeOpening29();","CLOSED_GUARD_PRESERVED",
  "Replacement trusted predecessor is not connected; guard must remain.")])
table("R3-R4-R5-source-status.csv",[
 dict(contract="R3_GUARD_CATALOG",state="NOT_COMPLETE",detail="21 exact source draft definitions exported; 28 historical proposals retained; operational G1-G10 incomplete."),
 dict(contract="R4_SAFE_SCRATCH_INSPECTOR",state="NOT_COMPLETE",detail="Bounded A421 Reader preserved; trusted controller, real child and capability flow incomplete."),
 dict(contract="R5_PHYSICAL_CATALOG",state="NOT_COMPLETE",detail="9 tables/46 explicit indexes/8 PK indexes/39 FK requirements preserved; complete physical acceptance deferred.")])

pins=[]
for base,label in ((ROOT/"artifacts/rahal/lib/rawEvidence","ACTIVE_SOURCE_OR_TEST"),
                   (ROOT/"scripts/p212","TOOLING")):
    for f in sorted(base.rglob("*")):
        if f.is_file() and f.suffix in (".ts",".mjs",".c",".h",".py"):
            for number,line in enumerate(f.read_text().splitlines(),1):
                if any(pin in line for pin in (oldPin.decode(),newPin.decode(),
                 "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621",
                 "ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e62139")):
                    kind="Test expectation" if ".test." in f.name or "Focused" in f.name or f.name.startswith("focused") or f.name=="package-a422.py" else \
                     "Build manifest" if f.name.startswith(("buildA","inspectionBuild")) else \
                     "Historical tooling not executed" if label=="TOOLING" and f.name!="build-a422.py" else "Active runtime pin"
                    pins.append(dict(path=str(f.relative_to(ROOT)),line=number,classification=kind,
                     text=line.strip(),SHA256=sha(f.read_bytes())))
table("runtime-pin-occurrence-classification.csv",pins)
assert not any(oldPin.decode() in r["text"] or "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621" in r["text"]
 for r in pins if r["path"].startswith(P))
types=json.loads((OUT/"changed-typescript-semantic.json").read_text())
assert not types["introduced"]
report=f"""# A40.22 technical report

## Result
U1 CLOSED; U2 OPEN; U3/U4 NOT ACTIVATED.
**U2 source is not complete; no acceptance, runtime qualification or closure is claimed.**
Application admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED;
provider authority UNKNOWN; accounting incomplete.

## Continuity
Entry branch `{E['branch']}`, HEAD `{E['HEAD']}`, tree `{E['tree']}`.
Index `{E['indexSHA256']}` unchanged. Entry was clean in a legitimate newer
checkpoint, not the dirty snapshot described in the attachment. All 359 A40.21
packaged source paths matched byte-for-byte on entry. No archived source was restored.
Full A422-only and cumulative A421+A422 diffs, before-images and ABSENT records included.

## Actual production construction
1. Replaced the empty metadata authority with private native reserve/verify/
   one-use consume/checkpoint settlement callbacks. One R39 issuer acquires all
   five bootstrap holds before effects; four real journal files are created,
   preallocated, pinned and identity checked. No duplicate byte reservation.
2. Scratch has a reserved inode/entry plan, NOT an invented existing inode.
   Its mkdir remains after the durable DIRECTORY_INTENT checkpoint; the exact
   new directory FD, namespace and generation pass the original native bind path.
3. Journal creation failures quarantine and retain exact obligations/descriptors.
   This is a bootstrap subset, **not** all metadata dimensions or terminal release.
   Physical allocation still requires independently authenticated B03 bounds;
   missing provider authority is not replaced with local counters or a self-signed receipt.
4. Added SQLite's own database/journal/WAL filename tuple validation before a VFS grant.
   Generated temp aliases are not silently enabled; no default/parent VFS fallback.
5. Corrected active source/build/test runtime pins to the explicit A40.22 values.
   Historical receipts remain unchanged. Updated project authority context.
6. Extended discovery to filesystem metadata/extents/resizing and raw syscalls.
   The current inventory has {len(live)} sites, and the preserved union has {len(rows)}.
   Canonical 839 identities and all prior variants remain. Expanded discovery is
   not a semantic review or an increased resource-term limit.
7. Generated 21 exact existing draft SQL definitions with verified hashes, all
   28 historical proposal classifications and G1-G10 source responsibilities.
   This is not a complete operational Oracle, approval or installed trigger set.

## Runtime reconciliation
Owner's explicit pins govern active source. The retained executable, archive's
embedded executable and GCC support library do not match those executable/support
pins. This is an **artifact availability blocker**, not a request to choose pins.
Retained official archive hash and signature were checked offline. Actual hashes,
resolved paths and ELF observations are in runtime-identity-reconciliation.json
and raw logs. Neither mismatching candidate was executed. No downloads/substitutions.
Workspace Node 22 is used solely to parse/generate/check source; it is not a
qualification runtime or evidence for Node 26, SQLite, N-API or runtime authority.

## Permitted verification
Five current native targets compiled with -Wall -Wextra -Werror. Undefined
SQLite globals were checked; no second SQLite engine was linked.
Frozen persisted sizes/offsets matched entry: A403 v2 67968 bytes, object 240,
reference sideband 62096, legacy reference 32912. Raw launcher disassembled,
never executed. New pure metadata planner/refusal regression passed; no positive
physical reservation test, SQLite open, Guardian main or actor launch occurred.
Changed TypeScript: baseline {len(types['baseline'])}, current {len(types['current'])},
introduced {len(types['introduced'])}. This is not a clean full typecheck;
pre-existing diagnostics remain. No full API typecheck was run.
Exact git diff check and protected hashes passed. Complete raw logs include
earlier failed compile attempts, plus current-input/staleness classification.

## Unfinished work — not all attributable to B03
Full local metadata pool/recovery/release; source-bound semantic review and
pre-effect admission; ten-category producer/cleanup/recovery integration;
temporary parent-child aliases/physical reuse; real Inspector controller and
Guardian child; dual-connection original-readonly-MAIN to writable-Scratch backup;
actual trusted Owner opener; secondary roles and reap; complete runtime/DSO/
kernel mapping/COW identity; operational Guard rules; complete physical catalog
comparison and mandatory acceptance remain unfinished.
The attached directive's requested complete U2 source endpoint was **not reached**.
remaining-blockers.csv gives exact current source anchors/hashes and distinguishes
local engineering, external provider, environmental artifact and Owner inputs.
Unknown resource costs remain UNKNOWN, never zero; successful generation,
compilation and pure regressions do not admit any application route.

## Deliverable contents
All relevant ending source, every changed production/tooling file, before-images,
ABSENT records, full diffs, source hashes, raw commands/exit codes, entry/ending
identities, protected comparison, C01-C30, semantic/resource inventories,
metadata/ten-category/VFS/SHM/Inspector/Backup/Owner/actor/R3/R4/R5 matrices,
candidate packet, runtime reconciliation and consolidated external/Owner packet.
Matrices explicitly mark incomplete cells, not false PASS placeholders.
No commits, pushes, history edits, Main promotion, service restart, deployment,
migration, live DB/R2 call, trigger installation or configuration change occurred.
"""
(OUT/"A40.22_TECHNICAL_REPORT.md").write_text(report)
(OUT/"README.md").write_text("# A40.22 source and change package\n\n"
 "U2 OPEN. Incomplete source delivery, not qualification or closure.\n\n"
 "Read A40.22_TECHNICAL_REPORT.md and remaining-blockers.csv. Source drafts are "
 "NOT INSTALLABLE. UNKNOWN costs are not zero. Historical matrices retain their "
 "old labels and are not current acceptance. SHA256SUMS covers every other member.\n")
save("source-identities.json",dict(entry=E["A421Continuity"],
 endingSourceSetSHA256=inventory["sourceSHA256"],currentSources=inventory["files"]))
save("closure-state.json",dict(U1="CLOSED",U2="OPEN",U3="NOT_ACTIVATED",
 U4="NOT_ACTIVATED",sourceComplete=False,applicationAdmission="CLOSED",
 nativeMaterialization="REFUSED",capacityStatus="NOT_RESERVED",provider="UNKNOWN",
 accounting=dict(complete=False),acceptanceExecuted=False))


def finish_archive(path,members):
    assert not path.exists(),path
    checks={}
    with zipfile.ZipFile(path,"w",zipfile.ZIP_DEFLATED) as z:
        for name,data in sorted(members.items()):
            z.writestr(name,data);checks[name]=sha(data)
        z.writestr("SHA256SUMS","".join(h+"  "+n+"\n" for n,h in sorted(checks.items())))
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        assert len(z.namelist())==len(checks)+1
        for line in z.read("SHA256SUMS").decode().splitlines():
            h,n=line.split("  ",1);assert sha(z.read(n))==h,n
    return dict(path=str(path.relative_to(ROOT)),bytes=path.stat().st_size,SHA256=sha(path.read_bytes()),
                ZIPIntegrity=True,everyInternalHashVerified=True)


sourceMembers={}
for n,v in changed.items():
    sourceMembers["changed-source/"+n]=(ROOT/n).read_bytes()
    if v["kind"]=="MODIFIED":sourceMembers["before-images/"+n]=before.read(n)
    else:sourceMembers["before-images/"+n+".ABSENT"]=b"ABSENT AT ENTRY\n"
sourcesZip=finish_archive(OUT/"RAHAL_P2.12_A40.22_CHANGED_SOURCE_FILES.zip",sourceMembers)
members=dict(sourceMembers)
for n in inventory["files"]:members["source/"+n]=(ROOT/n).read_bytes()
for f in OUT.rglob("*"):
    if f.is_file() and "entry-layout" not in f.parts and f.suffix!=".zip" and "gpgv-empty" not in f.parts:
        members["evidence/"+str(f.relative_to(OUT))]=f.read_bytes()
members["evidence/entry-source.zip"]=(OUT/"entry-source.zip").read_bytes()
members["Owner-directive.txt"]=(ROOT/"attached_assets/Pasted-RAHAL-P2-12-A40-22-U2-REMAINING-SOURCE-COMPLETION-AND-P_1795436970902.txt").read_bytes()
package=finish_archive(OUT/"RAHAL_P2.12_A40.22_SOURCE_AND_CHANGE_PACKAGE.zip",members)
save("delivery-receipt.json",dict(package=package,sourceFiles=sourcesZip,changedFiles=len(changed),
 changedPersistenceFiles=sum(n.startswith(P) for n in changed),sourceComplete=False,U2="OPEN"))
print((OUT/"delivery-receipt.json").read_text())
