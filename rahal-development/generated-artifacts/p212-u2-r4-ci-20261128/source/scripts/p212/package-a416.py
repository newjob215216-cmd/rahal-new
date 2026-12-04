"""Exact live-entry delta and scoped evidence. No Git/config/service writes."""
import csv,datetime,difflib,hashlib,io,json,re,subprocess,sys,time,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=Path(sys.argv[1]).resolve()
assert OUT.parent==ROOT/"generated-artifacts/p212-a416"
P="artifacts/rahal/lib/rawEvidence/persistence/"
ENTRY=json.loads((OUT/"entry.json").read_text())
RESULT=json.loads((OUT/"build-results.json").read_text());assert RESULT["errors"] is None
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",
 "-c","diff.autoRefreshIndex=false"]
LOG=[]
def sha(data):return hashlib.sha256(data).hexdigest()
def save(name,value):(OUT/name).write_text(json.dumps(value,indent=2)+"\n")
def git(label,*args):
 command=GIT+list(args);start=datetime.datetime.now(datetime.timezone.utc).isoformat();clock=time.monotonic()
 r=subprocess.run(command,cwd=ROOT,capture_output=True);stem=f"package-{len(LOG)+1:02}-{label}"
 for ext,data in [("stdout",r.stdout),("stderr",r.stderr)]:(OUT/(stem+"."+ext)).write_bytes(data)
 LOG.append(dict(command=command,exitCode=r.returncode,started=start,
  ended=datetime.datetime.now(datetime.timezone.utc).isoformat(),elapsedSeconds=time.monotonic()-clock,
  stdout=stem+".stdout",stderr=stem+".stderr"))
 save("package-commands.json",LOG);assert r.returncode==0,(label,r.stderr)
 return r.stdout
def csvfile(name,rows):
 assert rows
 s=io.StringIO();w=csv.DictWriter(s,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
 (OUT/name).write_text(s.getvalue())
def table(rows,keys):
 return "| "+" | ".join(keys)+" |\n|"+"|".join("---" for _ in keys)+"|\n"+"".join(
  "| "+" | ".join(str(r.get(k,"")).replace("|","/").replace("\n"," ") for k in keys)+" |\n" for r in rows)
ending={key:git(key,*args).decode().strip() for key,args in [
 ("branch",["branch","--show-current"]),("head",["rev-parse","HEAD"]),("tree",["rev-parse","HEAD^{tree}"]),
 ("status",["status","--porcelain=v1"]),("history",["log","-4","--format=%H %P %s"])]}
assert all(ENTRY[k]==ending[k] for k in ("head","branch","tree"))
assert sha((ROOT/ENTRY["indexPath"]).read_bytes())==ENTRY["indexSHA256"]
assert not git("staged","diff","--cached","--name-only")
git("diff-check","diff","--no-ext-diff","--no-textconv","--check")
git("name-status","diff","--no-ext-diff","--no-textconv","--name-status")
git("stat","diff","--no-ext-diff","--no-textconv","--stat")
changed={};preserved={}
for n,h in ENTRY["files"].items():
 f=ROOT/n;now=sha(f.read_bytes()) if f.is_file() else "ABSENT"
 if now==h:preserved[n]=h
 else:changed[n]={"before":h,"after":now,"kind":"MODIFIED"}
untracked=set(filter(None,git("untracked","ls-files","--others","--exclude-standard","-z").decode().split("\0")))
for n in untracked-set(ENTRY["untracked"]):
 changed[n]={"before":"ABSENT","after":sha((ROOT/n).read_bytes()),"kind":"ADDED"}
notes={n:v for n,v in changed.items() if n.startswith(".agents/memory/")}
changed={n:v for n,v in changed.items() if n not in notes}
assert changed and all(n.startswith((P,"scripts/p212/")) for n in changed)
assert all(v["after"]!="ABSENT" for v in changed.values())
production=[n for n in changed if n.startswith(P)]
patch=git("full-source-diff","diff","--no-ext-diff","--no-textconv","--binary","--full-index",ENTRY["head"],
 "--","artifacts/rahal/lib/rawEvidence","scripts/p212")
for n,v in sorted(changed.items()):
 if v["kind"]=="ADDED":
  patch+=(f"diff --git a/{n} b/{n}\nnew file mode 100644\n"+
   "".join(difflib.unified_diff([],(ROOT/n).read_text().splitlines(keepends=True),
     fromfile="/dev/null",tofile="b/"+n))).encode()
(OUT/"complete-source.diff").write_bytes(patch)
save("ending.json",dict(ending,indexSHA256=ENTRY["indexSHA256"],changedFiles=changed))
save("preserved-tracked-files.json",preserved)
save("preservation-results.json",dict(branchHEADTreeIndex="IDENTICAL_TO_LIVE_ENTRY",
 trackedProtectedFiles="BYTE_IDENTICAL_TO_ENTRY",otherTrackedFiles=len(preserved),
 entryClean=ENTRY["status"]=="",endingClean=False,
 privateAgentNotesExcluded=list(notes),
 notPerformed=["Git/index/ref writes","API/service start or restart","Main promotion","deployment","migration",
 "live database access","R2 access","secret/configuration/package/lockfile changes","UFFD retry","U3/U4 activation"],
 workflowObservation="Workflows were already failed at entry; none were started/restarted",
 historicalEvidence="Historical files untouched. Tracked-file hashes checked; no pre-entry inventory of all ignored historical artifacts.",
 rawLogScope="All build and packaging subprocesses below captured; exploratory chat shell reads are not represented as fabricated raw logs."))
csvfile("changed-files.csv",[dict(path=n,classification="production" if n in production else "qualification_delivery",
 **v) for n,v in sorted(changed.items())])
commands=json.loads((OUT/"commands.json").read_text())
validity=[]
for r in commands:
 mismatch=[n for n,h in r["inputs"].items() if not Path(n).is_file() or sha(Path(n).read_bytes())!=h]
 validity.append(dict(name=r["name"],stdout=r["stdout"],exitCode=r["exitCode"],
  matchesFinalSource=not mismatch,supersededInputs=mismatch))
save("command-source-validity.json",validity)
latest={}
for r,v in zip(commands,validity):
 if r["exitCode"]==0 and v["matchesFinalSource"]:latest[r["name"]]=r
required=["compile-reader.so","compile-combined.so","compile-guardian","compile-owner-support.node",
 "compile-support-run","compile-focused","changed-behavior","sealed-owner-support","changed-types","trampoline-disassembly"]
assert all(n in latest for n in required)
save("current-input-build-receipts.json",dict(commands=[latest[n] for n in required],
 retainedUnchangedHost=RESULT["retainedHost"],scope="NOT_UNIT_ACCEPTANCE",
 allInputsStillExact=True,integratedAcceptanceRun=False))
# Compare EVERY source member in the actual A415 archive, including unchanged
# members. These are historical comparisons, never restored source.
prior=ROOT/"generated-artifacts/p212-a415/delivery-1795366507185859112/RAHAL_P2.12_A40.15_SOURCE_AND_CHANGE_PACKAGE.zip"
assert sha(prior.read_bytes())=="f34642deceb84cfd8142cfbb4c098106b3de61af3d2cc73d1da96b01883e3652"
historical=[]
with zipfile.ZipFile(prior) as z:
 for member in z.namelist():
  if not member.startswith("source/") or member.endswith("/"):continue
  n=member[len("source/"):];h=sha(z.read(member));f=ROOT/n
  current=sha(f.read_bytes()) if f.is_file() else None
  historical.append(dict(member=member,livePath=n,historicalSHA256=h,entrySHA256=ENTRY["files"].get(n),
   finalSHA256=current,disposition="NOT_PRESENT" if current is None else "MATCHED" if h==current else "CHANGED"))
assert historical
save("historical-source-reconciliation.json",historical)
with zipfile.ZipFile(ROOT/"attached_assets/RAHAL_P2.12_A40.16_MASTER_HANDOFF_1795372455841.zip") as z:
 refs={n:z.read(n) for n in z.namelist() if not n.endswith("/")}
 matrix=next(b for n,b in refs.items() if n.endswith("BLOCKER_CLOSURE_MATRIX.csv"))
 rows=list(csv.DictReader(io.StringIO(matrix.decode())))
updates={
 "B01":("Exact fixed-evidence mask/nonzero costs and term multiplicities enforced; three new terms remain explicitly unproved.",
  "Canonical 839 plus descendant semantic review and supported fixed/kernel/V8 maxima remain incomplete."),
 "B02":("No metadata authority fabricated or installed.","Pinned physical metadata pool and real reserve/verify/consume/release remain local work."),
 "B03":("Read-only integration/docs discovery performed; no provider control-plane contract established.",
  "Actual authenticated provider, trust root, reservation and release contract unsupplied; provider UNKNOWN."),
 "B04":("Real bootstrap fork route replaced by private clone3 VM|VFORK|INTO_CGROUP -> syscall-only execveat trampoline, sealed approved runtime and child FD plan.",
  "Compiled/disassembled only; actual kernel/seccomp/cgroup/trace/first-effect/exit-error qualification and supervisor fallback incomplete."),
 "B05":("Connected existing client/dispatcher changed for full-range I/O and bounded references.",
  "Real provider/root/resource/metadata admission missing; positive authenticated lifecycle NOT RUN."),
 "B06":("Full-range read/write tickets now chunk into 4096-byte frames with monotonic offsets, whole-ticket deadline, zero-tail short reads and partial-effect retention.",
  "Proxy remains honest iVersion=1. SHM v2, all temp/open/access/delete/control paths incomplete."),
 "B07":("Finite 16-reference table accepts independent connection IDs; fresh physical openat OFDs, per-reference ticket/range/lock state and durable reference count.",
  "Single authenticated Owner channel/serialized per-object ticket; multi-process channel routing/queues and durable per-reference identity/recovery not complete."),
 "B08":("Runtime-supported DatabaseSync alias and narrow extension overload; four scoped TS files now have zero diagnostics under actual ESM strategy.",
  "Trusted one-use Inspector/native initializer/approved oracle absent; throwBeforeOpening29 deliberately retained."),
 "B09":("Existing Guardian backup URI preserved.","Separate read-only source/writable destination capabilities and both actual VFS connections/backup remain unproved."),
 "B10":("Existing ten category sites preserved; native runtime memfd/FD custody source extended without claiming external capacity.",
  "All ten actual application/copy/recovery/cleanup callers not integrated."),
 "B11":("Denial-only/draft definitions preserved as unapproved design data.",
  "Operational accepted G1-G10 oracle not established; physical comparator acceptance NOT RUN."),
 "B12":("Added Owner support sealed image and native loaded-backing proof; runtime immutable copy and pre-exec FD custody implemented in guarded bootstrap.",
  "Whole runtime/support libraries/all actors/DSOs/VMA/FD/COW/cgroup coverage unqualified."),
 "N01":("Production namespace/bootstrap recovery now has exact legacy v1 decoding, v2 writes unchanged, mixed inventory support with no version rollback and quarantine/no authority restoration.",
  "Focused decoder/namespace cases passed; complete real bootstrap torn/mixed source-bound recovery and accounting acceptance incomplete."),
 "N02":("Actual Owner support caller no longer CJS-loads path; native parent seals FD23, Owner uses process.dlopen on pin, addon verifies real ELF/link-map/VMA backing.",
  "Lease/preload/worker/helper addons and whole process still not fully pinned/qualified."),
 "N03":("Three-image contract includes actual Owner support and validates before fixture runner effects.",
  "It is NOT complete source/runtime/actor/FD/cgroup/resource/startup manifest."),
 "N04":("Actual existing Guardian bootstrap now calls exec-first private launcher rather than fork/post-fork libc/environment mutation.",
  "Cold runner remains qualification/fixture-oriented; complete non-fixture admitted production startup controller absent.")
}
blockers=[]
for r in rows:
 ident=r["ID"];made,remaining=updates[ident]
 location=r["Current source location"].split(";")[0]
 file=location.split(":")[0]
 if "/" not in file:file=P+file
 text=(ROOT/file).read_text() if (ROOT/file).is_file() else ""
 locators={"B01":"r40_evaluate","B02":"metadata_authority403","B03":"provider40","B04":"r416_actor_exec",
  "B05":"r415_service_dispatch","B06":"r415_io","B07":"R415_REFS","B08":"throwBeforeOpening29",
  "B09":"guardianSqliteUri413(inspected","B10":"r403_sites","B11":"compareV2ReviewedGuardSpecification",
  "B12":"r415_loaded_image","N01":"r416_namespace_decode","N02":"supportModule","N03":"IMAGES =","N04":"--bootstrap"}
 override={"B01":"resourceEnvelopeA40.node.h","B04":"actorExecA416.node.h","B06":"guardianClientA415.node.h",
  "B05":"guardianServiceA415.node.h","B08":"privateConnectionA29.node.ts","B10":"storageSitesA403.node.h",
  "N01":"namespaceJournalA402.node.h","N02":"inspectionActualA27.node.ts","N04":"inspectionGuardianA27.node.c"}
 if ident in override:file=P+override[ident];text=(ROOT/file).read_text()
 line=next((i+1 for i,s in enumerate(text.splitlines()) if locators[ident] in s),None)
 blockers.append(dict(id=ident,classification=r["Classification"],status="OPEN",location=f"{file}:{line or 'LOCATOR_UNRESOLVED'}",
  symbol=locators[ident],changeMade=made,remaining=remaining,
  requiredAcceptance=r["Required final acceptance"],owner="External provider/Owner" if ident in ("B03","B11") else "Engineering and scoped qualification"))
save("blockers.json",blockers);csvfile("blocker-matrix.csv",blockers)
categories=["MAIN","WAL","SHM","SQLiteTemp","WorkerFiles","Scratch","Registry","CleanupJournal","RecoveryMetadata","Other"]
callers=["Guardian r415_acquire_service -> engine_native_create402 -> r415_physical",
 "Guardian WAL native site -> r415_acquire_service -> r415_physical",
 "r405_vfs_shm_map405 -> acquisition refused (no real lease)",
 "Main-journal fixed site subset -> r415_acquire_service",
 "runtimeReceiptA29 worker / dynamic site; Guardian production route incomplete",
 "engine_scratch403 -> bootstrap bind; authority missing",
 "registry_save30 -> embedded bootstrap journal",
 "r403_bootstrap_provision -> namespace journaling",
 "a27_marker / Guardian explicit recovery -> inventory only",
 "runtimeReceiptA29 helper / dynamic site; full producer route incomplete"]
r5=[dict(category=c,caller=callers[i],issuer="Single R39; independent local/provider authority still required",
 create="SOURCE_SUBSET_ONLY" if i in (0,1,3) else "NOT_FULLY_CONNECTED",
 readWriteSync="Chunked RPC source for admitted subset; no authenticated positive run" if i in (0,1,3) else "OPEN",
 deleteRecoveryClose="Reference close/quarantine implemented for subset; complete category terminal lifecycle OPEN",
 capacity="NOT_RESERVED",acceptance="NOT_RUN",status="OPEN") for i,c in enumerate(categories)]
csvfile("ten-category-lifecycle-matrix.csv",r5)
units=[dict(unit="U1",source="INHERITED",build="INHERITED",test="INHERITED",closed=True),
 dict(unit="U2",source="INCOMPLETE",build="CHANGED_COMPONENTS_ONLY",test="FOCUSED_ONLY",closed=False),
 dict(unit="U3",source="NOT_ACTIVATED",build="NOT_ACTIVATED",test="NOT_ACTIVATED",closed=False),
 dict(unit="U4",source="NOT_ACTIVATED",build="NOT_ACTIVATED",test="NOT_ACTIVATED",closed=False)]
save("unit-status.json",dict(units=units,officialCompletionPercent=25,
 applicationAdmission="CLOSED",nativeMaterialization="REFUSED",capacityStatus="NOT_RESERVED",accountingComplete=False))
save("final-acceptance-disposition.json",dict(executed=False,
 reason="U2 source is not complete/stable for unit acceptance. No fabricated mandatory acceptance receipt.",
 focusedChecks=RESULT["focused"],laterUnitsActivated=False))
save("physical-catalog-report.json",dict(status="OPEN_NOT_ACCEPTED",
 expected=dict(tables=9,explicitIndexes=46,pkAutoindexes=8,foreignKeys=39,guards="Owner-approved operational G1-G10"),
 ownerOracle="NOT_ESTABLISHED",actualOwnerOpened=False,comparisonRun=False,
 sourcePaths=[P+"guardCatalog.node.ts",P+"guardSpecification.node.ts",P+"operationalGuards.node.ts",P+"sqlite.node.ts"],
 decision="Supply immutable approved operational definitions or review/approve exact existing candidate definitions explicitly. Neither selected by Agent."))
save("provider-decision-packet.json",dict(status="UNKNOWN",actualProvider="NOT_ESTABLISHED",
 observedConnectedIntegrationQuery=[dict(name="Railway",route="mcp",status="connect",attached=False)],
 officialDocsQuery="App Storage authenticated capacity reservation API inode metadata disk space signed reservation release receipt",
 officialDocsResult="No relevant information found in documentation",
 repositoryBoundary=P+"providerReservationA40.node.h",
 missing=["authenticated tenant/workspace/volume/lease reservation API","canonical signed receipt and pinned trust root",
 "expiry, idempotency, independent release acknowledgement","bytes/metadata/inodes/entries/replicas/snapshots/COW coverage"],
 choices=["Supply actual provider contract and trust provenance",
 "Explicit Owner amendment to architecture/LOCKSTEP for finite local authority, only after every required dimension is shown satisfiable"],
 selected=None,localAllocationIsProviderReservation=False,noExternalProviderOrR2Call=True))
# Exact retained canonical inventory, reconciled to current hashes without
# pretending a text scan or blanket refusal is a semantic resource review.
canonical=ROOT/"generated-artifacts/p212-a402/qualification-complete/inventory/inventory.json"
original=json.loads(canonical.read_text());assert len(original["sites"])==839
inventory=[]
for site in original["sites"]:
 n=site["file"];f=ROOT/n
 inventory.append(dict(site=site["site"],historicalFile=n,historicalFunction=site["function"],
  historicalSourceSHA256=site["sha256"],currentSourceSHA256=sha(f.read_bytes()) if f.is_file() else None,
  originalRecord=site,accepted=False,semanticDisposition="UNRESOLVED_REQUIRES_INDIVIDUAL_SOURCE_REVIEW",
  note="Not approved, not zero cost, not assumed unreachable; global admission refusal remains."))
save("canonical-839-reconciliation-NOT-complete-semantic-review.json",inventory)
phases=["BOOTSTRAP","LOAD","COPY","INSPECT","TRANSFER","COMPARE","RECOVER","TERMINATE"]
csvfile("resource-phase-envelope.csv",[dict(phase=p,acceptedMaximum="UNKNOWN",fixedRuntime="UNKNOWN",
 fixedMetadata="UNKNOWN",headroom="UNKNOWN",hardCeiling="UNACCEPTED",
 newBoundedSourcePayload="65536-byte trampoline stack; <=256MiB runtime copy; third <=16MiB DSO; fixed decoder arenas",
 unresolved="V8/SQLite/allocator/kernel/actor/overlap/eight evidence dimensions; no accepted finite envelope") for p in phases])
terms=[]
for i,line in enumerate((ROOT/P/"sourcePolicyA40.node.h").read_text().splitlines(),1):
 m=re.search(r'TERM40\("([^"]+)","([^"]+)","([^"]+)"',line)
 if m:terms.append(dict(term=m[1],source=m[2],symbol=m[3],declarationLine=i,status="UNPROVED",sourcePolicySHA256=sha((ROOT/P/"sourcePolicyA40.node.h").read_bytes())))
csvfile("resource-term-matrix.csv",terms)
issues=[
 dict(issue="Frozen Node --check does not strip TypeScript",status="FIXED_CHECK_STRATEGY",
  solution="Use frozen stripTypeScriptTypes and V8 ESM parser without executing application; retain failed raw attempt."),
 dict(issue="Older Node declarations lacked two-argument extension entry point",status="FIXED_LOCAL_OVERLOAD",
  solution="Use retained runtime DatabaseSync alias and narrow registration-boundary overload; no package changes."),
 dict(issue="Partial chunk transfer could be cancelled as unstarted",status="FIXED",
  solution="Cancellation now requires zero progress; after any chunk, uncertainty retains/quarantines ticket/object."),
 dict(issue="Existing native object must not satisfy EXCLUSIVE CREATE",status="FIXED",
  solution="Refuse pre-existing object before reference issuance."),
 dict(issue="glibc signal masking filters internal real-time signals",status="FIXED_IN_CANDIDATE_LAUNCHER",
  solution="Use exact x86-64 kernel rt_sigprocmask in parent; child resets dispositions before restoring mask. Compiled/disassembled, not kernel-qualified."),
 dict(issue="New exec-first kernel route not qualified",status="OPEN_B04_B12",
  solution="Actual kernel/seccomp/cgroup first-effect trace and exec-failure recovery still required; no syscall executed in this wave."),
 dict(issue="Durable count is not a full per-reference recovery journal",status="OPEN_B07",
  solution="Persist exact reference/ticket/channel identities and independently qualify multi-process recovery; current recovery quarantines count/objects."),
]
save("newly-discovered-issues.json",issues)
sourceNames=set(n for n in ENTRY["files"] if n.startswith(("artifacts/rahal/lib/rawEvidence/","scripts/p212/")) and
 Path(n).suffix in (".ts",".mts",".mjs",".cjs",".c",".h",".py",".json",".md",".txt",".sql") and (ROOT/n).is_file())
sourceNames.update(changed)
sources={n:sha((ROOT/n).read_bytes()) for n in sorted(sourceNames)}
save("source-hashes.json",sources)
sections=[
 ("Disposition","**PARTIAL PRODUCTION SOURCE IMPLEMENTATION. The requested complete U2 implementation is NOT delivered.** "
 "Independent local work remains; this is not a provider-only blocker report. U2 OPEN; U3/U4 NOT ACTIVATED; official completion 25%."),
 ("Live baseline and preservation",f"Entry/final branch `{ending['branch']}`, HEAD `{ending['head']}`, tree `{ending['tree']}`. "
 "Clean newer live descendant preserved; no archive restored. Index hash unchanged: `"+ENTRY["indexSHA256"]+"`. "
 "Working tree intentionally contains this source delta. Protected tracked files byte-identical; project tooling notes excluded/disclosed in preservation results."),
 ("Production files",table([dict(file=n,change=changed[n]["kind"]) for n in sorted(production)],["file","change"])),
 ("Connected production changes","Owner manifest now requires support image -> native Guardian seals FD23 -> actual Owner process.dlopen -> "
 "support addon independently verifies ELF/link-map/kernel backing. Bootstrap now calls sealed-runtime clone3 VM|VFORK|INTO_CGROUP -> "
 "syscall-only signal/FD trampoline -> execveat. No post-fork C/Node path. This code compiled; actual actor launch NOT RUN. "
 "Existing same-engine Reader VFS -> native client -> Guardian service now uses full-range tickets and bounded chunk I/O; "
 "16 independent reference slots open fresh OFDs and preserve per-reference lock/ticket state. No fake predecessor authority installed."),
 ("Exact Owner opening and Guardian RPC","Owner **NOT OPENED**. Actual Owner VFS name **NOT OBSERVED**. "
 "Positive BIND/ACQUIRE/TICKET/IO/SETTLE **NOT RUN**. Existing `throwBeforeOpening29()` retained. "
 "Configured/previously qualified SQLite 3.54.0 Source ID: `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`. "
 "No new engine/runtime Source ID acceptance asserted."),
 ("VFS, SHM, references and backup","Chunking accepts SQLite signed-int transfer extents, frame <=4096, one full-ticket deadline and "
 "monotonic range. Short reads zero-fill tail; partial effects cannot be cancelled as unstarted. Proxy still iVersion=1; SHM v2/WAL lifecycle "
 "NOT COMPLETE. Real kernel checks cover separate openat OFD locks in one process, NOT multi-process same-engine SQLite concurrency. "
 "Trusted Inspector, dual source/destination admission, actual Owner initialization and backup remain OPEN."),
 ("Ten storage categories",table(r5,["category","caller","status"])),
 ("Guard Catalog","9 tables / 46 explicit indexes / 8 PK autoindexes / 39 FKs are expected, NOT newly observed accepted results. "
 "Operational approved guard oracle not established; draft/denial-only definitions not promoted. Exact source included; physical acceptance NOT RUN."),
 ("Resources and metadata","Exact evidence-mask check, nonzero fixed costs and term multiplicities implemented; unknown remains unknown. "
 "Canonical 839 individual semantic reviews and added sites remain incomplete. All original records reconciled, not relabelled accepted. "
 "Metadata authority still empty: physically reserved pool/reserve/verify/consume/release incomplete. New static/DSO/runtime-copy costs explicitly unproved."),
 ("Provider contract","UNKNOWN; no reservation/release receipt, provider/trust root or capacity fabricated. Connected-integration discovery did not "
 "establish a provider contract; official documentation query returned no relevant information. This does not prove the capability impossible. "
 "Decision packet offers actual contract supply or explicit architecture amendment; neither selected."),
 ("Journal compatibility","Exact historical v1 object layouts and both journal families decoded read-only into quarantined inventory. "
 "v2 writers unchanged; no migration, file rewrite, issuer/FD/provider restoration. Mixed namespace pairs allowed only with monotonic format order; "
 "torn/malformed/rollback inventory refused. Full real source-bound bootstrap recovery acceptance remains open."),
 ("Focused build and checks",json.dumps(dict(focused=RESULT["focused"],types=RESULT["types"],ownerSupport=RESULT["ownerSupport"]),indent=2)+
 "\nSix affected native component targets compiled with -Wall -Wextra -Werror. Unchanged Host reused only after all retained source/output hashes matched. "
 "Trampoline disassembly has syscalls and no call instructions; not kernel/COW/cgroup qualification. Four source-restricted TS files have zero diagnostics. "
 "Full API typecheck NOT RUN; no unchanged historical successful batches repeated. Failed/superseded attempts retained separately."),
 ("Blocker matrix",table(blockers,["id","status","location","changeMade","remaining"])),
 ("New issues",table(issues,["issue","status","solution"])),
 ("LOCKSTEP status",table(units,["unit","source","build","test","closed"])+
 "\nMandatory integrated U2 acceptance NOT RUN: source incomplete. U3/U4 never activated. applicationAdmission=CLOSED; "
 "nativeMaterialization=REFUSED; capacityStatus=NOT_RESERVED; accounting.complete=false."),
 ("Contents and limits","Source, exact entry before-images, complete patch, every included source hash, all captured build/package command logs, "
 "current-input receipts, matrices, populated historical source comparisons, original directives and native binaries included. "
 "No secrets/environment files/live data included. Build/matrix output is not acceptance or a provider/Owner decision. "
 "Many local production paths remain unfinished; no claim all independent implementation is complete."),
 ("Complete unified source diff","```diff\n"+patch.decode()+"\n```"),
]
report="# A40.16 TECHNICAL REPORT\n\n"+"\n\n".join("## "+h+"\n\n"+body for h,body in sections)+"\n"
(OUT/"A40.16_FINAL_TECHNICAL_REPORT.md").write_text(report)
(OUT/"README.md").write_text("# A40.16 source/change package\n\nPartial production implementation, not unit closure. "
 "Read A40.16_FINAL_TECHNICAL_REPORT.md and blocker-matrix.csv. Verify SHA256SUMS. "
 "Use source/ for complete live files and before/ for exact entry before-images. Do not restore over a newer descendant.\n")
# Pin packaging script/source itself before assembling. No memory/config/secret
# material is exported. All historical comparison rows are nonempty/explicit.
payload={}
for n in sorted(sourceNames):payload["source/"+n]=(ROOT/n).read_bytes()
with zipfile.ZipFile(OUT/"entry-source.zip") as z:
 for n,v in changed.items():
  if v["before"]!="ABSENT":
   before=z.read(n);assert sha(before)==v["before"];payload["before/"+n]=before
for n,b in refs.items():payload["references/"+n]=b
retained=RESULT["retainedHost"]
payload["evidence/build/retained-host.node"]=Path(retained["path"]).read_bytes()
assert sha(payload["evidence/build/retained-host.node"])==retained["sha256"]
for ext in ("stdout","stderr"):
 name=retained["historicalCommandRecord"][ext]
 payload["references/A415-reused-host-build."+ext]=(Path(retained["historicalReceiptRoot"])/name).read_bytes()
for command in latest.values():
 for n in command["inputs"]:
  if "/sqlite-sdk/" in n:payload["sdk/sqlite/"+Path(n).name]=Path(n).read_bytes()
  if "/include/node/" in n:payload["sdk/napi/"+n.split("/include/node/")[1]]=Path(n).read_bytes()
for f in OUT.rglob("*"):
 if f.is_file() and f.suffix!=".zip" and f.name not in ("ARCHIVE_MANIFEST.json","SHA256SUMS") and not f.name.startswith("DELIVERY_MANIFEST"):
  payload["evidence/"+str(f.relative_to(OUT))]=f.read_bytes()
payload["A40.16_FINAL_TECHNICAL_REPORT.md"]=(OUT/"A40.16_FINAL_TECHNICAL_REPORT.md").read_bytes()
payload["README.md"]=(OUT/"README.md").read_bytes()
files=[dict(path=n,bytes=len(b),sha256=sha(b)) for n,b in sorted(payload.items())]
archiveManifest=dict(files=files,sourceFiles=len(sourceNames),changedFiles=len(changed),productionFiles=len(production),
 entryHEAD=ENTRY["head"],finalHEAD=ending["head"],status="PARTIAL_U2_OPEN",integratedAcceptanceRun=False,
 historicalSourceMembersCompared=len(historical),rawLogs=sum(n.endswith((".stdout",".stderr")) for n in payload))
save("ARCHIVE_MANIFEST.json",archiveManifest)
payload["ARCHIVE_MANIFEST.json"]=(OUT/"ARCHIVE_MANIFEST.json").read_bytes()
payload["SHA256SUMS"]="".join(sha(b)+"  "+n+"\n" for n,b in sorted(payload.items())).encode()
archive=OUT/"RAHAL_P2.12_A40.16_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for n,b in sorted(payload.items()):z.writestr(n,b)
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None and set(z.namelist())==set(payload)
 for n,b in payload.items():assert sha(z.read(n))==sha(b)
assert all(sha((ROOT/n).read_bytes())==h for n,h in sources.items())
delivery={k:v for k,v in archiveManifest.items() if k!="files"}
delivery.update(archiveName=archive.name,archiveBytes=archive.stat().st_size,archiveSHA256=sha(archive.read_bytes()),
 branch=ending["branch"],tree=ending["tree"],officialCompletionPercent=25,unitStatus=units)
save("DELIVERY_MANIFEST_A40.16.json",delivery)
print(json.dumps(delivery))
