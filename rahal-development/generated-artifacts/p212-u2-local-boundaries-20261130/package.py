"""Actual source, before-images, complete diffs and raw receipts. Read-only Git."""
from pathlib import Path
import ast,json,hashlib,subprocess,re,zipfile,shlex
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
ENTRY="496f787d6dafecbd7cff581f396ab7b5dbbe4bee"
PARENT="6af307a68de1b1517e25660ed97b7e6a47acf779"
BASE="b67ce9af78cfbdd0c2965334c04129eee22c10cf"
P="artifacts/rahal/lib/rawEvidence/persistence/"
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
helper=ast.parse(Path("generated-artifacts/p212-u2-production-continuation-20261129/package.py").read_text())
for f in helper.body:
 if isinstance(f,ast.FunctionDef) and f.name in {"digest","filehash","read","put","save","git","diff","reconstruct"}:
  exec(compile(ast.Module(body=[f],type_ignores=[]),"<retained-read-only-functions>","exec"))
before=read("before-source-manifest.json")["files"];after=read("delivery-source-manifest.json")["files"]
b=read("before-identity.json");a=read("delivery-identity.json")
assert a["head_commit"]==b["head_commit"]==ENTRY and a["parent"]==b["parent"]==PARENT
for key in ["head_tree","branch","index_sha256","repository_root"]:assert a[key]==b[key],key
for name in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff"]:
 assert (OUT/("before-"+name)).read_bytes()==(OUT/("delivery-"+name)).read_bytes(),name
assert not (OUT/"before-staged.diff").read_bytes()
prior=Path("generated-artifacts/p212-u2-producer-completion-20261130")
assert before==json.loads((prior/"delivery-source-manifest.json").read_text())["files"]
prior_zip=prior/"RAHAL_P2.12_U2_PRODUCER_COMPLETION_SOURCE_AND_CHANGE_PACKAGE.zip"
assert prior_zip.stat().st_size==93473105
assert filehash(prior_zip)=="59d17aabec9e70306d41016e17d7cc0dd2ecfadba2c35362beacbe7b48693e17"
prod=["catalogAllocationProof.node.ts","catalogReaderA28.node.c","connectionHostA29.node.c",
 "guardianHoldersA428.node.h","inspectionGuardianA27.node.c","lifecycleControllerWave4.node.h",
 "localMetadataA422.node.h","localStorageA40.node.h","mappingEvidenceA33.node.ts",
 "ownedReadStatement.node.ts","privateConnectionA29.node.ts","productionBackupA426.node.h",
 "resourceOwnership.node.ts","runtimeAllocationProof.node.ts","sourcePolicyA40.node.h",
 "guardianTerminalBoundary.node.h","nativeResourceBoundary.node.h","trustedCoreSupplier.node.h",
 "resourceCatalogProofA34.node.ts"]
tests=["owned-execution-lifetimes.test.mjs","remaining-producer-connections.test.mjs",
 "local-boundaries.test.mjs","local-category-root.test.c","local-core-boundary.test.c",
 "local-resource-boundary-fixture.c","local-terminal-boundary.test.c"]
changed=sorted(n for n in after if after[n]!=before.get(n));added=[n for n in changed if n not in before]
assert set(changed)=={P+n for n in prod}|{"scripts/p212/"+n for n in tests}
assert len(changed)==26 and len(added)==8 and set(before)<=set(after)
assert set(git("diff","--name-only",ENTRY).decode().splitlines())==set(changed)-set(added)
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
 path=P+file;text=Path(path).read_text()
 lines=[i+1 for i,s in enumerate(text.splitlines()) if needle in s]
 assert lines,(file,needle)
 return {"path":path,"sha256":after[path]["sha256"],"lines":lines,"text":needle}
spec=[
 ("Native Core contract","trustedCoreSupplier.node.h","r29_operation_valid","Native-only immutable role/source/session/runtime/engine/R39 capability, actual object identity observation, bounded plan/action schedule; no JS installer or sqlite3* inference."),
 ("Actual native prepare","connectionHostA29.node.c","h->module->supplier->operation","Actual native prepare obtains and authenticates the governed operation; rejected/partial acquisition remains retained UNKNOWN."),
 ("Actual native execution","connectionHostA29.node.c","static napi_value step29(","One-shot statement identity and native effect admission precede actual JS get/all/run; successful completion requires issued step."),
 ("Actual read caller","ownedReadStatement.node.ts","native.step(handle,statement!)","Before evaluation, not after it; finalization still precedes native reference retirement; failed native observation quarantines independently."),
 ("Actual mutation caller","privateConnectionA29.node.ts","native.step(handle,statement)","Private mutation invocation uses the actual native boundary; no U3 compiler, token prerequisites or application gate is enabled."),
 ("Native cleanup","connectionHostA29.node.c","retire_connection","Existing native custody remains through local connection retirement; callback acknowledgement is NOT physical release."),
 ("Same-engine resource adapter","nativeResourceBoundary.node.h","static inline int r439_effect","Existing native R39 binding, exact engine/role/original grant, explicit unknown physical cost, no new capacity ledger."),
 ("Actual Reader lifecycle","catalogReaderA28.node.c","static int prepare_statement438","Production prepare, step and results precheck native hold; finalize consumes the actual statement before retirement."),
 ("Actual original association","catalogReaderA28.node.c","!r436_association(db,&original)","Original association checked BEFORE Reader profile/arena/UDF effects, not after a different source could authorize them."),
 ("Actual UDF/profile lifetime","catalogReaderA28.node.c","inspector_native_profile","Native hold before UDF registration/profile; partial installation retains actual destructor lifetimes."),
 ("Actual Backup lifecycle","productionBackupA426.node.h","resourceRequired","Actual production copy/destination/profile/init/step routed through same-engine resource authority; borrowed source distinct; finalize/finish/close retire only locally."),
 ("Pre-create durable return","localStorageA40.node.h","const R40LocalObject intended=*o","Object/plan/root identity checked AFTER durable INTENT and BEFORE O_CREAT. Changed namespace retains previous FD/device/inode/mount and quarantines."),
 ("Shared exact parent observation","localStorageA40.node.h","static inline int r40_parent_identity","One exact pinned parent observation reused at identity/create/namespace retirement; semantic ID retained with actual helper symbol."),
 ("Actual namespace FD retirement","localStorageA40.node.h","static inline int r40_local_retire_root","Live children forbid retirement. Own duplicated FD closes once after local object retirement; borrowed Source FD never closes here; failed close retains ambiguity without retry/refund."),
 ("Actual controller namespace close","inspectionGuardianA27.node.c","r40_local_retire_root(&local40)","Actual release controller closes eligible owned namespace FD before terminal query, without settling provider/root/bootstrap holds."),
 ("Actual namespace holder graph","guardianHoldersA428.node.h","l->rootOwned","Owned directory FD and previous uncertain root join EXISTING holder view, not a second registry."),
 ("Metadata native callback","localMetadataA422.node.h","metadata_pool422={.terminal=","Actual metadata destructor hook is connected to the native witness adapter; no NULL-only dead end or positive issuer."),
 ("Metadata exact witness","guardianTerminalBoundary.node.h","static int r439_metadata_terminal","Exact existing metadata slot/object/canonical hold/checkpoint before and after independent native witness; mutation/foreign slot refuses."),
 ("All-holder native witness","guardianTerminalBoundary.node.h","static int r439_terminal_scope","Actual R428 table view plus exact source manifest/epoch/namespace/resource/reference checkpoint and object backing identity; absent/test supplier refuses."),
 ("Actual lifecycle callback","lifecycleControllerWave4.node.h","uint64_t)=r439_terminal","Existing global controller calls the connected native witness adapter; no local-close-to-release conversion."),
 ("Descriptor exit history","mappingEvidenceA33.node.ts","physicalDescriptorReleaseProved:false","Actor exit retains old descriptor table custody/history; it is not a close acknowledgement."),
 ("Mapping MM custody","mappingEvidenceA33.node.ts","actor-exit-custody-retained","MM actor exit retains custody and history; fork inherits uncertain backing without upgrading trust or changing original generation."),
 ("Original payload consumer","resourceCatalogProofA34.node.ts","currentNativePayloadBinding34","Original resourceProof consumer accepts an independently bound current native source group while preserving historical hashes and payload-only semantics."),
 ("Semantic current producer","runtimeAllocationProof.node.ts","parentIdentityJoin","Same 130 stable IDs; shared parent observation has its actual current producer/callers, no cloned guessed-zero sites."),
]
connections=[{"component":name,"source":loc(file,needle),"implementation":detail,
 "qualified":False} for name,file,needle,detail in spec]
save("PRODUCTION_CONNECTION_MATRIX.json",connections)
resources=read("current-resource-and-catalog.json");sites=resources["model"]["sites"]
old_sites=json.loads((prior/"RESOURCE_MATRIX.json").read_text())["sites"]
assert [s["site"] for s in sites]==[s["site"] for s in old_sites] and len(sites)==130
assert len(resources["proof"]["memory"]["terms"])==28
save("RESOURCE_MATRIX.json",{"sites":sites,"populatedConsumer":resources["proof"],
 "sourceInputs":len(resources["populatedSourceGroups"]["runtime"]),
 "catalogInputs":len(resources["populatedSourceGroups"]["catalog"]),
 "payloadInputs":len(resources["populatedSourceGroups"]["payload"]),
 "currentNativeDependencies":resources["currentNativeBinding"],
 "semanticIdsPreserved":True,"physicalAccountingComplete":False,"allocationApproved":False})
terms=[]
def term_sources(value):
 bindings=[]
 for part in value.split(";"):
  path,_,symbol=part.strip().partition("#")
  if path not in after and not path.startswith(P):path=P+path
  if path in after:
   text=Path(path).read_text()
   item={"path":path,"sha256":after[path]["sha256"],"termSubject":symbol or "whole source"}
   if symbol:
    lines=[i+1 for i,line in enumerate(text.splitlines()) if symbol in line]
    if lines:item["lines"]=lines
    else:item["scope"]="Original semantic subject retained; current file is pinned, not mislabelled as an external binary"
   bindings.append(item)
  else:bindings.append({"subject":part.strip(),"status":"NON_FILE_SUBJECT_NOT_ATTESTED",
   "reason":"No fabricated source/runtime/physical hash"})
 return bindings
for old in json.loads((prior/"RESOURCE_28_TERM_MATRIX.json").read_text()):
 term=old["term"]
 terms.append({"term":term,"classification":old["classification"],
  "currentSource":term_sources(term["source"]),
  "connections":[r for r in connections if any(k in r["component"] for k in ["native","Native","Reader","Backup","MM","Descriptor","payload"])],
  "existingAuthority":"R39 remains sole native issuer; logical observer controls are NOT native/physical reservations",
  "activation":"No actual finite authenticated whole-engine/actor grant installed; unknown allocator/kernel/multiplicity costs are not zero",
  "localBoundIsNotWholeEngineMaximum":True,"globalMultiplicity":None,"productionAllocationApproved":False})
assert len(terms)==28;save("RESOURCE_28_TERM_MATRIX.json",terms)
categories=[]
for old in json.loads((prior/"CATEGORY_LIFECYCLE_MATRIX.json").read_text()):
 file=old["source"]["path"];category=old["category"]
 categories.append({"categoryId":old["categoryId"],"category":category,
  "source":dict(path=file,sha256=after[file]["sha256"]),
  "acceptedHistoricalPath":old["actualPath"],
  "currentLocalEffect":"INTENT/object/plan/parent recheck and exact owned-root retirement" if category in ["MAIN","WAL","SQLiteTemp"] else
    "Independent backing/mapping/alias lifecycle retained; invalid device/mount still refuses" if category=="SHM" else
    "No genuine producer synthesized; existing exact category denial retained" if category in ["WorkerFiles","Other"] else
    "Actual existing metadata/paired-journal/marker writer retained; native metadata terminal adapter connected",
  "currentActorJoin":loc("guardianServiceA415.node.h","!r438_session_role(s,0)"),
  "currentHolderJoin":loc("guardianHoldersA428.node.h","static R428Holders r428_local_holders"),
  "metadataTerminal":loc("guardianTerminalBoundary.node.h","static int r439_metadata_terminal"),
  "namespaceFDJoin":loc("localStorageA40.node.h","r40_local_retire_root"),
  "sourceScope":"MODIFIED_PRODUCER" if file in changed else "BYTE_IDENTICAL_PRODUCER; changed linked controller described separately",
  "thisWaveControl":"Real owned MAIN/WAL create/cleanup/root/INTENT cases" if category in ["MAIN","WAL"] else
    "Strict changed source compilation/static joins; historical suites deliberately not repeated",
  "reservation":"Actual external authenticated reservation UNKNOWN; local charges never stand in for it",
  "remaining":"Actual native role/physical identity, complete all-holder terminal evidence and scoped category acceptance not established",
  "qualified":False,"acceptance":"NOT_ACCEPTED; U2_OPEN"})
assert [r["categoryId"] for r in categories]==list(range(10));save("CATEGORY_LIFECYCLE_MATRIX.json",categories)
residual_specs=[
 ("R3-WHOLE-ENGINE","privateConnectionA29.node.ts","requireWholeInspectionMaterialization29",
  "Supported native call-site adapters and current source joins implemented. Entire all-path/actor/VM physical enforcement is NOT certified by source parsing or these fixtures.",
  "Installed governed native R39 Owner/Inspector/Broker/Worker role holds and a source-bound finite whole-engine profile, including pre-host loader/FD/VM overhead and error/return retainers. No invented maxima.",
  "Unqualified hidden allocator, retained result, native/kernel overhead and actor overlaps across the actual 130 sites/28 terms. A22 remains refused."),
 ("OWNER-NATIVE","connectionHostA29.node.c","TRUSTED_CORE_NATIVE_SUPPLIER_UNAVAILABLE",
  "Unconditional prepare stub replaced by connected typed supplier; immutable source/actor/session/engine/R39 custody, native plan, actual step and local retirement implemented.",
  "Actual LINKED rahal29_governed_supplier implementation with governed trust provenance, native same-engine association and authentic role/Core authority. No JS installer or opaque sqlite3* cast.",
  "No positive module/Owner/Core session. U3 token/compiler prerequisites intentionally remain closed, not rewritten as U2 activation."),
 ("SQLITE-SUPPLIER","nativeResourceBoundary.node.h","if(!rahal439_resource_binding)",
  "Typed exact-engine/resource/original-role adapter connected to actual Reader and production Backup creation/step/result/cleanup, including pre-profile source check.",
  "Actual governed rahal439_resource_binding for this exact pinned engine/image/source/session and existing finite native R39 reservation; no test grant.",
  "Reader/Backup positive activation remains unavailable. Destructor observations retain charges and uncertainty."),
 ("SQLITE-PREINIT","guardianAnchorA413.node.ts","new Database(",
  "Supported owned same-engine statement/result/Backup boundaries implemented. Accepted unsupported public pre-init handoff not re-investigated or replaced.",
  "A documented SUPPORTED handoff on the actual frozen engine and real finite native grant if global pre-init prevention is required. No hidden symbols, alternate engine, shutdown or vendor patch.",
  "Global implicit SQLite allocation prevention remains unqualified; supported API boundaries are not an allocator replacement."),
 ("RUNTIME-MAPPING-COW","guardianTerminalBoundary.node.h","if(!supplier||supplier->abi",
  "Existing native holder/controller/metadata joins and retained MM/descriptor/fork/exec/exit histories implemented; no second registry or exit-as-release.",
  "Actual independent native all-holder/MM/OFD/COW witness via governed rahal439_terminal_supplier, including exact backing/source/image/actor identity and post-reap physical retainers.",
  "No actual all-holder proof, physical COW reclamation or mapping device translation is claimed."),
 ("PROVIDER","providerReservationA40.node.h","UNKNOWN",
  "Existing A432 caller, durable intent and authenticated recovery/release preparation preserved; no local remote capacity invention.",
  "Actual provider identity/endpoints, supported signed reservation/release/lookup contract, canonical signed bytes, algorithm/key/trust-root provenance, dimensions, lease/volume/workspace identities and post-release retrieval guarantees.",
  "No provider request or reservation/release receipt exists from this wave; capacity NOT_RESERVED."),
 ("ROOT-BOOTSTRAP-SETTLEMENT","inspectionGuardianA27.node.c","Bootstrap/journal/refusal/root holds remain",
  "Owned namespace FD local retirement and dynamic metadata witness are connected. Root/bootstrap/journal/refusal canonical holds are intentionally NOT forgiven by the dynamic-object loop.",
  "Establish accepted Owner authority for the durable final settlement representation/order compatible with frozen A402/A403/A418 and separately retained control evidence. The historical TSEJ text is a PROPOSED decision, not authority inferred here.",
  "No claim that full local terminal settlement is complete or external-only. A root/bootstrap destructor cannot be invented from a local close/native Boolean; accepted authority must be reconciled before changing durable semantics."),
 ("TEN-CATEGORY","storageSitesA403.node.h","R39_WORKER_FILES",
  "All ten categories have actual source-bound rows. Genuine supported producer/holder paths retained; no dummy WorkerFiles/Other producer or catch-all admission.",
  "For existing producer activation: exact native role/resource/provider authority and category-specific physical acceptance. Future genuine WorkerFiles/Other producer needs exact canonical source/plan, not just a category label.",
  "Category definitions and compilation are not ten-category acceptance; exact unmatched producer remains refused."),
 ("PHYSICAL-CATALOG","catalogReaderA28.node.c","static void finish(",
  "Actual original Reader payload consumer now populated from current native sources; same-engine ownership/source gates, results and cleanup connected. SQL definitions unchanged.",
  "Genuine trusted Inspector/Owner session, approved operational Guard Oracle and independently reviewed physical catalog evidence under the frozen runtime.",
  "No positive inspection, physical catalog acceptance or Guard approval manufactured."),
 ("ANONYMOUS-MOUNT-IDENTITY","guardianSharedA420.node.h","!o->ino||!o->mount",
  "Existing exact backing identity refusal preserved; no device normalization, UFFD retry or old mount/device probe.",
  "Actual kernel-backed device/inode/mount/mapping proof for the SAME object and qualified native backing supplier.",
  "Existing device/mount disagreement remains REFUSED."),
 ("FINAL-U2","runtimeAllocationProof.node.ts","inventoryComplete:false",
  "Current source/matrices are populated and focused local checks passed, not formal acceptance.",
  "All predecessor evidence/authority and genuine stable-source mandatory integrated U2 acceptance with independent review. U3/U4 require accepted predecessor closure.",
  "U2 OPEN; U3/U4 NOT ACTIVATED. Entire local campaign completion NOT certified."),
]
residual=[{"id":ident,"source":loc(file,needle),"A_localImplementation":local,
 "B_exactMissingInputOrActivationBoundary":missing,"C_remainingImpact":impact,
 "closed":False,"externalOnlyCertified":ident=="PROVIDER"} for ident,file,needle,local,missing,impact in residual_specs]
save("RESIDUAL_DEPENDENCY_MATRIX.json",residual)
save("PHASE_MATRIX.json",[{"phase":i+1,"component":r["id"],"localSourceDisposition":r["A_localImplementation"],
 "exactBoundary":r["source"],"remainingInput":r["B_exactMissingInputOrActivationBoundary"],
 "acceptance":"NOT_CLOSED","activation":False} for i,r in enumerate(residual)])
deps={}
for label,name in [("guardian","guardian-final2"),("reader","reader-final2"),("host","host-final"),
 ("core-control","core-final"),("terminal-control","terminal-final"),("resource-control","resource-fixture-final"),("root-control","category-root-final")]:
 dep=OUT/(name+".d")
 paths=shlex.split(dep.read_text().replace("\\\n"," ").split(":",1)[1])
 deps[label]={path:{"sha256":filehash(path),"bytes":Path(path).stat().st_size} for path in paths}
 for path in paths:
  if path.startswith("generated-artifacts/p212-a34/sqlite-sdk/") or "/headers/node-v26.13.0/include/node/" in path:
   dest=OUT/"retained-build-inputs"/path
   if not dest.exists():put("retained-build-inputs/"+path,Path(path).read_bytes())
save("NATIVE_CURRENT_INPUTS.json",deps)
command_records=[]
for label,cmd in [
 ("tool-cc",["cc","--version"]),("tool-node",["node","-p","JSON.stringify({node:process.version,sqlite:process.versions.sqlite,v8:process.versions.v8})"]),
 ("syntax-maintained-read-fixture",["node","--check","scripts/p212/owned-execution-lifetimes.test.mjs"]),
 ("syntax-maintained-producer-fixture",["node","--check","scripts/p212/remaining-producer-connections.test.mjs"])]:
 result=subprocess.run(cmd,capture_output=True);assert result.returncode==0
 put(label+".stdout",result.stdout);put(label+".stderr",result.stderr)
 command_records.append({"name":label,"command":cmd,"exit":result.returncode,
  "stdoutSHA256":digest(result.stdout),"stderrSHA256":digest(result.stderr)})
save("METADATA_AND_SYNTAX_RECEIPTS.json",command_records)
sql=[]
for file in ["catalogReaderA28.node.c","productionBackupA426.node.h","privateConnectionA29.node.ts"]:
 n=P+file;old=(OUT/"before-images"/n).read_text();new=Path(n).read_text()
 def sql_literals(text):
  return [s for s in re.findall(r'["\'](?:\\.|[^"\'\\])*["\']',text) if re.match(r'["\'](?:SELECT|PRAGMA|BEGIN|COMMIT|ROLLBACK|ATTACH|DETACH|CREATE|INSERT|UPDATE|DELETE)(?:\\s|\b)',s)]
 old_sql=sql_literals(old);new_sql=sql_literals(new);assert old_sql==new_sql,file
 sql.append({"path":n,"exactSelectedSQLLiteralSequenceUnchanged":True,"literals":len(new_sql),
  "sha256":digest(json.dumps(new_sql).encode()),"scope":"Literal-sequence check PLUS full before-image/diff; not a SQL semantic parser"})
save("SQL_PRESERVATION.json",sql)
failure=[
 {"attempt":"terminal-cases-first","classification":"FIXTURE_PRECONDITION_ERROR","actualFailure":"Reference journal readiness not initialized; actual holder view correctly refused before native callback. Fixture corrected; later exact controls passed."},
 {"attempt":"local-boundaries-first","classification":"FIXTURE_SCHEMA_QUERY_ERROR","actualFailure":"Owned retained rides has no id column; actual prepare returned SQLITE_ERROR. Fixture query changed to count(*); final owned-file resource denial and exactly-once finalize passed."},
 {"attempt":"static-first","classification":"CURRENT_SOURCE_MODEL_ANCHOR_AMBIGUITY","actualFailure":"New parent checks duplicated an old source anchor. Production now shares one actual parent observer; stable semantic ID and actual current helper/callers retained. Later populated model passed."},
 {"attempt":"populated-first","classification":"IMPLEMENTATION_ERROR_FIXED","actualFailure":"New current pins were not propagated to supervisorBuffers34. Propagated exact pins; final all-input consumer and strict compiler passed."},
 {"attempt":"package-first","classification":"EVIDENCE_LOCATOR_ERROR_FIXED","actualFailure":"Manifest used native export name step instead of actual C symbol step29. Exact current locators corrected before ZIP creation; original traceback retained in package.stderr."},
]
save("FAILED_ATTEMPTS.json",failure)
save("PRESERVATION.json",{"head":ENTRY,"parent":PARENT,"branch":a["branch"],"headTree":a["head_tree"],
 "indexSHA256":a["index_sha256"],"refsGraphIndexFlagsAndStagedBytesUnchanged":True,
 "entryEligibleFiles":len(before),"finalEligibleFiles":len(after),"outsideAllowedChangesUnchanged":True,
 "unchangedEntrySourceFiles":len(before)-(len(changed)-len(added)),
 "previousAcceptedArchive":{"path":str(prior_zip),"bytes":prior_zip.stat().st_size,"sha256":filehash(prior_zip)},
 "entryUmbrella":read("before-umbrella.json")["sha256"],"deliveryUmbrella":read("delivery-umbrella.json")["sha256"],
 "umbrellaExplanation":"Derived working-source fingerprint changed exactly with this uncommitted candidate; branch/HEAD/index/refs/graph did not.",
 "noGitWrites":True,"noRemoteRequests":True,"noGuardianOwnerInspectorLaunch":True,
 "noApplicationRestart":True,"noProviderR2LiveDatabaseMigrationDeploymentHostedCI":True,
 "U1":"CLOSED","U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED",
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacity":"NOT_RESERVED","accountingComplete":False})
for path in sorted(prior.rglob("*")):
 if not path.is_file() or path.suffix not in {".json",".stdout",".stderr",".md",".diff"}:continue
 if any(x in path.parts for x in ["before-images","before-cumulative","__pycache__"]):continue
 put("retained-accepted-evidence/"+str(path.relative_to(prior)),path.read_bytes())
put("REPORT.md",(OUT/"REPORT_DRAFT.md").read_bytes())
archive=OUT/"RAHAL_P2.12_U2_LOCAL_BOUNDARIES_SOURCE_AND_CHANGE_PACKAGE.zip"
members={}
def add(z,path,name):
 assert name not in members,name
 data=Path(path).read_bytes();z.writestr(name,data);members[name]={"bytes":len(data),"sha256":digest(data)}
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6,strict_timestamps=False) as z:
 for n in sorted(after):add(z,n,"complete-source/"+n)
 for path in sorted(OUT.rglob("*")):
  if not path.is_file() or path==archive or path.name in {"package-second.stdout","package-second.stderr","DELIVERY.json"} or "__pycache__" in path.parts:continue
  add(z,path,"evidence/"+str(path.relative_to(OUT)))
 z.writestr("MEMBER_SHA256.json",json.dumps(members,sort_keys=True,indent=2))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for n,facts in members.items():
  data=z.read(n);assert len(data)==facts["bytes"] and digest(data)==facts["sha256"],n
delivery={"file":str(archive),"bytes":archive.stat().st_size,"sha256":filehash(archive),
 "completeSourceFiles":len(after),"changedSourceFiles":len(changed),"productionChanged":len(prod),
 "testFilesChanged":len(tests),"addedFiles":len(added),"cumulativeChanged":len(cv),"members":len(members)+1,
 "everyMemberCRCAndSHA256Verified":True,"head":ENTRY,"parent":PARENT,"branch":a["branch"],
 "entireLocalCampaignComplete":False,"U2":"OPEN"}
save("DELIVERY.json",delivery);print(json.dumps(delivery,indent=2))
