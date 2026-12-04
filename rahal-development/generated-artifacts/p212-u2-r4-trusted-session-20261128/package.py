"""Preserve complete bounded production source, inputs, failures and results."""
from pathlib import Path
import difflib,hashlib,json,re,runpy,subprocess,zipfile
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
PRIOR=ROOT/"generated-artifacts/p212-u2-r5-five-edges-20261128"
ctx=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
ctx["capture"].__globals__["OUT"]=OUT
put,save,git=ctx["put"],ctx["save"],ctx["git"]
read=lambda p:json.loads(p.read_text())
sha=lambda raw:hashlib.sha256(raw).hexdigest()
a,b=(read(OUT/(n+"-identity.json"))for n in ["before","after"])
before,after=(read(OUT/(n+"-source-manifest.json"))for n in ["before","after"])
for k in ["branch","head_commit","parent","head_tree","index_sha256","remotes_redacted"]:assert a[k]==b[k]
for n in ["refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff","skills.json"]:
 assert(OUT/("before-"+n)).read_bytes()==(OUT/("after-"+n)).read_bytes()
assert not(OUT/"after-staged.diff").read_bytes()
assert a["working_tree_status_porcelain"]==""
changed=sorted(n for n in set(before["files"])|set(after["files"])if before["files"].get(n)!=after["files"].get(n))
assert len(changed)==8 and sum(n not in before["files"]for n in changed)==4
assert all(n.startswith("artifacts/rahal/lib/rawEvidence/persistence/")for n in changed)
rows13=[]
for row in read(PRIOR/"PREVIOUS_THIRTEEN_PATHS.json"):
 n=row["path"]
 assert before["files"][n]==after["files"][n]
 assert after["files"][n]["sha256"]==row["exitSHA256"]
 rows13.append({"path":n,"entry":before["files"][n],"exit":after["files"][n],"preserved":True})
save("PREVIOUS_THIRTEEN_PATHS.json",rows13)
inventory=[{"path":n,"status":"M"if n in before["files"]else"A","before":before["files"].get(n),
 "after":after["files"][n]}for n in changed]
save("CHANGED_FILES.json",inventory)
diff=(OUT/"after-working.diff").read_text()
for n in changed:
 put("changed-source/"+n,(ROOT/n).read_bytes())
 if n not in before["files"]:
  diff+="diff --git a/"+n+" b/"+n+"\nnew file mode 100644\n"
  diff+="".join(difflib.unified_diff([], (ROOT/n).read_text().splitlines(True),fromfile="/dev/null",tofile="b/"+n))
put("complete-source.diff",diff.encode())
context_count=0
for n,entry in sorted(after["files"].items()):
 if entry["kind"]=="file"and any(n.startswith(p)for p in
  ["artifacts/rahal/lib/rawEvidence/","scripts/p212/","docs/authority/"]):
  put("full-u2-source/"+n,(ROOT/n).read_bytes());context_count+=1
# All R5 raw checks are actual copied contents, never new executions.
for prefix in ["checks-attempt1","previous-evidence","previous-pure-evidence"]:
 for p in sorted((PRIOR/prefix).rglob("*")):
  if p.is_file():put("previous-r5-raw/"+str(p.relative_to(PRIOR)),p.read_bytes())
cases=[]
text=(OUT/"checks-attempt3/focused.stdout").read_text()+(OUT/"checks-attempt3/focused.stderr").read_text()
for name,ms in re.findall(r"^✔ (R4 production:.+?) \(([\d.]+)ms\)$",text,re.MULTILINE):
 cases.append({"name":name,"milliseconds":float(ms),"result":"PASS_BOUNDARY_ONLY"})
assert len(cases)==9 and not re.search(r"^✖ ",text,re.MULTILINE)
protocol=read(OUT/"checks-attempt3/protocol.stdout")
assert protocol=={"correlationCasesPassed":14,"authenticatedLeaseExercised":False,"authorityGranted":False}
for directory,name in [("checks-attempt1","types"),("checks-attempt1","lease-build"),
 ("checks-attempt2","guardian-build"),("checks-attempt3","protocol-build"),("checks-attempt3","protocol"),
 ("checks-attempt3","focused"),("checks-attempt3","diff-check")]:
 assert read(OUT/directory/(name+".receipt.json"))["exit_code"]==0
save("PER_CASE_RESULTS.json",{"focused":cases,"protocol":protocol,"SQLiteConnections":0,
 "GuardianOwnerWorkerLaunches":0,"positiveAuthenticatedSession":"NOT_RUN",
 "R4Acceptance":"NOT_RUN","unchangedR5Batches":"NOT_RERUN"})
witnesses=[json.loads(line.split(" ",1)[1])for line in (OUT/"checks-attempt3/focused.stdout").read_text().splitlines()
 if line.startswith("R4_ORIGINAL_WITNESS ")]
assert len(witnesses)==5
assert all(w["before"]==w["after"]and not w["sqliteOpened"]and not w["authenticGuardianSessionExercised"]for w in witnesses)
assert read(OUT/"checks-attempt3/fixture-cleanup.json")["removed"]
assert read(OUT/"checks-attempt3/fixture-root-results.json")["registeredSQLiteConnections"]==0
save("ORIGINAL_AND_CLEANUP_EVIDENCE.json",{"fixtureWitnesses":witnesses,
 "rootCleanup":read(OUT/"checks-attempt3/fixture-cleanup.json"),
 "productionGuardianCleanup":"NOT_RUN_NO_SCRATCH_CREATED","productionLeaseRelease":"NOT_ATTEMPTED",
 "interpretation":"Unchanged disposable NON-SQLite input files under refusal, not a successful trusted backup/inspection"})
sdk=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/include/node"
save("BUILD_HEADER_BINDINGS.json",{str(p.relative_to(ROOT)):sha(p.read_bytes())for p in sorted(sdk.rglob("*"))if p.is_file()})
save("BUILD_ARTIFACTS.json",{str(p.relative_to(OUT)):{"sha256":sha(p.read_bytes()),"bytes":p.stat().st_size,
 "executed":p.name in ["lease.node","protocol-test"],"meaning":"build or isolated negative-test artifact, never production installation/qualification"}
 for p in [OUT/"checks-attempt1/lease.node",OUT/"checks-attempt2/guardian-not-executed",OUT/"checks-attempt3/protocol-test"]})
base="artifacts/rahal/lib/rawEvidence/persistence/"
requested=["storeOwnership.node.ts","scratchLifecycleA28.node.ts","inspectionLeaseA27.node.c","inspectionGuardianA27.node.c",
 "inspectionSupervisorBounded.node.ts","inspectionSupervisorA24.node.ts","scratchCleanupA30.node.c","scratchRegistryA30.node.h",
 "privateConnectionA29.node.ts","sqlite.node.ts"]
symbols="prepareProductionStoreInspection29|beginProductionInspectionSession|prepareProductionInspection|productionAcquireR4|productionPreflightR4|inspectRetainedScratch28|inspectV2A24OwnershipFixture|inspectBoundedCore|withV2OwnershipFixture|runA24SupervisedFixture|runA22SupervisedScratch|openStoreConnection29|scratchCreate30|scratchClean30|cleanup30\\("
rg=subprocess.run(["rg","-n","--glob","*.ts","--glob","*.c","--glob","*.h",symbols,base],capture_output=True)
assert rg.returncode==0
put("ACTUAL_CALLER_REFERENCES.txt",rg.stdout)
save("TEN_COMPONENT_SOURCE_BINDINGS.json",{n:after["files"][base+n]for n in requested})
def loc(name,needle):
 p=ROOT/base/name
 return base+name+":"+str(next(i for i,line in enumerate(p.read_text().splitlines(),1)if needle in line))
callgraph=[
 {"component":"privateConnectionA29.node.ts","role":"New inspection-only factory dynamically calls production session then resource preflight; original writable Store gate remains byte-identical",
  "location":loc("privateConnectionA29.node.ts","export async function prepareProductionStoreInspection29"),"caller":"new maintained test; existing actual Owner launch remains fixture-only, not promoted"},
 {"component":"productionInspectionSession.node.ts","role":"Private WeakMap token plus one strong retained slot; no external native host, fixture binding, readiness flag or release API",
  "location":loc("productionInspectionSession.node.ts","export function beginProductionInspectionSession"),"caller":"prepareProductionStoreInspection29"},
 {"component":"pinnedImageA415.node.ts","role":"Existing inherited sealed image only; verify existing pin and nonreplaceable native methods; no require/pathname fallback",
  "location":loc("pinnedImageA415.node.ts","export function inheritedProductionLease415"),"caller":"production session issuer and continuity check"},
 {"component":"inspectionLeaseA27.node.c","role":"New production selector wraps SAME retained guarded acquire; existing private peer, prelease reply, flock, HELLO and final Guardian ready ACK. Native ref pins partial failure",
  "location":loc("inspectionLeaseA27.node.c","static napi_value production_acquire_r4"),"caller":"productionAcquireR4 native callback"},
 {"component":"inspectionGuardianA27.node.c","role":"Existing authenticated primary session/credentials; new preflight verifies actor epoch/root, held R39 root, sealed baseline, source metadata/hash and empty children/work/aux, then correlated ACK",
  "location":loc("inspectionGuardianA27.node.c",'if(!strcmp(m.phase,R4_PREFLIGHT_PHASE))'),"caller":"existing A27_PHASE branch on private native channel"},
 {"component":"storeOwnership.node.ts","role":"FixtureBinding WeakMap, synthetic source root, fixture workers and inspectBoundedCore; EXCLUDED from production new path",
  "location":loc("storeOwnership.node.ts","async function inspectBoundedCore"),"caller":"maintained fixture inspection wrappers only"},
 {"component":"scratchLifecycleA28.node.ts","role":"inspectRetainedScratch28 adapts existing fixture copier, NOT authentic production authority",
  "location":loc("scratchLifecycleA28.node.ts","export async function inspectRetainedScratch28"),"caller":"inspectionActualA27 fixture driver"},
 {"component":"inspectionSupervisorBounded.node.ts","role":"A22 resource refusal precedes worker spawn; not repurposed as an authority issuer",
  "location":loc("inspectionSupervisorBounded.node.ts","export async function runA22SupervisedScratch"),"caller":"fixture bounded copier after source staging"},
 {"component":"inspectionSupervisorA24.node.ts","role":"Synthetic dedicated fixture launcher and cleanup WeakSet; NOT a production trusted session",
  "location":loc("inspectionSupervisorA24.node.ts","export async function runA24SupervisedFixture"),"caller":"fixture inspectBoundedCore"},
 {"component":"scratchCleanupA30.node.c","role":"Standalone tests compile SAME Guardian controller; test setup is not production registration",
  "location":base+"scratchCleanupA30.node.c:1","caller":"standalone fixture program, not run in this increment"},
 {"component":"scratchRegistryA30.node.h","role":"Actual Guardian exact registered objects/identities/durable cleanup; no recursive arbitrary path cleanup",
  "location":loc("scratchRegistryA30.node.h","static int register_file30"),"caller":"existing Guardian Scratch registration/cleanup messages, unchanged"},
 {"component":"sqlite.node.ts","role":"Protected retained SQL, source/envelope helpers and still-refused Store constructor. No new handoff/operational opening added here",
  "location":loc("sqlite.node.ts","export class SqliteStore"),"caller":"existing Store consumers, unchanged"},
]
save("PRODUCTION_AND_FIXTURE_CALL_GRAPH.json",callgraph)
order=[
 ("Authentic authority","SOURCE_CONNECTED_NOT_AUTHENTICATED_RUNTIME_PROVEN","Existing inherited pin + new native production wrapper, never fixture acquire adoption"),
 ("Source selection/control identity","SOURCE_CONNECTED_NEGATIVE_BOUNDARY_TESTED","Existing root/lock only; canonical path and retained IDs; no MAIN/WAL/SHM opened by Owner"),
 ("Lease before inspection","NEGATIVE_TESTED_POSITIVE_NOT_RUN","Private channel + existing prelease/flock/HELLO/ACK required"),
 ("MAIN/WAL/SHM topology","OPEN_LOCAL_PRODUCTION_INTEGRATION","Existing Guardian baseline; complete Owner source pins/topology handoff not implemented here"),
 ("Quiescence/close effects","SOURCE_GUARDIAN_CONTROLS_CONNECTED_ACCEPTANCE_OPEN","Correlated phase controls compiled; all-actor/runtime/close-effects proof not established"),
 ("Bounded coherent Backup","OPEN_LOCAL_AND_ADMISSION_DEPENDENCY","Fixture Backup API and legacy direct-copy routes not reused as production; complete actual same-engine Guardian destination remains"),
 ("Scratch registration/envelope","OPEN_LOCAL_AND_ADMISSION_DEPENDENCY","Guardian-issued A403 namespace/object identity + page/file envelope must be connected under canonical R39 admission"),
 ("Open Scratch only","NOT_REACHED","No SQLite open or fallback; production Store still refused"),
 ("Profile/readback","NOT_REACHED","Reuse approved protected helpers only after valid handoff"),
 ("SQLite limits","NOT_REACHED","Must precede catalog queries; no alternate values introduced"),
 ("Preflight bounds","A22_REFUSAL_PRESERVED","Existing requireWholeInspectionMaterialization29; UNKNOWN not converted to capacity"),
 ("Actual observation","NOT_REACHED","No fixture observation can be returned as trusted production observation"),
 ("Retained comparison","NOT_REACHED","No R4 acceptance claim from adapter"),
 ("Close statements/connections/maps","NOT_REACHED_PRODUCTION","No SQLite resources acquired; mapping/close-effects acceptance remains required"),
 ("Exact Guardian cleanup","NOT_REACHED_PRODUCTION","No Scratch created. Standalone refusal fixtures cleaned only original exact objects"),
 ("Original unchanged","PROVEN_FOR_REFUSAL_FIXTURES_ONLY","Five raw-file fixtures retained exact bytes/identity/mtime/ctime; not a production backup proof"),
 ("Lease terminal outcome","SOURCE_RETAINS_NO_RELEASE_PROOF","Native ref + TS strong slot; legacy production release/fixture duplicate denied; no positive held-lease/cleanup-failure execution"),
]
save("R4_ORDER_AND_REMAINING_PREREQUISITES.json",[{"step":i+1,"requirement":r,"status":s,"detail":d}for i,(r,s,d)in enumerate(order)])
status={"U1":"CLOSED","R3":"OPEN","R4":"OPEN","R5":"OPEN","F02":"OPEN","U2":"OPEN","U3":"INACTIVE","U4":"INACTIVE",
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacityStatus":"NOT_RESERVED","accounting.complete":False}
save("STATUS.json",status)
save("HOSTED_CI.json",{"uncommittedCandidate":"NOT_RUN","dispatches":0,"workflowChanges":0,
 "currentRemoteRefs":"NOT_REOBSERVED_LOCAL_ONLY_WAVE","MainPush":False,"GitWrites":False})
save("PRESERVATION.json",{"entry":a,"exit":b,"unchangedOriginalInputs":4769,"originalSourceInputs":4773,
 "currentSourceInputs":4777,"modified":4,"added":4,"previousThirteenPreserved":True,
 "refsGraphIndexRawEntriesFlagsAndStagedDiffUnchanged":True,"stagedDiffEmpty":True,
 "historicalR5PackagePreserved":True,"GitWrites":False,"MainPromotion":False,"productionConfigurationChanges":False,
 "HealthV9Task8Phase12SQLGuardLayoutsRuntimePinsUnchanged":True,"nativeQualification":False,
 "liveDBProviderR2Calls":0,"migrations":0,"deployments":0,"serviceRestarts":0})
auth=[
 {"requirement":"Production-only trusted inspection increment","authority":"Current Owner directive sections 2–6","permitted":"production source + focused compile/private tests","missing":"authenticated positive chain under real admitted resource/runtime prerequisites","consequence":"partial source increment only; R4 stays OPEN"},
 {"requirement":"Preserve prior thirteen / no Git writes","authority":"Current Owner directive section 1","permitted":"read-only Git and fresh ignored evidence","missing":None,"consequence":"all thirteen unchanged; branch/HEAD/index/refs retained"},
 {"requirement":"No fabricated authority or release","authority":"Current Owner directive sections 3–7","permitted":"existing native channel/lease/R39 only","missing":"whole-engine admission, provider contract, full closure/cleanup proof","consequence":"retain uncertainty, no Store/Backup/Scratch/operational admission"},
 {"requirement":"Changed-path checks only","authority":"Current Owner directive sections 8–9","permitted":"nine refusal tests, fourteen shape cases, compile checks","missing":"positive trusted file-backed SQLite acceptance not performed","consequence":"no R4/U2 acceptance or hosted CI claim"},
]
save("OWNER_AUTHORITY_TABLE.json",auth)
files_table="\n".join("|"+r["status"]+"|"+r["path"]+"|"+(r["before"]["sha256"]if r["before"]else"ABSENT")+"|"+r["after"]["sha256"]+"|"for r in inventory)
order_table="\n".join("|"+str(i+1)+"|"+r+"|"+s+"|"+d+"|"for i,(r,s,d)in enumerate(order))
report=f"""# RAHAL R4 — bounded trusted production session source increment

## Result and exact boundary

**SOURCE CHANGED / COMPILED / NEGATIVE BOUNDARY TESTED. R4 NOT ACCEPTED.**
This increment constructs a production-specific native lease handoff and
Guardian control preflight, separate from FixtureBinding. It does NOT complete
the seventeen-step inspection, Backup, trusted Scratch or terminal release path.
No positive authenticated production lease or successful inspection is claimed.

Entry/exit HEAD `{b['head_commit']}`, parent `{b['parent']}`,
tree `{b['head_tree']}`, branch `{b['branch']}`;
index SHA-256 `{b['index_sha256']}`. The live direct descendant of the reported
HEAD had exactly the prior source across 4,773 entries; its author/UI checkpoint
was not inferred. No restore, staging, commit, push or Git write occurred.
All eight canonical skills/mirrors were loaded and byte-verified
(before-skills.json/after-skills.json). OWNER_AUTHORITY_TABLE.json records scope.

Prior R5 archive SHA-256
`ae2c8d99a7d99699cc637f98f8070143447770ec2b68b33b8f7bc6e1010e46c2`
passed CRC and all 975 member hashes before editing. All thirteen prior source
paths remain byte/mode-identical, including test SHA-256
`8b75ce5827996e4ce0f75379ae77fafa646197e31dda0866ce13ad1e56e30a10`.
The six-edge matrix, reports and raw R5/pure receipts are actual package contents,
not links or new executions. None of those old batches was rerun.

## Implemented connected source

The new production-only factory is
prepareProductionStoreInspection29 → beginProductionInspectionSession →
inheritedProductionLease415 → native productionAcquireR4 → SAME retained
guarded_acquire/prelease/lock/HELLO/Guardian ready-ACK.

* The inherited native image must already be bound and pinned. No pathname
  require fallback, supplied native host, FixtureBinding, configuration switch
  or caller readiness Boolean can manufacture the session.
* Native acquire first checks the private parent SOCK_SEQPACKET peer. Only
  existing canonical root/lock control identities are selected; no source
  data file is inspected. It invokes the existing EXCLUSIVE retained lease
  acquisition and existing correlated prelease/HELLO protocol.
* A fixture-acquired active lease cannot be adopted by the production wrapper.
  Production identity is recorded only after its own complete native handshake.
* The native external is pinned through an object reference before later
  post-acquire steps; partial failures cannot let GC become a release event.
  The TS token has private WeakMap state and one strong process-lifetime slot.
* Production continuity verifies the actual active native external, channel,
  canonical source root, existing lock identity and inherited image.
* The new production preflight uses the SAME A27_PHASE payload, not a new
  persisted layout/Journal/ledger. Guardian checks actual actor/root/epoch,
  held canonical R39 root, sealed baseline, original metadata/hash and empty
  Owner children/Work/auxiliary controls. This is not full runtime/close-effects
  proof. Its ACK must echo the correlated phase/root/actor/epoch; an old generic
  ACK or substituted/right-bearing response is refused with sticky uncertainty.
* Existing A22 whole-engine resource refusal remains before Owner source,
  Backup or Scratch opening. An A22 fixture-safe cleanup classification is
  wrapped with its original cause, never exported as production release permission.
* No production release API is exposed. Existing native release and fixture
  duplicate routes refuse an active production handle; no close/unlink/exit
  event is turned into canonical capacity release.

The actual currently launched Owner driver remains inspectionActualA27's
fixture program. It was NOT promoted, rewritten or run as a production Owner.
The new factory is source-connected to the native production callbacks and
the new maintained caller tests, but actual Owner startup/bundle installation
and a positive production session remain local integration/acceptance work.
Do not describe this factory as a fully wired operational Owner opener.

PRODUCTION_AND_FIXTURE_CALL_GRAPH.json covers all ten requested components
plus new boundaries. ACTUAL_CALLER_REFERENCES.txt contains complete matches.
The original A28/A24 copier, inspectBoundedCore, supervisors, synthetic workers
and bootstrap remain fixture-only. scratchCleanupA30 is a standalone program
including the real controller, not production authority. scratchRegistryA30's
exact object/cleanup ownership remains unchanged.

## Changed paths and hashes

|Status|Path|Before SHA-256|After SHA-256|
|---|---|---|---|
{files_table}

Exactly four modified and four added files. Complete unified diff includes
untracked additions, and exact before-images/absence inventory are included.
All old privateConnection and pinnedImage TS top-level statements are
byte-identical; only new functions were appended. Existing Store gate
V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED remains unchanged.
No protected SQL/Guard/persisted layout/runtime pin was edited.

## Focused checks and original failures

* TypeScript 5.9.3 strict noEmit: zero diagnostics.
* Changed native lease: compiled -std=c11 -O2 -Wall -Wextra -Werror with the
  approved Node26 headers and retained GNU TLS dialect. Test-only addon loaded
  successfully under approved Node26 for refusal checks, not as production preload.
* Guardian: compiled with current source-binding header; executable NEVER run.
* Pure actual A27 protocol helper: fourteen correlation cases passed, including
  old generic ACK, rights count, null arguments, wrong magic/type/actor/root/
  epoch/error and unterminated/wrong phase. These are shape tests, not authority.
* Nine maintained production-boundary cases passed once. They exercise missing
  inherited image/native peer, forged session/handle, invalid selectors,
  unauthenticated symlink/path selection, UNKNOWN accounting, unchanged Store
  refusal and immutable native entry descriptors. They do NOT claim authenticated
  symlink/topology/page-envelope/cleanup-failure behavior was executed.
* git diff --check passed. No unchanged successful compile/test was repeated.

Attempt1 Guardian compile failed because sqlite3.h was absent from its include
path (Dependency Failure / CONFIRMED). Its full raw receipt remains.
The existing retained SDK was found locally: exact header 3.54.0 and Source ID
`2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`.
Only the affected compile command gained its explicit -I path; no installation
or configuration change. Guardian compiled on attempt2. The continuation helper
then had a NameError for its local compile flags (Evidence Failure / CONFIRMED),
before further checks ran. Attempt3 continued only that unexecuted tail.
No production/test source repair was needed and no passing batch was repeated.
Both failures and all continuation source/receipts remain unchanged in the ZIP.

## Runtime, input files and cleanup

Before native test execution and afterward, Python hashlib and sha256sum verified
approved Node26.13.0 SHA-256
`0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`,
and approved GCC12.2 libatomic SHA-256
`39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621`.
Resolved paths, ELF headers, device/inode/size and actual loaded support
path/hash are recorded. LD_LIBRARY_PATH was command-scoped; no exact kernel
mapping backing identity is inferred. Node22 was TS/build tooling only.

The current tests opened **zero SQLite connections**, including in-memory.
The isolation preload recorded no constructor and the private root was empty.
The disposable file-backed source selections intentionally contain non-SQLite
bytes: their refusal cannot be misrepresented as successful SQLite inspection.
Five witnesses preserve every MAIN/WAL/SHM/lock input byte, device/inode, size,
mode/link count and mtime/ctime across refusal. Exact known objects were removed,
and the random canonical 0700 root was removed. No unknown object was deleted.
This is NOT evidence that a real production Guardian cleaned Scratch or released
a source lease. Current SQLite runtime identity is NOT freshly SQL-queried;
the preserved R5 receipts give SQLite3.54.0/exact Source ID under the same
unchanged approved executable; current compile header identity is separately
bound in sqlite-sdk.json. No substituted Node/SQLite engine was used.

## Required order, honest remaining dependencies

|Step|Requirement|Status|Remaining meaning|
|---:|---|---|---|
{order_table}

Missing positive prerequisites must not all be called external blockers.
Actual Owner production startup/caller binding, complete source topology pins,
same-engine bounded Backup to a Guardian-registered destination, Scratch backing
and page envelope, profile/limits/preflight/observation/comparison and independent
cleanup/original verification are still LOCAL connected integration work, subject
to the existing authentic authority and resource boundaries. They were not
implemented by adopting the fixture copy path. Exact source locations and all
requested component identities are included in the call graph.

The existing Guardian ready ACK itself is after engine_admit39/source-control
admission. Its provider/metadata/whole-engine prerequisites remain unresolved;
no authenticated positive lease was fabricated to bypass that fact.
The newly retained production lease intentionally has no accepted terminal
release until complete worker/mapping/cleanup/recovery proof is available.
R39 reservations, A22 refusal, UNKNOWN costs, recovery checkpoints and local
retirement versus canonical destruction remain unchanged. New stack/NAPI/token
lifetimes have NOT been admitted as complete R3 accounting.

R3/R4/R5/F02/U2 remain OPEN; U1 CLOSED preserved; U3/U4 INACTIVE.
Application admission CLOSED, native materialization REFUSED, capacity
NOT_RESERVED, accounting.complete=false. No unit acceptance or Native
Qualification ran.

## Git, CI and package

Branch/HEAD/tree/parent/refs/graph/index raw bytes/entries/flags and staged diff
are preserved. Entry was clean; exit has precisely four unstaged modifications
and four untracked source additions. All thirteen prior paths are included among
the 4,769 unchanged original eligible source entries. Historical R5 package SHA
and raw receipt hashes are preserved. Main was not promoted or pushed.

Hosted CI for this uncommitted candidate is NOT RUN. No workflow change,
dispatch/retry, invented Regression route, remote call, provider/live DB/R2
access, migration, deployment, service restart or configuration change occurred.
No current remote-tip claim is made from local cached refs.

Package includes {context_count} scoped current U2 context files, eight changed
files, complete diff and before-images, 4,777-file current source manifest,
all eight skill mirrors' hashes, raw build/test/failure/runtime/cleanup receipts,
the previous R5 contents, full call graph and remaining-order matrix. It is the
complete bounded source/change package, not a full historical monorepo copy.
"""
put("REPORT.md",report.encode())
# Seal exact current inputs and preserve the reviewed archive.
for n,entry in after["files"].items():
 if entry["kind"]=="file":assert sha((ROOT/n).read_bytes())==entry["sha256"]
archive_previous=PRIOR/"RAHAL_P2.12_U2_R5_FIVE_DEFERRED_EDGES_SOURCE_AND_EVIDENCE.zip"
assert sha(archive_previous.read_bytes())=="ae2c8d99a7d99699cc637f98f8070143447770ec2b68b33b8f7bc6e1010e46c2"
assert git("rev-parse","HEAD").decode().strip()==b["head_commit"]
assert sha((ROOT/".git/index").read_bytes())==b["index_sha256"]
for p in OUT.glob("before-*"):
 if p.is_file():p.chmod(0o444)
for p in(OUT/"before-images").rglob("*"):
 if p.is_file():p.chmod(0o444)
paths=sorted(p for p in OUT.rglob("*")if p.is_file())
for p in paths:
 if p.stat().st_size<8*1024*1024:assert not re.search(rb"\b(?:github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{30,})\b",p.read_bytes())
sums={str(p.relative_to(OUT)):sha(p.read_bytes())for p in paths}
save("SHA256SUMS.json",sums)
put("SHA256SUMS","".join(f"{h}  {n}\n"for n,h in sums.items()).encode())
archive=OUT/"RAHAL_P2.12_U2_R4_TRUSTED_SESSION_SOURCE_AND_EVIDENCE.zip"
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6)as z:
 for n in [*sums,"SHA256SUMS","SHA256SUMS.json"]:z.write(OUT/n,n)
with zipfile.ZipFile(archive)as z:
 assert z.testzip()is None
 assert all(sha(z.read(n))==h for n,h in sums.items())
delivery={"path":str(archive.relative_to(ROOT)),"bytes":archive.stat().st_size,"sha256":sha(archive.read_bytes()),
 "checksummedEntries":len(sums),"changedSourceFiles":len(changed),"focusedBoundaryCases":9,"protocolCases":14,
 "entryHEAD":a["head_commit"],"exitHEAD":b["head_commit"],"R4":"OPEN","U2":"OPEN"}
save("DELIVERY.json",delivery)
print(json.dumps(delivery,indent=2))
