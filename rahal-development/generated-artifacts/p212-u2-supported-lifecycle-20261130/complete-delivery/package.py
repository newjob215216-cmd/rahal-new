"""Consolidated real source/evidence; Git reads only, no source restoration."""
from pathlib import Path
import ast,json,hashlib,subprocess,re,zipfile,shlex,os
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
ENTRY="b8260ec48027ad7460ed4f5bd57b034719c18ff9"
PARENT="496f787d6dafecbd7cff581f396ab7b5dbbe4bee"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
P="artifacts/rahal/lib/rawEvidence/persistence/"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
helper=ast.parse(Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py").read_text())
for node in helper.body:
 if isinstance(node,ast.FunctionDef) and node.name in {"digest","filehash","read","put","save","git","diff","reconstruct"}:
  exec(compile(ast.Module(body=[node],type_ignores=[]),"<retained-read-only-functions>","exec"))
before=read("before-source-manifest.json")["files"];after=read("delivery-source-manifest.json")["files"]
b=read("before-identity.json");a=read("delivery-identity.json")
assert b["head_commit"]==a["head_commit"]==ENTRY and b["parent"]==a["parent"]==PARENT
for key in ["branch","head_tree","index_sha256","repository_root"]:assert b[key]==a[key],key
for name in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+name)).read_bytes()==(OUT/("delivery-"+name)).read_bytes(),name
assert not (OUT/"before-staged.diff").read_bytes()
prior=Path("generated-artifacts/p212-u2-local-boundaries-20261130")
assert before==json.loads((prior/"delivery-source-manifest.json").read_text())["files"]
prior_zip=prior/"RAHAL_P2.12_U2_LOCAL_BOUNDARIES_SOURCE_AND_CHANGE_PACKAGE.zip"
assert prior_zip.stat().st_size==96061253 and filehash(prior_zip)=="89e3934ed759674bb2a72beb60c914d863b05b6dfd280042ea484067949b23aa"
changed=sorted(n for n in after if after[n]!=before.get(n));added=sorted(set(after)-set(before))
prod=[P+n for n in ["catalogAllocationProof.node.ts","catalogReaderA28.node.c","connectionHostA29.node.c",
 "guardianHoldersA428.node.h","guardianTerminalBoundary.node.h","guardianTerminalContract.node.h",
 "localStorageA40.node.h","mappingEvidenceA33.node.ts","nativeResourceBoundary.node.h","nativeResourceContract.node.h",
 "productionBackupA426.node.h","resourceCatalogProofA34.node.ts","runtimeAllocationProof.node.ts",
 "runtimeObserverBudget.node.ts","sourcePolicyA40.node.h","trustedCoreSupplier.node.h"]]
tests=[P+"resourceProofA33.node.test.ts"]+["scripts/p212/"+n for n in [
 "local-core-boundary.test.c","local-terminal-boundary.test.c","resource-callback-custody.test.c",
 "storage-authority-continuity.test.c","supplier-contract-link.test.cpp",
 "supported-lifecycle.test.mjs","supported-sqlite-lifecycle.fixture.c"]]
assert set(changed)==set(prod+tests) and len(changed)==24 and len(added)==7
assert set(before)<=set(after)
assert set(git("diff","--name-only",ENTRY).decode().splitlines())==set(changed)-set(added)
for name in after:assert filehash(name)==after[name]["sha256"],name
for name in changed:
 put("changed-source/"+name,Path(name).read_bytes())
 if name not in added:
  data=git("show",ENTRY+":"+name);assert digest(data)==before[name]["sha256"]
  put("before-images/"+name,data);(OUT/"before-images"/name).chmod(0o444)
save("before-images/ABSENT.json",added)
increment=diff(ENTRY);cumulative=diff(BASE)
put("INCREMENTAL_FULL.diff",increment);put("CUMULATIVE_FULL.diff",cumulative)
iv=reconstruct(increment,lambda n:b"" if n in added else (OUT/"before-images"/n).read_bytes())
cv=reconstruct(cumulative,lambda n:git("show",BASE+":"+n,allowed=(0,128)))
existed=set(git("ls-tree","-r","--name-only",BASE,"--",*cv).decode().splitlines())
for name in existed:
 put("before-cumulative/"+name,git("show",BASE+":"+name));(OUT/"before-cumulative"/name).chmod(0o444)
save("before-cumulative/ABSENT.json",sorted(set(cv)-existed))
save("DIFF_RECONSTRUCTION.json",{"method":"Independent in-memory exact byte reconstruction, not Git apply/index",
 "incremental":iv,"cumulative":cv})
save("CHANGED_FILES.json",[{"path":n,"role":"PRODUCTION" if n in prod else "TEST",
 "status":"ADDED" if n in added else "MODIFIED","before":before.get(n),"after":after[n]} for n in changed])
def loc(path,needle=None):
 if not path.startswith(P):path=P+path
 assert path in after,path
 result={"path":path,"sha256":after[path]["sha256"]}
 if needle:
  lines=[i+1 for i,s in enumerate(Path(path).read_text().splitlines()) if needle in s]
  assert lines,(path,needle);result.update(lines=lines,text=needle)
 return result
replacements={"h->module->supplier->operation":"h->module->supplierContract.operation",
 "if(!supplier||supplier->abi":"if(terminal_unknown439||!supplier||supplier->abi"}
def refresh(value):
 if isinstance(value,list):return [refresh(v) for v in value]
 if not isinstance(value,dict):return value
 out={k:refresh(v) for k,v in value.items()}
 if "path" in out and out["path"] in after and "sha256" in out:
  out["sha256"]=after[out["path"]]["sha256"]
  if "text" in out:
   out["text"]=replacements.get(out["text"],out["text"])
   lines=[i+1 for i,s in enumerate(Path(out["path"]).read_text().splitlines()) if out["text"] in s]
   assert lines,(out["path"],out["text"]);out["lines"]=lines
 return out
connections=refresh(json.loads((prior/"PRODUCTION_CONNECTION_MATRIX.json").read_text()))
for component,file,needle,detail in [
 ("Core immutable native contract","connectionHostA29.node.c","custodyContract","Original connection/operation capabilities and immutable supplier callbacks survive mutable-view retargeting; null/reentry refuse before effects."),
 ("Public same-engine supplier ABI","nativeResourceContract.node.h","R439ResourceBinding","Standalone unchanged ABI 439; no private Reader/Guardian state required to compile a governed implementation."),
 ("Public terminal supplier ABI","guardianTerminalContract.node.h","R439_TERMINAL_ABI","ABI 440/size, five directory views and existing-control graph hash; old ABI refuses."),
 ("Exact non-destructive terminal image","guardianTerminalBoundary.node.h","r439_control_graph","Existing controls only, including bootstrap/recovery/refusal/metadata/Source; no second ledger, destructive side effect or kernel-proof claim."),
 ("Storage context continuity","localStorageA40.node.h","r40_same_operation_context","Issuer, namespace, journal capability, metadata permission and parent identity checked after callbacks; original issuer quarantined; changed scope cannot reach next effect."),
 ("Actual Backup stepping","productionBackupA426.node.h","r426_step426","Actual same-engine evaluation/retirement; swallowed SQL callback reentry poisons outer operation; previous evaluation error is not a fictitious second finalize failure."),
 ("Actual terminal callback reentry","productionBackupA426.node.h","static int r426_terminal426","Exact nonzero scope and immutable local state bracket the native terminal call; recursive call cannot certify release."),
 ("Fixed native payload copy","catalogReaderA28.node.c","sizeof(resource_contract439)","Known Reader payload includes immutable native binding copy; whole-engine/allocator overhead remains UNKNOWN."),
 ("Observer family sticky reentry","runtimeObserverBudget.node.ts","root.#poisoned=true","Nested work rejection poisons shared family even if swallowed; logical ceiling, NOT native R39 authority."),
 ("MM history identity","mappingEvidenceA33.node.ts","conflicting-kernel-pin-retained","Failed mmap evidence retained; duplicate pin cannot overwrite first backing; private fork cannot reuse historical MM identity."),
]:
 connections.append({"component":component,"source":loc(file,needle),"implementation":detail,"qualified":False})
save("PRODUCTION_CONNECTION_MATRIX.json",connections)
current=read("current-resource-and-catalog-final.json");sites=current["model"]["sites"]
assert len(sites)==130 and [s["site"] for s in sites]==[s["site"] for s in json.loads((prior/"RESOURCE_MATRIX.json").read_text())["sites"]]
assert len(current["proof"]["memory"]["terms"])==28
save("RESOURCE_MATRIX.json",{"sites":sites,"populatedConsumer":current["proof"],
 "sourceInputs":len(current["populatedSourceGroups"]["runtime"]),
 "catalogInputs":len(current["populatedSourceGroups"]["catalog"]),
 "payloadInputs":len(current["populatedSourceGroups"]["payload"]),
 "currentNativeDependencies":current["currentNativeBinding"],"semanticIdsPreserved":True,
 "physicalAccountingComplete":False,"allocationApproved":False})
terms=refresh(json.loads((prior/"RESOURCE_28_TERM_MATRIX.json").read_text()))
for term in terms:
 term["connections"]=connections
 term["boundedNativeFacts"]="BOUNDED_NATIVE_IMAGE_FACTS.json; fixed image/stack facts, NOT a whole-engine maximum or added ledger"
save("RESOURCE_28_TERM_MATRIX.json",terms)
categories=refresh(json.loads((prior/"CATEGORY_LIFECYCLE_MATRIX.json").read_text()))
assert [c["categoryId"] for c in categories]==list(range(10))
for c in categories:
 c["thisWaveControl"]="Actual MAIN producer: 12 issuer/namespace/journal/metadata/reference callback continuity controls. Shared actual producer/destructor code compiled for every admitted category. No dummy category producer."
 c["currentLocalEffect"]="Stable operation authority before each subsequent create/allocate/destructive effect and before returning an object; journal sequence/phase may legitimately advance."
 c["sourceScope"]="CURRENT_SOURCE_CHECKED_NOT_CATEGORY_ACCEPTANCE"
 c["contextJoin"]=loc("localStorageA40.node.h","r40_same_operation_context")
 if c["category"] in ["WorkerFiles","Other"]:c["currentLocalEffect"]="No legitimate producer invented. Existing canonical source/category denial retained."
 if c["category"]=="Registry":c["currentLocalEffect"]="Existing partition of the same paired control journals; no extra file or double charge. Root final-settlement representation NOT invented."
save("CATEGORY_LIFECYCLE_MATRIX.json",categories)
residual=refresh(json.loads((prior/"RESIDUAL_DEPENDENCY_MATRIX.json").read_text()))
updates={
 "R3-WHOLE-ENGINE":("Stable 130/28 source joins refreshed, exact compiler dependency inputs and fixed native globals/frames captured; conditional native and logical checks distinguished.",
  "Native R39 role/scope suppliers and real finite whole-engine profile are required to finish all actor-global joins. Logical observer limits are NOT such a supplier."),
 "OWNER-NATIVE":("Null authorizer guarded; immutable original capabilities and supplier vtable, acquisition/retirement mutation and swallowed-reentry refusal connected to actual Host. C/C++ strong unmangled refusing test symbols verified separately.",
  "Actual governed factory implementation/link object and approval/provenance remain missing; implementation of that backend is contingent local/native integration, not a weak declaration declared complete."),
 "SQLITE-SUPPLIER":("Public unchanged ABI extracted; callback table/original binding pinned; recursion poisons outer operations; actual Reader known payload accounts for the copy; owned real SQLite checks passed.",
  "Actual resource-supplier backend and exact engine/original/actor/role/session/R39 trust records remain missing. Backend cannot be replaced by test callbacks."),
 "SQLITE-PREINIT":("Supported ownership, prepare/step/finalize, Backup interruption/copy and non-retried BUSY cleanup exercised on owned files. Unsupported pre-init investigation NOT repeated.",
  "No permitted supported global pre-init allocator handoff is supplied. No hidden/private engine manipulation added."),
 "RUNTIME-MAPPING-COW":("Exact existing root/control/cold-recovery graph and five directory tuples bind ABI 440; equal-count mutation/reentry refuse; failed mmap, duplicate pin and historical MM reuse handled; backing mismatch retained.",
  "Actual independent terminal-supplier implementation and governed post-reap MM/OFD/COW/backing evidence remain required; not supplied by the query hash."),
 "PROVIDER":("Accepted provider transport, intent/recovery/receipt custody preserved and inspected; no live calls, new remote claims or fabricated receipts.",
  "Concrete authenticated Replit reservation/release/lookup contract, canonical signed bytes/algorithm/trust roots and dimensional/lifetime guarantees are still missing."),
 "ROOT-BOOTSTRAP-SETTLEMENT":("Non-destructive native query and callback continuity now include exact roots, checkpoints, control/refusal/recovery images and retained ownership. Frozen layouts unchanged. One precise decision record supplied.",
  "Final durable writer/replay/settlement/destructor source is deferred pending the explicitly missing Owner representation/custody/ordering decision. This is NOT external-only or locally complete settlement."),
 "TEN-CATEGORY":("All ten canonical rows retained, no invented WorkerFiles/Other producer. Actual shared storage implementation now validates unchanged issuer/namespace/journal/permission before further effects or success.",
  "Existing producer activation still needs genuine native/provider/metadata authority and category qualification. No currently legitimate WorkerFiles/Other producer is supplied."),
 "PHYSICAL-CATALOG":("Actual retained-schema partial catalog statement finalized on owned file; real two-handle copy preserved exact catalog and borrowed WAL snapshot. Missing native resource supplier still refuses production.",
  "Positive trusted Inspector/Owner, approved operational Guard Oracle and frozen-runtime physical catalog acceptance remain unavailable."),
 "ANONYMOUS-MOUNT-IDENTITY":("Existing exact device/inode/mount mismatch refusal preserved; changed mapping tests keep original and conflicting identities separate. No UFFD/device reprobe.",
  "Exact kernel-backed same-object identity and actual qualified supplier are still required; software equality/hash is not the missing evidence."),
 "FINAL-U2":("Strict affected builds, strict TypeScript, changed-path controls and populated current matrices completed. Failures retained/classified, not hidden.",
  "Genuine predecessor authority/physical evidence and mandatory integrated U2 acceptance plus independent review remain. Focused local passes do NOT close U2."),
}
assert len(residual)==len(updates)==11
for r in residual:
 r["A_localImplementation"],r["A_deferredOrUnavailableWork"]=updates[r["id"]]
 r["B_exactMissingInputOrActivationBoundary"]=updates[r["id"]][1]+" "+r["B_exactMissingInputOrActivationBoundary"]
 r["closed"]=False
 r["externalOnlyCertified"]=r["id"]=="PROVIDER"
 r["localCompletionCertified"]=False
 if r["id"]=="ROOT-BOOTSTRAP-SETTLEMENT":r["decisionRecord"]="OWNER_DECISION_REQUIRED_ROOT_SETTLEMENT.md"
save("RESIDUAL_DEPENDENCY_MATRIX.json",residual)
save("PHASE_MATRIX.json",[{"phase":i+1,"component":r["id"],"localSourceDisposition":r["A_localImplementation"],
 "deferredImplementation":r["A_deferredOrUnavailableWork"],"exactBoundary":r["source"],
 "remainingInput":r["B_exactMissingInputOrActivationBoundary"],"acceptance":"NOT_CLOSED","activation":False}
 for i,r in enumerate(residual)])
prevention=[]
for site in sites:
 src=site["producer"];owner=site["ownership"];authority=owner["nativeGrowthAuthority"]
 prevention.append({"site":site["site"],"source":src,"actor":site["owningActor"],"categories":site["a22Categories"],
  "actualCaller":owner["actualCaller"],"existingReservation":owner["existingReservation"],
  "nativeGrowthAuthority":authority,"localChecks":current["model"]["localEnforcement"],
  "scope":"Conditional existing-native-R39 effect boundary" if authority!="NOT_ISSUED" else "Bounded source/logical checks; native role/global scope not issued",
  "cleanupRetainers":site["cleanupRetainers"],"overlap":site["overlap"],
  "actualPhysicalReservationProved":False,"admitted":False})
save("PRODUCER_PREVENTION_MATRIX.json",prevention)
failure=[]
for path in sorted(OUT.glob("*.receipt.json")):
 record=json.loads(path.read_text())
 if record["exit"]!=0:
  name=record["name"]
  kind=("EXPECTED_WRONG_ABI_SIGNATURE_REFUSAL" if name=="wrong-supplier-signature" else
   "TEST_EXPECTATION_PRESERVED_SPECIFIC_SUPPLIER_ERROR" if name=="resource-check-connected" else
   "MAINTAINED_FIXTURE_MISSING_OWNED_FD_LINEAGE" if name=="mapping-dependent-current" else
   "COMPONENT_RUNNER_ARGUMENT_MISSING_BEFORE_FILESYSTEM_EFFECTS" if name=="storage-check-closure" else
   "FOCUSED_CONTROL_BUILD_ERROR_CORRECTED")
  failure.append({"receipt":path.name,"classification":kind,"original":record,"erased":False})
failure.extend([
 {"receipt":"runner-launch-failure.json","classification":"RUNNER_FAILED_BEFORE_SUBPROCESS","rawSubprocessReceipt":False,
  "disclosure":"Verbatim observed exception transcribed; not falsely labelled a raw subprocess log. No test ran."},
 {"receipt":"static-audit.stderr","classification":"EVIDENCE_COMPARISON_ASSUMED_IDENTICAL_COMMENTS",
  "correction":"Compare complete C declaration tokens; fields/prototypes unchanged; comments differ only. Raw failure retained."},
 {"receipt":"package-final.stderr","classification":"EVIDENCE_SOURCE_LOCATOR_ERROR",
  "correction":"Terminal ABI guard now checks sticky uncertainty first; locator updated to the actual complete current guard. No source/test rerun or gate change."},
 {"receipt":"final-static.stderr","classification":"IMMUTABLE_METADATA_RECEIPT_NAME_COLLISION",
  "correction":"Earlier symbol output retained unchanged; current-generation metadata written with a distinct closure prefix. No production execution or tests repeated."}])
save("FAILED_ATTEMPTS.json",failure)
preserved={n:before[n] for n in before if n not in changed}
assert all(after[n]==facts for n,facts in preserved.items())
save("PRESERVATION.json",{"head":ENTRY,"parent":PARENT,"branch":a["branch"],"headTree":a["head_tree"],
 "indexSHA256":a["index_sha256"],"refsGraphIndexFlagsAndStagedBytesUnchanged":True,
 "entryEligibleFiles":len(before),"finalEligibleFiles":len(after),"unchangedEntrySourceFiles":len(preserved),
 "changedProductionFiles":len(prod),"changedTestFiles":len(tests),"addedFiles":len(added),
 "preservedPriorArchive":{"path":str(prior_zip),"bytes":prior_zip.stat().st_size,"sha256":filehash(prior_zip)},
 "allOutsideAllowlistBytesAndModesUnchanged":True,"noGitWrites":True,"noRemoteRequests":True,
 "noGuardianOwnerInspectorLaunch":True,"noApplicationRestart":True,"noHostedCI":True,
 "noProviderR2LiveDatabaseMigrationDeployment":True,"U1":"CLOSED","U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED",
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacity":"NOT_RESERVED","accountingComplete":False})
with zipfile.ZipFile("attached_assets/0_RAHAL_Two_Approved_Decision_Documents_1795873226637.zip") as z:
 for name in z.namelist():
  if name.endswith((".md",".txt")):put("authority/approved-decisions/"+name,z.read(name))
proposal=Path("attached_assets/Pasted--RAHAL-P2-12-U2-Owner-Decision-Record-Terminal-Settleme_1795725614957.txt")
put("authority/terminal-settlement-PROPOSED.txt",proposal.read_bytes())
put("authority/governing-successor.md",Path("docs/authority/RAHAL_P2_12_OWNER_AUTHORITY_SUCCESSOR_v1.0.md").read_bytes())
active_directive="attached_assets/Pasted-OWNER-MASTER-EXECUTION-ORDER-PROJECT-RAHAL-P2-12-U2-OBJ_1795996157450.txt"
save("AUTHORITY_RECONCILIATION.json",{"activeDirective":{"path":active_directive,"sha256":filehash(active_directive)},
 "governingSuccessorSHA256":filehash("docs/authority/RAHAL_P2_12_OWNER_AUTHORITY_SUCCESSOR_v1.0.md"),
 "approvedDecisionArchiveSHA256":filehash("attached_assets/0_RAHAL_Two_Approved_Decision_Documents_1795873226637.zip"),
 "proposedTerminalText":{"path":str(proposal),"sha256":filehash(proposal),"approved":False},
 "finding":"Approved Genesis/Recovery/Current Head continuity authority does not select final root settlement representation/custody/order. Active master explicitly requires a decision if absent. Existing TSEJ draft remains PROPOSED; no approval inferred.",
 "newDecisionRecord":"OWNER_DECISION_REQUIRED_ROOT_SETTLEMENT.md","newOperationalAuthorityCreated":False})
for path in sorted(prior.rglob("*")):
 if not path.is_file() or path.suffix not in {".json",".stdout",".stderr",".md",".diff",".patch"}:continue
 if any(x in path.parts for x in ["before-images","before-cumulative","__pycache__"]):continue
 put("retained-accepted-evidence/"+str(path.relative_to(prior)),path.read_bytes())
put("REPORT.md",(OUT/"REPORT_DRAFT.md").read_bytes())
archive=OUT/"RAHAL_P2.12_U2_SUPPORTED_LIFECYCLE_SOURCE_AND_CHANGE_PACKAGE.zip"
members={}
def add(z,path,name):
 assert name not in members,name
 data=Path(path).read_bytes();z.writestr(name,data);members[name]={"bytes":len(data),"sha256":digest(data)}
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6,strict_timestamps=False) as z:
 for name in sorted(after):add(z,name,"complete-source/"+name)
 for image in read("CURRENT_BUILD_INPUTS.json"):
  for row in image["dependencies"]:
   n=row["path"]
   if n in after or str(Path(n).resolve()).startswith(str(OUT)):continue
   target="build-inputs/"+n.lstrip("/")
   if target not in members:add(z,n,target)
 for path in sorted(OUT.rglob("*")):
  if not path.is_file() or path==archive or path.name in {"package-complete.stdout","package-complete.stderr","DELIVERY.json"} or "__pycache__" in path.parts:continue
  add(z,path,"evidence/"+str(path.relative_to(OUT)))
 z.writestr("MEMBER_SHA256.json",json.dumps(members,sort_keys=True,indent=2))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for name,facts in members.items():
  data=z.read(name);assert len(data)==facts["bytes"] and digest(data)==facts["sha256"],name
delivery={"file":str(archive),"bytes":archive.stat().st_size,"sha256":filehash(archive),
 "completeSourceFiles":len(after),"changedSourceFiles":len(changed),"productionChanged":len(prod),
 "testFilesChanged":len(tests),"addedFiles":len(added),"cumulativeChanged":len(cv),"members":len(members)+1,
 "everyMemberCRCAndSHA256Verified":True,"head":ENTRY,"parent":PARENT,"branch":a["branch"],
 "unconditionalAllLocalCompletionCertified":False,"U2":"OPEN"}
save("DELIVERY.json",delivery);print(json.dumps(delivery,indent=2))
