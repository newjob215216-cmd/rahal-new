from pathlib import Path
import ast,json,hashlib,subprocess,re,zipfile,stat,shlex,os,shutil
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
ENTRY="6ef7787487cca239837987a0b5f3fcbd10954976"
PARENT="88a50c3563541b1f97cc24d9d423df5617c38edf"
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
old=Path("generated-artifacts/p212-u2-ownership-joins-20261129")
assert before==json.loads((old/"final-source-manifest.json").read_text())["files"]
prior=old/"RAHAL_P2.12_U2_OWNERSHIP_JOIN_SOURCE_AND_CHANGE_PACKAGE.zip"
assert filehash(prior)=="b37531282266ff909df791da492ee44b2aecf00035459fdb7f40798f778935b8"
prod=["proxySharedA420.node.h","providerJournalA432.node.h","ownedStatementLifecycle.node.ts",
 "privateConnectionA29.node.ts","connectionHostA29.node.c","mappingEvidenceA33.node.ts",
 "runtimeReceiptCustody.node.ts","runtimeReceiptIO.node.ts","runtimeAllocationProof.node.ts","catalogAllocationProof.node.ts"]
tests=["local-shm-retirement.test.c","provider-descriptor-custody.test.c",
 "native-mutation-retirement.test.c","owned-sqlite-scope-fixture.c","local-construction.test.mjs"]
changed=sorted(n for n in after if after[n]!=before.get(n));added=[n for n in changed if n not in before]
assert set(changed)=={P+n for n in prod}|{"scripts/p212/"+n for n in tests}
assert set(before)<=set(after) and len(changed)==15 and len(added)==6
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
save("DIFF_RECONSTRUCTION.json",{"method":"In-memory byte reconstruction; no git apply/index",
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
 ("SQLite SHM local retirement","proxySharedA420.node.h","static int r420_proxy_retire_local",
  "actual VFS xShmUnmap -> proxy unmap -> every known owned VMA then consumed FD; failure/uncertainty never sends terminal ACK"),
 ("Mutation ownership","privateConnectionA29.node.ts","executeOwnedStatement(",
  "actual private execute -> actual db.prepare/bind/run -> exactly one statement close -> native.consume; failure retires parent afterwards"),
 ("Statement scope","ownedStatementLifecycle.node.ts","export function executeOwnedStatement",
  "prepare/execute/close failure prevents completion; simultaneous failures retained with existing cleanup algebra"),
 ("Native pending references","connectionHostA29.node.c","if(h->statement||h->phase==PREPARE29",
  "central expire used by invalidate, GC, rollback and quarantine retains pending mutation/read identity, database, module and arena"),
 ("Mapping invalidation custody","mappingEvidenceA33.node.ts","retainedSegments:retained",
  "existing invalidation history retains exact original segments/descriptor generations/inherited origins; same logical ceiling includes retained entries"),
 ("Exec and failed unmap","mappingEvidenceA33.node.ts","failed-unmap-or-remap-retained",
  "actual trace observer retains failed unmap/remap and old exec MM ownership; no physical/COW release claim"),
 ("Receipt acquisition budget","runtimeReceiptCustody.node.ts","parent=budget.perform",
  "actual publisher checks shared root before parent, staging directory, payload, fsync and hardlink effects; closes still run on poisoned budget"),
 ("Actual receipt caller","runtimeReceiptIO.node.ts","},p,family);",
  "writeRuntimeReceipt forwards existing encoder family; sink already charged, no reentrant/double byte charge"),
 ("Provider descriptor custody","providerJournalA432.node.h","descriptorFlags=fcntl",
  "existing journal pre-I/O pins reject both descriptors if inheritance protection absent; no fcntl flag mutation or fabricated provider bind")]
save("PRODUCTION_CONNECTION_MATRIX.json",[{"component":name,"source":loc(file,needle),
 "implementation":description,"qualified":False} for name,file,needle,description in connections])
resource=read("current-resource-and-catalog-stable.json")
assert len(resource["model"]["sites"])==130
save("RESOURCE_MATRIX.json",{"sites":resource["model"]["sites"],"populatedConsumer":resource["proof"],
 "sourceInputs":28,"semanticIdsPreserved":True,"physicalAccountingComplete":False,"allocationApproved":False})
categories=refresh(json.loads((old/"CATEGORY_LIFECYCLE_MATRIX.json").read_text()))
assert len(categories)==10
save("CATEGORY_LIFECYCLE_MATRIX.json",categories)
save("CATEGORY_LIFECYCLE_CHANGED_PATHS.json",{
 "definitionsAndCanonicalAuthorityChanged":False,
 "sharedMemory":["known VMA retirement continues after failure","uncertain cleanup only, no terminal ACK","MAIN parent/canonical storage retained"],
 "providerControlMetadata":["both actual journal descriptors must remain CLOEXEC before I/O","authentication/reservation remains separate and unissued"],
 "crossCategory":["statement/connection/native parent custody","exact retired MM and inherited backing identity","shared publication-family preventive acquisition checks"],
 "allTenCategoriesQualified":False})
residual=refresh(json.loads((old/"RESIDUAL_DEPENDENCY_MATRIX.json").read_text()))
updates={
 "R3-WHOLE-ENGINE":"Native mutation reference/statement/connection cleanup, retained MM ownership and existing receipt-family acquisition consumers are connected. 130 exact semantic IDs, 28 current input bindings. Not complete Node/SQLite/kernel/actor multiplicity bounds.",
 "SQLITE-PREINIT":"No repeated investigation. Supported same-engine prepared statements exercised on retained schema via test-only public SQLite extension API; no allocator handoff, hidden symbol or second engine.",
 "OWNER-NATIVE":"Actual private mutation caller closes before native.consume; central native teardown now refuses pending mutation/reference retirement. Actual issuer still disabled; no positive production open.",
 "RUNTIME-MAPPING-COW":"Known mappings retired locally despite independent errors; exact failed/untrusted mapping lineage retained. No changed device/mount identity requirement; no new kernel/UFFD probe or COW proof.",
 "PROVIDER":"Actual journal pin callback rejects inherited-leak flags on either FD. No authenticated platform contract, reservation, release or receipts invented.",
 "TEN-CATEGORY":"Definitions and accepted producers retained; shared-memory cleanup and cross-category ownership corrected. No all-category operational grant/physical maximum inferred.",
 "PHYSICAL-CATALOG":"New file-backed retained production schema with native statement lifecycle, real retained FK deferred COMMIT failure/rollback/retry, WAL snapshot/checkpoint and integrity checks. Not the accepted 86-query rerun, qualified Inspector or approved Guard Oracle.",
 "FINAL-U2":"Source construction/changed-path receipts only. Mandatory integrated acceptance and independent full evidence review not executed.",
 "ANONYMOUS-MOUNT-IDENTITY":"Preserved exact nonzero mount/inode predicate and prior actual mount-zero refusal; no repeated environment probe."}
for row in residual:row["thisDelivery"]=updates[row["id"]];row["closed"]=False
save("RESIDUAL_DEPENDENCY_MATRIX.json",residual)
sequence=[
 ("A","canonical actor/session/R39","Accepted prior joins preserved; native parent lifetime tightened","OWNER-NATIVE"),
 ("B","ten real categories","All ten prior definitions/creators retained; shared-memory and control-journal cleanup integrated","TEN-CATEGORY"),
 ("C","all-holder parent/child","Pending native statement/DB/module custody and SHM local/terminal split corrected","R3-WHOLE-ENGINE"),
 ("D","Mapping/COW","Exact invalidation/exec/failed-operation lineage retained; physical COW still unproved","RUNTIME-MAPPING-COW"),
 ("E","supported R3 consumers","Same 130 IDs, existing family now reaches publication filesystem effects; 28 inputs","R3-WHOLE-ENGINE"),
 ("F","SQLite statement/result/connection","Actual mutation scope and native teardown corrected; existing read result path preserved","SQLITE-PREINIT"),
 ("G","physical R5","New retained-schema same-engine file-backed cases, not operational catalog acceptance","PHYSICAL-CATALOG"),
 ("H","provider/cold local","Existing authenticated replay preserved; inherited descriptor pins hardened","PROVIDER"),
 ("I","integration defects","Six connected defect groups corrected without opening a gate","FINAL-U2"),
 ("J","consolidated validation","Affected components compiled; only new controls run; complete source/evidence packaged","FINAL-U2")]
save("A_TO_J_MATRIX.json",[{"step":s,"area":area,"sourceConstruction":state,"remaining":rem,"unitAccepted":False} for s,area,state,rem in sequence])
classification={
 "currentProductionBuilds":["guardian-build-stable","reader-build-stable","host-build-stable"],
 "typescript":"typescript-stable: zero diagnostics",
 "newCases":{"SHMNativeControls":4,"providerDescriptorControls":5,"nativeMutationControls":6,"newJavaScriptTests":6},
 "passReceipts":["receipts-first.json","receipts-mutation-final.json"],
 "stableReceipts":"receipts-stable.json: all production builds/type/static checks passed; mutation fixture build failed, superseded only for that fixture",
 "preservedFailures":[
 {"receipt":"native-mutation-build-stable.receipt.json","classification":"TEST_FIXTURE_CONSTRUCTION","cause":"renamed C main lacks special implicit zero return","resolvedBy":"byte-exact existing stub prefix, excludes old main"},
 {"receipt":"native-mutation-build-corrected.receipt.json","classification":"TEST_FIXTURE_LINK_CONTEXT","cause":"omitted existing accepted function/data section GC flags retained unrelated unused N-API entry points","resolvedBy":"same strict accepted fixture compiler/link context; no warning/undefined-reference suppression"}],
 "unchangedChecksNotRerun":["86 catalog queries","historical suites","accepted allocator/preinit study","UFFD EPERM/kernel/mount probes","U2/U3/U4 acceptance"],
 "allResultsComponentOrFixtureNotProductionAuthority":True}
save("TEST_RESULT_CLASSIFICATION.json",classification)
assert all(r["exit"]==0 for r in read("receipts-first.json"))
assert all(r["exit"]==0 for r in read("receipts-mutation-final.json"))
assert all(r["exit"]==0 for r in read("receipts-stable.json") if r["name"]!="native-mutation-build-stable")
protected=[n for n in before if n not in changed]
save("PRESERVATION.json",{"head":ENTRY,"parent":PARENT,"branch":a["branch"],"headTree":a["head_tree"],
 "indexSHA256":a["index_sha256"],"refsGraphIndexEntriesAndStagedDiffByteIdentical":True,
 "sourceBaselineFiles":len(before),"completeSourceFiles":len(after),"changed":len(changed),"added":len(added),
 "everyOtherEligibleSourceFileByteIdentical":len(protected),"deleted":[],
 "noGitStateWritesOrNetwork":True,"noAPIOrWorkflowRestart":True,"noProductionDatabaseSQLiteOpen":True,
 "freshIsolatedFileBackedFixturesOpened":True,"GuardianOrOwnerLaunched":False,
 "noLiveProviderDatabaseR2MigrationDeploymentCI":True,
 "priorArchive":{"file":str(prior),"bytes":prior.stat().st_size,"sha256":filehash(prior)},
 "priorArchiveRetainedNotRecursivelyNested":True})
save("GATES.json",{"U1":"CLOSED","U2":"OPEN","U3":"INACTIVE","U4":"INACTIVE",
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacity":"NOT_RESERVED",
 "accountingComplete":False,"integratedAcceptanceRun":False,"operationalGuardOracleApproved":False})
# Include ACTUAL prior receipts/matrices/report content, not empty links.
for path in sorted(old.rglob("*")):
 if path.is_file() and (path.suffix in {".json",".stdout",".stderr"} or path.name=="REPORT.md"):
  put("retained-accepted-evidence/"+str(path.relative_to(old)),path.read_bytes())
put("DIRECTIVE.txt",Path("attached_assets/Pasted-OWNER-DIRECTIVE-COMPLETE-THE-REMAINING-LOCAL-CONSTRUCTI_1795985652960.txt").read_bytes())
put("retained-build-inputs/current-binding.py",Path("generated-artifacts/p212-u2-native-execution-20261129/current-binding.py").read_bytes())
for n in ["sqlite3.h","sqlite3ext.h"]:put("retained-build-inputs/sqlite-sdk/"+n,Path("generated-artifacts/p212-a34/sqlite-sdk/"+n).read_bytes())
put("retained-build-inputs/accepted-native-fixture-context.json",Path("generated-artifacts/p212-u2-native-execution-20261129/build-native-read-payload.receipt.json").read_bytes())
put("REPORT.md",Path(OUT/"REPORT_DRAFT.md").read_bytes())
archive=OUT/"RAHAL_P2.12_U2_LOCAL_CONSTRUCTION_SOURCE_AND_CHANGE_PACKAGE.zip"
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
 "completeSourceFiles":len(after),"changedSourceFiles":len(changed),"productionChanged":10,
 "addedFiles":len(added),"cumulativeChanged":len(cv),"members":len(members)+1,
 "everyMemberCRCAndSHA256Verified":True,"head":ENTRY,"parent":PARENT,"U2":"OPEN"}
save("DELIVERY.json",delivery);print(json.dumps(delivery,indent=2))
