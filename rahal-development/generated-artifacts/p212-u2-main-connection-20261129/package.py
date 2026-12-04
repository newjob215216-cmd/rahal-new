"""Read-only Git/source reconciliation; write only this ignored delivery."""
from pathlib import Path
import ast,hashlib,json,subprocess,re,zipfile,shlex,os
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
ENTRY="d75c259cae18a9385db2662112c5cc0b50dc8613"
PARENT="d35796131ab22785effcada0581636b0017291e0"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
P="artifacts/rahal/lib/rawEvidence/persistence/"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c",
 "core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
old=ast.parse(Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py").read_text())
for f in old.body:
 if isinstance(f,ast.FunctionDef) and f.name in {"digest","filehash","read","put","save","git","diff","reconstruct"}:
  exec(compile(ast.Module(body=[f],type_ignores=[]),"<retained-package-functions>","exec"))
before=read("before-source-manifest.json")["files"];after=read("after-source-manifest.json")["files"]
bi=read("before-identity.json");ai=read("after-identity.json")
assert bi["head_commit"]==ai["head_commit"]==ENTRY
assert bi["parent"]==ai["parent"]==PARENT
assert before==json.loads(Path("generated-artifacts/p212-u2-continuous-20261129/after-source-manifest.json").read_text())["files"]
for k in ["branch","head_tree","index_sha256","repository_root"]:assert bi[k]==ai[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("after-"+n)).read_bytes(),n
assert not (OUT/"before-staged.diff").read_bytes() and not set(before)-set(after)
changed=sorted(n for n in after if after[n]!=before.get(n))
added=[n for n in changed if n not in before]
assert len(changed)==16 and len(added)==6,(changed,added)
assert all(n.startswith((P,"scripts/p212/")) for n in changed)
assert all(filehash(n)==after[n]["sha256"] for n in after if after[n].get("sha256"))
prior=Path("generated-artifacts/p212-u2-continuous-20261129/RAHAL_P2.12_U2_CONTINUOUS_SOURCE_AND_CHANGE_PACKAGE.zip")
assert filehash(prior)=="37c1bc8328283a2287143e447feaa8c78e4fb1818ca2df1fb1bcae467142e5cb"
origins={}
with zipfile.ZipFile(prior) as historical:
 for n in changed:
  if n in added:continue
  data=git("show",ENTRY+":"+n,allowed=(0,128));origin=ENTRY
  if digest(data)!=before[n]["sha256"]:
   candidates=[x for x in historical.namelist() if x.endswith("/"+n)]
   candidates=[x for x in candidates if digest(historical.read(x))==before[n]["sha256"]]
   assert len(candidates)==1,(n,candidates)
   data=historical.read(candidates[0]);origin=str(prior)+":"+candidates[0]
  assert digest(data)==before[n]["sha256"],n
  put("before-images/"+n,data);(OUT/"before-images"/n).chmod(0o444);origins[n]=origin
 for n in changed:put("changed-source/"+n,Path(n).read_bytes())
save("before-images/ABSENT.json",added);save("before-image-origins.json",origins)
inc=diff(ENTRY);cumulative=diff(BASE)
put("INCREMENTAL_FULL.diff",inc);put("CUMULATIVE_FULL.diff",cumulative)
def entry_bytes(n):
 if n in added:return b""
 return (OUT/"before-images"/n).read_bytes()
iv=reconstruct(inc,entry_bytes)
cv=reconstruct(cumulative,lambda n:git("show",BASE+":"+n,allowed=(0,128)))
save("diff-reconstruction.json",{"incremental":iv,"cumulative":cv,
 "method":"Reconstructed both diffs in memory against read-only git show; compared every resulting source byte. No git apply/index writes."})
save("changed-files.json",[{"path":n,"status":"ADDED" if n in added else "MODIFIED",
 "before":before.get(n),"after":after[n]} for n in changed])
save("preservation.json",{"entryCommit":ENTRY,"parent":PARENT,"branch":bi["branch"],
 "tree":bi["head_tree"],"indexSHA256":bi["index_sha256"],"entryFiles":len(before),
 "currentFiles":len(after),"changedPaths":len(changed),"addedPaths":len(added),
 "entryExactlyEqualsAcceptedSource":True,"allOtherEligibleBytesAndModesUnchanged":True,
 "protectedTrackedPathsUnchanged":True,"refsHistoryIndexEntriesFlagsAndStagedBytesUnchanged":True,
 "stagedPaths":0,"gitWrites":False,"oldAcceptedArchive":{"path":str(prior),
 "bytes":prior.stat().st_size,"sha256":filehash(prior)},"noArchiveRestored":True,
 "liveProviderR2Calls":0,"productionSessionsActorsLaunched":0,"applicationRestarts":0,
 "hostedCI":False,"liveDatabaseAccess":False,"developmentFixtureSQLiteOnly":True,
 "memory":"Ignored methodology topic updated for independent close observations, actual read snapshots and ESM cycle prevention."})
def loc(name,needle):
 s=(ROOT/P/name).read_text().splitlines()
 found=[i+1 for i,l in enumerate(s) if needle in l]
 assert found,(name,needle)
 return {"path":P+name,"lines":found}
rows=[
 ("original MAIN","originalVfsA436.node.h","r436_open","Authenticated original role, SCM open association, read-only public Unix wrapper"),
 ("Owner","productionInspectionSession.node.ts","const work=async","Actual create/preflight/open/catalog/close/cleanup/final controller chain"),
 ("Backup","productionBackupA426.node.h","r426_native_binding426","Actual engine/source binding and acquired destination slot, no pre-open fake file grant"),
 ("snapshot","productionBackupA426.node.h","SELECT EXISTS","Real read snapshot pinned before destination effects; actual transaction-state check"),
 ("Reader","catalogReaderA28.node.c","A436_AUTHENTICATED_ORIGINAL_ROLE_REQUIRED","Reject main-schema initialization without native original association"),
 ("physical catalog","privateConnectionA29.node.ts","acquirePrivateRowBody28","Existing bounded native catalog and retained Guard comparator, not generic helper"),
 ("close","originalOwnerBridgeA436.node.h","production_source_closed436","Correlated local wrapper/fd checks, not success inferred from SQLite close"),
 ("retirement","originalOwnerBridgeA436.node.h","production_finalize436","Actual authenticated existing Guardian FINAL controller before retained lease release"),
 ("mapping","originalOwnerBridgeA436.node.h","original_mapping436","Strict public kernel query plus actual map_files backing identity, no device normalization"),
]
save("SOURCE_INTEGRATION_MATRIX.json",[{"area":a,"source":loc(f,k),"implementation":v,
 "status":"SOURCE_CONSTRUCTED_NOT_PRODUCTION_QUALIFIED"} for a,f,k,v in rows])
categories=["MAIN","WAL","SHM","SQLiteTemp","WorkerFiles","Scratch","Registry","CleanupJournal","RecoveryMetadata","Other"]
save("R5_CATEGORY_MATRIX.json",[{"categoryId":i,"category":name,
 "enum":loc("scratchReservationA39.node.h","enum {R39_MAIN"),
 "backend":P+"localStorageA40.node.h","creatorAndRecovery":P+"inspectionGuardianA27.node.c",
 "ownerEntry":loc("productionInspectionSession.node.ts","productionScratchR4"),
 "currentConnection":("original role + actual Guardian target binding" if i==0 else
  "same-engine sidecar/shared-memory path" if i in (1,2) else
  "existing native temp lifecycle" if i==3 else
  "source-scoped actual producer; NOT synthesized or admitted by metadata-pool adoption" if i in (4,9) else
  "existing namespace/metadata journal/pool lifecycle reached by native Scratch preparation and cleanup"),
 "fullCreateCopyTransferConcurrentRecoveryDeathCleanupProof":"NOT_ESTABLISHED",
 "acceptance":"OPEN","providerCapacity":"UNKNOWN"} for i,name in enumerate(categories)])
resource=[
 ("V8/import/constructor","privateConnectionA29.node.ts","requireWholeInspectionMaterialization29","Admission before dynamic import/Promise/SQLite constructor","Full V8 and module-loader peak/lifetime accounting unproved"),
 ("SQLite","runtimeAllocationProof.node.ts","Actual next-definition","Existing declared preventive consumers retained; actual same-engine source/destination","Complete next-definition parser/VDBE allocation interception and finite maxima not established"),
 ("catalog arenas","catalogAcquireA28.node.ts","Buffer.allocUnsafeSlow","Existing bounded binary arena/comparator reached by real source caller","Bounds do not prove total engine/native/V8 memory"),
 ("native/kernel/COW","originalOwnerBridgeA436.node.h","original_mapping436","Actual fd/VMA/backing association is checked; mismatch refuses","Whole-mm fencing, COW and kernel/allocator/global actor coverage unproved"),
 ("all-holder lifetime","originalOwnerBridgeA436.node.h","original_terminal436","Existing Guardian controller queried; no local-close fallback","Independent authenticated runtime all-holder authority unavailable"),
]
save("R3_RESOURCE_MATRIX.json",[{"resource":a,"source":loc(f,k),"connection":v,
 "remaining":u,"finiteMaximumBytes":None,"admissible":False,"accountingComplete":False}
 for a,f,k,v,u in resource])
blockers=[
 ("D1","SOURCE_AND_RUNTIME_COVERAGE_INCOMPLETE","runtimeAllocationProof.node.ts","Actual next-definition",
  "Actual approved same-engine pre-effect allocator/parser integration and source-bound finite V8/SQLite/native/kernel peaks",
  "R3 remains OPEN; canonical admission refuses before new source effects"),
 ("D2","RUNTIME_AND_ACTOR_COVERAGE_UNPROVED","inspectionGuardianA27.node.c","terminal_authority424",
  "Authenticated whole-mm/actor/OFD/duplicate/inherited/VMA/DSO/COW proof; local observations are not this authority",
  "Global release/retirement cannot be claimed; resources retained"),
 ("D3","EXTERNAL_PROVIDER_CONTRACT_UNKNOWN","inspectionGuardianA27.node.c","r424_provider_released",
  "Actual authenticated reservation/release contract and trust provenance with verified provider receipts",
  "Local allocation/journals do not reserve remote capacity"),
 ("D4","FULL_CATEGORY_LIFECYCLE_NOT_ESTABLISHED","localPoolA405.node.h","category==R39_WORKER_FILES",
  "Complete actual source-scoped producer/actor and transfer/death/recovery/cleanup coverage for all ten categories",
  "No ten-category acceptance claimed; source-scoped payloads are not invented as metadata"),
 ("D5","OWNER_ORACLE_APPROVAL_NOT_SUPPLIED","catalogAcquireA28.node.ts","BASELINE_MATCH",
  "Operational Guard Oracle decision/approval and its mandatory evidence",
  "Retained baseline comparison grants no operational approval"),
 ("D6","CURRENT_NATIVE_ACCEPTANCE_NOT_RUN","inspectionPins.node.ts","sqliteSourceId",
  "Accepted frozen-runtime current artifact identities and mandatory integrated U2 acceptance with all prerequisites",
  "Frozen pins unchanged; U2 OPEN, U3/U4 inactive"),
]
save("RESIDUAL_DEPENDENCY_MATRIX.json",[{"id":i,"class":c,"source":loc(f,k),
 "missing":m,"impact":v,"status":"UNRESOLVED_NOT_PASS"} for i,c,f,k,m,v in blockers])
deps=read("current-native-inputs.json")
assert all(filehash(n)==v["sha256"] for group in deps.values() for n,v in group.items())
ts=read("typescript-complete.json");assert not ts["diagnostics"]
assert all(filehash(n)==h for n,h in ts["files"].items())
records=[]
for path in OUT.glob("*receipts*.json"):
 records.extend(json.loads(path.read_text()))
save("RAW_COMMAND_INDEX.json",records)
save("failed-check-index.json",[r for r in records if r["exit"]])
save("CURRENT_VERIFICATION.json",{"native":"build-receipts-complete.json",
 "fileBacked":"new-focused-receipts-complete.json","newFileBackedCases":14,
 "custody":"new-custody-receipts-complete.json","newCustodyCases":9,
 "typescript":"typescript-complete.json","diagnostics":0,"static":"final-static-receipts.json",
 "historicalAcceptedTestBatchesRerun":False,"productionQualification":False,
 "integratedAcceptance":False,"unit2":"OPEN","unit3":"NOT_ACTIVATED","unit4":"NOT_ACTIVATED"})
src={}
for prefix in ["artifacts/rahal/lib/rawEvidence","scripts/p212"]:
 for path in Path(prefix).rglob("*"):
  if path.is_file() and "native-artifacts" not in path.parts and path.suffix in {
   ".ts",".tsx",".mts",".cts",".js",".mjs",".cjs",".c",".h",".json",".md",".sh",".py",".txt",".sql"}:
   src[str(path)]=filehash(path)
assert all(n in src for n in changed)
save("COMPLETE_RELEVANT_SOURCE_MANIFEST.json",src)
archive=OUT/"RAHAL_P2.12_U2_CONNECTED_MAIN_SOURCE_AND_CHANGE_PACKAGE.zip"
assert not archive.exists()
members={}
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 def add(path,name):
  data=Path(path).read_bytes();z.writestr(name,data);members[name]=digest(data)
 for n in sorted(src):add(n,"complete-source/"+n)
 for group in deps.values():
  for n in group:
   if n.startswith("generated-artifacts/") and ("/sqlite-sdk/" in n or "/include/node/" in n):
    key="build-inputs/"+n
    if key not in members:add(n,key)
 retained="generated-artifacts/p212-u2-continuous-20261129/source-catalog-final.h"
 add(retained,"build-inputs/"+retained)
 for path in sorted(OUT.rglob("*")):
  if path.is_file() and path!=archive:
   add(path,"evidence/"+str(path.relative_to(OUT)))
 z.writestr("MEMBER_SHA256.json",json.dumps(members,indent=2))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 assert all(digest(z.read(n))==h for n,h in members.items())
identity={"file":str(archive),"bytes":archive.stat().st_size,"sha256":filehash(archive),
 "members":len(members)+1,"completeRelevantSourceFiles":len(src),"changedFiles":len(changed),
 "incrementalPaths":len(iv),"cumulativePaths":len(cv)}
save("PACKAGE_IDENTITY.json",identity)
print(json.dumps(identity,indent=2))
