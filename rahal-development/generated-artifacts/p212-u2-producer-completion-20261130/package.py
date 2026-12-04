"""Complete source and actual evidence; no Git writes, restores or network."""
from pathlib import Path
import ast,json,hashlib,subprocess,re,zipfile,shlex,shutil
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
ENTRY="6af307a68de1b1517e25660ed97b7e6a47acf779"
PARENT="6ef7787487cca239837987a0b5f3fcbd10954976"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
P="artifacts/rahal/lib/rawEvidence/persistence/"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
tree=ast.parse(Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py").read_text())
for f in tree.body:
 if isinstance(f,ast.FunctionDef) and f.name in {"digest","filehash","read","put","save","git","diff","reconstruct"}:
  exec(compile(ast.Module(body=[f],type_ignores=[]),"<retained-read-only-functions>","exec"))
before=read("before-source-manifest.json")["files"];after=read("delivery-source-manifest.json")["files"]
b=read("before-identity.json");a=read("delivery-identity.json")
assert a["head_commit"]==b["head_commit"]==ENTRY and a["parent"]==b["parent"]==PARENT
for k in ["head_tree","branch","index_sha256","repository_root"]:assert a[k]==b[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("delivery-"+n)).read_bytes(),n
assert not (OUT/"before-staged.diff").read_bytes()
old=Path("generated-artifacts/p212-u2-local-construction-20261129")
assert before==json.loads((old/"delivery-source-manifest.json").read_text())["files"]
prior=old/"RAHAL_P2.12_U2_LOCAL_CONSTRUCTION_SOURCE_AND_CHANGE_PACKAGE.zip"
assert filehash(prior)=="f0f4c7658ebe38a217f1a8cd4a94f52bc780bdb5e705d3fff96d5c257154d16f"
assert git("merge-base","--is-ancestor",PARENT,ENTRY)==b""
prod=["runtimeObserverBudget.node.ts","runtimeReceiptCustody.node.ts","mappingEvidenceA33.node.ts",
 "resourceAdmissionA39.node.h","localStorageA40.node.h","inspectionGuardianA27.node.c",
 "productionBackupA426.node.h","providerJournalA432.node.h","ownedReadStatement.node.ts",
 "privateConnectionA29.node.ts","connectionHostA29.node.c",
 "runtimeAllocationProof.node.ts","catalogAllocationProof.node.ts"]
tests=["remaining-producer-connections.test.mjs","remaining-backup-fixture.c",
 "remaining-native-connections.test.c","remaining-r39-connections.test.c",
 "remaining-provider-connections.test.c","remaining-storage-connections.test.c","remaining-napi-return.test.c"]
changed=sorted(n for n in after if after[n]!=before.get(n));added=[n for n in changed if n not in before]
assert set(changed)=={P+n for n in prod}|{"scripts/p212/"+n for n in tests}
assert set(before)<=set(after) and len(changed)==20 and len(added)==7
for n,facts in after.items():assert filehash(n)==facts["sha256"],n
for n in changed:
 put("changed-source/"+n,Path(n).read_bytes())
 if n not in added:
  data=git("show",ENTRY+":"+n);assert digest(data)==before[n]["sha256"]
  put("before-images/"+n,data);(OUT/"before-images"/n).chmod(0o444)
save("before-images/ABSENT.json",added)
increment=diff(ENTRY);cumulative=diff(BASE)
put("INCREMENTAL_FULL.diff",increment);put("CUMULATIVE_FULL.diff",cumulative)
iv=reconstruct(increment,lambda n:b"" if n in added else (OUT/"before-images"/n).read_bytes())
cv=reconstruct(cumulative,lambda n:git("show",BASE+":"+n,allowed=(0,128)))
existed=set(git("ls-tree","-r","--name-only",BASE,"--",*cv).decode().splitlines())
for n in sorted(existed):
 put("before-cumulative/"+n,git("show",BASE+":"+n));(OUT/"before-cumulative"/n).chmod(0o444)
save("before-cumulative/ABSENT.json",sorted(set(cv)-existed))
save("DIFF_RECONSTRUCTION.json",{"method":"Independent in-memory byte reconstruction; no Git apply/index",
 "incremental":iv,"cumulative":cv})
save("CHANGED_FILES.json",[{"path":n,"status":"ADDED" if n in added else "MODIFIED",
 "before":before.get(n),"after":after[n]} for n in changed])
def loc(file,needle):
 path=P+file;lines=[i+1 for i,s in enumerate(Path(path).read_text().splitlines()) if needle in s]
 assert lines,(file,needle)
 return {"path":path,"sha256":after[path]["sha256"],"lines":lines,"text":needle}
def refresh(o):
 if isinstance(o,list):return [refresh(v) for v in o]
 if not isinstance(o,dict):return o
 o={k:refresh(v) for k,v in o.items()}
 if o.get("path") in after and "sha256" in o:
  o["sha256"]=after[o["path"]]["sha256"]
  if "text" in o:o["lines"]=[i+1 for i,s in enumerate(Path(o["path"]).read_text().splitlines()) if o["text"] in s]
 return o
connections=[
 ("R3 native issuer","resourceAdmissionA39.node.h","static unsigned r39_lifecycle_callback",
  "Actual reserve/quarantine/destroy hooks reject recursive mutations/effects and initializer reset before atomic counter commit; same canonical ledger and frozen layout."),
 ("R3 root payload","inspectionGuardianA27.node.c","sizeof(r39_lifecycle_callback)",
  "Actual warm/cold root request includes exact newly added native guard payload; no aggregate physical maximum manufactured."),
 ("R3 observer consumers","runtimeObserverBudget.node.ts","RUNTIME_OBSERVER_PARTIAL_TRANSITION",
  "Actual perform/apply/snapshot consumers reject closed/poisoned callback completion, retain consumed allowance and never publish a false successful result."),
 ("Recovery receipt effects","runtimeReceiptCustody.node.ts","parent=budget.perform(0,()=>fs.openSync(dirname(c.destination)",
  "Actual retained-quarantine recovery checks same existing family before each owned FD acquisition; independent closes continue and ambiguity stays retained."),
 ("All-category actual create","localStorageA40.node.h","const R40LocalObject created=*o",
  "Actual canonical category create compares complete original object and pinned root after durable callback, checks physical identity before preallocation."),
 ("All-category actual cleanup","localStorageA40.node.h","const R40LocalObject cleanup=*o",
  "Actual delete/cleanup verifies unchanged object/root, current physical identity and HELD canonical charge after reference/journal callbacks, BEFORE hole punch/unlink."),
 ("Mapping and descriptor custody","mappingEvidenceA33.node.ts","this.uncertainOperations.push(old)",
  "Actual descriptor consumer retains missing-exit bindings as uncertain and exact superseded operation; duplication never upgrades donor identity."),
 ("Exec MM/descriptor custody","mappingEvidenceA33.node.ts","EXEC_WITH_PENDING_DESCRIPTOR_OPERATION:${pending.operation35}",
  "Actual exec retains old table and unresolved operation rather than silently forgetting close/transfer; snapshots copy history before freezing."),
 ("Native read prepare","ownedReadStatement.node.ts","native.readPrepare(handle,transaction,digest);",
  "Actual Owner read prepare is inside cleanup scope, including a native return failure after acquiring phase; quarantine and primary error both retained."),
 ("Owner mutation prepare","privateConnectionA29.node.ts","native.prepare(handle,transaction,undefined",
  "Actual private mutation caller now covers native prepare under existing parent retirement catch; issuer remains disabled."),
 ("Backup retirement","productionBackupA426.node.h","if(s->retiring)",
  "Actual one-shot teardown rejects synchronous recursion, consumes each owned statement/backup/destination once and preserves uncertainty; borrowed source stays distinct."),
 ("Provider warm/cold","providerJournalA432.node.h","s->busy=1;int valid=r432_tag();",
  "Actual cold authentication holds existing store guard across native verification; bind, load and checkpoint verify descriptor pins after callbacks."),
 ("Native result failure","connectionHostA29.node.c","UNDEFINED_RESULT_UNAVAILABLE",
  "Actual N-API return helpers refuse failed/missing output instead of returning an uninitialized napi_value; actual wrappers' cleanup remains armed.")]
save("PRODUCTION_CONNECTION_MATRIX.json",[{"component":name,"source":loc(file,needle),
 "implementation":description,"qualified":False} for name,file,needle,description in connections])
resource=read("current-resource-and-catalog-final.json")
assert len(resource["model"]["sites"])==130 and len(resource["proof"]["memory"]["terms"])==28
save("RESOURCE_MATRIX.json",{"sites":resource["model"]["sites"],"populatedConsumer":resource["proof"],
 "sourceInputs":30,"priorInputCount":28,"addedInputs":["resourceAdmissionA39.node.h","providerJournalA432.node.h"],
 "semanticIdsPreserved":True,"physicalAccountingComplete":False,"allocationApproved":False})
termMatrix=[]
for term in resource["proof"]["memory"]["terms"]:
 ident=term["id"]
 local=ident not in {"NodeV8","AllocatorMetadata","SQLiteParserVDBE","SQLitePagerCacheMappings","TraceDescriptorKernelState"}
 bounded=ident in {"CatalogArena","RowDecoding","CellDecoding","TraceWireArenas35","DescriptorLedger35","VmaIntervals35",
  "ObserverFinishSnapshots","ProviderJournalArenas","RegistryReceipt"}
 kernel=ident in {"SharedMainWalShm","VmaIntervals35","TraceDescriptorKernelState","SupervisorChildAndPipes","TracedTasks"}
 termMatrix.append({"term":term,"classification":{
  "1_projectOwnedProducer":local,"2_existingBoundedContract":bounded,
  "3_nativeApprovedRoleOrPolicyRequired":True,"4_hiddenRuntimeAllocatorCostUnknown":True,
  "5_kernelPhysicalEvidenceRequired":kernel},
  "existingAuthority":"Guardian R39 for admitted native effects; existing observer family for development logical consumers only",
  "connections":[r["source"] for r in read("PRODUCTION_CONNECTION_MATRIX.json") if
    ("R3" in r["component"] or ident in {"RecoveryTermination","RegistryReceipt","ProviderJournalArenas","DescriptorLedger35","VmaIntervals35"})],
  "localBoundIsNotWholeEngineMaximum":True,"productionAllocationApproved":False,"globalMultiplicity":None})
save("RESOURCE_28_TERM_MATRIX.json",termMatrix)
categories=refresh(json.loads((old/"CATEGORY_LIFECYCLE_MATRIX.json").read_text()))
assert len(categories)==10
save("CATEGORY_LIFECYCLE_MATRIX.json",categories)
save("CATEGORY_LIFECYCLE_CHANGED_PATHS.json",{
 "canonicalDefinitionsChanged":False,"actualCreateAndCleanup":loc("localStorageA40.node.h","const R40LocalObject cleanup=*o"),
 "nativeReservation":loc("resourceAdmissionA39.node.h","static unsigned r39_lifecycle_callback"),
 "metadataAndJournalParentChargesRetained":True,"WorkerFilesAndOther":"No genuine producer discovered or invented; existing denial preserved",
 "regularFileLifecycleCases":3,"allCategoryOperationalCoverageCertified":False})
residual=refresh(json.loads((old/"RESIDUAL_DEPENDENCY_MATRIX.json").read_text()))
local={
 "R3-WHOLE-ENGINE":("Full production role/site-to-native-grant coverage and finite whole-engine profile are NOT established.",
   "Actual supported callbacks/observers are connected by this increment, but this is not exhaustive source-completion certification.",
   "Authenticated native Owner/Inspector grant, full actor/process profile and supported hidden allocation enforcement."),
 "SQLITE-PREINIT":("No repeated allocator study; existing supported statement/connection/result boundaries preserved.",
   "Public supported exact-engine allocator contract is absent; no invented private hook.",
   "Documented supported hook on the governed frozen engine and authenticated finite native resource grant."),
 "OWNER-NATIVE":("Trusted Core production issuer implementation remains disabled at the exact native prepare boundary.",
   "Negative controls/cleanup interfaces completed here do not implement the missing positive issuer; cannot label this external evidence alone.",
   "Actual governed trusted capability contract/supplier provenance and qualified native role/resource binding."),
 "RUNTIME-MAPPING-COW":("Complete native all-holder/MM/OFD/COW-to-terminal coverage is NOT certified.",
   "Exact retained descriptor and mapping observation joins implemented; local observations cannot implement a physical destruction proof.",
   "Qualified actual actor/loader/MM/backing/OFD/COW lifetime and terminal evidence."),
 "PROVIDER":("Existing adapter, journal and cold authentication source paths retained and tightened; no live wire adapter invented.",
   "Real operation-specific external adapter cannot be completed by guessing a provider schema.",
   "Authenticated Replit reservation/release API, trust roots/provenance, quantities, idempotency, lookup and terminal receipts."),
 "TEN-CATEGORY":("Changed genuine create/cleanup paths complete for this increment; exhaustive production per-producer coverage is NOT certified.",
   "Definitions are not proof that every lifecycle is connected; WorkerFiles/Other denial is retained without dummy producers.",
   "Source-complete preventive per-producer coverage review, finite profile, physical lifetime and authenticated provider settlement."),
 "PHYSICAL-CATALOG":("Actual production Backup copy/retire and retained-schema native statement paths have new local evidence.",
   "No operational Inspector admission, Guard approval or positive authenticated original-to-Scratch qualification supplied.",
   "Qualified trusted Inspector/Owner grant and independently reviewed physical catalog/Guard acceptance."),
 "FINAL-U2":("Local exhaustive implementation closure is NOT claimed; integrated acceptance remains unrun.",
   "All remaining local coverage must be established before treating the residual as external-only.",
   "Stable complete source identity, mandatory integrated acceptance and independent Owner review."),
 "ANONYMOUS-MOUNT-IDENTITY":("Existing exact refusal retained; no guessed mount or device translation.",
   "No repeated environment probe; actual backing proof unavailable.",
   "Exact nonzero backing mount identity and independently proven same-object identity on authorized runtime.")}
for row in residual:
 A,B,C=local[row["id"]]
 row.update({"closed":False,"A_localImplementationAssessment":A,"B_interfaceAndActivationBoundary":B,
  "C_unavailableEvidenceOrAuthority":C,"externalOnlyCertified":False})
save("RESIDUAL_DEPENDENCY_MATRIX.json",residual)
save("LOCAL_COMPLETION_LIMITS.json",{
 "entireLocalCampaignCompleted":False,
 "reason":"Focused changed-path implementation/evidence does not establish exhaustive completion of every local producer/holder/native supplier route.",
 "unprovenOrIncompleteSourceGroups":["R3 whole-engine native supplier/site coverage","actual trusted Core positive issuer",
  "complete native all-holder/MM/OFD terminal integration","exhaustive ten-category production producer coverage"],
 "doNotConvertToExternalOnly":True,"locations":[r["source"] for r in residual if r["id"] in
  {"R3-WHOLE-ENGINE","OWNER-NATIVE","RUNTIME-MAPPING-COW","TEN-CATEGORY"}]})
save("PHASE_MATRIX.json",[{"phase":i+1,"area":area,"changedSourceConnections":
 [r for r in read("PRODUCTION_CONNECTION_MATRIX.json") if any(key in r["component"] for key in keys)],
 "fullPhaseCompletionCertified":False} for i,(area,keys) in enumerate([
 ("R3",["R3","Recovery receipt"]),("Storage",["All-category"]),("Guardian holders",["R3 native","Backup"]),
 ("Mapping/MM/COW",["Mapping","Exec"]),("SQLite lifetimes",["Native read","Owner mutation","Native result"]),
 ("Physical R5",["Backup","Native read"]),("Provider cold",["Provider"]),
 ("Owner/Core",["Owner mutation","Native result"]),("Connected defects",[r[0] for r in connections]),
 ("Verification",[])])])
save("TEST_RESULT_CLASSIFICATION.json",{
 "finalProductionBuilds":"receipts-final.json: Guardian, combined Reader/VFS, host all passed",
 "transitiveTypeScriptDiagnostics":0,"currentSemanticSites":130,"memoryTerms":28,"runtimeInputs":30,"catalogInputs":13,
 "newJavaScriptTests":12,"newNativeControls":{"BackupRetirement":4,"R39RecursiveMutationRefusals":13,
  "ProviderPinAndColdCallbacks":5,"RealCategoryCreationAndCleanup":3,"NativeResultHelpers":6},
 "stableReceiptsAllPassed":all(r["exit"]==0 for r in read("receipts-stable.json")),
 "finalReceiptsAllPassed":all(r["exit"]==0 for r in read("receipts-final.json")),
 "preservedFailure":{"receipt":"remaining-provider-cases-first.receipt.json",
  "classification":"PRODUCTION_BIND_CALLBACK_INTEGRATION_AND_FIXTURE_PHASE_SELECTION",
  "observed":"Bind callback removed CLOEXEC. Existing load rejected its pins without setting uncertainty, allowing bind to appear successful; request later refused before I/O.",
  "correction":"Pin revalidation after each actual bind callback and before bind success; phase-specific checkpoint control plus separate bind and cold-verify cases.",
  "originalFilesRetained":True},
 "unchangedHistoricalSuitesRerun":False,"sameEngineAllocatorStudyRepeated":False,
 "kernelProbesRepeated":False,"integratedAcceptanceRun":False,
 "fixturesAreNotProductionAuthority":True})
assert all(r["exit"]==0 for r in read("receipts-stable.json"))
assert all(r["exit"]==0 for r in read("receipts-final.json"))
assert [r["name"] for r in read("receipts-first.json") if r["exit"]]==["remaining-provider-cases-first"]
# Exact current native dependency/tool identities, no environment or secrets dump.
deps={}
for path in sorted(OUT.glob("*.d")):
 names=shlex.split(path.read_text().replace("\\\n"," ").split(":",1)[1])
 deps[path.name]={n:filehash(n) for n in names if Path(n).is_file()}
save("NATIVE_INPUT_HASHES.json",deps)
tools={}
for name,cmd in [("node",["node","-p","JSON.stringify({versions:process.versions,execPath:process.execPath})"]),
 ("cc",["cc","--version"])]:
 r=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 put("tool-"+name+".stdout",r.stdout);put("tool-"+name+".stderr",r.stderr)
 executable=Path(shutil.which(cmd[0])).resolve()
 tools[name]={"command":cmd,"exit":r.returncode,"executable":str(executable),"sha256":filehash(executable),
  "stdoutSHA256":digest(r.stdout),"stderrSHA256":digest(r.stderr)}
save("RUNTIME_TOOL_IDENTITIES.json",tools)
save("PRESERVATION.json",{"head":ENTRY,"parent":PARENT,"branch":a["branch"],"headTree":a["head_tree"],
 "indexSHA256":a["index_sha256"],"refsGraphIndexEntriesFlagsAndStagedDiffByteIdentical":True,
 "sourceBaselineFiles":len(before),"completeSourceFiles":len(after),"changed":len(changed),"added":len(added),
 "untouchedEligibleSourceFiles":len(before)-(len(changed)-len(added)),"deleted":[],
 "protectedSourceDifferences":[],"noGitStateWritesOrNetwork":True,"noAPIOrWorkflowRestart":True,
 "noProductionDatabaseSQLiteOpen":True,"freshOwnedFileBackedFixturesOnly":True,
 "GuardianOwnerInspectorLaunched":False,"noLiveProviderDatabaseR2MigrationDeploymentCI":True,
 "priorArchive":{"file":str(prior),"bytes":prior.stat().st_size,"sha256":filehash(prior)},
 "priorArchiveRetainedNotRecursivelyNested":True})
save("GATES.json",{"U1":"CLOSED","U2":"OPEN","U3":"INACTIVE","U4":"INACTIVE",
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacity":"NOT_RESERVED",
 "accountingComplete":False,"integratedAcceptanceRun":False,"operationalGuardOracleApproved":False})
for path in sorted(old.rglob("*")):
 if path.is_file() and (path.suffix in {".json",".stdout",".stderr"} or path.name=="REPORT.md"):
  put("retained-accepted-evidence/"+str(path.relative_to(old)),path.read_bytes())
put("DIRECTIVE.txt",Path("attached_assets/Pasted-OWNER-DIRECTIVE-COMPLETE-ALL-REMAINING-LOCAL-IMPLEMENTA_1795988907628.txt").read_bytes())
put("retained-build-inputs/current-binding.py",Path("generated-artifacts/p212-u2-native-execution-20261129/current-binding.py").read_bytes())
for n in ["sqlite3.h","sqlite3ext.h"]:put("retained-build-inputs/sqlite-sdk/"+n,Path("generated-artifacts/p212-a34/sqlite-sdk/"+n).read_bytes())
put("REPORT.md",(OUT/"REPORT_DRAFT.md").read_bytes())
archive=OUT/"RAHAL_P2.12_U2_PRODUCER_COMPLETION_SOURCE_AND_CHANGE_PACKAGE.zip"
members={}
def add(z,path,name):
 assert name not in members,name
 data=Path(path).read_bytes();z.writestr(name,data);members[name]={"bytes":len(data),"sha256":digest(data)}
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6,strict_timestamps=False) as z:
 for n in sorted(after):add(z,n,"complete-source/"+n)
 for path in sorted(OUT.rglob("*")):
  if not path.is_file() or path==archive or path.name in {"package.stdout","package.stderr","DELIVERY.json"}:continue
  if "__pycache__" not in path.parts:add(z,path,"evidence/"+str(path.relative_to(OUT)))
 z.writestr("MEMBER_SHA256.json",json.dumps(members,sort_keys=True,indent=2))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for n,facts in members.items():
  data=z.read(n);assert len(data)==facts["bytes"] and digest(data)==facts["sha256"],n
delivery={"file":str(archive),"bytes":archive.stat().st_size,"sha256":filehash(archive),
 "completeSourceFiles":len(after),"changedSourceFiles":len(changed),"productionChanged":len(prod),
 "addedFiles":len(added),"cumulativeChanged":len(cv),"members":len(members)+1,
 "everyMemberCRCAndSHA256Verified":True,"head":ENTRY,"parent":PARENT,"branch":a["branch"],
 "entireLocalCampaignComplete":False,"U2":"OPEN"}
save("DELIVERY.json",delivery);print(json.dumps(delivery,indent=2))
