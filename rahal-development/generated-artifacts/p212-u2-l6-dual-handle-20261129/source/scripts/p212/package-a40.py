"""Deterministic A40 checkpoint, with explicit incomplete implementation.
Does not close U2 or substitute mechanism fixtures for mandatory acceptance."""
import csv
import difflib
import hashlib
import io
import json
import os
import pathlib
import subprocess
import zipfile

ROOT=pathlib.Path(__file__).resolve().parents[2];os.chdir(ROOT)
BASE=ROOT/"generated-artifacts/p212-a40";OUT=BASE/"final-source-checkpoint";OUT.mkdir(exist_ok=False)
ENV={"PATH":os.environ["PATH"],"HOME":"/tmp","GIT_OPTIONAL_LOCKS":"0"}
sha=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
git=lambda *a:subprocess.check_output(["git",*a],env=ENV,text=True)
def save(name,value):(OUT/name).write_text(json.dumps(value,indent=2)+"\n")
def table(name,rows):
    assert rows
    keys=list(dict.fromkeys(k for r in rows for k in r))
    with (OUT/name).open("w") as f:
        w=csv.DictWriter(f,keys);w.writeheader()
        w.writerows({k:"UNKNOWN" if v is None else json.dumps(v) if isinstance(v,(dict,list)) else v
          for k,v in row.items()} for row in rows)
source=json.loads(subprocess.check_output(["node","--input-type=module","-e",
  "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
  env=ENV,text=True))
baseline=json.loads((BASE/"baseline/receipt.json").read_text())
receipt=json.loads((BASE/"build/receipt.json").read_text())
correction=json.loads((BASE/"verification-correction/receipt.json").read_text())
assert receipt["sourceStable"] and correction["sourceStable"]
postCorrection=[p for p in sorted(set(source["files"])|set(correction["source"]["files"]))
  if source["files"].get(p)!=correction["source"]["files"].get(p)]
assert set(postCorrection)<=set(["scripts/p212/package-a40.py"])
toolDelta=[p for p in sorted(set(source["files"])|set(receipt["source"]["files"]))
  if source["files"].get(p)!=receipt["source"]["files"].get(p)]
assert set(toolDelta)<=set(["scripts/p212/package-a40.py","scripts/p212/run-a40.py","scripts/p212/loader-a40.mjs"])
relative=lambda p:str(pathlib.Path(p).resolve().relative_to(ROOT))
assert all(pathlib.Path(p).is_file() and (sha(p)==h or relative(p) in toolDelta)
  for r in receipt["commands"] for p,h in r["inputs"].items())
assert all(pathlib.Path(p).is_file() and (sha(p)==h or relative(p) in postCorrection)
  for r in correction["commands"] for p,h in r["inputs"].items())
currentSuccess=all(r["exitCode"]==0 for r in receipt["commands"] if r["label"] not in
  ["changed-storage-types","new-node-loader","diff-check"]) and all(r["exitCode"]==0 for r in correction["commands"])
assert git("rev-parse","HEAD").strip()==baseline["head"]
assert git("branch","--show-current").strip()==baseline["branch"]
assert git("diff","--cached","--name-status")==baseline["staged"]
git("diff","--check")
preserved={}
for name in ["protected","health","historical"]:
    rows=json.loads((BASE/f"baseline/{name}-preservation.json").read_text())
    assert all(sha(r["path"])==r["expected"] for r in rows)
    preserved[name]=len(rows);save(name+"-preservation.json",rows)
paths=sorted(set(git("diff","--name-only",baseline["head"]).splitlines()+
  git("ls-files","--others","--exclude-standard").splitlines()))
assert all(p.startswith(("artifacts/rahal/lib/rawEvidence/persistence/","scripts/p212/")) for p in paths)
new=git("ls-files","--others","--exclude-standard").splitlines()
changed=[]
diff=git("diff","--binary",baseline["head"])
for p in paths:
    old="" if p in new else git("show",baseline["head"]+":"+p)
    current=pathlib.Path(p).read_text()
    lines=list(difflib.ndiff(old.splitlines(),current.splitlines()))
    changed.append({"status":"A" if p in new else "M","path":p,"sha256":sha(p),"bytes":pathlib.Path(p).stat().st_size,
      "insertions":sum(s.startswith("+ ") for s in lines),"deletions":sum(s.startswith("- ") for s in lines)})
for p in new:diff+="".join(difflib.unified_diff([],pathlib.Path(p).read_text().splitlines(True),fromfile="/dev/null",tofile="b/"+p))
save("source-manifest.json",source);save("changed-files.json",changed);save("build-receipt.json",receipt)
save("verification-correction.json",correction)
save("tested-source-binding.json",{"initialBuildSourceSHA256":receipt["source"]["sha256"],
  "currentSourceSHA256":source["sha256"],"postBuildToolAndFixtureDelta":toolDelta,
  "correctedVerificationSourceSHA256":correction["source"]["sha256"],"postCorrectionPackagingOnlyDelta":postCorrection,
  "allProductionAndNativeRegressionInputsExact":True,"typecheckConfigurationCorrected":True,
  "loaderFixtureRerunOnlyAfterAddingLoadedSupportEvidence":True,"allCurrentChecksSucceeded":currentSuccess,
  "historicalInitialTypecheckExit":next(r["exitCode"] for r in receipt["commands"] if r["label"]=="changed-storage-types")})
save("source-preservation.json",{"baseline":baseline["source"]["sha256"],"current":source["sha256"],
  "baselineFileCount":len(baseline["source"]["files"]),"currentFileCount":len(source["files"]),
  "changed":[p for p in paths],"preserved":preserved,"legitimateDescendantHEAD":baseline["head"],
  "currentCorrectionSourceExact":not postCorrection,"initialBuildToolAndFixtureDelta":toolDelta,
  "postCorrectionPackagingOnlyDelta":postCorrection})
save("unchanged-files.json",[{"path":p,"sha256":h} for p,h in source["files"].items()
  if p in baseline["source"]["files"] and baseline["source"]["files"][p]==h])
(OUT/"full-unified.diff").write_text(diff)
(OUT/"incremental-from-a39.diff").write_text(diff)
(OUT/"cumulative-from-a38.diff").write_text((BASE/"baseline/descendant.diff").read_text()+diff)
(OUT/"git-name-status.txt").write_text("\n".join(r["status"]+"\t"+r["path"] for r in changed)+"\n")
(OUT/"git-stat.txt").write_text(git("diff","--stat")+"\nIncluding added files (complete counts):\n"+
  "\n".join(f"{r['path']} | +{r['insertions']} -{r['deletions']}" for r in changed)+"\n")
save("git-state.json",{"head":baseline["head"],"branch":baseline["branch"],"worktree":git("status","--short"),
  "staged":git("diff","--cached","--name-status"),"historyModified":False})
def jsonlines(path):
    return [json.loads(s) for s in pathlib.Path(path).read_text().splitlines() if s.startswith("{")]
commands={r["label"]:r for r in receipt["commands"]}
policy=jsonlines(BASE/"build/source-policy.stdout") if (BASE/"build/source-policy.stdout").exists() else []
terms=[r for r in policy if r["event"]=="a40-production-term"]
fileplans=[r for r in policy if r["event"]=="a40-production-file-plan"]
prior=json.loads((ROOT/"generated-artifacts/p212-a38/final/matrices.json").read_text())
save("retained-r3-matrix.json",prior["r3"]);save("retained-r5-matrix.json",prior["r5"])
save("retained-catalog-matrix.json",prior["catalog"])
table("catalog-object-matrix.csv",[{"kind":kind,"definition":row,
  "qualification":"historical evidence retained unchanged, not new mandatory acceptance"}
  for kind in ["tables","explicitIndexes","autoindexes"] for row in prior["catalog"]["expected"][kind]])
table("catalog-foreign-key-matrix.csv",[{"ordinal":i,"definition":row,"newCOMMITAcceptance":"NOT_RUN_U2_OPEN"}
  for i,row in enumerate(prior["catalog"]["expected"]["foreignKeys"])])
phases=["BOOTSTRAP","LOAD","COPY","INSPECT","TRANSFER","COMPARE","RECOVER","TERMINATE"]
r3=[]
for term in terms:
    path="artifacts/rahal/lib/rawEvidence/persistence/"+term["source"]
    assert path in source["files"],path
    for phase in phases:r3.append({**term,"phase":phase,"sourcePath":path,"sourceSHA256":source["files"][path],
      "maximumPayloadBytes":None,"metadataBytes":None,"simultaneousInstances":None,"actorMultiplicity":None,
      "firstLivePhase":"BOOTSTRAP","lastLivePhase":"TERMINATE","exactLifetimeProof":None,
      "phasePeak":None,"enforcement":"native evaluator refuses before Scratch",
      "productionHashEvidencePopulated":False,"buildTimeSourceBindingIsNotPolicyAuthority":True})
table("r3-allocation-and-phase-matrix.csv",r3)
additionalSites=[
  ("native envelope term/phase buffers","resourceEnvelopeA40.node.h","r40_evaluate/r40_reserve"),
  ("five-slot bootstrap/receipt frames","runtimeBootstrapA40.node.h","r40_child_table/r40_parent_receipt"),
  ("interpreter resolver pinned path buffers","interpreterPinA40.node.h","interpreter_pin40"),
  ("donor/receiver kernel pin retention","runtimeTransportA39.node.h","right_pin40/transport_commit39"),
  ("native fixed source arena and N-API Buffer copy","runtimeActorA40.node.c","read_source40"),
  ("module hook manifest/maps/receipts","moduleBoundaryA40.node.mjs","installModuleBoundary40"),
  ("self-mm pagemap region arrays/registration","cowObserverA40.node.h","r40_cow_open/r40_cow_scan"),
  ("ten-category namespace object pool","localStorageA40.node.h","r40_local_init/r40_local_create"),
  ("signed provider canonical-body buffers","providerReservationA40.node.h","r40_provider_reserve/r40_provider_release"),
  ("supplemental lineage JS maps","runtimeEvidenceA40.node.ts","RuntimeEvidence40.observe/finish")]
table("r3-additional-discovered-sites.csv",[{"obligation":name,
  "sourcePath":"artifacts/rahal/lib/rawEvidence/persistence/"+file,
  "sourceSHA256":source["files"]["artifacts/rahal/lib/rawEvidence/persistence/"+file],
  "function":function,"phase":phase,"maximumPayload":None,"maximumMetadata":None,
  "maximumInstances":None,"actorMultiplicity":None,"productionPreallocationCoverage":"INCOMPLETE",
  "lifetime":"conservative all-phase coexistence; true destructor not globally established","status":"OPEN"}
  for name,file,function in additionalSites for phase in phases])
save("r3-policy-result.json",{"nativePolicyRows":terms,"phases":phases,"peak":None,"dynamicPeak":None,
  "fixedRuntime":None,"fixedMetadata":None,"headroom":None,"hardCeiling":None,"cgroupBackstop":"NOT_ESTABLISHED",
  "formula":"max_p(fixedRuntime+fixedMetadata+headroom+sum(active[p]*actors*instances*(payload+metadata)))",
  "byteIssuer":"existing single Guardian R39Ledger","evaluator":"resourceEnvelopeA40.node.h",
  "productionPolicy":"INCOMPLETE_REFUSED","finitePolicyFixtureIsNotProduction":True})
nativeRows=jsonlines(BASE/"build/new-mechanisms.stdout") if (BASE/"build/new-mechanisms.stdout").exists() else []
names=["MAIN","WAL","SHM","SQLiteTemp","WorkerFiles","Scratch","Registry","CleanupJournal","RecoveryMetadata","Other"]
r5=[]
for category,name in enumerate(names):
    row=next((p for p in fileplans if p["category"]==category),{})
    observed=next((p for p in nativeRows if p["event"]=="a40-local-category-fixture" and p["category"]==category),None)
    r5.append({"category":category,"name":name,"productionSourcePlan":row,
      "productionMaximumBytes":None,"productionMetadataBytes":None,"productionInodes":None,"productionEntries":None,
      "localMechanism":"native source token; pinned dirfd; count-limited slots; reserve before create; KEEP_SIZE; identity/block readback",
      "newMechanismFixture":observed,"LOCAL_GUEST_RESERVATION":"PARTIAL_MECHANISM_ONLY",
      "productionCallsiteCoverage":"INCOMPLETE","namespaceJournalIntegration":"INCOMPLETE",
      "OUTER_PROVIDER_RESERVATION":"UNKNOWN","providerRelease":None,"aggregateRelease":"RETAINED",
      "R5":"OPEN"})
table("r5-ten-category-matrix.csv",r5)
save("storage-layer-results.json",{"LOCAL_GUEST_RESERVATION":{"status":"PARTIAL","productionReserved":False,
  "metadataReserved":False,"categories":r5},
  "OUTER_PROVIDER_RESERVATION":{"status":"UNKNOWN","verifier":None,"approvedKey":None,
    "providerReceipt":None,"releaseReceipt":None}})
save("provider-interface-evidence.json",{
  "inspection":"Official Replit documentation search; supplied Owner adoption register; available authorized project context",
  "query":"App filesystem remote block storage workspace signed capacity reservation release API metadata inode copy on write volume lease",
  "officialSearchResult":"App Storage documentation and SDKs; no signed filesystem volume reserve/release contract established",
  "urls":["https://docs.replit.com/features/data-and-storage/object-storage",
    "https://docs.replit.com/features/sdks/object-storage-javascript-sdk"],
  "boundary":"No approved provider endpoint, signing key or authoritative workspace/volume/lease binding was supplied or established. This is not proof that no private provider API exists.",
  "requiredEvidence":["approved control-plane provider/key pin","authoritative workspace/volume/lease identifiers",
    "signed ten-category bytes/metadata/inode/entry reserve","COW/snapshot/replication reserve","exact signed release and final reclaim"],
  "privateEndpointsOrCredentialsAccessed":False,"liveR2Access":False})
runtime=[
  {"area":"controlled inherited roots","source":"runtimeBootstrapA40.node.h; runtimeTraceA28.node.c",
   "implementation":"explicit clean: five-slot native launch ABI, source pins, authenticated 96-byte receipt, close_range, execveat",
   "verification":"new actual fork/bootstrap/exec fixture; full tracer/Owner integration NOT_RUN",
   "remaining":"legacy fd:10/fd:80 broker remains incompatible and UNKNOWN; no contract rewrite"},
  {"area":"SCM_RIGHTS","source":"runtimeTransportA39.node.h",
   "implementation":"actual isolated sender pre-pin and receiver pidfd pin, object identity comparison, retained donor pins",
   "verification":"compiled; not all-actor acceptance",
   "remaining":"OFD/endpoint/lifetime/all-actor closure UNPROVED; no kcmp workaround"},
  {"area":"clone3","source":"runtimeTraceA28.node.c; runtimeEvidenceA40.node.ts",
   "implementation":"exact 64/80/88-byte entry ABI, all fields, checked flags, parent TID readback on success",
   "verification":"compiled/typechecked only",
   "remaining":"child TID post-state/clear and signal/death paths UNPROVED; PIDFD/set_tid/cgroup/unknown flag routes refuse"},
  {"area":"interpreter","source":"interpreterPinA40.node.h; runtimeTraceA28.node.c",
   "implementation":"pin each directory/symlink inode, read exact pinned link, final same-inode read/hash, recursive bounded ELF parse",
   "verification":"compiled; not new runtime mapping qualification",
   "remaining":"kernel interpreter VMA/load bias, every DSO and private relocation policy UNPROVED"},
  {"area":"JS/TS sources","source":"runtimeActorA40.node.c; moduleBoundaryA40.node.mjs",
   "implementation":"public synchronous hooks; native no-follow dir-relative source reads; hash same returned bytes; module format/edge receipts",
   "verification":"new frozen-Node/N-API loader fixture and unmanifested/symlink/hash negative cases",
   "remaining":"manifest authority/DSO mapping/tamper resistance/all-Worker preload not established; component not application-activated"},
  {"area":"COW","source":"cowObserverA40.node.h; runtimeActorA40.node.c",
   "implementation":"self-mm UFFD feature negotiation, WP registration, zeroed bounded PAGEMAP_SCAN vectors, exact walk_end, one-interval file transitions",
   "verification":"compiled; self-mm prepare only in new Node fixture",
   "remaining":"no supervisor transfer or all-range registration; anonymous fork COW UNKNOWN; no numeric production cowPages"}
]
table("runtime-mapping-matrix.csv",runtime)
nodeRows=jsonlines(BASE/"verification-correction/new-node-loader.stdout")
save("new-node-loader-evidence.json",nodeRows)
save("retained-cow-observation.json",{"source":"build/new-node-loader.stdout",
  "rows":[r for r in jsonlines(BASE/"build/new-node-loader.stdout") if r["event"]=="a40-node-self-mm-prepare"],
  "nativePrimitiveInputChanged":False,"reprobed":False,"fullCOWCoverage":False})
save("runtime-route-matrix.json",{
  "supportedSubset":["source-capped FD primitives retained from A39","controlled SOCK_SEQPACKET A27 frames","explicit clean: launcher component"],
  "explicitRefusals":["unknown endpoints/concurrent unpairable operations","io_uring and uncontrolled pidfd_getfd",
    "clone3 unsupported size/flags/PIDFD/set_tid/cgroup","unmanifested module and no-follow path violation",
    "whole-engine unknown allocation","selected copier O_CREAT before native capacity/site proof"],
  "allReachableRoutesInventoried":False,"runtimeClosureComplete":False})
save("upstream-adoption.json",{"externalSourceCopied":False,"dependencyChanges":False,
  "basis":"Owner public API contracts implemented originally; no CRIU/LTP/fio/crun source vendored",
  "missingAttachment":"All four A40 attachments are prose; referenced native/ sources and validate-a40-helpers.sh are absent",
  "licenseDecisionNeededBeforeAnyFutureCopy":True,"fullUpstreamCommitPins":"NOT_APPLICABLE_NO_EXTERNAL_SOURCE_COPY"})
gates=receipt["gates"];save("gates.json",gates)
blockers=[
  "R3 native evaluator is integrated but the production manifest remains incomplete; Node/V8/native/SQLite/kernel metadata, actor and lifetime bounds/hard ceiling are unproved.",
  "Five-slot launch is an explicit controlled ABI; the actual retained Owner/broker fd:10/fd:80 contract has not been migrated or qualified.",
  "All actor/TID/OFD lifecycle, clone child post-state, interpreter/DSO load bias, private relocation and kernel VMA identity remain incomplete.",
  "Loader source-byte binding is implemented as a component; public hook tampering, manifest authority, native DSO mapping and all Worker preload receipts remain unproved.",
  "COW self-mm primitive is not fully coupled to the independent tracer/FD/VMA graph; no full page/mapping coverage or anonymous fork-COW proof exists.",
  "Ten-category local helper has real extent/object behavior but complete production source-site/VFS/metadata/journal integration is NOT complete.",
  "Outer-provider endpoint, approved key, signed workspace/volume/lease reservation and exact release receipt are not established.",
  "Mandatory U2 acceptance remains NOT_RUN_SOURCE_INCOMPLETE; later units cannot activate."]
save("remaining-blockers.json",blockers)
table("commands.csv",[{"label":r["label"],"exitCode":r["exitCode"],"command":r["command"],"inputs":r["inputs"],
  "outputs":{k:r[k] for k in ["stdout","stderr"]}} for r in [*receipt["commands"],*correction["commands"]]])
save("retained-not-rerun.json",{"A39Archive":baseline["priorArchiveSHA256"],
  "catalogAndPriorEvidence":"retained as historical, not represented as current integrated acceptance",
  "A39BatchRerun":False,"unchangedKernelProbesRerun":False})
report=f"""# A40.1 integrated source checkpoint — directive NOT complete

Branch `{baseline['branch']}`, unchanged HEAD `{baseline['head']}`.
The live clean descendant exactly matched A39 source `{baseline['source']['sha256']}`.
Current and tested source: `{source['sha256']}` ({len(source['files'])} files).
Changed files: {len(changed)}. Exact complete files and diffs accompany this report.
Preserved inventories: {json.dumps(preserved)}.

## Actual production changes
- The Guardian now invokes a checked eight-phase native envelope evaluator instead of an all-zero policy literal. The existing R39 ledger remains the only byte issuer. Production bounds are still incomplete and refuse.
- Added an explicit five-slot clean launcher and authenticated fixed-size parent receipt; legacy broker contracts remain unchanged and unqualified.
- Actual tracer transport now pins donor and received kernel objects; clone3 records exact entry ABI and parent output; interpreter directory/symlink/file pins supplement, not replace, VMA proof.
- Added native pinned-byte loader and public synchronous hook components. The native addon is exercised under the frozen Node executable, not activated in the application.
- Added self-mm UFFD/PAGEMAP_SCAN source and a Node-side FD preparation method. No missing permissions, page coverage or anonymous COW proof is inferred.
- Added ten-category local storage/object mechanisms and an interface-only provider adapter. The actual copier now requests native preflight BEFORE selected O_CREAT, closing a post-open-only window. Full local production/VFS/journal integration is unfinished.

## Verification and limits
Current affected-source checks successful: **{currentSuccess}**.
The first typecheck command lacked the workspace's Node type-root option; it failed with missing Node types, not unrelated API errors. The corrected storage-only command passed. Its failed receipt is retained unchanged.
Only the loader fixture was rerun to add actual loaded support-library path/hash/maps evidence. All production and native-regression source inputs stayed exact. The only post-build changes were verification/packaging tools and this loader fixture: `{toolDelta}`.
Only changed-source builds and new behavior fixtures were requested. Exact commands, dependency hashes, tool identities, explicit secret-free child environments and raw output are included.
Runtime/support hashes were checked with two independent tools before and after Node execution. Production, native regressions and loader fixture stayed exact after corrected verification. Subsequent packaging-only delta: `{postCorrection}`.
No full API typecheck, A39 batch, unchanged kernel capability batch or mandatory acceptance was rerun.
These results are **BUILD_VERIFIED components**, not FINAL_ACCEPTANCE_VERIFIED or UNIT_CLOSED.

## Remaining blockers
"""+'\n'.join('- '+b for b in blockers)+f"""

## Gates and preservation
{json.dumps(gates,indent=2)}

No commits, pushes, branch/history operations, promotion, installation, environment/configuration changes, API/workflow restart, deployment, migration, live database or R2 access occurred.
Temporary fixtures only, with dedicated unique private directories; uncertain local namespace/charges were retained.
Referenced helper source files were NOT attached. Equivalent components were implemented originally; no external source was silently copied.
This is substantial source progress, **not full A40 completion**, not full local R5 closure, and not permission to activate U3/U4.
"""
(OUT/"report.md").write_text(report)
# Archive includes complete canonical current source, all changed files, every
# baseline/build byte, supplied Owner inputs, full prior source/evidence ZIP.
payloads={}
def add(path,name):
    data=pathlib.Path(path).read_bytes()
    assert name not in payloads;payloads[name]=data
for p in source["files"]:add(p,"source/"+p)
for row in changed:add(row["path"],"changed-source/"+row["path"])
for folder in [BASE/"baseline",BASE/"build",BASE/"verification-correction",OUT]:
    for p in sorted(folder.rglob("*")):
        if p.is_file():add(p,str(p.relative_to(BASE)))
for p in sorted((ROOT/"attached_assets").glob("*A40*")):add(p,"owner-inputs/"+p.name)
readme=ROOT/"attached_assets/README_SEND_TO_REPLIT_1795304025515.md";add(readme,"owner-inputs/"+readme.name)
priorzip=ROOT/"generated-artifacts/p212-a39/final/A39-complete-source-and-evidence.zip"
assert sha(priorzip)==baseline["priorArchiveSHA256"]
add(priorzip,"historical/A39-complete-source-and-evidence.zip")
for label in ["native","policy","loader"]:
    meta=BASE/f"build/{label}-fixture.json"
    if not meta.exists():continue
    folder=pathlib.Path(json.loads(meta.read_text())["path"])
    assert str(folder).startswith("/tmp/rahal-p212-a40-")
    for p in sorted(folder.rglob("*")):
        if p.is_file() and not p.is_symlink():add(p,"fixtures/"+label+"/"+str(p.relative_to(folder)))
correctedFixture=pathlib.Path(correction["loaderFixture"])
assert str(correctedFixture).startswith("/tmp/rahal-p212-a40-")
for p in sorted(correctedFixture.rglob("*")):
    if p.is_file() and not p.is_symlink():add(p,"fixtures/corrected-loader/"+str(p.relative_to(correctedFixture)))
manifest={name:{"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()} for name,data in sorted(payloads.items())}
payloads["archive-content-manifest.json"]=(json.dumps(manifest,indent=2)+"\n").encode()
def build():
    out=io.BytesIO()
    with zipfile.ZipFile(out,"w",compression=zipfile.ZIP_STORED) as z:
        for name,data in sorted(payloads.items()):
            item=zipfile.ZipInfo(name,(1980,1,1,0,0,0));item.external_attr=0o100644<<16
            z.writestr(item,data)
    return out.getvalue()
first=build();second=build();assert first==second
archive=OUT/"A40-complete-source-and-evidence.zip";archive.write_bytes(first)
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None and set(z.namelist())==set(payloads)
    assert all(z.read(k)==v for k,v in payloads.items())
save("archive-content-manifest.json",manifest)
save("archive-verification.json",{"path":str(archive.relative_to(ROOT)),"sha256":sha(archive),"bytes":len(first),
  "payloads":len(payloads),"twoDeterministicBuildsIdentical":True,"allPayloadsVerified":True,
  "sourceSHA256":source["sha256"],"allProductionAndNativeRegressionInputsStillExact":True,
  "postBuildToolAndFixtureDelta":toolDelta,"allCurrentChecksSucceeded":currentSuccess,"preserved":preserved})
print(json.dumps({"archive":str(archive.relative_to(ROOT)),"sha256":sha(archive),"bytes":len(first),
  "filesChanged":len(changed),"sourceSHA256":source["sha256"],"allCurrentChecksSucceeded":currentSuccess},indent=2))
