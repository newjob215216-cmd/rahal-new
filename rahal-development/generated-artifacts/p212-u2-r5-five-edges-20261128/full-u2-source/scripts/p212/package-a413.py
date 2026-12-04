"""Export current source/evidence only. No Git writes, services or live data."""
import csv
import difflib
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import zipfile

ROOT=Path(__file__).resolve().parents[2]
OUT=Path(sys.argv[1]).resolve()
assert OUT.parent==ROOT/"generated-artifacts/p212-a413"
ENTRY=json.loads((OUT/"entry.json").read_text())
RESULT=json.loads((OUT/"build-results.json").read_text())
assert RESULT["errors"] is None
P="artifacts/rahal/lib/rawEvidence/persistence/"
MODIFIED={P+n for n in ["catalogReaderA28.node.c","catalogCombinedA28.node.c","guardianVfsA405.node.h",
    "privateConnectionA29.node.ts","sqlite.node.ts","storeOwnership.node.ts","localPoolA405.node.h",
    "inspectionGuardianA27.node.c","sourcePolicyA40.node.h"]}
NEW={P+n for n in ["guardianAnchorA413.node.ts","guardianRegistrationA413.node.h","guardianSqliteUriA413.node.ts"]}
NEW|={"scripts/p212/"+n for n in ["guardian-route-a413.mjs","build-a413.py","package-a413.py"]}
GIT=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",
     "-c","diff.autoRefreshIndex=false"]
LOG=[]

def sha(data):return hashlib.sha256(data).hexdigest()
def save(name,value):(OUT/name).write_text(json.dumps(value,indent=2)+"\n")
def git(name,*args):
    done=subprocess.run(GIT+list(args),cwd=ROOT,capture_output=True)
    stem=f"package-{len(LOG)+1:02}-{name}"
    (OUT/(stem+".stdout")).write_bytes(done.stdout);(OUT/(stem+".stderr")).write_bytes(done.stderr)
    LOG.append({"command":GIT+list(args),"exitCode":done.returncode,
                "stdout":stem+".stdout","stderr":stem+".stderr"})
    save("package-commands.json",LOG)
    assert done.returncode==0,name
    return done.stdout

ending={k:git("ending-"+k,*args).decode().strip() for k,args in [
    ("head",["rev-parse","HEAD"]),("tree",["rev-parse","HEAD^{tree}"]),
    ("branch",["branch","--show-current"]),("history",["log","-4","--format=%H %P %s"]),
    ("status",["status","--porcelain=v2","--branch"])]}
assert all(ending[k]==ENTRY[k] for k in ["head","tree","branch","history"])
assert not git("staged","diff","--cached","--name-only")
assert sha((ROOT/ENTRY["indexPath"]).read_bytes())==ENTRY["indexSHA256"]
assert not (ROOT/".git/index.lock").exists()
git("diff-check","diff","--no-ext-diff","--no-textconv","--check")
git("stat","diff","--no-ext-diff","--no-textconv","--stat")
git("name-status","diff","--no-ext-diff","--no-textconv","--name-status")
patch=git("diff","diff","--no-ext-diff","--no-textconv","--binary","--full-index",ENTRY["head"])
untracked=set(git("untracked","ls-files","--others","--exclude-standard","-z").decode().split("\0"))-{""}
assert untracked==NEW,untracked^NEW
preserved={};changed={}
for name,before in ENTRY["files"].items():
    file=ROOT/name
    after=sha(file.read_bytes()) if file.is_file() else "ABSENT"
    if after==before:preserved[name]=after
    else:changed[name]={"before":before,"after":after}
assert set(changed)==MODIFIED,set(changed)^MODIFIED
for name in sorted(NEW):
    data=(ROOT/name).read_text()
    patch+=(f"diff --git a/{name} b/{name}\nnew file mode 100644\n"+
        "".join(difflib.unified_diff([],data.splitlines(keepends=True),
                                  fromfile="/dev/null",tofile="b/"+name))).encode()
    changed[name]={"before":"ABSENT","after":sha((ROOT/name).read_bytes())}
for name,item in changed.items():assert item["after"]==sha((ROOT/name).read_bytes())
(OUT/"complete-source.diff").write_bytes(patch)
ending["actualChangedFiles"]=changed
ending["indexSHA256"]=ENTRY["indexSHA256"]
ending["preservedTrackedFiles"]=len(preserved)
save("ending.json",ending)
save("preserved-tracked-files.json",preserved)
stream=io.StringIO();w=csv.writer(stream)
w.writerow(["path","classification","beforeSHA256","afterSHA256","kind"])
for name,v in sorted(changed.items()):
    w.writerow([name,"ADDED" if name in NEW else "MODIFIED",v["before"],v["after"],
                "production" if name.startswith(P) else "validation_delivery"])
(OUT/"changed-files.csv").write_text(stream.getvalue())

# Successful evidence must still match the inputs it actually checked.
# Failed commands remain in the raw log, not rewritten as successes.
latest={c["name"]:c for c in json.loads((OUT/"build-commands.json").read_text()) if c["exitCode"]==0}
for command in latest.values():
    if command["exitCode"]!=0:continue
    if command["name"].startswith("compile-") or command["name"] in ("changed-routing","typescript-syntax"):
        for file,digest in command["inputs"].items():
            assert sha(Path(file).read_bytes())==digest,(command["name"],file)
save("preservation-results.json",{
    "branch_HEAD_tree_history_index":"UNCHANGED",
    "allOtherTrackedSourceFiles":"BYTE_IDENTICAL_TO_ENTRY",
    "protectedAreas":["U1","Health V9","Health V2","Task 8","Phase 1","Phase 2",
                      "D8/D9A/Sequence/Close contracts","API source","mobile callers","schema/migrations",
                      "manifests/lockfiles","runtime/Replit configuration","historical tracked receipts"],
    "operationsNotPerformed":["Git writes","Main promotion","service/API restart","deployment","migration",
                              "live database access","R2 access","denied UFFD retry","secret/config mutation"],
    "note":"Services were reported running at entry; no service control command was executed.",
    "privateNoteChange":{"path":".agents/memory/main-development-workflow.md",
        "sha256":sha((ROOT/".agents/memory/main-development-workflow.md").read_bytes()),
        "contentsExported":False,"reason":"Owner's explicit registration-anchor exception retained"},
    "ignoredWrites":"Current isolated evidence/build directory and private memory note only; no whole-filesystem claim"})

edges=[
 ("Store constructor","sqlite.node.ts:SqliteStore.constructor","privateConnectionA29.node.ts:prepareGuardianRegistration413","CALLED_BEFORE_RETAINED_TRUSTED_INSPECTOR_GATE"),
 ("Native image setup","privateConnectionA29.node.ts:loadNativeHost29","guardianAnchorA413.node.ts:registerGuardianAnchor413","BOUND_IMAGE_PAIR; host/extension replacement refused"),
 ("Anchor","guardianAnchorA413.node.ts:registerGuardianAnchor413","catalogReaderA28.node.c:sqlite3_catalogreader28_init","REAL_EXTENSION_LOAD; current transport absence returns AUTH"),
 ("Native installation","catalogReaderA28.node.c:sqlite3_catalogreader28_init","guardianRegistrationA413.node.h:r413_register_guardian413","REAL_REGISTRATION_CALL; hidden authenticated supplier is NOT IMPLEMENTED"),
 ("Actual registration","guardianRegistrationA413.node.h:r413_register_guardian413","guardianVfsA405.node.h:r405_vfs_register405","UNREACHED_WITH_CURRENT_MISSING_SUPPLIER; non-default registration only"),
 ("Owner selector","privateConnectionA29.node.ts:openStoreConnection29","guardianSqliteUriA413.node.ts:guardianSqliteUri413","EXPLICIT_vfs_MODE_rw; factory remains blocked by trusted handoff"),
 ("Retained backup source","storeOwnership.node.ts:inspectV2OwnedScratch","guardianSqliteUriA413.node.ts:guardianSqliteUri413","EXPLICIT_MODE_rw; qualification caller, NOT actual app Inspector"),
 ("Retained backup destination","storeOwnership.node.ts:backup","guardianSqliteUriA413.node.ts:guardianSqliteUri413","INDEPENDENT_MODE_rwc; raw wx creation removed; real Scratch site still missing"),
 ("Scratch namespace","inspectionGuardianA27.node.c:engine_scratch403","localPoolA405.node.h:r405_pool_init","SEPARATE_SCRATCH_ROOT; bootstrap journal identity not reused"),
 ("Native creation","inspectionGuardianA27.node.c:engine_native_create402","localPoolA405.node.h:r405_pool_adopt_object413","BEFORE_SCM_HANDOFF; real source-site/generation/object identity required"),
 ("Target reader setup","catalogReaderA28.node.c:sqlite3_catalogreader28_init","guardianVfsA405.node.h:r405_vfs_control405","EXACT_SELECTED_VFS_POINTER_AND_ZERO_MMAP_CHECK; success not exercised"),
]
stream=io.StringIO();w=csv.writer(stream);w.writerow(["edge","caller","callee","status"])
w.writerows(edges);(OUT/"production-call-map.csv").write_text(stream.getvalue())
categories=[
 ("MAIN","Owner constructor/factory → explicit URI → named VFS","SOURCE_ROUTED; actual open still refused"),
 ("WAL","existing SQLite VFS callback path","REAL_NATIVE_AUTH_AND_RESERVATION_NOT_WIRED"),
 ("SHM","existing independent lease/map/lock/unmap callbacks","REAL_NATIVE_LEASE_ISSUER_NOT_WIRED"),
 ("SQLiteTemp","retained fixed rollback-journal subset","TEMP/SUPER_JOURNAL/DELETE_ON_CLOSE_NOT_COMPLETE"),
 ("WorkerFiles","Guardian dynamic object adoption boundary","DYNAMIC_ADOPTION_ADDED; actual worker file caller still not wired"),
 ("Scratch","engine_scratch403 + separate physical pool + backup URI","PARTIAL; trusted application Inspector/reservation/destination site missing"),
 ("Registry","existing registry_save30 / engine_registry_write403","LOCAL/PROVIDER_METADATA_AUTHORITY_UNAVAILABLE"),
 ("CleanupJournal","existing separate bootstrap journal pair","LOCAL/PROVIDER_METADATA_AUTHORITY_UNAVAILABLE"),
 ("RecoveryMetadata","existing prelease/marker/recovery paths","TRUSTED_PRELEASE_ISSUER_AND_RELEASE_AUTHORITY_MISSING"),
 ("Other","Guardian dynamic object adoption boundary","DYNAMIC_ADOPTION_ADDED; actual approved owner/caller still not wired"),
]
stream=io.StringIO();w=csv.writer(stream);w.writerow(["category","real_source_route","integration_status"])
w.writerows(categories);(OUT/"ten-category-matrix.csv").write_text(stream.getvalue())
resource=[
 ("Registration anchor","one attempt per process; no persistent data","Node/V8/SQLite allocations UNKNOWN; source policy refuses"),
 ("URI builder","canonical UTF-8 path <=4095 bytes; fixed two query parameters","URL/JS allocator overhead UNKNOWN"),
 ("Native registration","fixed binding + bounded proc/path buffers; temporary directory FD","authenticated supplier/lifetime/release UNIMPLEMENTED"),
 ("Physical object pools","two distinct fixed 64-slot pools; static payload charged by sizeof","not provider quota, metadata-growth reservation or reference closure"),
 ("N-API contexts","unchanged retained finite arena and quarantine","A412 evidence retained; no unchanged host test rerun"),
 ("Target SQLite/backup","zero DB-file mmap requested and checked; independent file URI","pager/cache/backup allocation and concurrency bounds INCOMPLETE"),
 ("Guardian/actors/DSOs","known added payload included; unknown source terms retained","whole-engine inventory/review NOT COMPLETE"),
 ("Provider","existing authenticated reserve/release interface only","UNKNOWN; no invented endpoint/key/receipt"),
]
stream=io.StringIO();w=csv.writer(stream);w.writerow(["owner","implemented_bound","remaining_disposition"])
w.writerows(resource);(OUT/"resource-matrix.csv").write_text(stream.getvalue())
save("unresolved-dependencies.json",{
 "localImplementationGaps":[
  "No implementation of hidden rahal_guardian_transport_bind413; the new ABI is NOT authenticated Guardian implementation.",
  "Owner/Core sqlite3* capability bridge and trusted Scratch/physical-catalog handoff remain missing.",
  "Target connections disable extensions; automatic/private native reader installation on them remains to be integrated.",
  "Backup inspection.sqlite native namespace/site authorization and coherent complete production Inspector are not finished.",
  "WorkerFiles/Other actual file callers and all-category ticket/settlement/recovery are not complete.",
  "Final guard inventory/reconciliation, full allocation-site review and whole-engine profile remain incomplete."],
 "externalAuthorityUnknown":[
  "Actual authenticated provider tenant/workspace/volume/lease reservation/release API, canonical receipts and trust provenance.",
  "Accepted exact whole-process backing/VMA/COW/reference-release authority where the governing contract requires it."],
 "OwnerActions":"No new Owner decision is requested for unfinished local implementation. External authority must be supplied or explicitly resolved by the Owner/platform; no substitution was made."})
save("unit-status.json",{
 "officialPercent":25,"U1":"CLOSED",
 "U2":{"SOURCE_COMPLETE":False,"BUILD_VERIFIED":"CHANGED_NATIVE_UNITS_ONLY",
       "TEST_VERIFIED":"32_URI_AND_MISSING_TRANSPORT_ANCHOR_CASES_ONLY","UNIT_CLOSED":False},
 "U3":{"activated":False,"SOURCE_COMPLETE":False,"BUILD_VERIFIED":False,"TEST_VERIFIED":False,"UNIT_CLOSED":False},
 "U4":{"activated":False,"SOURCE_COMPLETE":False,"BUILD_VERIFIED":False,"TEST_VERIFIED":False,"UNIT_CLOSED":False},
 "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED",
 "capacityStatus":"NOT_RESERVED","accounting.complete":False,"support":"NOT_SUBMITTED",
 "positiveGuardianRegistrationVerified":False,"actualOwnerOpened":False,
 "independentLocalImplementationRemains":True})

(OUT/"README.md").write_text("""# A40.13 source delivery — incomplete implementation

This does NOT complete the Owner directive or U2. Independent local production
work remains. The actual authenticated Owner/Guardian/VFS/SQLite chain does not
work yet. No synthetic authority, alternate engine, default-VFS replacement,
live DB access, API restart, deployment, migration or Git write was used.

source/ is the complete relevant rawEvidence/P2.12 source slice, all P2.12
scripts, required unchanged build manifests, and all fifteen changed/new files.
The exact path hierarchy and complete modified-file contents are preserved.
complete-source.diff is the entire delta from the verified live starting
descendant, including new files. changed-files.csv and source-sha256.json bind
all source bytes; before-images/ contains complete entry bytes for modifications.
No historical archive was restored over the workspace.

Implemented source: registration-only memory-anchor lifecycle; strict URI
encoding and explicit Owner/backup selectors; real registration call after the
new native binding boundary; target named-VFS/no-mmap checks; positive mmap
request refusal; removal of pre-authorization backup wx creation; separately
identified Scratch physical pool and native object adoption before FD handoff;
source-policy entries for added unknown resource owners. Combined initializer
authenticates before publishing capture callbacks.

Critical limitation: guardianRegistrationA413.node.h declares a hidden native
transport supplier ABI but DOES NOT implement that supplier. No caller has been
fabricated. The REAL approved engine correctly returns AUTH when it is absent.
This is NOT complete Guardian authentication or production integration.
The retained before-open trusted catalog/Inspector gate was NOT removed.
Explicit URI selection alone does NOT prove native file backing identity.
The modified backup caller remains the retained qualification ownership path,
NOT the actual application Inspector. inspection.sqlite's native Scratch site
and its full lifecycle still need implementation. allowExtension=false targets
also need the correct native/automatic reader installation, not an extension
loading escape. These are local gaps, not all external platform blockers.

BUILD VERIFIED: Reader, Combined, actual Guardian native translation units.
TEST VERIFIED: 32 changed URI/real missing-transport anchor cases only.
TypeScript validation was syntax/transpilation diagnostics, NOT typechecking.
No fake host was used to exercise successful registration or positive opens.
No unchanged A408/A409/A411/A412 batch was rerun. No mandatory U2 acceptance.
Raw command logs retain the initial C name-collision build failure and its fix.
All new build/targeted validation subprocesses have full stdout/stderr.
Early interactive source-inspection transcripts are in chat, not fully exported.

Reproduction: use the approved executable/support pins in build-results.json.
Build native source with the exact command flags in build-commands.json,
substituting reference-inputs/sqlite-sdk for the retained SDK path. No SQLite
engine source is compiled or linked. Required SQLite headers are provided.
The original runtime binary is not redistributed. To reproduce all JS checks,
install unchanged manifest dependencies in your own review environment, retain
the directory hierarchy, supply the exact approved runtime, and run the
source/scripts/p212/build-a413.py harness from its corresponding source root
with the supplied entry.json copied into an isolated generated-artifacts output.
Do not run historical qualification scripts as current acceptance.

Existing source at entry exactly matched the prior A40.12 persistence snapshot,
but Git had advanced by one legitimate descendant checkpoint; entry/ending
identities bind that boundary. The index, HEAD, tree, history and every other
tracked file remained unchanged, including protected areas and old receipts.
Only the current ignored delivery/build directory and the private memory note
were additionally written; the private note's contents are excluded.

Named VFS and zero SQLite DB-file mmap do not prove whole-process VMA or COW,
nor provider capacity/release. Unit status remains U1 CLOSED, U2 OPEN,
U3/U4 NOT ACTIVATED, official 25%, admission CLOSED, capacity NOT_RESERVED,
nativeMaterialization REFUSED and accounting incomplete.
""")

source={};excluded=[]
tracked=set(ENTRY["files"])
snapshot=tracked|NEW
manifests={"package.json","pnpm-lock.yaml","pnpm-workspace.yaml","tsconfig.json",
           "artifacts/rahal/package.json","artifacts/rahal/tsconfig.json"}
suffixes={".ts",".tsx",".js",".mjs",".cjs",".py",".c",".h",".sh",".md",".json"}
for name in sorted(snapshot):
    file=ROOT/name
    relevant=name.startswith("artifacts/rahal/lib/rawEvidence/") or name.startswith("scripts/p212/") or name in manifests
    if not relevant:
        continue
    if (not file.is_file() or file.is_symlink() or "native-artifacts" in file.parts or
        file.name.startswith(".env") or file.suffix in {".db",".sqlite",".node",".so",".pem",".key"} or
        (file.suffix not in suffixes and name not in manifests)):
        excluded.append(name);continue
    source["source/"+name]=file.read_bytes()
for name in MODIFIED:
    data=git("before-"+Path(name).name,"show",ENTRY["head"]+":"+name)
    assert sha(data)==ENTRY["files"][name]
    source["before-images/"+name]=data
assert all("source/"+name in source for name in changed)
sdk=ROOT/"generated-artifacts/p212-a34/sqlite-sdk"
for name in ["sqlite3.h","sqlite3ext.h"]:
    source["reference-inputs/sqlite-sdk/"+name]=(sdk/name).read_bytes()
headers=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
for name in ["node_api.h","node_api_types.h","js_native_api.h","js_native_api_types.h"]:
    source["reference-inputs/node-sdk/"+name]=(headers/name).read_bytes()
# Include the complete active handoff and original governing PDFs as references,
# never source to restore or authority that implementation/qualification passed.
with zipfile.ZipFile(ROOT/"attached_assets/RAHAL_P2.12_A40.13_MASTER_HANDOFF_1795361836095.zip") as z:
    for info in z.infolist():
        if not info.is_dir():source["reference-inputs/owner/"+Path(info.filename).name]=z.read(info)
with zipfile.ZipFile(ROOT/"attached_assets/RAHAL_P2.12_A40.11_SEND_TO_REPLIT_1795355145808.zip") as z:
    for info in z.infolist():
        if info.filename.endswith(".pdf"):
            source["reference-inputs/owner/"+Path(info.filename).name]=z.read(info)
save("exclusions.json",{"sourceScope":"rawEvidence and scripts/p212 plus unchanged build manifests",
    "excludedKinds":["credentials/env files","live DB/Health/R2 data","node_modules/caches",
                     "unrelated project source/docs","private agent notes","historical generated output"],
    "excludedPathsWithinSlice":excluded})
save("source-sha256.json",{name:sha(data) for name,data in source.items()})
archive=OUT/"RAHAL_P2.12_A40.13_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_DEFLATED) as z:
    for name,data in source.items():z.writestr(name,data)
    for file in sorted(OUT.rglob("*")):
        if file.is_file() and file!=archive:z.write(file,"evidence/"+str(file.relative_to(OUT)))
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert len(z.namelist())==len(set(z.namelist()))
    for name,data in source.items():assert sha(z.read(name))==sha(data)
    assert z.read("evidence/complete-source.diff")==patch
    for name in changed:assert z.read("source/"+name)==(ROOT/name).read_bytes()
identity={"filePath":str(archive.relative_to(ROOT)),"bytes":archive.stat().st_size,
          "sha256":sha(archive.read_bytes()),"entries":len(z.namelist()),"sourceFiles":len(source),
          "changedFiles":len(changed),"integrity":"VERIFIED","U2":"OPEN"}
save("archive-identity.json",identity)
print(json.dumps(identity))
