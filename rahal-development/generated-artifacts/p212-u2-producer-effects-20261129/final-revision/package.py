from pathlib import Path
import ast,json,hashlib,subprocess,re,zipfile,stat
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
ENTRY="090989d2315ed58604162f5451061242c774ab1d"
PARENT="661532997904c8625cc237b0f47e33186c3cf4c7"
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
old=Path("generated-artifacts/p212-u2-resource-holders-20261129")
assert before==json.loads((old/"final-source-manifest.json").read_text())["files"]
prior=old/"RAHAL_P2.12_U2_RESOURCE_HOLDER_LIFECYCLE_SOURCE_AND_CHANGE_PACKAGE.zip"
assert filehash(prior)=="dd2a1014b3da7b43e00c9cc009a1ddff9fa58869ad5e2e483d6c23777cba18ca"
changed=sorted(n for n in after if after[n]!=before.get(n));added=[n for n in changed if n not in before]
expected={P+n for n in [
 "guardianHoldersA428.node.h","guardianServiceA415.node.h","inspectionGuardianA27.node.c",
 "localMetadataA422.node.h","localStorageA40.node.h","mappingEvidenceA33.node.ts",
 "markerLifecycleWave3.node.h","resourceAdmissionA39.node.h","runtimeAllocationProof.node.ts",
 "runtimeClosureA28.node.ts","runtimeObserverBudget.node.ts","runtimeReceiptA29.node.ts","runtimeReceiptIO.node.ts"
]}|{"scripts/p212/"+n for n in [
 "producer-effects.test.c","producer-resource-scopes.test.mjs","resource-holder-transitions.node.test.ts"
]}
assert set(changed)==expected,(set(changed)-expected,expected-set(changed))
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
save("DIFF_RECONSTRUCTION.json",{"method":"In-memory reconstruction from exact before-images/read-only git show; every final byte compared",
 "incremental":iv,"cumulative":cv,"gitApplyOrIndexWrites":False})
save("CHANGED_FILES.json",[{"path":n,"status":"ADDED" if n in added else "MODIFIED",
 "before":before.get(n),"after":after[n]} for n in changed])
accepted=[n for n in before if n.startswith(P) and any(s in n for s in (
 "original","productionBackup","privateConnection","productionInspectionSession","inspectionLease",
 "catalogReader","JournalA432","recoveryA435","namespaceJournalA402","namespaceOperationA403","referenceJournalA418"))]
assert all(before[n]==after[n] for n in accepted)
preservation={"head":ENTRY,"parent":PARENT,"branch":b["branch"],"tree":b["head_tree"],
 "indexSHA256":b["index_sha256"],"headTreeBranchRefsHistoryIndexFlagsEntriesStagedBytesUnchanged":True,
 "sourceEntryFiles":len(before),"sourceCurrentFiles":len(after),"changedFiles":len(changed),"newFiles":len(added),
 "entryExactlyEqualsAcceptedSource":True,"allOtherEligibleSourceBytesAndModesUnchanged":True,
 "acceptedComponentsVerifiedUnchanged":accepted,"stagedPaths":0,"gitWrites":False,
 "protectedHealthTask8ApiMobileSqlGuardsPinsWorkflowsFrozenLayoutsUnchanged":True,
 "acceptedArchive":{"file":str(prior),"bytes":prior.stat().st_size,"sha256":filehash(prior),
  "includedVerbatim":"retained-baseline/"+prior.name},
 "restores":0,"productionActorLaunches":0,"positiveProductionSessions":0,
 "sqliteOpensThisWave":0,"liveProviderR2DatabaseCalls":0,"deploymentMigrationApiRestarts":0,"hostedCI":False,
 "ignoredMemoryNote":"Existing SQLite integration lesson extended; ignored, not application/Git/qualification state"}
save("PRESERVATION.json",preservation)
def loc(file,needle):
 lines=[i+1 for i,s in enumerate(Path(P+file).read_text().splitlines()) if needle in s]
 assert lines,(file,needle)
 return {"path":P+file,"lines":lines}
connections=[
 ("Actual scoped native creator","localStorageA40.node.h","char effectName",
  "Preserves canonical object/category/token/name across durable callback; rechecks existing full hold before O_CREAT and before fallocate"),
 ("Native producer workspace","inspectionGuardianA27.node.c","engine_workspace39(sizeof(R40LocalObject)",
  "Actual named and temporary producer gateways check existing Guardian runtime-memory dimension before creator invocation"),
 ("Bootstrap metadata and Scratch directory","localMetadataA422.node.h","r422_metadata_effect",
  "Actual four journal creators and Scratch mkdir check existing metadata holds immediately before effects"),
 ("Registry physical image","inspectionGuardianA27.node.c","engine_registry_write403",
  "Actual Registry record write requires both already provisioned replica identities and category partitions; no invented Registry file"),
 ("Frozen journal callers","inspectionGuardianA27.node.c","#define r39_io",
  "Existing inline namespace/reference/bootstrap writers route through retained FD, inode, mount, extent and category checks without changing frozen headers"),
 ("Retained versus growth","resourceAdmissionA39.node.h","r39_authorize_retained",
  "Only existing held/quarantined fixed resources may be used; no grant/refund/destruction/new creation"),
 ("RecoveryMetadata producers","markerLifecycleWave3.node.h","r423_control_effect",
  "Actual marker, baseline memfd and refusal marker recheck held object and Guardian workspace before create/write/rename stages"),
 ("Actual Guardian decoder","guardianServiceA415.node.h","engine_retained_workspace39",
  "Existing service structure uses retained fixed memory before decode; release/error processing does not become growth authority"),
 ("Actual trace collector","runtimeClosureA28.node.ts","const collectorBudget",
  "Actual read/event arenas, JSON decode and collector-owned maps share one family with four existing observers"),
 ("Receipt read and write","runtimeReceiptIO.node.ts","RuntimeObserverBudget",
  "Actual decoder and both streaming publication passes use caller family; partial read/parse/write/close paths poison it"),
 ("Retained launcher caller","runtimeReceiptA29.node.ts","RuntimeObserverBudget.family",
  "One family across actual trace collection, Owner receipt read and publication; no production session launched"),
 ("Mapping-time descriptor join","mappingEvidenceA33.node.ts","this.#mappingBindings",
  "Retains actual actor/table/FD generation at mapping entry; reused or unknown descriptors do not become kernel OFD proof"),
 ("Actual terminal observations","guardianHoldersA428.node.h","metadata_pool422.pending.state",
  "Existing pending plan remains a local unknown; mirrored physical objects count once while both open/uncertain views remain observed"),
 ("Semantic source review","runtimeAllocationProof.node.ts","const SPECS",
  "Hash-bound actual wrapped calls and five added review rows; all unknown physical maxima and unapproved inventory states preserved"),
]
save("PRODUCTION_CONNECTION_MATRIX.json",[{"component":n,"source":loc(f,k),"implementation":v,
 "scope":"Production source connected; focused development evidence only; not gate acceptance"} for n,f,k,v in connections])
resources=[
 ("Creator object identity and name","localStorageA40.node.h","char effectName","Exact source-owned logical identity retained before physical effects"),
 ("Guardian fixed decode workspace","guardianServiceA415.node.h","engine_retained_workspace39","Existing R39 Guardian-memory envelope; no independent issuer"),
 ("Metadata descriptors and directory","localMetadataA422.node.h","r422_metadata_effect","Existing physical metadata slots and their namespace/epoch/identity, not counters-only quota"),
 ("Existing journal image and Registry region","inspectionGuardianA27.node.c","engine_journal_io39","Exact FD/inode/mount/fixed size plus separate CleanupJournal and Registry retained dimensions"),
 ("Recovery marker workspace and extent","markerLifecycleWave3.node.h","r423_control_effect","Actual source-controlled marker/baseline/refusal producers"),
 ("Collector arenas and containers","runtimeClosureA28.node.ts","collectorBudget.perform","Actual collector child in accepted family; encoded bytes charged before work"),
 ("Decoder and streaming buffers","runtimeReceiptIO.node.ts","budget.perform","Actual FD acquisition, parser arena, output chunk and scalar fragment lifecycle"),
 ("Mapping/FD generation projection","mappingEvidenceA33.node.ts","this.#mappingBindings","Existing family owns additional causal projection; kernel identity remains unproved"),
 ("Retirement metadata","guardianHoldersA428.node.h","metadata_pool422.pending.state","Existing native controller input; mirrored observations do not create a second physical object"),
 ("Same-engine allocator boundary","catalogReaderA28.node.c","int sqlite3_catalogreader28_init","Current extension entry is after engine initialization; no unsupported allocator installation claimed"),
]
save("RESOURCE_MATRIX.json",[{"resource":r,"source":loc(f,k),"implementedOrIsolated":v,
 "maximumPhysicalEngineBytes":None,"maximumState":"UNKNOWN_NOT_ZERO","accountingComplete":False,
 "providerCapacityIssued":False} for r,f,k,v in resources])
categories=["MAIN","WAL","SHM","SQLiteTemp","WorkerFiles","Scratch","Registry","CleanupJournal","RecoveryMetadata","Other"]
category_details={
 0:("localStorageA40.node.h","char effectName","Existing actual Owner/VFS named creator; new post-callback identity/hold rechecks","Real creator I/O and two new callback-failure boundaries; not an Owner database open"),
 1:("localStorageA40.node.h","char effectName","Same scoped WAL creator, distinct category/hold; no MAIN flattening","No new WAL engine test; accepted five file-backed baseline cases retained verbatim"),
 2:("guardianSharedA420.node.h","r39_authorize_effect","Accepted separate SHM backing/alias lifecycle preserved","Unchanged accepted SHM checks not rerun; actual all-holder closure still required"),
 3:("localStorageA40.node.h","r420_local_create_kind","Actual typed temporary producer gets same canonical post-callback checks","Real TEMP_DB creation/write/fsync/read/cleanup plus intent/create quarantine and category-swap refusal"),
 4:("storageSitesA403.node.h","R403StorageSite","Existing source-scoped WorkerFiles definition preserved; no dummy creator or fabricated invocation","No newly qualified WorkerFiles producer"),
 5:("localMetadataA422.node.h","r422_metadata_effect","Actual pre-provisioned directory consumed through checked metadata slot before mkdir","Source compilation only; no positive production namespace launched"),
 6:("inspectionGuardianA27.node.c","engine_registry_write403","Actual Registry record is a separately charged region of existing paired journal images","Real retained-image FD/extent/category component checks; no synthetic standalone Registry file"),
 7:("inspectionGuardianA27.node.c","engine_journal_io39","Actual namespace/reference/bootstrap writers routed through fixed-slot retained checks","Real image write, fsync, wrong size/category refusal and quarantine retention"),
 8:("markerLifecycleWave3.node.h","r423_control_effect","Actual Guardian marker, sealed baseline and refusal-marker producer edges checked","Source compilation only; no Guardian or Owner launched"),
 9:("storageSitesA403.node.h","R403StorageSite","Existing source-scoped Other definition preserved; no catch-all/dummy producer","No newly qualified Other producer"),
}
save("CATEGORY_LIFECYCLE_MATRIX.json",[{
 "categoryId":i,"category":n,"source":loc(category_details[i][0],category_details[i][1]),
 "actualPath":category_details[i][2],"newEvidence":category_details[i][3],
 "creationCopyRecoveryCleanup":"Existing typed source and Guardian ownership/lifetime preserved; new checks do not grant release",
 "reservation":"EXISTING_LOCAL_HOLDS_ONLY; actual external authenticated reservation UNKNOWN",
 "terminal":"Existing Guardian all-holder/native/provider terminal contract; no refund for local close",
 "acceptance":"NOT_ACCEPTED; U2_OPEN"} for i,n in enumerate(categories)])
residual=[
 ("R3-WHOLE-ENGINE","LOCAL_COVERAGE_AND_RUNTIME_INPUT","privateConnectionA29.node.ts","DatabaseSync",
  "Logical budgets and native payload checks are not full Node/V8/NAPI/SQLite allocation accounting.",
  "Complete source-bound finite role/allocator coverage and supported same-engine pre-effect interception, including implicit overhead and overlaps.",
  "No trustworthy complete finite whole-engine maxima or actual pre-init allocator integration was established; no zero-cost substitution.","R3 and accounting remain incomplete"),
 ("SQLITE-ALLOCATOR","SUPPORTED_RUNTIME_ENTRYPOINT","catalogReaderA28.node.c","int sqlite3_catalogreader28_init",
  "Extension receives an already open sqlite3 connection; its API has db_config but not process-global config.",
  "Use a supported pre-initialization hook in the same pinned process/engine, with existing R39-backed Owner allocator authority; do not shutdown/replace engine.",
  "Actual supported frozen-runtime pre-init hook and source-bound Owner allocator arena/grant remain unavailable here.","No global allocator installation or whole-engine claim"),
 ("PROVIDER","EXTERNAL_AUTHENTICATED_CONTRACT","providerReservationA40.node.h","r40_",
  "Local holds, actual files and metadata do not establish external reserved capacity or release.",
  "Supply actual authenticated reservation/release API contract, trust provenance, durable receipt and reconciliation semantics.",
  "No actual authenticated provider contract/trust evidence supplied; no live calls or fabricated receipts.","Capacity remains NOT_RESERVED"),
 ("WORKER-OTHER","LOCAL_PRODUCER_REVIEW_AND_ACCEPTANCE","storageSitesA403.node.h","R403StorageSite",
  "Source-scoped WorkerFiles/Other entries preserved; no actual positive producer invocation was established by this wave.",
  "Bind every genuine producer and actor to its exact approved category, source path, finite limits and lifetime; refuse unknown routes.",
  "Genuine producer-specific source coverage and independent acceptance remain required; no invented creators or Owner semantics.","Ten-category acceptance remains open"),
 ("MAPPING","EXACT_KERNEL_BACKING_PROOF","runtimeEvidenceA40.node.ts","exactBackingBound",
  "New causal FD-generation projection is logical observation, not kernel OFD/mount/backing identity.",
  "Obtain exact backing object, device/mount, actor/mm/descriptor and loader lineage evidence without normalizing away disagreement.",
  "Actual qualified exact backing identity remains unproved; raw unbound mapping exclusion and mismatch refusal preserved.","Admission/materialization remain closed/refused"),
 ("TERMINAL","NATIVE_ALL_HOLDER_AND_PROVIDER_PROOF","guardianHoldersA428.node.h","metadata_pool422.pending.state",
  "Local mirrored views and pending plans now feed existing controller conservatively; they are not all-holder proof.",
  "Complete actual native actor/FD/VMA/COW/provider retirement evidence and independently reviewed terminal authority.",
  "No positive production session or global terminal proof run; local closure is not release.","Charges retained, no canonical destruction claim"),
 ("CATALOG","DEFERRED_FULL_ACCEPTANCE","runtimeAllocationProof.node.ts","inventoryComplete:false",
  "Current focused cases and compilation are not full R3/R4/R5 or physical Guard Catalog acceptance.",
  "Finish outstanding source-bound coverage and obtain required independent review before the one mandatory integrated acceptance.",
  "Full integrated acceptance and frozen qualification were not run, deliberately; no operational Guard Oracle approval fabricated.","U2 OPEN; U3/U4 inactive"),
]
save("RESIDUAL_DEPENDENCY_MATRIX.json",[{
 "id":i,"kind":kind,"source":loc(f,k),"remainingCondition":condition,"engineeringSolution":solution,
 "preciseMissingInputOrWork":missing,"impact":impact} for i,kind,f,k,condition,solution,missing,impact in residual])
save("FAILED_ATTEMPTS_AND_DISPOSITIONS.json",[
 {"receipts":["producer-scopes-1.stdout"],"classification":"NEW_TEST_INPUT_AND_EXPECTATION_ERRORS",
  "facts":"Seven passed; canonical parsed JSON uses null prototype; descriptor fixture lacked real operation35 identity.",
  "correction":"Assert exact encoded output bytes and supply actual native entry/exit operation35 fields; no production checker relaxed."},
 {"receipts":["build-guardian-1.stderr","build-producers-1.stderr"],"classification":"CHANGED_SOURCE_COMPILER_ERROR",
  "facts":"Strict misleading-indentation diagnostic in new RecoveryMetadata guard.",
  "correction":"Correct indentation; -Werror retained. All affected current-input native targets subsequently compiled."},
 {"receipts":["semantic-review.stderr"],"classification":"EVIDENCE_SCRIPT_IMPORT_PATH_ERROR",
  "facts":"Generated review script traversed one directory too high.","correction":"Fix generated script import only."},
 {"receipts":["semantic-review-2.stderr"],"classification":"SEMANTIC_ANCHOR_ERROR",
  "facts":"Budget prefix anchor omitted the actual wrapped allocation call.","correction":"Anchor exact real call, keep existing call-within-anchor validation."},
 {"receipts":["semantic-review-3.stderr"],"classification":"SEMANTIC_SITE_ID_COLLISION",
  "facts":"New constructor Map row reused a prior semantic ordinal.","correction":"Use distinct actual Map site ordinal; duplicate detection retained."},
 {"receipts":["historical-initial-sdk-evidence.json","same-engine-hook-source-evidence.json","same-engine-hook-source-evidence-corrected.json"],
  "classification":"EVIDENCE_CAPABILITY_MATCHER_ERROR",
  "facts":"Literal C declaration matcher missed SQLITE_CDECL and falsely marked db_config absent.",
  "correction":"Inspect full actual API struct and macro-bearing declaration. Corrected record supersedes only that boolean; neither record overwrites the other."},
])
deps=read("native-current-inputs.json")
assert all(filehash(n)==v["sha256"] for d in deps.values() for n,v in d.items())
ts=read("typescript-stable.json");assert not ts["diagnostics"]
assert all(filehash(n)==h for n,h in ts["files"].items())
binding=read("current-binding-receipt.json")
assert all(filehash(r["path"])==r["sha256"] for r in binding["rows"])
semantic=read("runtime-semantic-review.json")
assert not semantic["accountingComplete"] and not semantic["inventoryComplete"]
assert len({r["site"] for r in semantic["sites"]})==len(semantic["sites"])
records=[]
for path in sorted(OUT.glob("*receipts*.json")):
 obj=json.loads(path.read_text())
 if isinstance(obj,list):records.extend(obj)
save("ALL_NEW_COMMAND_RECEIPTS.json",records)
save("FINAL_VERIFICATION.json",{
 "sourceStable":True,"newJavaScriptCases":12,"newJavaScriptReceipt":"producer-scopes-current.stdout",
 "selectedDependentCases":1,"selectedDependentReceipt":"collector-dependent-current.stdout",
 "newNativeAssertions":34,"newNativeReceipt":"producer-effects-current.stdout",
 "currentNativeTargets":["guardian-final","reader-final.so","lease-final.so","producers-final"],
 "currentNativeBindings":{"rows":len(binding["rows"]),"changedHashFacts":len(binding["changedRows"]),
  "aggregateSHA256":binding["aggregateSHA256"],"inventoryReviewed":False},
 "semanticSites":len(semantic["sites"]),"semanticReceipt":"semantic-review-current.stdout",
 "typeScript":"typescript-stable.json","typeScriptDiagnostics":0,
 "diffCheck":"diff-check-current.stdout","nativeInputs":"native-current-inputs.json",
 "acceptedPrior20JavaScriptAnd83CAssertionsNotRepeated":True,
 "onlyOldCaseRepeated":"One collector case whose actual dependency/projection changed",
 "priorFivePhysicalDevelopmentEngineCases":"Retained verbatim in accepted baseline ZIP; not rerun",
 "newPhysicalScope":"Actual native TEMP_DB and named creator file I/O; no SQLite engine opened",
 "sdkCapabilityCorrection":"same-engine-hook-source-evidence-corrected.json",
 "integratedAcceptanceRun":False,"frozenQualificationClaimed":False,
 "gates":{"U1":"CLOSED","U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED",
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacity":"NOT_RESERVED","accountingComplete":False}})
report=f"""# RAHAL P2.12 U2 — connected producer effects and shared receipt lifecycle

## Delivery state and baseline

This is actual production-source construction, not U2 closure. U1 remains CLOSED;
U2 OPEN; U3/U4 NOT ACTIVATED; application admission CLOSED; native materialization
REFUSED; external capacity NOT_RESERVED; accounting incomplete.

Entry and final HEAD: `{ENTRY}`; parent `{PARENT}`. Branch `{b["branch"]}`.
Head tree `{b["head_tree"]}` and index SHA-256 `{b["index_sha256"]}` stayed unchanged.
All {len(before):,} entry source facts exactly match the accepted previous delivery.
The current manifest has {len(after):,} eligible files: {len(changed)} changed paths,
including {len(added)} new development-test files. This package does not restore an archive.

The complete incremental diff is `INCREMENTAL_FULL.diff`; the cumulative review
diff from `{BASE}` is `CUMULATIVE_FULL.diff`. Both were independently
reconstructed in memory and every resulting source byte compared with live files.
Actual incremental changed files and read-only original before-images are included,
as are cumulative before-images and all relevant U2 source and scripts.
`CHANGED_FILES.json` contains original/current hashes, modes and paths.

## Production construction

### Actual storage creator and callback continuity

The existing named and SQLite temporary creators now recheck the actual retained
R39 hold after durable intent and object-created callbacks, before open and physical
preallocation. The source-owned object, epoch, category, token and complete native
pathname must remain unchanged. An otherwise valid reservation cannot legitimize a
changed category or name. A callback quarantine cannot be bypassed using an earlier
ticket. Existing uncertain-object preservation and full charges remain in force.
The actual Guardian named/temp gateways also verify their existing runtime-memory
dimension before invoking the creator. No MAIN/Backup reconstruction or new issuer
was introduced.

### Local metadata, Registry and CleanupJournal

The real four journal creators and Scratch directory consumer use the existing
native metadata slots and R39 obligations immediately before effects. Bootstrap
journal images retain their existing physical identity: Registry is a separately
charged region of the same paired images, not a fabricated second file or double
charge. Actual Registry writes check both replica metadata obligations.

The frozen namespace, reference and bootstrap journal inline callers are connected
to a checked I/O wrapper at their existing compilation boundary. Frozen A402,
A403 and A418 header bytes/layouts were not edited. The wrapper requires the exact
owned FD, inode, mount, regular-file identity, fixed extent, namespace and generation,
and separately verifies CleanupJournal and Registry dimensions. Reads retain the
existing recovery behavior.

New growth authorization remains HELD-only and policy-complete. A distinct retained
predicate permits only an already held/quarantined resource's bounded fixed use;
it issues/releases nothing. This supports existing in-place error/quarantine journal
work and fixed decode workspace without authorizing creation, extension or new
reservation. Existing provider/identity checks surrounding those callers remain.
The provider journal implementation itself and its accepted replay identity are
unchanged.

### RecoveryMetadata and native terminal observations

The actual Guardian marker, baseline memfd and refusal-marker paths now check their
canonical RecoveryMetadata obligation plus the existing Guardian workspace before
creation, subsequent writes and marker rename. No positive production session ran.

The existing terminal observation path distinguishes one physical object mirrored
in two existing native pools from two objects, but still merges both pools' open,
copy, RPC and uncertainty flags. It checks the actual canonical obligation, rejects
quarantine or contradictory destruction, and permits a genuinely destroyed local
observation only after its local released phase and no retained local handles.
The already existing pending metadata plan remains an explicit unknown. No new
terminal registry, release proof, refund or JS-as-kernel authority was introduced.

### Actual shared runtime consumers

The accepted RuntimeObserverBudget remains the only family implementation. Its
new synchronous workspace operation charges attempts and encoded bytes before the
actual callback, retains charges on partial failure, rejects reentrant work, and
detects closure during a callback. It is logical prevention, not an allocator meter.

The real trace collector is a fifth family consumer: both fixed byte arenas,
decode/parse work and collector-owned maps are now charged in the same root as
the four existing mapping/descriptor/transport/runtime observers. A supplied
parent is retained rather than closed by the collector.

The final failure-path review added an outer failure boundary around collector
startup, admission, allocation, descriptor acquisition and parsing. Any such
failure poisons the retained family, including failures before the inner cleanup
scope exists. Two additional regression cases prove startup byte exhaustion and
missing-input failure cannot leave charged workspace in a reusable family.
The earlier internal source package remains preserved in the parent output
directory; it was not delivered or reused as current-source acceptance.

The actual retained launcher creates one family across trace collection, the real
Owner-receipt decoder and both real streaming publication passes. The real decoder
checks the family before opening, charges the bounded input before Buffer allocation,
and preserves both primary and cleanup errors. Streaming charges its reusable chunk
and actual scalar fragments before allocation/output; failures poison the family.
Trace-finish counters describe that phase, not later self-serialization or physical
whole-process memory. No cross-process or kernel memory claim is made.

### Descriptor/mapping causal projection

The existing descriptor observer records actor/table/FD generation at actual mmap
entry. Later close/reuse cannot retroactively bind an old mapping to a new file
description. Unknown donors remain explicit obligations. Shared/inherited tables,
exec and mapping state continue through the existing observer path. These are
receipt-derived causal associations, not kernel OFD, device/mount or COW proof.
The existing exact-backing-unknown exclusion is unchanged. No raw device mismatch
was normalized away.

### Source review and current build identity

The existing semantic crosswalk was extended to the actual wrapped producers and
five new consumer/container sites. It reviews {len(semantic["sites"])} sites, not the
entire discovered allocation inventory. Literal/hash/call-span and duplicate-site
checks remain strict; no allocation approval, finite whole-engine bound or inventory
closure was asserted.

The retained development source-binding table was not treated as current authority.
Its same {len(binding["rows"])} row identities were refreshed against actual current
files; {len(binding["changedRows"])} hash facts changed. A documented canonical-row
aggregate binds the new development builds. Inventory-reviewed remains zero.
This is hash-fact derivation, not inventory/Owner approval or frozen qualification.
All four current native targets were compiled against that exact table and their
full dependency hashes are included.

## Focused verification and preserved failures

* Twelve new JavaScript cases passed on development Node {ts["node"]}.
* One maintained collector case was updated and selected because its projection
  changed. No unchanged historical JavaScript batch was rerun.
* Thirty-four new native assertions passed, invoking the real scoped creator,
  real TEMP_DB/native file I/O, fsync/readback, callback quarantine and category-swap
  refusal, actual fixed-image I/O wrapper and actual retained-holder observation code.
  The linked Guardian entrypoint was renamed and never invoked.
* Guardian executable, combined reader DSO, lease DSO and the component executable
  compiled with strict warnings and current binding/dependency receipts.
* TypeScript {ts["compiler"]} strict no-emit compilation: zero diagnostics.
* Semantic source review and git diff --check passed.

The prior twenty JavaScript cases and 83 C assertions were not repeated. The prior
five physical development SQLite cases, their retained SQL and all historical
receipts are available verbatim in the included accepted baseline ZIP. This wave
opened no SQLite engine: its new physical witnesses are actual native producer
file effects, not a substitute SQLite/Guardian/provider engine or acceptance suite.

All first-attempt failures remain as raw stdout/stderr and command receipts:
two new test-fixture/expectation errors; strict changed-source indentation failure;
generated review import error; semantic call-span error; duplicate semantic-site
identity; and the separately corrected SDK capability boolean. Assertions and
checkers were not weakened. See `FAILED_ATTEMPTS_AND_DISPOSITIONS.json`.

## Same-engine allocator boundary and evidence correction

The actual extension registration receives an already-open connection. The actual
SDK API struct exposes `db_config`, not global `sqlite3_config`; per-connection
configuration is not equivalent to a safe pre-initialization global allocator hook.
A supported same-process pre-init entrypoint and source-bound Owner allocator
authority were not established. No shutdown, second engine, vendor patch, pinned
runtime alteration or fabricated allocator grant was attempted.

The first generated SDK flag missed its SQLITE_CDECL calling-convention macro and
incorrectly marked db_config absent. Its original record remains intact. The
corrected record includes the actual declaration and parsed API members, explicitly
supersedes only that flag, and preserves the narrower unchanged conclusion about
global allocation installation. Development headers are not a frozen runtime load
receipt.

## Remaining work and exact dependencies

This delivery does NOT claim all independent U2 source work is complete. Full
whole-engine implicit allocator coverage and finite maxima remain unproved; the
source-scoped WorkerFiles/Other paths have no newly established positive producer
acceptance; actual actor/loader/OFD/VMA/COW/backing and terminal closure are not
qualified; and all ten category lifecycles and physical catalog acceptance remain
open. They are not misclassified as only provider blockers.

`RESIDUAL_DEPENDENCY_MATRIX.json` gives every identified boundary's exact current
source lines, engineering solution, missing work/input and gate impact.
`RESOURCE_MATRIX.json`, `CATEGORY_LIFECYCLE_MATRIX.json` and
`PRODUCTION_CONNECTION_MATRIX.json` are populated with actual paths and evidence
limits. The provider still requires its real authenticated reservation/release
contract and trust provenance; local files/counters cannot satisfy that dependency.
No Guard Oracle approval or Owner-governed semantics were invented.

## Preservation

No stage, commit, push, merge, branch switch, Git internal workaround, source restore,
deployment, migration, hosted CI, live provider/R2/database access or API restart
occurred. No Guardian/Owner entrypoint, positive production session, SQLite open,
UFFD retry or integrated/frozen unit acceptance was launched.
Health V9/V2, Task8, APIs/mobile, SQL/Guard definitions/approvals, runtime pins,
workflows, accepted MAIN/Backup/provider-journal implementation and frozen layouts
remain byte-preserved outside the explicitly listed authorized integration changes.

All current-source manifests, raw command logs, build inputs, identities,
preservation results, diffs and original/current file hashes are actual package
contents, not links to unavailable evidence. No stream, R3/R4/R5 or U2 acceptance
is asserted. U3 and U4 have not been activated.
"""
put("TECHNICAL_REPORT.md",report.encode())
put("engineering-memory-note.md",Path(".agents/memory/sqlite-vfs-qualification.md").read_bytes())
sources={}
for prefix in ["artifacts/rahal/lib/rawEvidence","scripts/p212"]:
 for f in Path(prefix).rglob("*"):
  if f.is_file() and f.suffix in {".ts",".mts",".js",".mjs",".cjs",".c",".h",".json",".md",".sh",".py",".txt",".sql"}:
   sources[str(f)]=filehash(f)
assert all(n in sources for n in changed)
for n in cv:sources[n]=filehash(n)
save("COMPLETE_RELEVANT_SOURCE_MANIFEST.json",sources)
archive=OUT/"RAHAL_P2.12_U2_CONNECTED_PRODUCER_EFFECTS_SOURCE_AND_CHANGE_PACKAGE.zip"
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
 add(prior,"retained-baseline/"+prior.name)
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
