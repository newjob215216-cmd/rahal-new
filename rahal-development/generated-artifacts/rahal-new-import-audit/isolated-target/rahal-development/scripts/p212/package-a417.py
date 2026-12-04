"""Ending live source and honest scoped evidence; never a unit-close receipt."""
import csv,datetime,difflib,hashlib,io,json,os,subprocess,sys,time,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=Path(sys.argv[1]).resolve()
assert OUT.parent==ROOT/"generated-artifacts/p212-a417"
P="artifacts/rahal/lib/rawEvidence/";S="scripts/p212/"
ENTRY=json.loads((OUT/"entry.json").read_text());RESULT=json.loads((OUT/"build-results.json").read_text())
assert RESULT["errors"] is None
def sha(data):return hashlib.sha256(data).hexdigest()
def save(name,value):(OUT/name).write_text(json.dumps(value,indent=2)+"\n")
def csvfile(name,rows):
 assert rows
 text=io.StringIO();writer=csv.DictWriter(text,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
 (OUT/name).write_text(text.getvalue())
LOG=[]
def git(label,*args):
 command=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",
  "-c","diff.autoRefreshIndex=false",*args]
 start=datetime.datetime.now(datetime.timezone.utc).isoformat();clock=time.monotonic()
 # Preserve inherited read-only workspace Git context; never override guards.
 r=subprocess.run(command,cwd=ROOT,capture_output=True,timeout=45)
 stem=f"package-{len(LOG)+1:03}-{label}"
 for ext,data in [("stdout",r.stdout),("stderr",r.stderr)]:(OUT/(stem+"."+ext)).write_bytes(data)
 LOG.append(dict(command=command,started=start,exitCode=r.returncode,elapsedSeconds=time.monotonic()-clock,
  stdout=stem+".stdout",stderr=stem+".stderr"))
 save("package-commands.json",LOG);assert r.returncode==0,(label,r.stderr)
 return r.stdout
ending={key:git(key,*args).decode().strip() for key,args in [
 ("branch",["branch","--show-current"]),("head",["rev-parse","HEAD"]),
 ("tree",["rev-parse","HEAD^{tree}"]),("status",["status","--porcelain=v1"])]}
assert all(ENTRY[k]==ending[k] for k in ("head","branch","tree"))
assert sha((ROOT/ENTRY["indexPath"]).read_bytes())==ENTRY["indexSHA256"]
assert not git("staged","diff","--cached","--name-only")
git("diff-check","diff","--no-ext-diff","--no-textconv","--check")
git("name-status","diff","--no-ext-diff","--no-textconv","--name-status")
git("stat","diff","--no-ext-diff","--no-textconv","--stat")
changed={};preserved={}
for name,h in ENTRY["files"].items():
 f=ROOT/name;now=sha(f.read_bytes()) if f.is_file() else "ABSENT"
 if now==h:preserved[name]=h
 else:changed[name]={"before":h,"after":now,"kind":"MODIFIED"}
for name in filter(None,git("untracked","ls-files","--others","--exclude-standard","-z").decode().split("\0")):
 if name not in ENTRY["untracked"]:
  changed[name]={"before":"ABSENT","after":sha((ROOT/name).read_bytes()),"kind":"ADDED"}
assert changed and all(n.startswith((P,S)) and r["after"]!="ABSENT" for n,r in changed.items())
production=[n for n in changed if n.startswith(P)]
diff=git("complete-diff","diff","--no-ext-diff","--no-textconv","--binary","--full-index",ENTRY["head"],"--",P,S)
for n,row in sorted(changed.items()):
 if row["kind"]=="ADDED":
  diff+=(f"diff --git a/{n} b/{n}\nnew file mode 100644\n"+
   "".join(difflib.unified_diff([],(ROOT/n).read_text().splitlines(keepends=True),
    fromfile="/dev/null",tofile="b/"+n))).encode()
(OUT/"complete-source.diff").write_bytes(diff)
save("ending.json",dict(ending,indexSHA256=ENTRY["indexSHA256"],changedFiles=changed))
save("preserved-tracked-files.json",preserved)
csvfile("changed-files.csv",[dict(path=n,scope="production" if n in production else "qualification_delivery",**r)
 for n,r in sorted(changed.items())])
commands=json.loads((OUT/"commands.json").read_text());validity=[];latest={}
for command in commands:
 mismatch=[n for n,h in command["inputs"].items() if not Path(n).is_file() or sha(Path(n).read_bytes())!=h]
 row=dict(name=command["name"],exitCode=command["exitCode"],stdout=command["stdout"],
  matchesFinalInputs=not mismatch,supersededInputs=mismatch)
 validity.append(row)
 if not mismatch and command["exitCode"]==0:latest[command["name"]]=command
required=["current-source-discovery","compile-reader.so","compile-combined.so","compile-guardian",
 "compile-focused","new-identity-transport","runtime-support-identity"]
assert all(n in latest for n in required),[n for n in required if n not in latest]
save("command-source-validity.json",validity)
save("current-input-build-receipts.json",dict(commands=[latest[n] for n in required],
 scope="CHANGED_COMPONENTS_NOT_UNIT_ACCEPTANCE",sourceComplete=False,allInputsStillExact=True))
inventory=json.loads((OUT/"current-allocation-inventory.json").read_text())
assert inventory["sourceSHA256"]==RESULT["inventory"]["sourceSHA256"]
assert all((ROOT/n).is_file() and sha((ROOT/n).read_bytes())==h for n,h in inventory["files"].items())
canonicalPath=ROOT/"generated-artifacts/p212-a402/qualification-complete/inventory/inventory.json"
canonical=json.loads(canonicalPath.read_text());assert len(canonical["sites"])==839
current={s["site"]:s for s in inventory["sites"]};original={s["site"]:s for s in canonical["sites"]}
siteRows=[]
for name in sorted(set(original)|set(current)):
 old=original.get(name);now=current.get(name);r=now or old
 siteRows.append(dict(site=name,canonical=name in original,current=name in current,
  source=r["file"],symbol=r["function"],creator=r["creator"],allocator=r["allocator"],
  canonicalSHA256=old["sha256"] if old else "NOT_CANONICAL",
  currentSHA256=now["sha256"] if now else "NOT_DISCOVERED",
  creatorLine=now["line"] if now else "NOT_DISCOVERED",candidateTerm=now.get("candidateTerm") or "NONE" if now else "NONE",
  semanticDisposition="UNREVIEWED_NOT_AN_ACCEPTED_BOUND",
  acceptedBytes="UNKNOWN",metadata="UNKNOWN",actors="UNKNOWN",instances="UNKNOWN",
  phases="UNPROVED",overlap="UNPROVED",lifetime="UNPROVED",destructor="UNPROVED",
  routeStatus="WHOLE_ENGINE_ADMISSION_REFUSED; no per-site finite proof asserted"))
csvfile("canonical-and-descendant-resource-sites.csv",siteRows)
save("resource-reconciliation-summary.json",dict(canonicalPath=str(canonicalPath),
 canonicalSHA256=sha(canonicalPath.read_bytes()),canonicalSites=839,currentSites=len(current),
 canonicalStillDiscovered=len(set(original)&set(current)),newDescendantSites=len(set(current)-set(original)),
 canonicalNoLongerDiscovered=len(set(original)-set(current)),semanticReviewComplete=False,
 perSiteRegistryIntegrated=False,wholeEngineMaximum="UNKNOWN",
 knownSessionStaticPayload=RESULT["focused"]["knownSessionStaticPayload"],
 payloadMeaning="Only fixed session state; excludes stack/kernel/loader/runtime/allocator metadata and is NOT policy"))
directive=ROOT/"attached_assets/RAHAL_P2.12_A40.17_MASTER_HANDOFF_1795374822866.zip"
with zipfile.ZipFile(directive) as z:
 blockers=list(csv.DictReader(io.StringIO(z.read("A40.17_BLOCKER_CLOSURE_MATRIX.csv").decode())))
assert len(blockers)==20
locations={
 "B01":("sourcePolicyA40.node.h","inventoryComplete=0"),
 "B02":("inspectionGuardianA27.node.c","metadata_authority403={0}"),
 "B03":("inspectionGuardianA27.node.c","static R40Provider provider40"),
 "B04":("actorExecA416.node.h","r416_actor_exec"),
 "B05":("guardianServiceA415.node.h","r415_root_valid"),
 "B06":("guardianIoA415.node.h",".iVersion=1"),
 "B07":("guardianServiceA415.node.h","static R415Service r417_services"),
 "B08":("privateConnectionA29.node.ts","throwBeforeOpening29();"),
 "B09":("storeOwnership.node.ts","guardianSqliteUri413(inspected"),
 "B10":("guardianServiceA415.node.h","q->category>=4"),
 "B11":("guardCatalog.node.ts","ORACLE_UNRESOLVED"),
 "B12":("inspectionGuardianA27.node.c","r416_actor_exec"),
 "N01":("journalCompatibilityA416.node.h","r416_journal_read"),
 "N02":("pinnedImageA415.node.ts","pinImage415"),
 "N03":("inspectionRunA27.node.py","nativeImages"),
 "N04":("inspectionGuardianA27.node.c","--bootstrap"),
 "N05":("sourcePolicyA40.node.h",'TERM40("Owner"'),
 "N06":("resourceEnvelopeA40.node.h","#define R40_TERMS"),
 "N07":("guardianServiceA415.node.h","r417_reference_moved"),
 "N08":("sealedImageA415.node.h","r416_seal_image_limit")}
def locate(file,needle):
 f=ROOT/P/"persistence"/file
 rows=f.read_text().splitlines()
 found=[str(i+1) for i,line in enumerate(rows) if needle in line]
 return str(f.relative_to(ROOT))+":"+(",".join(found) if found else "SYMBOL_NOT_FOUND")
updates={
 "B01":"Exact current build/source catalog and corrected Owner binding; no canonical semantic review or finite whole-engine policy.",
 "B06":"Actual existing-object xAccess now reaches Guardian under retained typed object/ticket checks. SHM remains iVersion=1, not v2.",
 "B07":"Bounded 8-session native state, kernel credential/PID-start/channel identity, fair poller and per-session dispatch/quarantine. Only primary production adoption is connected. Additional actor launch, exact durable reference records and concurrency remain OPEN.",
 "B10":"Narrowed acquired operation/flags before tickets; existing-file access and renamed-file close implemented. Missing-object namespace probe, other temp classes and ten-category end-to-end lifecycle remain OPEN.",
 "N05":"Production Owner term now names privateConnectionA29.node.ts/openStoreConnection29; generated current-source binding independently asserted.",
 "N07":"Canonical nofollow entry versus pinned FD/root/mount comparison replaces constant zero; rename/symlink/hardlink/unlink/identity-error component checks passed. Admitted VFS acceptance not run."}
for row in blockers:
 row["current_source_location"]=locate(*locations[row["id"]])
 row["current_source_progress"]=updates.get(row["id"],"No new implementation or acceptance claim for this condition.")
 row["source_repair"]="IMPLEMENTED_NOT_INTEGRATED_ACCEPTANCE" if row["id"] in ("N05","N07") else "INCOMPLETE"
 # Unit conditions remain open; source-repaired subdefects are not gate passes.
 row["status"]="OPEN"
csvfile("blocker-closure-matrix.csv",blockers)
newIssues=[
 dict(id="A417-01",state="SOURCE_REPAIRED",source=locate("guardianClientA415.node.h","R417Reply"),
  issue="Client callbacks consumed shared decoded reply after exchange lock release.",
  solution="Copy bounded reply into per-call custody before unlocking; poison state is atomic.",
  remainingImpact="Whole-engine stack cost and admitted concurrent workload still unqualified."),
 dict(id="A417-02",state="SOURCE_REPAIRED",source=locate("guardianGrantPolicyA417.node.h","r417_grant_operation"),
  issue="Acquired open flags/operation not retained; later operation could broaden requested access before physical IO.",
  solution="Retain acquisition operation/flags; validate exact OPEN, readonly writes/truncation, scalar extents and known routes before journal/ticket effects.",
  remainingImpact="No admitted production authority installed; full caller-path qualification pending."),
 dict(id="A417-03",state="SOURCE_REPAIRED",source=locate("guardianServiceA415.node.h","r->closed?o->fd"),
  issue="Canonical-entry check could prevent physical close after an actual rename/unlink.",
  solution="Verify pinned inode/root independently for CLOSE, retain base FD identity for AFTER/settlement; never retry close.",
  remainingImpact="Final production close/recovery acceptance pending; physical object/provider obligation is not released by local close."),
 dict(id="A417-04",state="OPEN",source=locate("guardianServiceA415.node.h","if(!o||o->rpcConnection"),
  issue="A genuinely absent optional SQLite sidecar has no actual file object to lease for xAccess.",
  solution="Implement a separately typed namespace-owned observation obligation and durable journal custody; do not fabricate a file grant or bypass operation accounting.",
  remainingImpact="Positive SQLite startup/sidecar lifecycle remains blocked; existing-file probe support is not complete xAccess acceptance.")]
csvfile("newly-discovered-issues.csv",newIssues)
categories=[
 ("MAIN","engine_native_create402 / r40_local_create → r415_acquire_service → r415_physical","Physical existing-object IO implemented; original-readonly/Owner admission and full lifecycle unqualified."),
 ("WAL","same native create/acquire/physical path; independent fresh-open OFDs","SHM v2 and admitted same-engine concurrent WAL unqualified."),
 ("SHM","r405_vfs_shm_map405 / r415_shm_settle / actual proxy methods","Actual proxy iVersion=1; no memory-only FD policy selected or false v2 claim."),
 ("SQLite temp","catalog.sqlite-journal through category 3 native create/acquire","Main-journal subset only; statement/temp/subjournal/superjournal/delete-on-close incomplete."),
 ("Worker","r408_dynamic_site / r408_dynamic_leaf / r40_local_create","Dynamic native helpers exist; actual bounded Worker caller/transport/startup remains unconnected."),
 ("Scratch","engine_admit39 → bootstrap provision → engine native directory → r403_namespace_bind","Production namespace bind source retained; metadata/provider authority prevents admission."),
 ("Registry","engine_registry_write403 → r403_record_for embedded bounded registry","Native journal routing exists; complete operational recovery/release acceptance pending."),
 ("Cleanup journal","r403_bootstrap_provision → r403_record_for / r403_namespace_commit","Existing v2 writer unchanged; exact durable multi-session reference sideband not implemented."),
 ("Recovery","a27_marker / journalCompatibilityA416 / native quarantine_recovery","Bounded v1 decoder retained; source-bound full two-slot startup/recovery acceptance not run."),
 ("Other","r408_dynamic_site / r40_local_create / r40_local_release","Native dynamic source capability only; no complete actual caller lifecycle.")]
csvfile("ten-category-caller-matrix.csv",[dict(category=c,actualSourcePath=p,status="OPEN",
 createCopyGrowthReadWriteSyncCloseDeleteRecoverySettlement=d,
 authority="NOT_ADMITTED; provider UNKNOWN; metadata authority absent") for c,p,d in categories])
csvfile("physical-catalog-matrix.csv",[
 dict(requirement=k,required=n,current="NOT_OBSERVED_ON_ADMITTED_DATABASE",
  blocker="B08 actual Owner/Inspector admission and B11 operational Oracle unresolved",status="OPEN")
 for k,n in [("tables",9),("explicit indexes",46),("PK autoindexes",8),("foreign keys",39),
 ("operational guards G1-G10",10)]])
units=dict(U1="CLOSED",U2="OPEN",U3="NOT_ACTIVATED",U4="NOT_ACTIVATED",
 officialProgress="25%",applicationAdmission="CLOSED",nativeMaterialization="REFUSED",
 capacityStatus="NOT_RESERVED",accountingComplete=False,integratedAcceptanceRun=False,
 completeRequestedImplementationDelivered=False)
save("unit-state.json",units)
save("preservation-results.json",dict(branchHEADTreeIndex="IDENTICAL_TO_LIVE_ENTRY",
 trackedProtectedFiles="BYTE_IDENTICAL_TO_ENTRY",otherTrackedFiles=len(preserved),
 workingTreeClean=False,entryWasClean=not ENTRY["status"],
 boundariesNotCrossed=["Git/index/ref/history writes","Main promotion","API/service startup or restart",
 "deployment","migration","live DB/R2 access","secret/configuration/package/lockfile changes",
 "UFFD retry","U3/U4 activation"],
 historicalEvidence="Historical tracked hashes preserved. Pre-entry ignored artifacts were not exhaustively hashed.",
 rawLogScope="Build, new focused qualification and package subprocess output is attached; exploratory chat-only file reads are not fabricated as complete raw command transcripts."))
before=zipfile.ZipFile(OUT/"entry-source.zip");sourceFiles=[]
for folder in [ROOT/P,ROOT/S]:
 for p in folder.rglob("*"):
  if p.is_file() and p.suffix in (".ts",".mjs",".cjs",".py",".c",".h",".md") and not p.is_symlink() and \
    not any(x in p.parts for x in ("native-artifacts","node_modules")):sourceFiles.append(p)
sourceFiles=sorted(set(sourceFiles))
save("source-hashes.json",{str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in sourceFiles})
historical=ROOT/"generated-artifacts/p212-a416/delivery-1795372514013023621/RAHAL_P2.12_A40.16_SOURCE_AND_CHANGE_PACKAGE.zip"
assert sha(historical.read_bytes())=="54ec92cdec5cc672436b7d8717f065e2b031ae0f319c7277c8f71aa79d3ae710"
save("historical-reference.json",dict(path=str(historical),sha256=sha(historical.read_bytes()),
 role="Historical comparison only; never restored over live source"))
with zipfile.ZipFile(historical) as z:
 matches=[]
 for member in z.namelist():
  if member.startswith("source/"):
   n=member[len("source/"):]
   if n.startswith((P,S)):
    matches.append(dict(path=n,historicalSHA256=sha(z.read(member)),
     currentSHA256=sha((ROOT/n).read_bytes()) if (ROOT/n).is_file() else "ABSENT"))
 save("historical-source-comparison.json",matches)
report=f"""# A40.17 source implementation and scoped evidence

## Exact outcome
U1 CLOSED; U2 OPEN; U3/U4 NOT ACTIVATED. **The complete requested end-to-end implementation is not finished.**
No UNIT CLOSED or implementation-gate PASS is claimed. Mandatory integrated U2 acceptance was not run:
source completion and admitted startup prerequisites remain unsatisfied.

## Live baseline and preserved source
Branch `{ending['branch']}`, HEAD `{ending['head']}`, tree `{ending['tree']}`.
Index SHA-256 `{ENTRY['indexSHA256']}` remained identical. Entry was clean; ending tree
contains {len(changed)} intentional changed/new files ({len(production)} production).
The historical A40.16 archive was hash-verified but not restored.

## Actual connected changes
- Guardian: bounded eight-session state with per-actor kernel credentials, PID/start,
  Guardian epoch and socket dev/inode identity; bounded fair poller, independent frame/
  sequence/reference arenas, relevant-session quarantine. Primary Owner adoption uses
  this actual broker path. Other actor launch/adoption and durable reference identity
  are NOT presented as complete multi-session production integration.
- Client: bounded per-call reply custody before releasing the exchange lock; atomic
  poison state; no callback consumes the shared reply arena after unlock.
- Grant enforcement: exact acquired operation/open flags retained and checked before
  ticket/journal effects; readonly mutation and unknown operation routes refused.
- File controls: real nofollow canonical entry/pinned inode/mount verification for
  HAS_MOVED; actual movement is distinguished from identity errors. CLOSE can use the
  retained pinned identity after rename/unlink without releasing physical obligations.
- Existing-object xAccess: authenticated typed object/ticket path reaches a Guardian
  O_PATH/faccessat2 probe. No missing-file storage grant is fabricated. Genuinely
  absent sidecar observation remains an explicit unresolved namespace-capability gap.
- Correct actual Owner source/function and current generated build binding; exact
  session static payload recorded, not promoted into a finite whole-engine policy.

## Focused checks and current-input builds
Changed Reader, combined extension, Guardian and new focused harness compiled with
`-O2 -Wall -Wextra -Werror -fstack-usage`. New focused checks:
{RESULT['focused']['checks']}, including two real kernel-credential channels.
The harness uses isolated posix_spawn children only to check transport primitives;
it is NOT qualification of the approved production clone3/cgroup/COW path.
No fake capacity/provider/host or successful authentication callback was installed.
Current-input command receipts and raw stdout/stderr are attached, including the
superseded focused-harness compile failure. No prior successful test batch was
rerun as unit acceptance. No full API typecheck was run.

Approved Node/support identities were checked with Python SHA-256 and sha256sum,
resolved ELF paths and actual loaded libatomic maps, then rechecked after this
qualification. Reader/combined runtime loading and positive admitted SQLite/VFS
startup were NOT newly qualified by these compile/component checks.

## Resource and catalog matrices
Canonical inventory: 839 historical candidates; current discovery: {len(current)}.
The full canonical/descendant reconciliation is attached. It is explicitly NOT a
complete semantic review or per-site pre-effect registry. Unknown bytes, metadata,
actors, overlap/lifetime and destruction are not zero. Whole-engine maximum UNKNOWN.
The physical catalog matrix retains 9 tables, 46 explicit indexes, 8 PK autoindexes,
39 foreign keys and 10 operational guards as required but not observed/accepted.
No draft trigger or Guard Oracle was approved or installed.

## Remaining blockers and exact engineering work
The complete 20-row Owner blocker matrix, new issue matrix and ten-category caller
matrix are included with current source locations, required repair and impact.
N05/N07 received source repairs, not integrated closure receipts. Major remaining
work: exact durable multi-session/reference/OFD journal, actual secondary actor
launch integration, SHM v2 under an approved capability policy, genuine local
metadata authority, provider trust/reservation/release contract, actual Inspector/
Owner admission and dual-capability backup, all-category lifecycles, complete
839+ semantic resource accounting, operational Guard Oracle, and complete actor/
loader/mapping/COW/startup closure. Additional independent source work remains;
this delivery does not claim it has all been exhausted or that only external
blockers remain.

## Preservation
Every tracked path outside the scoped source changes is byte-identical to entry,
including protected Health, Task #8, Phase 1/2, mobile/API/schema/config/package
files. Branch, HEAD, tree and index are unchanged. No commits, pushes, Git rewrite,
Main promotion, API restart, deployment, migration, live DB/R2 access or UFFD retry.
Historical tracked evidence and the verified A40.16 archive remain intact.
Ignored historical artifacts were not exhaustively inventoried at entry; no false
claim of a pre-entry all-history checksum comparison is made.

## Package
Actual ending source files (not only hashes), changed source, before-images, full
unified diff, source hashes, build inputs/receipts/raw logs, runtime identity and
preservation results are included. No archived source was restored over live.
ZIP size and SHA-256 are in the externally generated delivery manifest.
"""
(OUT/"A40.17_FINAL_TECHNICAL_REPORT.md").write_text(report)
archive=OUT/"RAHAL_P2.12_A40.17_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for p in sourceFiles:z.writestr("source/"+str(p.relative_to(ROOT)),p.read_bytes())
 for n,row in sorted(changed.items()):
  z.writestr("changed-source/"+n,(ROOT/n).read_bytes())
  if row["before"]!="ABSENT":z.writestr("before-images/"+n,before.read(n))
 vendor=set()
 for command in [latest[n] for n in required]:
  for name in command["inputs"]:
   p=Path(name)
   if p.suffix==".h" and p.is_relative_to(ROOT/"generated-artifacts") and p!=OUT/"source-bindings.h":
    vendor.add(p)
 for p in sorted(vendor):z.writestr("build-inputs/"+str(p.relative_to(ROOT)),p.read_bytes())
 z.writestr("changes/complete-source.diff",diff)
 with zipfile.ZipFile(directive) as owner:
  for n in owner.namelist():z.writestr("owner-directive/"+n,owner.read(n))
 for p in sorted(OUT.rglob("*")):
  if not p.is_file() or p==archive or p.name in ("entry-source.zip","DELIVERY_MANIFEST_A40.17.json"):continue
  if any(x.startswith("identity-cases-") for x in p.relative_to(OUT).parts):continue
  z.writestr("evidence/"+str(p.relative_to(OUT)),p.read_bytes())
before.close()
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for n in changed:
  assert z.read("changed-source/"+n)==(ROOT/n).read_bytes()
 for p in sourceFiles:assert z.read("source/"+str(p.relative_to(ROOT)))==p.read_bytes()
manifest=dict(archive=str(archive.relative_to(ROOT)),bytes=archive.stat().st_size,sha256=sha(archive.read_bytes()),
 sourceFiles=len(sourceFiles),changedProductionFiles=len(production),changedFiles=len(changed),
 focusedChecks=RESULT["focused"]["checks"],commands=len(commands),units=units,
 report=str((OUT/"A40.17_FINAL_TECHNICAL_REPORT.md").relative_to(ROOT)))
save("DELIVERY_MANIFEST_A40.17.json",manifest);print(json.dumps(manifest,indent=2))
