"""Package the live descendant, source delta and qualified evidence. No Git writes."""
import csv,difflib,hashlib,io,json,re,subprocess,sys,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=Path(sys.argv[1]).resolve()
assert OUT.parent==ROOT/"generated-artifacts/p212-a415"
P="artifacts/rahal/lib/rawEvidence/persistence/"
ENTRY=json.loads((OUT/"entry.json").read_text())
RESULT=json.loads((OUT/"build-results.json").read_text());assert RESULT["errors"] is None
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",
     "-c","diff.autoRefreshIndex=false"]
LOG=[]
def sha(b):return hashlib.sha256(b).hexdigest()
def save(n,v):(OUT/n).write_text(json.dumps(v,indent=2)+"\n")
def git(name,*args):
 cmd=GIT+list(args);r=subprocess.run(cmd,cwd=ROOT,capture_output=True)
 stem=f"package-{len(LOG)+1:02}-{name}"
 (OUT/(stem+".stdout")).write_bytes(r.stdout);(OUT/(stem+".stderr")).write_bytes(r.stderr)
 LOG.append(dict(command=cmd,exitCode=r.returncode,stdout=stem+".stdout",stderr=stem+".stderr"))
 save("package-commands.json",LOG);assert r.returncode==0,(name,r.stderr)
 return r.stdout
def csvfile(name,rows):
 stream=io.StringIO();w=csv.DictWriter(stream,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
 (OUT/name).write_text(stream.getvalue())
def location(file,token):
 text=(ROOT/P/file).read_text().splitlines()
 lines=[i+1 for i,s in enumerate(text) if token in s]
 assert lines,(file,token)
 return P+file+":"+str(lines[0])
def table(rows,fields):
 return "| "+" | ".join(fields)+" |\n|"+"|".join("---" for _ in fields)+"|\n"+"".join(
  "| "+" | ".join(str(r.get(k,"")).replace("|","/").replace("\n"," ") for k in fields)+" |\n" for r in rows)
ending={k:git(k,*args).decode().strip() for k,args in [
 ("head",["rev-parse","HEAD"]),("tree",["rev-parse","HEAD^{tree}"]),
 ("branch",["branch","--show-current"]),("history",["log","-4","--format=%H %P %s"]),
 ("status",["status","--porcelain=v2","--branch"])]}
assert all(ending[k]==ENTRY[k] for k in ("head","tree","branch","history"))
assert sha((ROOT/ENTRY["indexPath"]).read_bytes())==ENTRY["indexSHA256"]
assert not (ROOT/".git/index.lock").exists()
assert not git("staged","diff","--cached","--name-only")
git("diff-check","diff","--no-ext-diff","--no-textconv","--check")
git("name-status","diff","--no-ext-diff","--no-textconv","--name-status")
git("stat","diff","--no-ext-diff","--no-textconv","--stat")
trackedChanges={};preserved={}
for name,before in ENTRY["files"].items():
 f=ROOT/name;after=sha(f.read_bytes()) if f.is_file() else "ABSENT"
 if before==after:preserved[name]=after
 else:trackedChanges[name]={"before":before,"after":after}
notes=".agents/memory/native-mapping-identity.md"
assert all(n.startswith(P) or n.startswith("scripts/p212/") or n==notes for n in trackedChanges)
untracked=set(filter(None,git("untracked","ls-files","--others","--exclude-standard","-z").decode().split("\0")))
new=untracked-set(ENTRY["untracked"])
assert all(n.startswith(P) or n.startswith("scripts/p212/") for n in new),new
changed={n:v for n,v in trackedChanges.items() if n!=notes}
for n in new:changed[n]={"before":"ABSENT","after":sha((ROOT/n).read_bytes())}
assert changed and all(v["after"]!="ABSENT" for v in changed.values())
patch=git("source-diff","diff","--no-ext-diff","--no-textconv","--binary","--full-index",
          ENTRY["head"],"--","artifacts/rahal/lib/rawEvidence","scripts/p212")
for n in sorted(new):
 data=(ROOT/n).read_text()
 patch+=(f"diff --git a/{n} b/{n}\nnew file mode 100644\n"+
  "".join(difflib.unified_diff([],data.splitlines(keepends=True),fromfile="/dev/null",tofile="b/"+n))).encode()
(OUT/"complete-source.diff").write_bytes(patch)
save("ending.json",dict(ending,indexSHA256=ENTRY["indexSHA256"],changedFiles=changed))
save("preserved-tracked-files.json",preserved)
csvfile("changed-files.csv",[dict(path=n,kind="ADDED" if n in new else "MODIFIED",
 beforeSHA256=v["before"],afterSHA256=v["after"],
 classification="production" if n.startswith(P) else "verification_delivery") for n,v in sorted(changed.items())])
save("preservation-results.json",dict(
 branch_HEAD_tree_history_index="UNCHANGED",stagedChanges=False,
 allOtherTrackedFiles="BYTE_IDENTICAL_TO_ENTRY_EXCEPT_DISCLOSED_PROJECT_NOTE_IF_TRACKED",
 otherTrackedFilesCount=len(preserved),projectNote=dict(path=notes,contentsExported=False),
 protectedAreas=["U1","Health V9","Health V2","Task #8","Phase 1","Phase 2",
 "protected Phase 3 transport/jsonParser and tests","API source","DB schema and migrations",
 "mobile callers","manifests and lockfiles","runtime/Replit/environment configuration"],
 operationsNotPerformed=["Git writes","Main promotion","API/service start or restart","migration","deployment",
 "live DB access","R2 access","UFFD retry","environment/secrets/config mutation"],
 historicalEvidence="No historical receipt or archive was rewritten; tracked evidence covered by hashes. No pre-entry hash inventory of every ignored historical file was available.",
 services="Not started at latest observation; no workflow control performed."))

# Preserve old build attempts; identify exactly which inputs still match now.
commands=json.loads((OUT/"commands.json").read_text())
validity=[]
for c in commands:
 mismatch=[n for n,h in c["inputs"].items() if not Path(n).is_file() or sha(Path(n).read_bytes())!=h]
 validity.append(dict(name=c["name"],stdout=c["stdout"],exitCode=c["exitCode"],
  matchesCurrentInputs=not mismatch,supersededInputs=mismatch))
save("command-source-validity.json",validity)
latest={c["name"]:c for c in commands if c["exitCode"]==0}
for name,c in latest.items():
 if name.startswith("compile-") or name in ("wire","sealed-images","negative-pins","changed-types","typescript-syntax","python-syntax"):
  assert all(Path(n).is_file() and sha(Path(n).read_bytes())==h for n,h in c["inputs"].items()),name

sourceNames=set(filter(None,git("source-slice","ls-files","artifacts/rahal/lib/rawEvidence","scripts/p212").decode().splitlines()))|new
sourceNames={n for n in sourceNames if (ROOT/n).is_file()}
save("source-hashes.json",{n:sha((ROOT/n).read_bytes()) for n in sorted(sourceNames)})

descriptions={
 "guardianWireA415.node.h":"Native bounded versioned packets, SCM credentials/rights, monotonic deadline and complete ancillary-FD disposal.",
 "guardianOpsA415.node.h":"Shared numeric operation ABI used by the actual native proxy and Guardian service.",
 "guardianClientA415.node.h":"Strong hidden transport supplier; serialized authenticated channel, typed grants/tickets/cleanup receipts and exact response correlation.",
 "guardianServiceA415.node.h":"Dispatcher in the existing Guardian parent; durable tickets, physical FD ownership, bounded I/O, OFD locks, scalar controls and retained quarantine.",
 "guardianIoA415.node.h":"Actual sqlite3_file RPC facade; no parent OS file payload or data-FD ownership in SQLite process.",
 "guardianVfsA405.node.h":"Connect existing grant/before/after/settle wrappers to RPC file facade; protected open/access/delete no longer delegate to parent VFS.",
 "guardianRegistrationA413.node.h":"Link real supplier and require same-image I/O callback; retained peer/root/epoch/engine checks.",
 "pinnedImageA415.node.ts":"Two bounded process-lifetime pins; streaming hash, exact metadata and ELF checks; inherited FD21/22.",
 "sealedImageA415.node.h":"Native openat2/no-symlink bounded image copy, SHA verification and immutable memfd sealing before handoff.",
 "loadedImageA415.node.h":"Native same-image NOLOAD/link-map/program-header/ELF/VMA/backing-identity verification; no device-number waiver.",
 "guardianAnchorA413.node.ts":"Pin exact extension FD22 and verify continuity across one memory-only registration attempt.",
 "privateConnectionA29.node.ts":"Documented process.dlopen of pinned host FD21; retained genuine-before-open admission refusal and uncertain-close retention.",
 "catalogReaderA28.node.c":"Verify actual loaded image before Guardian transport/VFS registration; unchanged exact SQLite engine identity checks.",
 "connectionHostA29.node.c":"Verify host's actual loaded ELF/backing before claiming native module environment.",
 "inspectionGuardianA27.node.c":"Actual packet demultiplexer, RPC reference quarantine, sealed-image launch inputs, FD collision fix, opaque SQLite handoff and real fsync before sync-committed creation state.",
 "inspectionBrokerA27.node.h":"Accept kernel SCM credentials in retained legacy receiver without changing legacy message layout.",
 "localStorageA40.node.h":"Durable RPC fields and dirty state; cleanup refuses live/uncertain RPC references; explicit non-transition RPC checkpoint event.",
 "namespaceJournalA402.node.h":"Version 2 native snapshot with RPC fields; RPC checkpoint preserves lifecycle; v1 not silently decoded.",
 "bootstrapJournalA403.node.h":"Version 2 bootstrap snapshot; non-transition RPC checkpoint; retains actual file-progress transitions and provider-release exclusions.",
 "sourcePolicyA40.node.h":"Expose new native service/client terms as unproved; never turn unknown allocations or incomplete inventory into finite policy.",
 "inspectionRunA27.node.py":"Existing qualification launcher binds the exact image pair before case/cgroup effects and supplies all four bootstrap image arguments.",
 "inspectionActualA27.node.ts":"Existing Owner launcher consumes same host/extension pair rather than omitting extension binding.",
}
production=[]
for n in sorted(changed):
 if n.startswith(P):
  assert Path(n).name in descriptions,n
  production.append(dict(path=n,change=descriptions[Path(n).name],sha256=changed[n]["after"]))
csvfile("production-components.csv",production)

categories=["MAIN","WAL","SHM","SQLiteTemp","WorkerFiles","Scratch","Registry","CleanupJournal","Recovery","Other"]
callers=[
 "sqlite.node.ts -> openStoreConnection29; SQLite xOpen MAIN_DB -> opaque proxy -> Guardian",
 "same engine SQLite WAL xOpen -> opaque proxy -> Guardian",
 "SQLite xShmMap/xShmLock wrappers; underlying RPC facade has iVersion=1 and no SHM operations",
 "catalog.sqlite-journal via native site 3; other SQLite temporary kinds not implemented",
 "runtimeReceiptA29.node.ts module; dynamic-site source table; all real worker paths not connected",
 "inspectionGuardianA27.node.c::engine_scratch403; bootstrap/directory edge",
 "scratchRegistryA30.node.h::registry_save30",
 "bootstrapJournalA403.node.h::r403_bootstrap_provision",
 "inspectionBrokerA27.node.h::a27_marker and Guardian recovery",
 "runtimeReceiptA29.node.ts module; dynamic-site source table; other routes unreviewed"]
r5=[]
for i,n in enumerate(categories):
 r5.append(dict(category=n,actualCaller=callers[i],
  issuer="R39 native byte issuer; R40 object plan; independent metadata/provider authority REQUIRED",
  physicalOwner="Guardian for new admitted RPC subset; remaining legacy/worker integration NOT PROVEN",
  lifecycle="native plan -> reserve -> durable identity/ticket -> effect -> verify -> reference settlement; no provider release proven",
  status="PARTIAL_SOURCE_ONLY_NO_AUTHENTICATED_RUNTIME_ACCEPTANCE" if i in (0,1,3) else "OPEN_MANDATORY_PRODUCTION_PATH_NOT_COMPLETE",
  evidence=P+"storageSitesA403.node.h; "+P+"guardianServiceA415.node.h"))
csvfile("R5-category-matrix.csv",r5)
terms=[]
for lineNumber,line in enumerate((ROOT/P/"sourcePolicyA40.node.h").read_text().splitlines(),1):
 match=re.search(r'TERM40\("([^"]+)","([^"]+)","([^"]+)"',line)
 if match:terms.append(dict(term=match[1],source=match[2],symbol=match[3],
  declaration=P+"sourcePolicyA40.node.h:"+str(lineNumber),status="UNPROVED_NOT_FINITE_AUTHORITY",
  semanticSiteCoverage="Canonical 839 plus newly added allocation/copy/loader paths NOT fully dispositioned",
  enforcement="Global native admission remains refused; complete per-route pre-effect enforcement NOT PROVEN"))
csvfile("R3-resource-matrix.csv",terms)
rx=re.compile(r'\b(?:malloc|calloc|realloc|strdup|alloca|mmap|mremap|brk|sbrk|openat2?|memfd_create|fopen|fdopen|opendir|dlopen|dup[23]?|socketpair|fork|vfork|clone3?|pthread_create)\s*\(|Buffer\.(?:alloc\w*|from|concat)\s*\(|\bnew\s+(?:Array|Map|Set|Worker|Database|DatabaseSync|Uint\w*Array)\b|\.(?:map|slice|split|filter|flatMap|repeat|join)\s*\(|JSON\.(?:parse|stringify)\s*\(')
sites=[]
for n in sorted(sourceNames):
 if not n.startswith("artifacts/rahal/lib/rawEvidence/") or ".test." in n:continue
 if Path(n).suffix not in (".ts",".c",".h",".mjs",".py"):continue
 for lineNumber,line in enumerate((ROOT/n).read_text().splitlines(),1):
  if rx.search(line):sites.append(dict(path=n,line=lineNumber,sourceSHA256=sha((ROOT/n).read_bytes()),
   candidate=line.strip()[:250],semanticDisposition="UNREVIEWED_NOT_ADMISSION_EVIDENCE",
   relationToCanonical839="NOT_ESTABLISHED_BY_THIS_CANDIDATE_SCAN",beforeEffectProof="NOT_PROVEN"))
csvfile("allocation-candidates-NOT-semantic-review.csv",sites)
catalog=[
 ("Tables","sqlite.node.ts","V2_TABLE_SQL","Declared source inventory; no new physical catalog comparison executed"),
 ("Indexes","sqlite.node.ts","V2_INDEX_SQL","Declared source inventory; exact physical definitions not newly accepted"),
 ("Autoindexes","sqlite.node.ts","V2_AUTOINDEXES","Declared source inventory; runtime comparison not newly qualified"),
 ("Metadata","sqlite.node.ts","V2_METADATA","Declared source inventory; no live DB read"),
 ("Guards","sqlite.node.ts","V2_DESIGN_GUARD_SPECIFICATION","NON-NULL but incomplete denial-only design, not operational approval"),
 ("Guard acceptance","guardCatalog.node.ts","compareV2ReviewedGuardSpecification","Returns ORACLE_UNRESOLVED; reviewed operational oracle unresolved"),
 ("Physical source/Scratch edge","guardianServiceA415.node.h","r415_root_valid","Only Scratch namespace bound; source namespace/actual inspection filename incomplete"),
 ("Trusted Inspector","scratchLifecycleA28.node.ts","inspectRetainedScratch28","Not qualified/complete; must transfer genuine one-use native admission"),
]
catalogRows=[dict(area=a,source=P+b,symbol=c,status=d) for a,b,c,d in catalog]
csvfile("catalog-matrix.csv",catalogRows)
csvfile("U3-operation-matrix.csv",[dict(requirement="G"+str(i),status="NOT_ACTIVATED",
 predecessor="U2 OPEN",source=P+"operationalGuards.node.ts",acceptance="NOT_RUN") for i in range(1,11)])
csvfile("U4-native-matrix.csv",[dict(area=a,status="NOT_ACTIVATED",predecessor="U2 and U3 not closed",
 proof="NOT_RUN_NOT_CREDITED") for a in ["same-engine contention","fault/recovery schedules","runtime/DSO closure",
 "whole-process mapping identity","COW coverage","resource/provider release","native end-to-end admission"]])
blockers=[]
def blocker(id,title,file,token,kind,behavior,solution,proof,new=False):
 blockers.append(dict(id=id,title=title,location=location(file,token),classification=kind,
  currentBehavior=behavior,solution=solution,remainingProof=proof,
  scope="U2 mandatory; prevents U3/U4 activation",status="OPEN",newlyDiscovered=new))
blocker("B01","Whole-engine and 839-site semantics","sourcePolicyA40.node.h","production_manifest40",
 "LOCAL_CODE / UNPROVED_ENVIRONMENT_COSTS",
 "inventoryComplete/fixed evidence remain incomplete; new client/service and loader/copy lifetime costs unproved.",
 "Review canonical 839 and every descendant site semantically; source-bind cardinality, overlap, creators/destructors and kernel/V8 costs. Reject unknown routes before effects, not merely after allocations.",
 "Complete reviewed site dispositions, whole-engine limits, lifetime graph and preventive per-path tests.")
blocker("B02","Real local metadata callbacks","inspectionGuardianA27.node.c","metadata_authority403={0}",
 "LOCAL_CODE / CAPABILITY_PROVENANCE",
 "Reserve/verify callbacks remain absent. Native journal/namespace provisioning cannot honestly proceed.",
 "Bind the real independently admitted finite metadata pool and verification/destructor graph. Do not insert callback success literals.",
 "Authenticated native reserve/verify, exact pool backing, independent dimensions and release.")
blocker("B03","External provider reservation/release","inspectionGuardianA27.node.c","static R40Provider provider40",
 "EXTERNAL_PROVIDER",
 "No authenticated provider reservation/trust provenance/release contract has been supplied or installed. UNKNOWN, NOT_RESERVED.",
 "Use the actual authenticated platform contract and independently verified trust root; map each physical/COW/metadata/inode/entry/snapshot/replica quantity and release acknowledgement.",
 "Real issuer/trust/tenant/namespace-bound reservation and independently authenticated release; local fallocate is not a substitute.")
blocker("B04","No-COW actor launcher","inspectionGuardianA27.node.c","r402_route(SYS_fork",
 "LOCAL_CODE / KERNEL_RUNTIME_QUALIFICATION",
 "Retained fork route still refused. No exec-first/cgroup-safe launch replacement has been implemented or qualified.",
 "Implement and trace a narrow exec-first handoff with exact image, descriptors, cgroup/readback and accepted COW semantics. A generic posix_spawn label or broad clone allowlist is insufficient.",
 "Actual clone/exec arguments, first-effect cgroup charge, actor identities, complete syscall/mapping lineage. Not claiming every possible launch is unsupported.")
blocker("B05","Real authenticated positive chain","guardianServiceA415.node.h","r415_service_dispatch",
 "LOCAL_CODE / UNMET_PREDECESSOR_CAPABILITIES",
 "Real native supplier and dispatcher are compiled; only unbound-channel refusal was executed. Root/metadata/provider gates prevent a production positive handshake.",
 "Complete B01-B04 and run the actual Parent/Owner channel and typed receipts. No mock hosts, copied permits or Boolean authority.",
 "Real bind, acquire, ticket, physical operation, verification and terminal receipt under the final source.")
blocker("B06","VFS contract still incomplete","guardianServiceA415.node.h","r415_physical",
 "LOCAL_CODE",
 "Access/delete/SHM/temp paths are not complete; only scalar/read/write/size/lock subset implemented. 4096-byte proxy transfers need full SQLite profile validation.",
 "Implement namespace-observation capability for xAccess, verified destructive cleanup, all required temporary paths and real pinned SHM lease/lock lifecycle. Qualify chunking or accepted preventive limits.",
 "Mandatory actual same-engine callbacks, errors/short reads/controls, SHM/WAL operation and bounded lifetimes.")
blocker("B07","Independent concurrent file references","guardianServiceA415.node.h","R415_REFS",
 "LOCAL_CODE",
 "One fresh OFD reference per object; a second connection is refused. Single-reference lock implementation is not concurrency qualification.",
 "Use a finite individually issued reference table, independent OFDs, exact object/connection lifetimes and full lock transitions. Do not dup a shared OFD as a second connection.",
 "Real same-engine concurrent readers/writers, contention/retry/unlock/reap schedules.")
blocker("B08","Trusted Inspector and per-connection initialization","privateConnectionA29.node.ts","throwBeforeOpening29();",
 "LOCAL_CODE / UNRESOLVED_APPROVED_ORACLE",
 "Owner still stops before file opening. Memory registration anchor does not install a genuine one-use Inspector/Owner admission or prove per-file connection limits.",
 "Complete trusted Inspector, native same-engine initialization before target SQL, exact profile selection and one-use authenticated admission. Do not remove the guard without its actual predecessor proof.",
 "Accepted Inspector catalog verdict, native admission handoff, actual bounded Owner connection and first-operation authorizer/limits.")
blocker("B09","Source versus Scratch and backup destination roles","storeOwnership.node.ts","pages = await backup",
 "LOCAL_CODE / PUBLIC_RUNTIME_CONTRACT_QUALIFICATION",
 "Backup destination already requests guardianSqliteUri413(...,'rwc'), but the native service has one Scratch root and only fixed catalog leaf sites. Original source and inspection destination role/name are not both served.",
 "Implement separately issued read-only original-source and writable Scratch/inspection capabilities; select and verify actual destination VFS through the approved public API and same engine.",
 "Real source/destination connection identity, URI/VFS selection, readonly source, correct destination lifetime, backup completion and cleanup. No raw public API is invented.")
blocker("B10","Ten categories not fully integrated","storageSitesA403.node.h","R39_WORKER_FILES",
 "LOCAL_CODE",
 "Native sites exist for all ten categories; that is not actual production routing. Worker/Other and remaining bootstrap/recovery/cleanup consumers are incomplete.",
 "Connect every real caller and recovery/cleanup edge to canonical Guardian validation and the single R39 issuer, preserving separate provider authority.",
 "Every active create/copy/growth/recovery/delete path, category-specific dimension maximum and terminal graph.")
blocker("B11","Guard Catalog acceptance unresolved","guardCatalog.node.ts","compareV2ReviewedGuardSpecification",
 "LOCAL_CODE / UNRESOLVED_OWNER_CONTRACT_DISPOSITION",
 "The design guard inventory is NOT null; it is explicitly incomplete/denial-only. The operational acceptance comparator still returns ORACLE_UNRESOLVED.",
 "Reconcile exact accepted G1-G10 definitions and stage contracts from approved evidence; complete physical comparison. Do not promote unapproved trigger drafts or implement U3 before U2 closes.",
 "Approved exact operational guard oracle, full nine-table/DDL/index/FK/metadata/trigger comparison and retained/U3 stage distinction.")
blocker("B12","Whole-runtime mapping/COW/actor closure","loadedImageA415.node.h","r415_loaded_image",
 "LOCAL_CODE / ENVIRONMENT_KERNEL_IDENTITY",
 "Sealed host/Reader images passed exact backing checks. Original runtime, support libraries, complete loader namespace, inherited descriptors and Owner/Broker/Worker COW coverage have NOT thereby passed.",
 "Preserve strict backing equality, complete every actor/DSO/fd/mm lifetime and COW edge under accepted kernel primitives. Do not equate names/hashes with backing proof or repeat EPERM UFFD probes.",
 "All required runtime and DSO mappings, exact backing objects, shared/private domains and preventive reserve/release coverage.")
blocker("N01","Native journal format compatibility","namespaceJournalA402.node.h","version!=2",
 "LOCAL_CODE",
 "RPC lifetime fields require version 2. Version 1 is safely refused, not silently upgraded; full explicit legacy recovery translation is not implemented.",
 "Add an independently checked read-only v1 decoder/compatibility disposition without restoring authority, rewriting evidence or performing an unauthorized migration.",
 "Torn/mixed/v1/v2 recovery schedules and retained/quarantined accounting. Source before-images are included.",
 True)
blocker("N02","Additional loaded helpers beyond pinned pair","inspectionActualA27.node.ts","const limiter=createRequire",
 "LOCAL_CODE / RUNTIME_LOADER_COVERAGE",
 "Existing Owner support addon is still loaded through CJS, outside the new host/Reader pair. A pair success is not the complete loader boundary.",
 "Inventory all support/lease/worker addons; bind every allowed image to immutable loading, exact mapped identity, admitted lifetime and actor profile.",
 "Full permitted DSO inventory and actual per-actor loading proof.",
 True)
blocker("N03","Whole launch manifest is not an image-pair record","inspectionRunA27.node.py","A415_NATIVE_IMAGE_CONTRACT_REQUIRED",
 "LOCAL_CODE / INTEGRATION",
 "Existing launcher now consumes the exact four image arguments before case/cgroup effects. build-a415 emits a real image-pair record, NOT a complete admitted a29/trace/runtime manifest.",
 "Integrate final source-bound actor/runtime/trace/resource manifest assembly. Do not copy an old manifest or treat the image-pair JSON as authority.",
 "A final complete integrated manifest and actual admitted launcher/Owner call chain; old manifests correctly fail closed.",
 True)
blocker("N04","Cold launcher remains fixture-oriented","inspectionRunA27.node.py","Only disposable factory-issued",
 "LOCAL_CODE",
 "Retained cold launcher is explicitly for disposable fixture sources; it is not a completed application startup controller. Its admitted bootstrap profile and cgroup/effect ordering are not fully established.",
 "Connect a real production startup controller with independently admitted bootstrap effects and exact native custody before starting actors.",
 "Actual non-fixture application flow without touching live databases during development qualification.",
 True)
save("blockers.json",blockers)

# Inventory the supplied directive, verifying its own hashes without extraction
# into source. Historical handoffs remain read-only references.
active=ROOT/"attached_assets/RAHAL_P2.12_A40.15_PROMPT_HANDOFF_1795366466984.zip"
with zipfile.ZipFile(active) as z:
 for line in z.read("SHA256SUMS_A40.15.txt").decode().splitlines():
  h,n=line.split(None,1);assert sha(z.read(n.strip()))==h
 references={n:z.read(n) for n in z.namelist()}
save("owner-directive-identity.json",dict(path=str(active.relative_to(ROOT)),sha256=sha(active.read_bytes()),
 embeddedDigestsVerified=True))
baselineArchives=list((ROOT/"attached_assets").glob("RAHAL_P2.12_A40.13_MASTER_HANDOFF_*.zip"))
comparisons=[]
for archive in baselineArchives:
 with zipfile.ZipFile(archive) as outer:
  for n in outer.namelist():
   if n.endswith(".zip"):
    try:
     with zipfile.ZipFile(io.BytesIO(outer.read(n))) as inner:
      rows=[]
      for member in inner.namelist():
       target=member.removeprefix("source/")
       if member.startswith("source/") and target in ENTRY["files"]:
        rows.append(dict(path=target,archiveSHA256=sha(inner.read(member)),
          entrySHA256=ENTRY["files"][target],matches=sha(inner.read(member))==ENTRY["files"][target]))
      comparisons.append(dict(archive=str(archive.relative_to(ROOT)),member=n,sourceComparisons=rows))
    except zipfile.BadZipFile:pass
save("historical-source-reconciliation.json",comparisons)
units=[
 dict(unit="U1",SOURCE_COMPLETE="INHERITED_ACCEPTED",BUILD_VERIFIED="INHERITED_ACCEPTED",
      TEST_VERIFIED="INHERITED_ACCEPTED",UNIT_CLOSED="CLOSED"),
 dict(unit="U2",SOURCE_COMPLETE="NO",BUILD_VERIFIED="NO—changed native components only",
      TEST_VERIFIED="NO—mandatory acceptance not run",UNIT_CLOSED="OPEN"),
 dict(unit="U3",SOURCE_COMPLETE="NOT_ACTIVATED",BUILD_VERIFIED="NOT_ACTIVATED",
      TEST_VERIFIED="NOT_ACTIVATED",UNIT_CLOSED="NOT_ACTIVATED"),
 dict(unit="U4",SOURCE_COMPLETE="NOT_ACTIVATED",BUILD_VERIFIED="NOT_ACTIVATED",
      TEST_VERIFIED="NOT_ACTIVATED",UNIT_CLOSED="NOT_ACTIVATED")]
save("unit-status.json",dict(units=units,officialProgress="25%",applicationAdmission="CLOSED",
 nativeMaterialization="REFUSED",capacityStatus="NOT_RESERVED",accountingComplete=False))
sections=[]
def section(title,body):sections.append("## "+title+"\n\n"+body+"\n")
section("1. Executive result and exact unit statuses",
 "PARTIAL SOURCE IMPLEMENTATION — NOT P2.12 CLOSURE. This delivery does not satisfy all A40.15 work. "
 "Independent local work remains; external provider authority is not the only blocker. No assertion is made that all locally solvable work is finished.\n\n"+
 table(units,["unit","SOURCE_COMPLETE","BUILD_VERIFIED","TEST_VERIFIED","UNIT_CLOSED"])+
 "\nOfficial progress remains 25%. applicationAdmission=CLOSED; nativeMaterialization=REFUSED; "
 "capacityStatus=NOT_RESERVED; accounting.complete=false. U1 inherited, not re-tested. No successor activated.")
section("2. Actual live entry baseline and final source identity",
 f"Branch `{ENTRY['branch']}`. Entry/final HEAD `{ENTRY['head']}`; tree `{ENTRY['tree']}`. "
 "Entry was a clean newer descendant and was not restored from any archive. History and index bytes are unchanged. "
 f"Index SHA-256 `{ENTRY['indexSHA256']}`. Final working tree intentionally contains this source increment. "
 "Exact new/modified files and before/after hashes are in `changed-files.csv`; current source set in `source-hashes.json`; "
 "historical package comparison coverage is in `historical-source-reconciliation.json` (no unexamined member is claimed equal).")
section("3. Every production source component implemented",
 table(production,["path","change"])+f"\n{len(production)} production files changed; complete files are under `source/`, not excerpts.")
section("4. Previous defects addressed: old behavior → new behavior",
 "Absent weak supplier → strong native supplier in Reader image; old-format-only receive → explicit ABI demultiplexer; "
 "parent protected-file operations → native RPC facade and Guardian-owned FDs; unbounded separate DSO hash/load → streaming pinned sealed images "
 "with actual native backing proof; raw SQLite object-FD handoff → opaque object metadata; no RPC journal identity → durable references/tickets/quarantine "
 "and release interlock; image/observer FD collision → observer closed before installing 20/21/22; creation marked synced without explicit file fsync "
 "→ real fsync and identity readback first; RPC snapshots conflated with lifecycle SYNC → explicit non-transition checkpoint plus dirty bit "
 "cleared only by successful physical sync; missing image pair in launcher/Owner → identical checked pair in both existing callers.\n\n"
 "Functions and exact old/new code are in the full unified patch appended below. None of these source changes is claimed as an accepted positive production lifecycle.")
section("5. Exact flow and remaining breaks",
 "`inspectionRunA27.node.py` image pair → existing native `inspectionGuardianA27.node.c --bootstrap` → retained source/resource gate "
 "(still refuses) → sealed host/extension handoff FDs21/22 → retained fork-policy refusal (still refuses) → "
 "`inspectionActualA27.node.ts::loadNativeHost29` → documented FD-backed `process.dlopen` → "
 "`connectionHostA29.node.c` exact loaded-image check → Store `prepareGuardianRegistration413` → "
 "`guardianAnchorA413.node.ts` memory-only registration anchor → `catalogReaderA28.node.c::sqlite3_catalogreader28_init` exact engine/image "
 "→ `r413_register_guardian413` → real `rahal_guardian_transport_bind413` → FD20 actual-parent credentials/epochs → "
 "`r415_service_dispatch` BIND → retained metadata/provider/namespace validation → `r405_vfs_register405` → "
 "grant/before/native RPC IO/after/settle → `r415_physical` Guardian OFD → retained object/provider hold.\n\n"
 "This is the intended connected source route with explicit breaks, NOT an executed end-to-end trace. "
 "Native root gates, source namespace, target per-connection initialization, trusted Inspector/Backup and "
 "`throwBeforeOpening29()` still prevent actual application DB opening. The existing launch driver remains fixture-oriented.")
section("6. Ten-category production integration",
 table(r5,["category","actualCaller","status"])+
 "\nFull issuer/owner/lifecycle fields are in `R5-category-matrix.csv`. Native sites or enum membership do not prove a category is integrated. "
 "No authenticated provider release or real native file database lifecycle was exercised.")
section("7. Same-engine and VFS selection proof",
 "Reader/combined/host/Guardian build without a `libsqlite` DT_NEEDED dependency. Reader retains exact SQLite 3.54.0 Source ID "
 "`2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3` "
 "and public API-table checks. The executed memory anchor reached actual unbound-Guardian AUTH refusal after loaded-image and engine checks. "
 "Host and Reader memfd images passed native ELF/link-map/kernel VMA identity; raw maps and FD tuples are in build receipt. "
 "This is not a selected-VFS proof on a real Owner DB, and not whole-runtime identity. No second SQLite engine was linked or used. "
 "sqlite3_file underlying RPC facade is iVersion=1; the retained outer wrappers do not thereby gain functional SHM/WAL support.")
section("8. Exact Backup source and destination",
 "Existing caller `storeOwnership.node.ts` already invokes `backup(stageDb, guardianSqliteUri413(inspected,'rwc'), "
 "{rate:1, progress(){verify();}})`. It was not replaced by an invented API. "
 "The URI request alone does not prove destination VFS selection, legal inspection-file category, original-source capability, "
 "same-engine per-connection initialization or actual backup cleanup. The new server has only one Scratch binding and fixed catalog leaves. "
 "No backup, original DB or file-backed SQLite connection was run in this delivery.")
section("9. Guard Catalog and physical schema",
 table(catalogRows,["area","source","symbol","status"])+
 "\nThe earlier shorthand 'guards are null' would be incorrect for this live source. They are non-null incomplete denial-only data. "
 "Unresolved acceptance is not approval of those definitions. No physical catalog acceptance was fabricated or repeated.")
section("10. Whole-engine inventory and enforcement",
 f"`R3-resource-matrix.csv` has {len(terms)} declared terms. "
 f"`allocation-candidates-NOT-semantic-review.csv` contains {len(sites)} source-bound candidate lines, not accepted semantic dispositions. "
 "It is explicitly NOT the completed canonical 839-site review. Both the original set and all newly introduced copy/pin/loader/IPC sites "
 "still need semantic reachability, multiplicity, before-effect admission, peak overlap, kernel overhead and destruction review. "
 "Zero payload/unknown evidence is not counted as a finite maximum. The new native arenas are finite in source, but total process/library/kernel resource closure remains unproved. "
 "The global gate does not prove every Python/JS/bootstrap allocation is preceded by a complete per-route policy.")
section("11. U3 G1–G10 and operation matrix",
 "NOT ACTIVATED. `U3-operation-matrix.csv` records each G1–G10 as not activated behind U2 OPEN. "
 "Retained event/state/WAIT/close/sequence contracts were not edited. No U3 schema/trigger installation or operation acceptance was run.")
section("12. U4 native matrix",
 "NOT ACTIVATED. `U4-native-matrix.csv` is a populated gating matrix, not a passed/skipped acceptance batch. "
 "No U4 contention/fault/whole-runtime qualification was run. Isolated changed-loader probes do not receive U4 credit.")
section("13. Failures, fixes and justified retries",
 "All build command stdout/stderr and input hashes are retained. Coherent source iterations caused dependent native artifacts to rebuild; "
 "unchanged compiled objects/probes were reused only with exact input/output hash checks. No A39/A40.1/A40.2/A40.3/A40.8/A40.9 historical test batch was rerun; no UFFD retry.\n\n"
 "Initial ad-hoc type check lacked retained PNPM typeRoots (raw diagnostics retained); explicit Node 25.9.5 definitions then identified "
 "new invalid `fs.constants.O_CLOEXEC`, removed in favor of libuv close-on-exec semantics. Final four-file baseline/current comparison: "
 "zero introduced diagnostics, but four unchanged standalone diagnostics remain (one missing future `node:sqlite.Database` export; "
 "three import.meta/CommonJS-mode diagnostics). Full semantic pass is FALSE; no config or dependency fix was attempted. "
 "Full API typecheck was not run.\n\n"
 "Final changed-source results: six C native targets compile under -Wall -Wextra -Werror; "
 "22 actual wire/SCM/FD cases, six bounded-pinning negatives/FD-balance checks and four sealed-image/unbound-registration checks pass. "
 "Python/TypeScript syntax checks pass. These 32 cases are new A415 paths, not the historical URI batch. "
 "No Guardian process/production actor or file-backed DB was started by these probes. Mandatory integrated U2 acceptance NOT RUN "
 "because mandatory source work remains incomplete, not counted as skipped acceptance or a PASS.")
section("14. Every unresolved blocker",
 table(blockers,["id","title","location","currentBehavior"])+
 "\n`blockers.json` carries full classification, solution, proof and gate impact for every row. "
 "This is the set identified in the inspected areas, not a claim of an exhaustive semantic review of all repository source.")
section("15. Blocker classification",
 table(blockers,["id","classification","scope"])+
 "\nOnly B03 is exclusively an unsupplied external provider contract. B01/B02/B04-B12 and N01-N04 retain independent local work or qualification. "
 "Unresolved approved-oracle disposition cannot be decided by promoting drafts. No assertion is made that Replit lacks a capability.")
section("16. Mitigations and rejected alternatives",
 table(blockers,["id","solution"])+
 "\nRejected: fake native success callbacks; fabricated provider receipts; local allocation as external reservation; "
 "weakening map device checks; broad fork/clone allowance; calling a single-reference build concurrency proof; "
 "removing Owner's before-open guard; accepting a path/hash as loaded-object proof; treating an image-pair manifest as whole-runtime authority. "
 "Accepted only as source mechanisms, not unit closure: finite RPC, real parent credentials, sealed FD loading, exact kernel image proof and retained quarantine.")
section("17. Exact remaining work and gates",
 table(blockers,["id","remainingProof"])+
 "\nComplete these U2 source paths, stable final source-bound manifest/limits/callers, then mandatory integrated U2 acceptance exactly once "
 "for that stable completed identity. Only a genuine UNIT CLOSED permits U3; only U3 UNIT CLOSED permits U4. "
 "This delivery does not claim that all independent local implementation has finished.")
section("18. Preservation",
 f"Verified HEAD/tree/branch/history/index unchanged; {len(preserved)} other tracked files byte-identical to entry "
 "(any disclosed agent project note excluded from source export). All changes are in the P2.12 persistence boundary and its verification/delivery scripts. "
 "Protected Health V9/V2, Task #8, Phase1/2, protected Phase3 transport/parser, API code, schema/migrations, mobile callers, package manifests, "
 "lockfiles and runtime/config files unchanged. All historical source kept; no historical source restored. "
 "No commit/push/rebase/reset/merge/cherry-pick, Main promotion, deploy, migration, API/service start/restart, live database or R2 access, "
 "secret operations or UFFD retry. Only isolated :memory: anchor and generated inert test files used. "
 "Ignored historical receipt preservation is operation-based, not falsely claimed as a complete pre-entry hash comparison.")
section("19. Artifact index",
 "`artifact-index.csv` and `ARCHIVE_MANIFEST.json` list actual relative paths, sizes and SHA-256. "
 "`SHA256SUMS` covers archive payload except itself. The report/manifest cannot contain their own self-referential digest. "
 "External `DELIVERY_MANIFEST_A40.15.json` records exact final ZIP bytes/hash, source/change/log counts, report path, HEADs and unit states. "
 "Source is the complete current relevant slice; each changed file has complete contents and an entry before-image where applicable. "
 "SDK/N-API headers used by current compile closure and built native products are included. Frozen Node/support binaries are referenced by "
 "verified identity, not repackaged or replaced.")
newBlockers=[b for b in blockers if b["newlyDiscovered"]]
section("NEWLY DISCOVERED BLOCKERS NOT LISTED IN A40.15",
 table(newBlockers,["id","location","currentBehavior","solution","remainingProof"])+
 "\nEach is mandatory U2 integration/recovery/loader scope, not an optional waiver. Implemented surrounding changes are in "
 "`complete-source.diff`; listed compatibility/full-loader/full-manifest/controller work remains incomplete. "
 "Additionally fixed during source implementation: inherited observer FD collision; raw SQLite FD handoff bypass; "
 "missing RPC cleanup interlock; RPC checkpoint/data-sync conflation; real fsync missing before creation SYNC; "
 "ignored extra payloads and insufficient typed reply correlation. Those fixes are compiled, but real authenticated physical I/O/recovery acceptance is still missing.")
section("Exact complete changed-source patch for rapid review",
 "Complete files are separately under `source/`. This is the full patch including new files, not a selected excerpt.\n\n```diff\n"+
 patch.decode()+"\n```\n")
report=OUT/"A40.15_FINAL_EXECUTION_REPORT.md"
report.write_text("# A40.15 FINAL EXECUTION REPORT\n\n"+"\n".join(sections))

# Assemble actual bytes. No environment/config/credential files or agent notes.
payload={}
assert git("final-head-before-archive","rev-parse","HEAD").decode().strip()==ENTRY["head"]
for n in sorted(sourceNames):payload["source/"+n]=(ROOT/n).read_bytes()
for n in sorted(changed):
 if n in ENTRY["files"]:payload["before/"+n]=git("before-"+Path(n).name,"show",ENTRY["head"]+":"+n)
for n,b in references.items():payload["references/A40.15/"+n]=b
headers=set()
for c in latest.values():
 if c["name"].startswith("compile-"):
  for n in c["inputs"]:
   if "/sqlite-sdk/" in n:headers.add((n,"sdk/sqlite/"+Path(n).name))
   if "/include/node/" in n:headers.add((n,"sdk/napi/"+n.split("/include/node/")[1]))
for n,dest in headers:payload[dest]=Path(n).read_bytes()
for f in OUT.rglob("*"):
 if f.is_file() and f.suffix!=".zip" and not f.name.startswith("DELIVERY_MANIFEST") and f.name not in ("ARCHIVE_MANIFEST.json","artifact-index.csv","SHA256SUMS"):
  payload["evidence/"+str(f.relative_to(OUT))]=f.read_bytes()
payload["A40.15_FINAL_EXECUTION_REPORT.md"]=report.read_bytes()
rows=[dict(path=n,bytes=len(b),sha256=sha(b)) for n,b in sorted(payload.items())]
csvfile("artifact-index.csv",rows);payload["artifact-index.csv"]=(OUT/"artifact-index.csv").read_bytes()
manifest=dict(files=rows,sourceFiles=len(sourceNames),changedFiles=len(changed),productionChanged=len(production),
 rawLogs=sum(n.endswith((".stdout",".stderr")) for n in payload),entryHEAD=ENTRY["head"],finalHEAD=ending["head"],units=units)
save("ARCHIVE_MANIFEST.json",manifest);payload["ARCHIVE_MANIFEST.json"]=(OUT/"ARCHIVE_MANIFEST.json").read_bytes()
payload["SHA256SUMS"]=("".join(sha(b)+"  "+n+"\n" for n,b in sorted(payload.items()))).encode()
archive=OUT/"RAHAL_P2.12_A40.15_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(archive,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for n,b in sorted(payload.items()):z.writestr(n,b)
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None and set(z.namelist())==set(payload)
 for n,b in payload.items():assert sha(z.read(n))==sha(b),n
for n,v in changed.items():assert sha((ROOT/n).read_bytes())==v["after"]
assert sha((ROOT/ENTRY["indexPath"]).read_bytes())==ENTRY["indexSHA256"]
envelope=dict(manifest,archiveName=archive.name,archiveBytes=archive.stat().st_size,archiveSHA256=sha(archive.read_bytes()),
 reportPath="A40.15_FINAL_EXECUTION_REPORT.md",sourceDiff=dict(path="evidence/complete-source.diff",bytes=len(patch),sha256=sha(patch)),
 scope="PARTIAL_SOURCE_DELIVERY_NOT_P2.12_CLOSURE")
save("DELIVERY_MANIFEST_A40.15.json",envelope)
print(json.dumps({k:envelope[k] for k in ("archiveName","archiveBytes","archiveSHA256","sourceFiles",
 "changedFiles","productionChanged","rawLogs","entryHEAD","finalHEAD","scope")}))
