from pathlib import Path
import ast,json,hashlib,subprocess,re,zipfile,stat
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
ENTRY="661532997904c8625cc237b0f47e33186c3cf4c7"
PARENT="d75c259cae18a9385db2662112c5cc0b50dc8613"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
P="artifacts/rahal/lib/rawEvidence/persistence/"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
tree=ast.parse(Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py").read_text())
for f in tree.body:
 if isinstance(f,ast.FunctionDef) and f.name in {"digest","filehash","read","put","save","git","diff","reconstruct"}:
  exec(compile(ast.Module(body=[f],type_ignores=[]),"<retained-read-only-package-functions>","exec"))
before=read("before-source-manifest.json")["files"];after=read("final-source-manifest.json")["files"]
b=read("before-identity.json");a=read("final-identity.json")
assert b["head_commit"]==a["head_commit"]==ENTRY
assert b["parent"]==a["parent"]==PARENT
for k in ["head_tree","branch","index_sha256","repository_root"]:assert b[k]==a[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("final-"+n)).read_bytes(),n
assert not (OUT/"before-staged.diff").read_bytes()
old=Path("generated-artifacts/p212-u2-main-connection-20261129")
assert before==json.loads((old/"after-source-manifest.json").read_text())["files"]
prior=old/"RAHAL_P2.12_U2_CONNECTED_MAIN_SOURCE_AND_CHANGE_PACKAGE.zip"
assert filehash(prior)=="ea8efedfba2128e4b82c55444196a378a5e81638555d4f5a271cee427596c03a"
changed=sorted(n for n in after if after[n]!=before.get(n));added=[n for n in changed if n not in before]
assert len(changed)==13 and len(added)==4,(changed,added)
assert not set(before)-set(after)
expected={P+n for n in ["causalTransportA39.node.ts","guardianServiceA415.node.h",
 "guardianSharedA420.node.h","mappingEvidenceA33.node.ts","resourceAdmissionA39.node.h",
 "runtimeAllocationProof.node.ts","runtimeClosureA28.node.ts","runtimeEvidenceA40.node.ts","runtimeObserverBudget.node.ts"]}
expected|={"scripts/p212/"+n for n in ["resource-effects.test.c","resource-holder-transitions.node.test.ts","storage-catalog-recovery.node.test.ts","storage-crash-worker.mjs"]}
assert set(changed)==expected
assert all(filehash(n)==facts["sha256"] for n,facts in after.items() if facts.get("sha256"))
for n in changed:
 put("changed-source/"+n,Path(n).read_bytes())
 if n not in added:
  data=git("show",ENTRY+":"+n);assert digest(data)==before[n]["sha256"],n
  put("before-images/"+n,data);(OUT/"before-images"/n).chmod(0o444)
save("before-images/ABSENT.json",added)
increment=diff(ENTRY);cumulative=diff(BASE)
put("INCREMENTAL_FULL.diff",increment);put("CUMULATIVE_FULL.diff",cumulative)
iv=reconstruct(increment,lambda n:b"" if n in added else (OUT/"before-images"/n).read_bytes())
cv=reconstruct(cumulative,lambda n:git("show",BASE+":"+n,allowed=(0,128)))
cum_existed=set(git("ls-tree","-r","--name-only",BASE,"--",*cv).decode().splitlines())
for n in sorted(cum_existed):
 put("before-cumulative/"+n,git("show",BASE+":"+n));(OUT/"before-cumulative"/n).chmod(0o444)
save("before-cumulative/ABSENT.json",sorted(set(cv)-cum_existed))
save("DIFF_RECONSTRUCTION.json",{"method":"In-memory reconstruction against exact before-images/read-only git show; every resulting byte compared to live source",
 "incremental":iv,"cumulative":cv,"gitApplyOrIndexWrites":False})
save("CHANGED_FILES.json",[{"path":n,"status":"ADDED" if n in added else "MODIFIED",
 "before":before.get(n),"after":after[n]} for n in changed])
accepted=[n for n in before if n.startswith(P) and any(s in n for s in (
 "original","productionBackup","privateConnection","productionInspectionSession","inspectionLease",
 "catalogReader","JournalA432","recoveryA435"))]
assert all(before[n]==after[n] for n in accepted)
save("PRESERVATION.json",{"head":ENTRY,"parent":PARENT,"branch":b["branch"],"tree":b["head_tree"],
 "indexSHA256":b["index_sha256"],"headTreeBranchRefsHistoryIndexFlagsEntriesStagedBytesUnchanged":True,
 "sourceEntryFiles":len(before),"sourceCurrentFiles":len(after),"changedFiles":len(changed),"newFiles":len(added),
 "entryExactlyEqualsAcceptedSource":True,"allOtherEligibleSourceBytesAndModesUnchanged":True,
 "acceptedComponentsVerifiedUnchanged":accepted,"stagedPaths":0,"gitWrites":False,
 "protectedHealthTask8ApiMobileSqlGuardsPinsWorkflowsFrozenLayoutsUnchanged":True,
 "acceptedArchive":{"file":str(prior),"bytes":prior.stat().st_size,"sha256":filehash(prior)},
 "restores":0,"productionActorLaunches":0,"isolatedDevelopmentWalActors":1,
 "positiveProductionSessions":0,"liveProviderR2DatabaseCalls":0,
 "deploymentMigrationApiRestarts":0,"hostedCI":False,
 "ignoredMethodologyNote":"Constructor field evaluation ordering; no application or gate authority change"})
def loc(file,needle):
 lines=[i+1 for i,s in enumerate(Path(P+file).read_text().splitlines()) if needle in s]
 assert lines,(file,needle)
 return {"path":P+file,"lines":lines}
connections=[
 ("Shared trace family","runtimeClosureA28.node.ts","const observerBudget","Actual collector -> all four existing consumers"),
 ("Scope before allocations","mappingEvidenceA33.node.ts","RuntimeObserverBudget.scope","Branded lifetime before constructor Maps/Sets/arrays"),
 ("Codec and callback effects","runtimeObserverBudget.node.ts","apply(event","Aggregate attempt/byte reservation before mutation; poisoned family after partial changes"),
 ("Native producer consumption","guardianServiceA415.node.h","r39_authorize_effect","Exact object/category storage hold + actual parent runtime workspace; close keeps old identity path"),
 ("SHM creator/offer lifetime","guardianSharedA420.node.h","r39_authorize_effect","Live exact SHM reservation before backing allocation and existing FD offer"),
 ("Descriptor/OFD projections","mappingEvidenceA33.node.ts","receiptDerivedAliases","Fork/dup/exec/exit topology and uncertain close propagation; not kernel proof"),
 ("MM/COW lineage","mappingEvidenceA33.node.ts","actorOwnership","Actual mapping consumer -> actor/MM topology, retained private COW backing and owned unmap projection"),
 ("Raw mapping identity","mappingEvidenceA33.node.ts","DESCRIPTOR_VMA_IDENTITY_TRANSLATION_UNPROVED","Mismatched device/inode retained as evidence, excluded from trusted lineage"),
]
save("CONNECTION_MATRIX.json",[{"requirement":r,"source":loc(f,k),"actualConnection":v,
 "classification":"SOURCE_CHANGED_AND_FOCUSED_CHECKED_NOT_QUALIFIED"} for r,f,k,v in connections])
resources=[
 ("JS/V8 collections, clone and serialization","runtimeObserverBudget.node.ts","capture(event",
  "Shared attempts/encoded-byte ceilings; charge before owned parse/freeze; no release on failure"),
 ("Callbacks, temporary overlap and diagnostics","runtimeObserverBudget.node.ts","snapshot<T>",
  "Shared pre-build snapshot charge, independent immutable caches, fail-closed partial transition"),
 ("Worker/Broker/loader/COW receipt consumers","runtimeClosureA28.node.ts","const observerBudget",
  "All four real consumers share one family; tracked collections constructed after scope check"),
 ("Native Guardian workspace and file storage","guardianServiceA415.node.h","const R39Obligation *workspace",
  "Actual two fixed RPC frames in existing root memory hold; storage remains in distinct object category"),
 ("SQLite SHM backing/aliases","guardianSharedA420.node.h","r39_authorize_effect",
  "Exact existing SHM memory/storage reservation reverified before backing and map offer"),
 ("Retention/teardown","resourceAdmissionA39.node.h","r39_authorize_effect",
  "Full existing R39 charge retained until genuine terminal controller; close is not capacity release"),
]
save("RESOURCE_MATRIX.json",[{"resource":r,"source":loc(f,k),"implemented":v,
 "maximumPhysicalBytes":None,"perAllocationRuntimeClosureProved":False,"accountingComplete":False,
 "scope":"Available approved local integration; unknown runtime costs never zero"} for r,f,k,v in resources])
categories=["MAIN","WAL","SHM","SQLiteTemp","WorkerFiles","Scratch","Registry","CleanupJournal","RecoveryMetadata","Other"]
save("CATEGORY_LIFECYCLE_MATRIX.json",[{"categoryId":i,"category":n,
 "existingLedger":loc("resourceAdmissionA39.node.h","r39_authorize_effect"),
 "actualNativeGateway":loc("guardianServiceA415.node.h","r39_authorize_effect"),
 "newConnection":("Dedicated backing-creation and FD-offer checks" if i==2 else
  "Existing source-scoped producer preserved; no invented creator or claimed invocation" if i in (4,9) else
  "Existing authoritative creator/identity/lifetime preserved; gateway verifies its issued hold before eligible physical effects"),
 "holderRetirement":"Existing Guardian terminal authority only; full hold retained through uncertainty",
 "fileChecks":("WAL/SHM checkpoint, close/reopen, deferred FK recovery and catalog rollback" if i in (0,1,2,5) else "Not newly exercised by the physical fixtures"),
 "tenCategoryAcceptance":False,"providerReservation":"UNKNOWN"} for i,n in enumerate(categories)])
save("EXTERNAL_RUNTIME_BOUNDARIES.json",{
 "provider":"Actual authenticated capacity reservation/release and trust provenance unavailable; no live calls",
 "runtime":"No frozen-runtime activation, global allocator hooks/finite maxima or actual whole-mm/OFD/COW qualification claimed",
 "kernel":"No unchanged UFFD/kernel probe repeated; native frozen checks and mismatch refusal preserved",
 "gates":{"U1":"CLOSED","U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED",
  "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacity":"NOT_RESERVED","accountingComplete":False}})
deps=read("native-current-inputs.json")
assert all(filehash(n)==v["sha256"] for d in deps.values() for n,v in d.items())
put("NATIVE_CURRENT_INPUTS.json",(OUT/"native-current-inputs.json").read_bytes())
ts=read("typescript-4.json");assert not ts["diagnostics"]
assert all(filehash(n)==h for n,h in ts["files"].items())
save("FINAL_VERIFICATION.json",{"sourceStable":True,"typeScript":"typescript-4.json",
 "typeScriptRawCommand":"typescript-current-4.stdout","typeScriptDiagnostics":0,
 "observerFinal":"resource-holder-js-3.stdout","observerCases":15,
 "physicalFinal":"storage-catalog-js-4.stdout","physicalCases":5,
 "nativeFinal":"resource-effects-2.stdout","nativeAssertions":83,
 "affectedNativeBuilds":"receipts-2.json","finalChangedFileReceipts":"receipts-4.json",
 "failedNewFixtureAttemptRetained":"storage-catalog-js-1.stdout",
 "actualDevelopmentActor":"Reaped SIGKILL child; 57712 uncommitted WAL bytes, zero recovered rows; not production authority",
 "integratedAcceptanceRun":False,"frozenQualificationClaimed":False})
records=[]
for path in sorted(OUT.glob("*receipts*.json")):records.extend(json.loads(path.read_text()))
save("RAW_COMMAND_INDEX.json",records);save("FAILED_COMMAND_INDEX.json",[r for r in records if r["exit"]])
sources={}
for prefix in ["artifacts/rahal/lib/rawEvidence","scripts/p212"]:
 for f in Path(prefix).rglob("*"):
  if f.is_file() and "native-artifacts" not in f.parts and f.suffix in {
   ".ts",".tsx",".mts",".cts",".js",".mjs",".cjs",".c",".h",".json",".md",".sh",".py",".txt",".sql"}:
   sources[str(f)]=filehash(f)
assert all(n in sources for n in changed)
for n in cv:sources[n]=filehash(n)
save("COMPLETE_RELEVANT_SOURCE_MANIFEST.json",sources)
archive=OUT/"RAHAL_P2.12_U2_RESOURCE_HOLDER_LIFECYCLE_SOURCE_AND_CHANGE_PACKAGE.zip"
assert not archive.exists()
members={}
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 def add(path,name):
  data=Path(path).read_bytes();info=zipfile.ZipInfo(name)
  info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=Path(path).stat().st_mode<<16
  z.writestr(info,data);members[name]={"sha256":digest(data),"mode":oct(stat.S_IMODE(Path(path).stat().st_mode))}
 for n in sorted(sources):add(n,"complete-source/"+n)
 for group in deps.values():
  for n in group:
   if n.startswith("generated-artifacts/") and ("/sqlite-sdk/" in n or "/include/node/" in n):
    key="build-inputs/"+n
    if key not in members:add(n,key)
 retained="generated-artifacts/p212-u2-continuous-20261129/source-catalog-final.h"
 add(retained,"build-inputs/"+retained)
 for path in sorted(OUT.rglob("*")):
  if path.is_file() and path!=archive:add(path,"evidence/"+str(path.relative_to(OUT)))
 z.writestr("MEMBER_SHA256_AND_MODES.json",json.dumps(members,indent=2))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 assert all(digest(z.read(n))==v["sha256"] for n,v in members.items())
identity={"file":str(archive),"bytes":archive.stat().st_size,"sha256":filehash(archive),
 "members":len(members)+1,"completeRelevantSourceFiles":len(sources),"changedFiles":len(changed),
 "incrementalPaths":len(iv),"cumulativePaths":len(cv)}
save("PACKAGE_IDENTITY.json",identity);print(json.dumps(identity,indent=2))
