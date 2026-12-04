from pathlib import Path
import ast,json,hashlib,subprocess,re,zipfile,stat,shlex,os,shutil
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
ENTRY="88a50c3563541b1f97cc24d9d423df5617c38edf"
PARENT="d84075455f9752afb34d7d312cc1552f557bcc30"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
P="artifacts/rahal/lib/rawEvidence/persistence/"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
tree=ast.parse(Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py").read_text())
for f in tree.body:
 if isinstance(f,ast.FunctionDef) and f.name in {"digest","filehash","read","put","save","git","diff","reconstruct"}:
  exec(compile(ast.Module(body=[f],type_ignores=[]),"<retained-read-only-functions>","exec"))
before=read("before-source-manifest.json")["files"];after=read("final-source-manifest.json")["files"]
b=read("before-identity.json");a=read("final-identity.json")
assert a["head_commit"]==b["head_commit"]==ENTRY and a["parent"]==b["parent"]==PARENT
for k in ["head_tree","branch","index_sha256","repository_root"]:assert a[k]==b[k],k
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+n)).read_bytes()==(OUT/("final-"+n)).read_bytes(),n
assert not (OUT/"before-staged.diff").read_bytes()
old=Path("generated-artifacts/p212-u2-native-execution-20261129")
assert before==json.loads((old/"final-source-manifest.json").read_text())["files"]
prior=old/"RAHAL_P2.12_U2_NATIVE_EXECUTION_SOURCE_AND_CHANGE_PACKAGE.zip"
assert filehash(prior)=="1da9921dfd93d8909f2085f3b1f406ce6521eb31785d0a699d72190f941360ff"
changed=sorted(n for n in after if after[n]!=before.get(n));added=[n for n in changed if n not in before]
expected={P+n for n in ["guardianHoldersA428.node.h","guardianServiceA415.node.h",
 "guardianOwnershipA438.node.h","mappingEvidenceA33.node.ts","resourceOwnership.node.ts",
 "resourceProofA34.node.ts","runtimeAllocationProof.node.ts","runtimeClosureA28.node.ts"]}|{
 "scripts/p212/mapping-ownership-joins.test.mjs","scripts/p212/ownership-joins.test.c"}
assert set(changed)==expected and set(before)<=set(after),(changed,added)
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
save("DIFF_RECONSTRUCTION.json",{"method":"In-memory reconstruction of every final section, no git apply/index",
 "incremental":iv,"cumulative":cv})
save("CHANGED_FILES.json",[{"path":n,"status":"ADDED" if n in added else "MODIFIED",
 "before":before.get(n),"after":after[n]} for n in changed])
def loc(file,needle):
 path=P+file;lines=[i+1 for i,s in enumerate(Path(path).read_text().splitlines()) if needle in s]
 assert lines,(file,needle)
 return {"path":path,"sha256":after[path]["sha256"],"lines":lines,"text":needle}
connections=[
 ("Canonical native object","guardianOwnershipA438.node.h","static const R39Obligation *r438_object_hold",
  "Resolve pointer only through actual native pools, exact plan category/token/hash/max and canonical R39 object/epoch/storage extent. No shadow registry."),
 ("Authenticated actor role before any RPC effects","guardianServiceA415.node.h","!r438_session_role(s,0)",
  "After exact kernel packet credentials, require unique actual launch/session/start/role custody BEFORE BIND, creator, SHM, observations or bound effects."),
 ("Native reference effect","guardianServiceA415.node.h","if(!r438_effect_reference",
  "Existing physical effect path now joins exact reference slot, session, namespace, object and canonical hold before I/O. All existing preventive R39 checks remain."),
 ("Reference acquisition","guardianServiceA415.node.h","if(!r438_session_role(r415_active,0)",
  "Actual issuance checks source/hold and actor lineage before retaining another reference."),
 ("Parent/reference reconciliation","guardianHoldersA428.node.h","references!=o->rpcConnection",
  "Reconcile actual table membership and active references with the existing parent count. Close is not settle; dirty/partial terminal remains unknown."),
 ("SHM local/global paired-state observation","guardianHoldersA428.node.h","static int r438_shared_locally_retired",
  "Exact closed descriptor + terminal graph + metadata slot + canonical child. Local-retired/HELD and released/DESTROYED are distinct observed pairs. Never issue release."),
 ("SHM MAIN parent/child","guardianHoldersA428.node.h","if(parents!=1",
  "Join actual MAIN parent and SHM child reservation/epoch/generation and both memory/storage charges; merge consistent mirrors only."),
 ("Journal uncertainty","guardianHoldersA428.node.h","bootstrap403.references.uncertain",
  "An uncertain or absent existing reference journal cannot yield a clean local holder view."),
 ("Mapping FD generation","mappingEvidenceA33.node.ts","MAPPING_OWNED_DESCRIPTOR_GENERATION_UNPROVED",
  "Snapshot existing descriptor-table generation/origin at syscall entry; exact backing mismatch refusal unchanged; inherited segments keep original immutable edge."),
 ("Actual event consumer","runtimeClosureA28.node.ts","mappingEvidence.observe(e,descriptorEvidence.mappingBinding",
  "Descriptor consumes the actual event FIRST, then Mapping consumes the same entry's descriptor snapshot through its existing budget."),
 ("Source-to-resource joins","resourceProofA34.node.ts","sourceResourceOwnership:",
  "Actual resource consumer returns joins over the SAME 130 sites, existing native authority and explicit unavailable non-native grants; no physical maxima invented."),
 ("Current join source inputs","runtimeAllocationProof.node.ts","'guardianOwnershipA438.node.h':",
  "25 retained source inputs plus two new join dependencies. Same 130 semantic site identities; no historical inventory regeneration."),
]
save("PRODUCTION_CONNECTION_MATRIX.json",[{"component":n,"source":loc(f,k),"implementation":s,
 "qualified":False} for n,f,k,s in connections])
currentModelHash=filehash(P+"runtimeAllocationProof.node.ts")
resource=read("current-resource-ownership-"+currentModelHash+".json")
assert resource["sourceSHA256"]==currentModelHash and len(resource["model"]["sites"])==130
save("RESOURCE_MATRIX.json",resource["proof"]["sourceResourceOwnership"])
categories=json.loads((old/"CATEGORY_LIFECYCLE_MATRIX.json").read_text())
for row in categories:
 f=row["source"]["path"];assert after[f]["sha256"]==before[f]["sha256"]
 row["retainedSourceSHA256"]=after[f]["sha256"]
 row["currentSharedIntegration"]=loc("guardianOwnershipA438.node.h","static const R39Obligation *r438_object_hold")
 row["currentActorIntegration"]=loc("guardianServiceA415.node.h","!r438_session_role(s,0)")
 row["currentTerminalIntegration"]=loc("guardianHoldersA428.node.h","references!=o->rpcConnection")
 row["newEvidence"]="Current compiled canonical plan/hold/actor/reference/parent joins; NEW component controls only. No production category launch, external reservation or qualification."
save("CATEGORY_LIFECYCLE_MATRIX.json",categories)
residual=json.loads((old/"RESIDUAL_DEPENDENCY_MATRIX.json").read_text())
for row in residual:
 s=row["source"];row["source"]=loc(Path(s["path"]).name,s["text"])
 row["thisDelivery"]="Existing guards preserved; no acceptance, provider contract or global physical maximum manufactured."
 if row["id"]=="R3-WHOLE-ENGINE":
  row["thisDelivery"]="130 retained sites now carry caller/actor/role/category/phase/lifetime/native-issuer joins; actual RPC effects enforce canonical native ownership. No complete whole-engine physical bound or non-native R39 role grant."
 if row["id"]=="SQLITE-PREINIT":
  row["engineeringSolution"]="Accepted unsupported frozen-runtime handoff remains explicit. Do not repeat allocator/preinit investigation; retain supported owned statement/reference/connection/temp/result/buffer boundaries."
  row["preciseMissingInputOrWork"]="Supported documented exact frozen same-engine allocator hook AND finite authenticated native resource grant; neither supplied. No hidden symbols/shutdown/second engine."
residual.append({"id":"ANONYMOUS-MOUNT-IDENTITY","kind":"OBSERVED_KERNEL_IDENTITY_REFUSAL",
 "source":loc("guardianSharedA420.node.h","!o->ino||!o->mount"),
 "remainingCondition":"Actual local memfd statx succeeded with nonzero inode but mount ID 0; existing exact graph refused. Regular-file tuple control is NOT a memfd producer/admission control.",
 "engineeringSolution":"Preserve exact refusal and raw mask/identity observation. Use only independently established actual backing/mount identity; no guessed ID, pathname or digest substitution.",
 "preciseMissingInputOrWork":"Exact nonzero backing mount identity and independent required same-object evidence for the actual anonymous producer on the authorized runtime.",
 "impact":"Positive anonymous SHM/native identity remains unqualified; no source-side waiver or U2 closure.","closed":False})
save("RESIDUAL_DEPENDENCY_MATRIX.json",residual)
save("NEW_ISSUES.json",[
 {"issue":"Missing actor/source/canonical-hold joins at physical effects","location":connections[1:4],
  "resolution":"Connected central authenticated role gate and exact native pre-effect joins","operationalAcceptance":False},
 {"issue":"SHM cleanup sequence was always classified unknown, including known local retirement",
  "location":loc("guardianHoldersA428.node.h","static int r438_shared_locally_retired"),
  "resolution":"Reconcile closed exact descriptor/terminal references, metadata and canonical phase pairs; no capacity credit","operationalAcceptance":False},
 {"issue":"Descriptor generation recorded separately from mapping segment ownership",
  "location":loc("runtimeClosureA28.node.ts","mappingEvidence.observe(e,descriptorEvidence.mappingBinding"),
  "resolution":"Same actual event order, callback-free same-budget snapshot, immutable origin through FD reuse/fork/unmap","operationalAcceptance":False},
 {"issue":"Anonymous memfd mount ID 0","raw":"ownership-stable-cases.stderr",
  "resolution":"REFUSAL PRESERVED; separate regular-file tuple control not promoted to anonymous evidence","operationalAcceptance":False},
 {"issue":"Initial fixture-only compile/path assumptions","raw":["new-native-build-1.stderr","new-mapping-resource-cases-1.stdout"],
  "resolution":"Used actual R39Maximum signature, two-argument holder API and persistence/jsonParser path; no production requirement weakened"},
 {"issue":"Initial new SHM fixture assumed nonzero anonymous mount","raw":["new-native-cases-2.stderr","new-native-cases-3.stderr"],
  "resolution":"Captured actual mount 0; expected refusal retained, distinct real regular-file tuple control tests graph only"}
])
deps={}
for name in ["guardian-stable","ownership-stable"]:
 source=(OUT/(name+".d")).read_text().replace("\\\n"," ").split(":",1)[1]
 paths=shlex.split(source);facts={}
 for n in paths:
  p=Path(n);facts[n]={"sha256":filehash(p),"bytes":p.stat().st_size}
  if not p.is_absolute():put("build-inputs/"+n,p.read_bytes())
 deps[name]={"binary":name,"sha256":filehash(OUT/name),"dependencies":facts}
save("CURRENT_BUILD_INPUTS.json",deps)
save("TOOLCHAIN_IDENTITY.json",{name:{"path":shutil.which(name),"resolved":str(Path(shutil.which(name)).resolve()),
 "sha256":filehash(Path(shutil.which(name)).resolve())} for name in ["cc","node","python3"]})
save("TEST_RESULT_CLASSIFICATION.json",{
 "newMappingControls":{"passed":6,"raw":"new-mapping-resource-cases-1.stdout",
  "note":"Six unchanged new mapping cases retain their passing receipt; seventh initial loader failure preserved and corrected separately. Not accepted historical suites."},
 "newPopulatedConsumer":{"passed":1,"raw":"resource-stable-cases.stdout","sites":130,"currentSourceInputs":27},
 "nativeControls":{"raw":"ownership-stable-cases.stdout","namedControls":6,
  "scope":"Controlled native table joins + real file/FD close/refusal + actual anonymous mount refusal + distinct regular-file metadata tuple control. NOT production authentication/SHM qualification."},
 "currentBuilds":{"guardian":"guardian-stable-build.receipt.json","nativeControl":"ownership-stable-build.receipt.json",
  "typescript":"typescript-stable.json","diagnostics":0,"diffCheck":"diff-check-stable.receipt.json"},
 "failedAttemptsPreserved":True,"accepted86QueryOrOldSuitesRerun":False,
 "qualification":False,"U2":"OPEN","U3":"INACTIVE","U4":"INACTIVE"})
save("PRESERVATION.json",{
 "head":ENTRY,"parent":PARENT,"tree":a["head_tree"],"branch":a["branch"],"indexSHA256":a["index_sha256"],
 "headTreeBranchIndexRefsHistoryFlagsStagedBytesUnchanged":True,
 "sourceFilesAtEntry":len(before),"sourceFilesAtDelivery":len(after),"changedFiles":changed,"added":added,
 "allOtherEligibleSourceFilesByteIdentical":True,"deletedSourceFiles":[],
 "noStageCommitPushMergeResetRestoreFetch":True,"noApplicationWorkflowRestart":True,
 "noMigrationDeploymentProviderR2LiveDatabaseOrHostedCI":True,
 "noGuardianOwnerProductionInspectionOrSQLiteOpen":True,
 "preservedPriorPackage":{"path":str(prior),"bytes":prior.stat().st_size,"sha256":filehash(prior)},
 "priorPackageRetainedVerbatimNotRenestedToAvoidDuplicating100MB":True,
 "notRerun":["accepted86QuerySuite","acceptedOwnerRead/MAIN/Backup suites","allocator/preinit investigation","historical suites","U2/U3/U4 acceptance"]})
# Actual retained evidence, not just a reference, for accepted unchanged paths.
for n in ["CATEGORY_LIFECYCLE_MATRIX.json","PRODUCTION_CONNECTION_MATRIX.json",
          "RESOURCE_MATRIX.json","RESIDUAL_DEPENDENCY_MATRIX.json","TEST_RESULT_CLASSIFICATION.json",
          "PRESERVATION.json","REPORT.md","physical-86-current.stdout","native-read-payload.stdout",
          "session-identities.stdout","typescript-current.json"]:
 if (old/n).is_file():put("retained-accepted-evidence/"+n,(old/n).read_bytes())
put("DIRECTIVE.txt",Path("attached_assets/Pasted-OWNER-DIRECTIVE-CONTINUOUS-CONSTRUCTION-Continue-RAHAL-_1795983258320.txt").read_bytes())
save("GATES.json",{"U1":"CLOSED","U2":"OPEN","U3":"INACTIVE","U4":"INACTIVE",
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacity":"NOT_RESERVED",
 "accountingComplete":False,"operationalGuardOracleApproval":"NOT_ISSUED","wholeUnitAcceptanceRun":False})
summary=read("TEST_RESULT_CLASSIFICATION.json")
report=f"""# U2 canonical ownership, mapping and terminal construction

## Exact entry and preservation
Entry {ENTRY}; parent {PARENT}. Current branch `{a['branch']}`, tree and index unchanged.
Exact source equality with the accepted complete 4,842-file delivery was independently verified before editing.
{len(changed)} changed files (8 production, 2 new maintained tests); {len(added)} added files.
{len(after)} complete eligible source files are included, not just manifests or patches.
All other eligible source bytes, frozen headers/SQL/Guard definitions, Health V9/V2, Task 8, APIs/mobile, workflows and pins stayed unchanged.
No Git write, hosted CI, application restart, SQLite open, Guardian/Owner launch, provider call, migration or deployment.

## Production implementation
1. Existing native Guardian dispatch now resolves the exact actual authenticated launch role/session/PID/start BEFORE BIND, creator, SHM, observation and other RPC effects.
2. Actual physical I/O and issuance resolve native object pointers only through the existing pools, source plan/category/token/hash/max, namespace, canonical R39 hold and exact current reference. Existing R39 preventive effect gates are retained.
3. Existing all-holder view joins actual parent counts, child reservations, MAIN/SHM lineage, canonical charges and reference journal certainty. No new holder registry/terminal authority.
4. SHM local closure requires descriptor consumption, terminal graph and exact metadata/canonical phase pair. LOCAL_RETIRED/HELD is not RELEASED/DESTROYED. Neither a close nor this predicate credits resources.
5. Actual event collection runs descriptor observation before Mapping and supplies the syscall-entry generation/origin. Mapping captures that context via its existing callback-free shared budget. FD reuse cannot overwrite old mapping ownership; fork/unmap retains independent child segments. Missing lineage or device mismatch does not enter trusted segments.
6. Existing resource consumer now exposes caller/actor/role/category/phase/multiplicity/lifetime/issuer joins over the same 130 semantic sites, with 25 retained + 2 new source dependencies. No historical inventory regenerated; no process-global maxima or non-native role grants invented.

## Current-input validation
Current strict Guardian and new native-control builds passed. Current TypeScript: zero diagnostics.
Six new unchanged mapping controls passed, plus the current populated 130-site resource consumer. Six named native controls include an expected REAL anonymous mount refusal. See raw outputs and classification; none is production admission/acceptance.
The initial fixture compile/signature/path failures and the failed nonzero-memfd-mount assumption remain in full raw logs. They were not erased or changed into unsupported PASS claims.
Actual memfd statx returned mount ID 0 (mask/inode retained). Production still refuses. A SEPARATE regular-file tuple control checks only the local graph predicate, not a replacement anonymous producer.
Accepted Reader/86-query/Owner/Backup/session batches and allocator/preinit study were not rerun. Their retained evidence is marked historical, not current qualification.

## Exact remaining impact
R3 whole-engine physical accounting, role grants, allocator internals/overlaps and global multiplicity are not proved by semantic classification. Positive Owner/core/runtime authority and exact all-holder COW/mapping identity remain governed and unqualified.
Authenticated external reservation/release and operational Guard Oracle approval are not invented. The prior eight residual dependencies plus the new anonymous mount observation are fully populated with exact source locations and missing inputs in RESIDUAL_DEPENDENCY_MATRIX.json.
Current native per-effect joins are source progress, not proof all 130 sites possess a runtime reservation. Post-trace/fixture consumers do not become admitted actors.
No claim that all remaining U2 engineering or physical qualification is complete.

## Contents and integrity
Complete current source; ten changed source files; full incremental/cumulative unified diffs; original before-images; hashes; exact source/binary/toolchain/dependency bindings; raw success/failure receipts; populated resource/category/connection/residual matrices.
Every diff is reconstructed in memory against original bytes and checked against delivered source. Every ZIP member is CRC/SHA-256 verified. No git apply/index was used.
The previous complete 100 MB ZIP is retained byte-identically in the workspace and its exact hash is recorded; it is not recursively nested again. Actual retained accepted receipts are included. No historical evidence was deleted.

U1=CLOSED; U2=OPEN; U3/U4=INACTIVE; admission=CLOSED; materialization=REFUSED; capacity=NOT_RESERVED; accounting incomplete.
"""
put("REPORT.md",report.encode())
archive=OUT/"RAHAL_P2.12_U2_OWNERSHIP_JOIN_SOURCE_AND_CHANGE_PACKAGE.zip"
members={}
def add(z,path,name):
 assert name not in members,name
 data=Path(path).read_bytes();z.writestr(name,data)
 members[name]={"bytes":len(data),"sha256":digest(data)}
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6,strict_timestamps=False) as z:
 for n in sorted(after):add(z,n,"complete-source/"+n)
 for path in sorted(OUT.rglob("*")):
  if not path.is_file() or path==archive or path.name in {"package.stdout","package.stderr","DELIVERY.json"}:continue
  if "__pycache__" in path.parts:continue
  add(z,path,"evidence/"+str(path.relative_to(OUT)))
 z.writestr("MEMBER_SHA256.json",json.dumps(members,sort_keys=True,indent=2))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for n,facts in members.items():
  data=z.read(n);assert len(data)==facts["bytes"] and digest(data)==facts["sha256"],n
delivery={"file":str(archive),"bytes":archive.stat().st_size,"sha256":filehash(archive),
 "completeSourceFiles":len(after),"changedSourceFiles":len(changed),"productionChanged":8,
 "addedFiles":len(added),"cumulativeChanged":len(cv),"members":len(members)+1,
 "memberCRCAndSHA256Verified":True,"head":ENTRY,"parent":PARENT,"U2":"OPEN"}
save("DELIVERY.json",delivery);print(json.dumps(delivery,indent=2))
