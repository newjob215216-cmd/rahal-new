"""Review archive only. Never restores, stages, executes application code or
changes Git/configuration. Run after changed-path checks, not as acceptance."""
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]).resolve()
assert OUT.parent == ROOT / "generated-artifacts/p212-a411"
assert OUT.name.startswith("delivery-")
ENTRY = json.loads((OUT / "entry.json").read_text())
GIT = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
       "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
LOG = []


def sha(data):
    return hashlib.sha256(data).hexdigest()


def git(name, *args):
    p = subprocess.run(GIT + list(args), cwd=ROOT, capture_output=True)
    a, b = OUT / f"package-{name}.stdout", OUT / f"package-{name}.stderr"
    a.write_bytes(p.stdout)
    b.write_bytes(p.stderr)
    LOG.append({"command": GIT + list(args), "cwd": str(ROOT), "exitCode": p.returncode,
                "stdout": a.name, "stderr": b.name, "stdoutSHA256": sha(p.stdout), "stderrSHA256": sha(p.stderr)})
    (OUT / "package-commands.json").write_text(json.dumps(LOG, indent=2) + "\n")
    if p.returncode:
        raise RuntimeError(f"{name}: {p.returncode}")
    return p.stdout


ending = {"head": git("head", "rev-parse", "HEAD").decode().strip(),
          "tree": git("tree", "rev-parse", "HEAD^{tree}").decode().strip(),
          "branch": git("branch", "branch", "--show-current").decode().strip(),
          "parents": git("parents", "log", "-4", "--format=%H %P").decode(),
          "status": git("status", "status", "--porcelain=v2", "--branch").decode()}
assert all(ending[k] == ENTRY[k] for k in ("head", "tree", "branch", "parents"))
assert not git("staged", "diff", "--cached", "--no-ext-diff", "--no-textconv", "--name-only")
assert not (ROOT / ".git/index.lock").exists()
git("descendant", "merge-base", "--is-ancestor", "97b895bff12a2457f932d218522cdb0640f4013a", "HEAD")
git("diff-check", "diff", "--no-ext-diff", "--no-textconv", "--check")
paths = [s for s in git("tracked", "ls-files", "-z").decode().split("\0") if s]
untracked = [s for s in git("untracked", "ls-files", "--others", "--exclude-standard", "-z").decode().split("\0") if s]
candidates = [s for s in git("candidates", "diff", "--no-ext-diff", "--no-textconv", "--name-only", "-z",
                            ENTRY["head"]).decode().split("\0") if s]
patch = git("diff", "diff", "--no-ext-diff", "--no-textconv", "--binary", "--full-index", ENTRY["head"])
git("stat", "diff", "--no-ext-diff", "--no-textconv", "--stat", ENTRY["head"])
git("name-status", "diff", "--no-ext-diff", "--no-textconv", "--name-status", ENTRY["head"])
allowed = {"artifacts/rahal/lib/rawEvidence/persistence/guardianVfsA405.node.h",
           "artifacts/rahal/lib/rawEvidence/persistence/connectionHostA29.node.c"}
changed, preserved = [], []
for path, old in ENTRY["files"].items():
    p = ROOT / path
    now = sha(p.read_bytes()) if p.is_file() else "ABSENT"
    (changed if now != old else preserved).append(path)
assert set(changed) <= allowed
assert set(untracked) <= {"scripts/p212/vfs-contract-a411.c", "scripts/p212/host-arena-a411.mjs",
                          "scripts/p212/check-a411.py", "scripts/p212/package-a411.py"}
ending["actualTrackedChanges"] = sorted(changed)
ending["newFiles"] = sorted(untracked)
ending["statOnlyCandidates"] = sorted(set(candidates) - set(changed))
ending["preservedTrackedFiles"] = len(preserved)
ending["stagedContentChanged"] = False
ending["indexLockAbsent"] = True
ending["boundaries"] = {"GitRefs": "UNCHANGED", "MainPromotion": "NOT_PERFORMED",
    "deployment": "NOT_PERFORMED", "migration": "NOT_PERFORMED", "API_restart": "NOT_PERFORMED",
    "liveDatabaseAccess": "NOT_PERFORMED", "R2Access": "NOT_PERFORMED",
    "U1": "CLOSED", "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED",
    "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
    "capacityStatus": "NOT_RESERVED", "accounting.complete": False}
(OUT / "ending.json").write_text(json.dumps(ending, indent=2) + "\n")
(OUT / "preserved-tracked-sha256.json").write_text(json.dumps(
    {p: ENTRY["files"][p] for p in preserved}, indent=2) + "\n")
reason = {
    "guardianVfsA405.node.h": "Actual VFS callbacks: complete parent name chain, safe outputs/flags/optional methods and device observation",
    "connectionHostA29.node.c": "Actual N-API create/init/finalize/invalidate: finite native payload arena and retained uncertain references",
}
csvout = io.StringIO()
writer = csv.writer(csvout)
writer.writerow(["path", "status", "category", "entry_sha256", "ending_sha256", "reason"])
for p in sorted(changed + untracked):
    native = p in allowed
    writer.writerow([p, "MODIFIED" if p in changed else "ADDED_UNTRACKED",
                     "production" if native else "test" if "contract-a411" in p or "arena-a411" in p else "build_delivery",
                     ENTRY["files"].get(p, "ABSENT"), sha((ROOT / p).read_bytes()),
                     reason.get(Path(p).name, "New changed-path check or reproducible evidence/delivery command")])
(OUT / "changed-files.csv").write_text(csvout.getvalue())

# New files are full files in source/, plus an explicit no-index-style diff.
# No staging and no git add -N is used to make Git include them.
complete = bytearray(patch)
for p in sorted(untracked):
    data = (ROOT / p).read_bytes()
    lines = data.decode().splitlines(keepends=True)
    complete.extend(f"diff --git a/{p} b/{p}\nnew file mode 100644\n--- /dev/null\n+++ b/{p}\n@@ -0,0 +1,{len(lines)} @@\n".encode())
    for line in lines:
        complete.extend(("+" + line).encode())
    if data and not data.endswith(b"\n"):
        complete.extend(b"\n\\ No newline at end of file\n")
(OUT / "complete-source.diff").write_bytes(complete)

# Scope inventory: concrete source edges, including unresolved edges. A
# source reference is not an authenticated runtime receipt.
P = "artifacts/rahal/lib/rawEvidence/persistence/"
edges = [
    ("Owner Store", "sqlite.node.ts", "this.#connection=openStoreConnection29(path)", "privateConnectionA29.node.ts", "openStoreConnection29", "REFUSED_BEFORE_OPEN; authentication not wired"),
    ("Native loader", "privateConnectionA29.node.ts", "loadNativeHost29", "connectionHostA29.node.c", "init/create", "Actual N-API loader; JS-object identity only, not sqlite3* or Guardian"),
    ("Owner opener", "privateConnectionA29.node.ts", "openStoreConnection29", "privateConnectionA29.node.ts", "throwBeforeOpening29", "Unconditional retained gate; NOT replaced by synthetic authority"),
    ("Guardian source control", "inspectionLeaseA27.node.c", "guarded_acquire", "inspectionGuardianA27.node.c", "A403_PRELEASE_SOURCE_CONTROL", "Native supervisor peer checked; source-control reservation refused"),
    ("Guardian local/provider", "inspectionGuardianA27.node.c", "engine_admit39", "bootstrapJournalA403.node.h", "r403_bootstrap_provision", "Whole-engine/source metadata/provider verifiers missing"),
    ("VFS install", "catalogReaderA28.node.c", "(void)r405_vfs_register405", "guardianVfsA405.node.h", "r405_vfs_register405", "No production installer; ABI/authentication/lifetime chain incomplete"),
    ("Scratch Reader", "catalogAcquireA28.node.ts", "acquirePrivateRowBody28", "catalogReaderA28.node.c", "begin/next/finish", "Real bounded reader; global memory/disk gates remain"),
    ("Retained copy", "storeOwnership.node.ts", "inspectV2OwnedScratch", "storeOwnership.node.ts", "backup(stageDb, inspected", "Fixture-only retained stage + default-VFS destination; NOT production-complete"),
    ("Receipt output", "runtimeReceiptA29.node.ts", "writeFileSync(output", "runtimeReceiptA29.node.ts", "<module>", "Unmediated post-trace write; WorkerFiles/Other not genuinely wired"),
]
stream = io.StringIO()
w = csv.writer(stream)
w.writerow(["edge", "caller_path", "caller_or_evidence", "callee_path", "callee", "source_binding", "conclusion"])
for label, a, fun, b, callee, status in edges:
    w.writerow([label, P+a, fun, P+b, callee, sha((ROOT / (P+b)).read_bytes()), status])
(OUT / "production-call-graph.csv").write_text(stream.getvalue())
categories = [
    ("MAIN","privateConnectionA29.node.ts","openStoreConnection29; guardianVfsA405.node.h:xOpen/xRead/xWrite/xTruncate/xSync/xClose","Owner opener REFUSED; no real authenticated host"),
    ("WAL","guardianVfsA405.node.h","r405_vfs_open405/write405/sync405/close405/delete405","Typed callback boundary exists; real grants and cross-process cleanup not wired"),
    ("SHM","guardianVfsA405.node.h","r405_vfs_shm_map405/shm_lock405/barrier405/shm_unmap405","Typed independent lease lifecycle; real cross-process issuer not installed"),
    ("SQLiteTemp","guardianVfsA405.node.h","r405_vfs_open405 category 3; unnamed/delete-on-close refused","Rollback journal subset only; temp/transient routes incomplete"),
    ("WorkerFiles","runtimeReceiptA29.node.ts","writeFileSync(output,...)","Site label is not a real Worker storage lifecycle; unmediated output"),
    ("Scratch","inspectionGuardianA27.node.c","engine_scratch403; storeOwnership.node.ts:backup(stageDb,inspected,...)","Namespace path exists behind missing authority; backup destination not Guardian-routed"),
    ("Registry","scratchRegistryA30.node.h","registry_save30; inspectionGuardianA27.node.c:engine_registry_write403","Durable callback exists behind incomplete local/provider gates"),
    ("CleanupJournal","bootstrapJournalA403.node.h","r403_bootstrap_provision/r403_record_for","Distinct journal pair; actual metadata/provider verifiers absent"),
    ("RecoveryMetadata","inspectionLeaseA27.node.c","guarded_acquire/a27_marker; inspectionGuardianA27.node.c:--recover","Prelease source-control issuer absent; recovery remains quarantined"),
    ("Other","runtimeReceiptA29.node.ts","writeFileSync(output,...)","Same label as WorkerFiles is NOT distinct caller proof; integration incomplete"),
]
stream = io.StringIO();w = csv.writer(stream)
w.writerow(["category","source","actual_functions","source_sha256","authority_issuer","object_identity",
            "pre_effect_reservation","limits","lifetime","settlement","crash_behavior","release_proof","status"])
for category, file, functions, status in categories:
    w.writerow([category,P+file,functions,sha((ROOT/(P+file)).read_bytes()),
      "REQUIRED_NATIVE_GUARDIAN; PRODUCTION_CHAIN_UNWIRED", "NOT_AUTHENTICATED_ON_ACTUAL_OWNER",
      "UNKNOWN_OR_REFUSED; NO_FAKE_RECEIPT", "PARTIAL_SOURCE_LIMITS; WHOLE_PROFILE_UNKNOWN",
      "REAL_LIFECYCLE_UNQUALIFIED", "NO_PROVIDER_RELEASE_CLAIM", "RETENTION/QUARANTINE_REQUIRED",
      "UNKNOWN",status])
(OUT / "storage-category-matrix.csv").write_text(stream.getvalue())

historical = []
old = ROOT / "generated-artifacts/p212-a409/focused-1795331430583578818"
for name in ["full-source.diff", "receipt.json", "final-continuity.json"]:
    p = old/name
    historical.append({"path": str(p.relative_to(ROOT)), "present": p.is_file(),
                       "sha256": sha(p.read_bytes()) if p.is_file() else None,
                       "use": "HISTORICAL_ONLY; changed inputs invalidate reuse as current verification"})
(OUT / "historical-references.json").write_text(json.dumps(historical, indent=2)+"\n")
(OUT / "upstream-provenance.json").write_text(json.dumps([
    {"repository":"https://github.com/sqlite/sqlite","commit":"d14c3f15ff22ed0c7f7c70a9d6c6d99f131215f4",
     "file":"ext/misc/cksumvfs.c","use":"PRIOR_REFERENCE_ONLY; no new upstream code copied in this delivery",
     "license":"Public-domain dedication recorded in retained source comment",
     "source_sha256":"NOT_REHASHED_THIS_DELIVERY; NOT_CLAIMED",
     "local":P+"guardianVfsA405.node.h"},
    {"repository":"https://nodejs.org/download/release/v26.13.0/",
     "version":"v26.13.0","use":"RETAINED_APPROVED_SDK_HEADERS; exact included files hashed in source manifest",
     "SQLite":"3.54.0",
     "SQLiteSourceID":"2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3",
     "license":"Node MIT / SQLite public domain; original header notices retained",
     "commit":"RELEASE_ARCHIVE_IDENTITY; no newly inferred commit"}], indent=2)+"\n")

excluded = [{"path": p, "reason": reason} for p,reason in [
    (".git/**","Git state is not exported or changed"),
    (".agents/**","Private agent instructions/memory; path/size/hash only for changed notes"),
    (".local/**","Private workspace tooling, not RAHAL application source"),
    ("**/node_modules/**","Dependencies/caches; manifests and lockfile provided"),
    ("**/native-artifacts/**","Historical binaries/caches/live fixtures; retained receipts referenced, not restored"),
    ("attached_assets/**","Owner input archives not application source; directive archive identity recorded"),
    ("generated-artifacts/**","Only this delivery's raw evidence selected below; old receipts referenced by hash"),
    ("**/.env*; **/*secret*; **/*credential*; **/*token*; **/*.pem; **/*.key","Potential secrets/credentials, contents not exported"),
    ("**/*.db; **/*.sqlite*; **/*-wal; **/*-shm","No live or disposable database bytes exported"),
]]
safe_suffixes = {".ts",".tsx",".js",".jsx",".mjs",".cjs",".py",".c",".h",".cc",".cpp",".hpp",
                ".rs",".go",".java",".kt",".kts",".swift",".sh",".bash",".md",".mdx",".json",
                ".yaml",".yml",".toml",".sql",".html",".css",".scss",".svg",".txt",".lock",
                ".png",".jpg",".jpeg",".webp",".gif",".ico",".ttf",".woff",".woff2"}
safe_names = {".gitignore",".replitignore",".prettierignore",".prettierrc","LICENSE","NOTICE",
              "pnpm-lock.yaml","pnpm-workspace.yaml"}


def safe(p):
    parts=Path(p).parts
    if any(v in parts for v in (".agents",".git",".local","node_modules","native-artifacts","generated-artifacts","attached_assets")):
        return False,"Excluded non-source/private/generated subtree"
    name=Path(p).name.lower()
    if (name.startswith(".env") or name == ".npmrc" or
        re.search(r"(^|[._-])(secret|secrets|credential|credentials|token|tokens)([._-]|$)", name) or
        re.search(r"\.(pem|key|db|sqlite(?:3)?)(?:$|[.-])",name) or
        name.endswith(("-wal","-shm"))):
        return False,"Potential credential/database file; contents not exported"
    if (ROOT/p).is_symlink():
        return False,"Symlink not dereferenced"
    if Path(p).suffix.lower() not in safe_suffixes and Path(p).name not in safe_names:
        return False,"Not in declared source/build/static-asset snapshot types"
    return True,None


archive={}
for p in sorted(set(paths+untracked)):
    take, why=safe(p)
    if not take:
        excluded.append({"path":p,"reason":why});continue
    if not (ROOT/p).is_file():
        excluded.append({"path":p,"reason":"Absent in ending working tree"});continue
    archive["source/"+p]=(ROOT/p).read_bytes()
# Exact direct SDK inputs needed for the delivered changed C translation units.
sdk=ROOT/"generated-artifacts/p212-a34/sqlite-sdk"
headers=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
for directory, names, label in [
    (sdk,["sqlite3.h","sqlite3ext.h"],"sqlite-sdk"),
    (headers,["node_api.h","node_api_types.h","js_native_api.h","js_native_api_types.h"],"node-sdk")]:
    for name in names:
        archive[f"reference-inputs/{label}/{name}"]=(directory/name).read_bytes()

ignored=[]
for p in [ROOT/".agents/memory/main-development-workflow.md"]:
    ignored.append({"path":str(p.relative_to(ROOT)),"bytes":p.stat().st_size,"sha256":sha(p.read_bytes()),
                    "reason":"Owner's repeated archive-delivery requirement retained; private note contents excluded"})
for p in sorted(OUT.rglob("*")):
    if p.is_file():
        ignored.append({"path":str(p.relative_to(ROOT)),"bytes":p.stat().st_size,"sha256":sha(p.read_bytes()),
                        "reason":"New isolated delivery evidence/build output; not staged or deployed"})
(OUT/"ignored-content-writes.json").write_text(json.dumps({
    "coverage":"Known content writes by this delivery; no claim of a whole-workspace access-time audit",
    "files":ignored,"note":"Archive and this self-describing manifest are excluded from their own recursive hashes."
},indent=2)+"\n")
(OUT/"exclusions.json").write_text(json.dumps(excluded,indent=2)+"\n")
(OUT/"status-labels.json").write_text(json.dumps({
    "SOURCE_COMPLETE":False,"BUILD_VERIFIED":"CHANGED_PATHS_ONLY","TEST_VERIFIED":"CHANGED_PATHS_ONLY",
    "UNIT_CLOSED":False,"officialCompletionPercent":25,"externalProvider":"UNKNOWN",
    "supportSubmission":"NOT_SUBMITTED","GuardianAuthorityInExecutedTests":"SYNTHETIC_TEST_ONLY_FOR_C_VFS",
    "OwnerDatabaseOpened":False,"actualGuardianHostAuthenticated":False,
    "independentProductionWorkRemains":True},indent=2)+"\n")
readme="""# A40.11 source and change package — INCOMPLETE IMPLEMENTATION

This is not A40.11 completion, final U2 acceptance, or evidence that independent
source work is exhausted. U1 CLOSED, U2 OPEN, U3/U4 NOT ACTIVATED, official 25%.
No provider, namespace, Guardian host or application admission was fabricated.

`source/` is the ending tracked RAHAL source/static-asset snapshot, plus every
new relevant source/check/delivery file, with original path hierarchy.
`exclusions.json` declares omitted credential/database/private/cache/generated
paths. This is a reviewable source snapshot, NOT a runnable runtime distribution.
Use the project's unchanged dependency/build manifests. `reference-inputs/`
contains exact retained SQLite/N-API headers for the changed native builds.
`source-sha256.json` hashes every exported source/reference file.

`complete-source.diff` contains the full binary-capable Git delta from the
ACTUAL ENTRY HEAD, followed by new source-file patches without staging.
`changed-files.csv` compares entry working bytes (not an imagined old archive)
to ending bytes. `entry.json` and `ending.json` bind branch/HEAD/tree/parents.
`preserved-tracked-sha256.json` proves every other tracked file stayed identical.

Production changes:
* guardianVfsA405.node.h: actual callback dispatch now reports the parent VFS
  chain; frees parent strings on every outcome; suppresses unverified outputs;
  validates method groups, access/lock/sync flags and mmap fallback inputs;
  initializes short-read tails; observes device properties without advertising
  unsupported atomicity/durability; retains malformed-open/uncertain-close holds.
* connectionHostA29.node.c: actual create/init/finalize/invalidate paths use a
  source-finite 16-context native arena and one Owner environment per image.
  Native references/External/Node/SQLite/duplicate DSO costs remain UNKNOWN.
  Invalidated live Externals do not free slots. Uncertain reference cleanup
  retains the slot/module instead of claiming release.

NOT implemented in this delivery: real Guardian authentication/host installation,
actual Owner target opening/verification, production backup/lease routing, full
ten-category callers, final Guard Catalog, full R3 review, provider/local metadata
authority and complete actor/loader/OFD/VMA/COW proof. The exact Owner opening
refusal was kept. The call-graph and category matrix name these unwired edges;
labels do not count as integration.

New checks only: see checks-1.json and raw command stdout/stderr. The C callback
checks use SYNTHETIC TEST authority. The N-API check uses the actual newly built
addon and an isolated in-memory SQLite database under approved Node; it does
not install a Guardian or open the actual Owner database. No A408/A409 batch
was rerun. No full API typecheck or mandatory final unit acceptance was run.

No new public URI exercise was run: the changed callback C checks do not prove
real target VFS selection. Historical URI evidence is identified only by path/
hash and cannot be reused as current acceptance after the VFS source changed.
Runtime maps are observations, NOT exact backing-object proof.

Preservation: no commits/push/ref changes, Main promotion, service/API restart,
deployment, migration, config/dependency/secret change, live DB/R2 access,
kernel-policy changes or UFFD retry. All tracked non-allowed paths, including
Health and Task #8, are content-identical to actual entry.

Evidence coverage limitation: early read-only inspection output remains in chat
tool history, not a fully exported raw shell transcript. No missing transcript
has been fabricated. All child commands run by check-a411.py/package-a411.py
have exact commands, raw stdout/stderr and exit codes here. The entry bootstrap
has captured output and identity JSON; its repeated rev-parse output filename
was overwritten during entry collection, so entry.json is the retained parsed
identity rather than a complete raw transcript of that bootstrap command.

Rebuild checks in a fresh evidence directory with a separately captured live
entry.json; never rerun historical unchanged checks merely to fill a report.
This archive does not claim all Owner-required delivery/closure conditions pass.
"""
(OUT/"README.md").write_text(readme)
for p in sorted(OUT.iterdir()):
    if p.is_file() and p.suffix!=".zip":
        archive["evidence/"+p.name]=p.read_bytes()
# Builds are represented by hashes/ELF identity and raw logs, not duplicate
# generated DSOs/executables. No database bytes are included.
manifest={p:sha(b) for p,b in sorted(archive.items()) if p.startswith(("source/","reference-inputs/"))}
archive["source-sha256.json"]=(json.dumps(manifest,indent=2)+"\n").encode()
archive["README.md"]=readme.encode()
destination=OUT/"RAHAL_P2.12_A40.11_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(destination,"x",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for path,body in sorted(archive.items()):
        z.writestr(path,body)
with zipfile.ZipFile(destination) as z:
    assert z.testzip() is None
    for p in changed+untracked:
        assert z.read("source/"+p)==(ROOT/p).read_bytes()
    for p,digest in manifest.items():
        assert sha(z.read(p))==digest
result={"file":str(destination.relative_to(ROOT)),"bytes":destination.stat().st_size,
        "sha256":sha(destination.read_bytes()),"sourceFiles":len(manifest),
        "actualTrackedChanges":changed,"newSourceFiles":untracked,
        "SOURCE_COMPLETE":False,"UNIT_CLOSED":False}
(OUT/"archive-identity.json").write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps(result,indent=2))
