"""A40.20 source-only delivery. No application imports, launches or tests."""
import csv
import difflib
import hashlib
import io
import json
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]).resolve()
assert OUT.parent == ROOT / "generated-artifacts/p212-a420"
P = "artifacts/rahal/lib/rawEvidence/persistence/"
PREFIX = "artifacts/rahal/lib/rawEvidence/"
SCRIPT = "scripts/p212/"
ENTRY = json.loads((OUT / "entry.json").read_text())
BUILD = json.loads((OUT / "build-results.json").read_text())
assert BUILD["errors"] is None and not BUILD["testsExecuted"]
assert not BUILD["acceptanceExecuted"] and not BUILD["applicationStartup"]
GIT = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
       "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
LOG = []


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, value):
    (OUT / name).write_text(json.dumps(value, indent=2) + "\n")


def table(name, rows):
    assert rows
    with (OUT / name).open("w", newline="") as f:
        w = csv.DictWriter(f, list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def git(label, *args):
    command = GIT + list(args)
    r = subprocess.run(command, cwd=ROOT, capture_output=True)
    a, b = OUT / (label + ".stdout"), OUT / (label + ".stderr")
    a.write_bytes(r.stdout)
    b.write_bytes(r.stderr)
    LOG.append(dict(command=command, exitCode=r.returncode,
                    stdout=str(a), stderr=str(b),
                    stdoutSHA256=sha(r.stdout), stderrSHA256=sha(r.stderr)))
    save("package-commands.json", LOG)
    assert r.returncode == 0, r.stderr.decode(errors="replace")
    return r.stdout


def loc(file, needle):
    lines = (ROOT / P / file).read_text().splitlines()
    return P + file + ":" + str(next(i for i, line in enumerate(lines, 1) if needle in line))


ending = dict(branch=git("branch", "branch", "--show-current").decode().strip(),
              HEAD=git("head", "rev-parse", "HEAD").decode().strip(),
              tree=git("tree", "rev-parse", "HEAD^{tree}").decode().strip(),
              status=git("status", "status", "--porcelain=v1", "-uall").decode())
assert all(ending[k] == ENTRY[k] for k in ("branch", "HEAD", "tree"))
assert sha(Path(ENTRY["indexPath"]).read_bytes()) == ENTRY["indexSHA256"]
assert not git("staged", "diff", "--cached", "--name-only")
git("diff-check", "diff", "--no-ext-diff", "--no-textconv", "--check")
git("name-status", "diff", "--no-ext-diff", "--no-textconv", "--name-status")
git("stat", "diff", "--no-ext-diff", "--no-textconv", "--stat")
git("descendant", "merge-base", "--is-ancestor",
    "0cbac2814546f29585651d32a58c8682e5cb392b", ENTRY["HEAD"])
changed, preserved = {}, {}
for n, h in ENTRY["tracked"].items():
    path = ROOT / n
    actual = sha(path.read_bytes()) if path.is_file() else "ABSENT"
    if h == actual:
        preserved[n] = h
    else:
        changed[n] = dict(kind="MODIFIED", before=h, after=actual)
for n in filter(None, git("untracked", "ls-files", "--others",
                          "--exclude-standard", "-z").decode().split("\0")):
    if n not in ENTRY["untracked"]:
        changed[n] = dict(kind="ADDED", before="ABSENT", after=sha((ROOT/n).read_bytes()))
assert changed and all(n.startswith((P, SCRIPT)) and x["after"] != "ABSENT"
                       for n, x in changed.items())
production = sorted(n for n in changed if n.startswith(P))
save("ending.json", dict(ending, changedFiles=changed, indexSHA256=ENTRY["indexSHA256"]))
save("preserved-tracked-files.json", preserved)
save("preservation.json", dict(branch=True, HEAD=True, tree=True, index=True,
     stagedUnchanged=True, outsideScopeTrackedHashesUnchanged=True,
     historicalEvidenceUnchanged=True, HealthV9=True, HealthV2=True, Task8=True,
     configuration=True, packagesAndLockfiles=True,
     testsExecuted=False, runtimeLaunched=False, SQLiteOpened=False,
     networkOrProviderOrR2Called=False, migrations=False, deployments=False,
     serviceRestarts=False, gitWrites=False, mainPromotion=False))
table("changed-files.csv", [dict(path=n, **changed[n]) for n in sorted(changed)])
diff = git("complete-diff", "diff", "--no-ext-diff", "--no-textconv", "--binary",
           "--full-index", ENTRY["HEAD"], "--", P, SCRIPT)
for n, v in sorted(changed.items()):
    if v["kind"] == "ADDED":
        diff += (f"diff --git a/{n} b/{n}\nnew file mode 100644\n" +
                 "".join(difflib.unified_diff([], (ROOT/n).read_text().splitlines(keepends=True),
                                             fromfile="/dev/null", tofile="b/"+n))).encode()
(OUT / "complete-source.diff").write_bytes(diff)

commands = json.loads((OUT / "commands.json").read_text())
current, validity = {}, []
for c in commands:
    stale = [p for p, h in c["inputs"].items()
             if not Path(p).is_file() or sha(Path(p).read_bytes()) != h]
    stale_out = [p for p, h in c["outputs"].items()
                 if not Path(p).is_file() or sha(Path(p).read_bytes()) != h]
    validity.append(dict(name=c["name"], exitCode=c["exitCode"],
                         staleInputs=stale, staleOutputs=stale_out))
    if not stale and not stale_out and c["exitCode"] == 0:
        current[c["name"]] = c
required = ["source-discovery-static", "compile-catalogReaderA28.node.c",
            "compile-connectionHostA29.node.c", "changed-TypeScript-syntax",
            "compile-catalogCombinedA28.node.c", "compile-inspectionGuardianA27.node.c",
            "launcher-disassembly", "layout-compile-entry", "layout-compile-final",
            "layout-symbols-entry", "layout-symbols-final", "frozen-node-ELF-dependencies"]
assert all(n in current for n in required), [n for n in required if n not in current]
save("command-source-validity.json", validity)
save("current-input-compile-records.json", dict(scope="COMPILE_STATIC_ONLY",
     commands=[current[n] for n in required], testsExecuted=False, runtimeExecuted=False))
inventory = json.loads((OUT / "current-allocation-inventory.json").read_text())
assert inventory["sourceSHA256"] == BUILD["inventory"]["sourceSHA256"]
assert all(sha((ROOT/n).read_bytes()) == h for n, h in inventory["files"].items())

handoff = ROOT / "attached_assets/RAHAL_P2.12_A40.20_MASTER_HANDOFF_1795395051348.zip"
with zipfile.ZipFile(handoff) as z:
    assert z.testzip() is None
    owner = {n: z.read(n) for n in z.namelist() if not n.endswith("/")}
base = "RAHAL_P2.12_A40.20_HANDOFF/"
for line in owner[base+"SHA256SUMS.txt"].decode().splitlines():
    h, n = line.split(None, 1)
    assert sha(owner[base+n.strip()]) == h
rows = list(csv.DictReader(io.StringIO(
    owner[base+"A40.20_CODE_CONSTRUCTION_MATRIX.csv"].decode())))
assert len(rows) == 30
# Status deliberately distinguishes connected source from source completeness.
locations = {
 "C01": ("guardianVfsA405.node.h", "int temporary=path==NULL;",
         "PARTIAL_CONNECTED", "Shared single-kind/access/CREATE/EXCLUSIVE validator; NULL-name temp dispatch.",
         "Named temp/suffix aliases remain local work. Single-DB Owner prohibits the unsupported super-journal route."),
 "C02": ("guardianVfsA405.node.h", "r420_temp_kind(path+n+1",
         "PARTIAL_CONNECTED", "Canonical namespace accepts exact Guardian-minted temp names bound to epoch.",
         "Legal SQLite suffix alias-to-physical-slot mapping and filename API integration remain local work."),
 "C03": ("guardianServiceA415.node.h", "r420_temp_acquire_service(",
         "PARTIAL_CONNECTED", "Guardian-generated one-use NULL-name TEMP_DB/TEMP_JOURNAL/TRANSIENT_DB/SUBJOURNAL objects use existing issuer/journal/pool.",
         "Complete source-bound temp maxima, physical metadata reuse and named cases remain incomplete; multi-DB route prohibited."),
 "C04": ("guardianServiceA415.node.h", "r420_delete_physical(",
         "CONNECTED_SUBSET_UNQUALIFIED", "Explicit sidecar DELETE reaches last-reference identity-safe local release; directory fsync; absent-file extended result.",
         "Source/SHM/internal categories and reusable generation pools remain incomplete; no aggregate/provider release."),
 "C05": ("guardianIoA415.node.h", ".iVersion=2",
         "CONNECTED_UNQUALIFIED", "All four inner SHM callbacks now reach actual Guardian/page/map/lock handling.",
         "Semantic cost, metadata/provider admission and deferred runtime acceptance are unresolved."),
 "C06": ("guardianWireA415.node.h", "R420_SHARED_OBJECT_FD",
         "CONNECTED_UNQUALIFIED", "Wire v4 types successful MAP-only SCM rights; invalid rights are disposed; same-image host callback verified.",
         "Actual FD transfer, failure/replay/restart behavior not executed."),
 "C07": ("guardianSharedA420.node.h", "r420_shared_create(",
         "CONNECTED_UNQUALIFIED", "Fixed 4MiB memfd, exact plan/source validation, R39 reservation, physical allocation and no-grow/shrink seals before offer.",
         "Finite source maxima, physical metadata authority, actual execution and terminal local reuse unresolved."),
 "C08": ("guardianSharedA420.node.h", "r420_shared_locks(",
         "CONNECTED_UNQUALIFIED", "Eight-slot per-session/per-reference shared/exclusive ownership; invalid upgrades refused; uncertainty is not BUSY.",
         "Concurrent execution, death/restart recovery and mandatory acceptance deferred."),
 "C09": ("referenceJournalA418.node.h", "sharedObjects[R420_SHARED_OBJECTS]",
         "CONNECTED_UNQUALIFIED", "Sideband v4 persists object, map, lock, offer and unmap obligations with bounded graph validation.",
         "Recovery imports inventory/quarantine only, never live authority. Exact re-adoption/reuse remains unimplemented."),
 "C10": ("guardianServiceA415.node.h", "r415_acquire_service(",
         "PARTIAL_CONNECTED", "MAIN/WAL/journal subset extended with sidecar DELETE and opaque SQLiteTemp issuance.",
         "All ten role-specific production lifecycles and original-source role remain incomplete."),
 "C11": ("storageSitesA403.node.h", "R39_WORKER_FILES",
         "LOCAL_SOURCE_INCOMPLETE", "No catch-all Other grant added.", "Exact active Worker/Other producers and callers remain local work."),
 "C12": ("bootstrapJournalA403.node.h", "r403_bootstrap_provision(",
         "LOCAL_SOURCE_INCOMPLETE", "Existing internal journal/registry path retained.",
         "Complete internal-category create/copy/recovery/cleanup authority remains local work."),
 "C13": ("inspectionGuardianA27.node.c", "metadata_authority403={0}",
         "LOCAL_SOURCE_INCOMPLETE", "Borrowed descriptor pool is not relabelled metadata authority.",
         "Actual pinned pre-created multidimensional metadata pools/callbacks remain local work."),
 "C14": ("sourcePolicyA40.node.h", "production_manifest40(",
         "LOCAL_SOURCE_INCOMPLETE", "Candidate inventory reconciled; completeness flags stay false.",
         "Every canonical/descendant site requires semantic allocator/cost/actor/lifetime/destructor/admission review."),
 "C15": ("inspectionActualA27.node.ts", "A24_FIXTURE_POLICY",
         "LOCAL_SOURCE_INCOMPLETE", "Historical fixture caller not relabelled production.",
         "Trusted one-use actual Inspector actor, bounded observation and physical verdict remain local work."),
 "C16": ("storeOwnership.node.ts", "await backup(stageDb,",
         "LOCAL_SOURCE_INCOMPLETE", "No undocumented vfs option introduced.",
         "Actual two-role source/destination handles, VFS readback and same-engine native backup remain local work."),
 "C17": ("privateConnectionA29.node.ts", "throwBeforeOpening29();",
         "LOCAL_SOURCE_INCOMPLETE", "Real before-open guard preserved.",
         "Trusted admission composition and actual Owner opener remain local work."),
 "C18": ("actorExecA416.node.h", "r420_actor_exec_slot(",
         "PARTIAL_CONNECTED", "Fixed eight-slot custody/stacks; actual Owner wrapper and session adoption use the table.",
         "Actual Inspector/Worker/Recovery launch callers, role admission and full terminal graph remain incomplete."),
 "C19": ("pinnedImageA415.node.ts", "bindInheritedLease415(",
         "LOCAL_SOURCE_INCOMPLETE", "A419 same-image loader and FD24 preserved.",
         "PT_INTERP/transitive DSOs/all native actors and mapped-image proof remain incomplete."),
 "C20": ("bootstrapJournalA403.node.h", "r420_reference_decode(",
         "CONNECTED_UNQUALIFIED", "Separate byte-exact v1-v3 decoder; v4 expands reference sideband, not frozen A403 v2/object layout.",
         "Crash/recovery qualification and complete terminal re-adoption/reuse remain deferred or incomplete."),
 "C21": ("guardianServiceA415.node.h", "reply->observed=4096",
         "LOCAL_SOURCE_INCOMPLETE", "A419 VFSNAME ownership and notifications preserved.",
         "Backend-derived sector policy and complete used frozen-engine controls remain incomplete."),
 "C22": ("guardianVfsA405.node.h", "if(f->openFlags&SQLITE_OPEN_DELETEONCLOSE)",
         "PARTIAL_CONNECTED", "SHM unmap now precedes ordinary close; temp path/root capacity is checked before issue, post-issue failures quarantine.",
         "Complete named aliases, source-bound costs, pool reuse and qualification remain incomplete; multi-DB route remains prohibited."),
 "C23": ("guardianServiceA415.node.h", "unsigned matchingLaunch=0;",
         "PARTIAL_CONNECTED", "Exact session waitid reconciles launcher's separate pidfd; all launch slots remain retained.",
         "Whole-graph resource/metadata/provider closure and safe reuse remain local work."),
 "C24": ("inspectionGuardianA27.node.c", "sizeof(r420_launches)",
         "PARTIAL_PAYLOAD_ONLY", "New launch static arena included in existing workspace payload expression.",
         "Whole-stack/allocator/kernel/DSO/IPC costs and semantic per-site pre-effect bounds remain incomplete."),
 "C25": ("guardianServiceA415.node.h", "r420_issue_reference(",
         "PARTIAL_REFACTOR", "Extracted actual common reference issue path used by ordinary and temporary acquisitions.",
         "Complete source graph/dead-code review remains incomplete; no historical evidence deleted."),
 "C26": ("sqliteFilePolicyA420.node.h", "r420_file_policy(",
         "PARTIAL_CONNECTED", "Single file-kind policy, same engine/issuer/ledger, with connected Guardian SHM protocol.",
         "Full SHM admission/roles/categories/Inspector/Owner composition remains local work."),
 "C27": ("actorExecA416.node.h", "r416_owner_environment(",
         "PARTIAL_PRESERVED", "Six-entry explicit environment and raw no-VFORK supervisor preserved.",
         "Secondary production actors and their exact source-required environment binding remain incomplete."),
 "C28": ("guardianServiceA415.node.h", "r415_service_dispatch(",
         "PRESERVED_STATIC", "Changes restricted to backend persistence C and source delivery/build tooling.",
         "No mobile source changed; no runtime portability or admission claim."),
 "C29": ("inspectionGuardianA27.node.c", "static R40Provider provider40;",
         "OWNER_EXTERNAL_UNSUPPLIED", "Exact required input fields retained in supplied Owner packet.",
         "Provider trust/contract/receipts and operational Guard Oracle unsupplied; exact candidate packet also remains local work."),
 "C30": ("privateConnectionA29.node.ts", "throwBeforeOpening29();",
         "LOCAL_SOURCE_INCOMPLETE", "Coherent temp/delete/launch source increments; no substitute authority.",
         "Full end-to-end production composition remains incomplete; U2 stays OPEN.")
}
for row in rows:
    # Preserve malformed CSV spill fields from the supplied packet rather
    # than silently dropping unquoted commas or rewriting Owner material.
    row["owner_csv_spill_fields"] = json.dumps(row.pop(None, []))
    f, needle, state, actual, remaining = locations[row["id"]]
    row.update(ending_location=loc(f, needle), ending_state=state,
               actual_increment=actual, remaining=remaining,
               runtimeVerified=False, sourceComplete=False, accepted=False)
table("construction-matrix.csv", rows)

prior = ROOT / "attached_assets/RAHAL_P2.12_A40.19_SOURCE_AND_CHANGE_PACKAGE_1795395051350.zip"
assert prior.stat().st_size == 2862622
assert sha(prior.read_bytes()) == "6bde57e8b97725f56eb15f84cdf9b3a049c4ce77216b33b7f7807deba64b84e6"
with zipfile.ZipFile(prior) as z:
    assert z.testzip() is None
    name = next(n for n in z.namelist() if n.endswith("/resource-site-matrix.csv"))
    historical = list(csv.DictReader(io.StringIO(z.read(name).decode())))
    save("historical-source-comparison.json", [
        dict(path=n[7:], historicalSHA256=sha(z.read(n)),
             currentSHA256=sha((ROOT/n[7:]).read_bytes()) if (ROOT/n[7:]).is_file() else "ABSENT")
        for n in z.namelist() if n.startswith("source/") and not n.endswith("/")])
old = {r["site"]: r for r in historical}
sites = {r["site"]: r for r in inventory["sites"]}
narrow = {}
for key, r in sites.items():
    if r["file"] not in (P+"guardianSharedA420.node.h", P+"proxySharedA420.node.h"):
        continue
    function, creator = r["function"], r["creator"]
    control = creator in ("fcntl", "syscall") and function in (
        "r420_shared_identity", "r420_shared_fd")
    narrow[key] = dict(
        semanticDisposition="REVIEWED_EFFECTS_NOT_ADMITTED",
        allocator=("CONTROL_QUERY_NOT_NEW_DESCRIPTOR; kernel transient cost UNKNOWN" if control
                   else "Linux kernel object/VMA; exact structure/slab cost UNKNOWN"),
        bytes=("No retained userspace allocation at this query; kernel cost UNKNOWN" if control
               else "Backing fixed 4194304; each map 32768; static maps buffer 65536; kernel overhead UNKNOWN"),
        metadata="UNKNOWN_NOT_ZERO",
        multiplicity=("query per existing lease" if control else
                      "Backing <=64 and admitted plan maximum; pages <=128/connection; connection slots <=128"),
        actors="Guardian for backing; exact authenticated SQLite actor for received FD/mmap",
        phase="Before offer / after typed offer / identity proof / durable confirm or retained quarantine",
        overlap="Guardian backing survives actor views; all actor/engine/kernel overlap NOT_YET_PROVEN",
        destructor="Native close-once/munmap -> durable unmap-end -> last Guardian close; provider hold retained",
        preEffectReservation="R39 and source-plan gates present; exact cost/metadata evidence still UNKNOWN",
        terminalRelease="Local protocol implemented; external provider release UNKNOWN; reuse/re-adoption incomplete")
save("narrow-semantic-review.json", narrow)
table("resource-site-matrix.csv", [
    dict(site=key, canonical=old[key]["canonical"] if key in old else False,
         current=key in sites,
         path=sites[key]["file"] if key in sites else old[key]["file"],
         sourceSHA256=sites[key]["sha256"] if key in sites else "HISTORICAL_NOT_CURRENT",
         line=sites[key]["line"] if key in sites else "HISTORICAL_NOT_CURRENT",
         creator=sites[key]["creator"] if key in sites else old[key]["creator"],
         semanticDisposition="LOCAL_REVIEW_REQUIRED" if key in sites else "HISTORICAL_RECONCILIATION_ONLY",
         allocator="UNREVIEWED", bytes="UNKNOWN", metadata="UNKNOWN", multiplicity="UNKNOWN",
         actors="UNREVIEWED", phase="UNREVIEWED", overlap="UNREVIEWED", destructor="UNREVIEWED",
         preEffectReservation="NOT_PROVEN_PER_SITE", terminalRelease="NOT_PROVEN_PER_SITE") | narrow.get(key,{})
    for key in sorted(set(old) | set(sites))])
table("category-matrix.csv", [
    dict(category=name, location=loc(f, needle), connected=actual, missing=missing, accepted=False)
    for name, f, needle, actual, missing in [
        ("MAIN","guardianServiceA415.node.h","r415_acquire_service(",
         "Existing Scratch MAIN open/read/write subset; MAIN deletion refused.",
         "Original-source RO issuer and actual Owner role missing."),
        ("WAL","guardianServiceA415.node.h","r420_delete_physical(",
         "Existing ordinary WAL subset plus last-reference delete and SHM v2 source.","Complete lifecycle/acceptance missing."),
        ("SHM","guardianSharedA420.node.h","r420_shared_service(",
         "Inner callbacks -> native client -> authenticated Guardian -> R39 -> fixed backing -> typed FD -> exact mapping/ack -> locks/unmap.",
         "Metadata/resource/provider admission and executed qualification missing; no fabricated physical receipt."),
        ("SQLiteTemp","guardianServiceA415.node.h","r420_temp_acquire_service(",
         "Named journal plus Guardian-minted NULL ephemeral requests and DELETEONCLOSE.",
         "Semantic maxima/local metadata reuse/named aliases missing; single-DB super-journal route remains prohibited."),
        ("WorkerFiles","storageSitesA403.node.h","R39_WORKER_FILES",
         "Existing internal token inventory.","Actual Worker producer lifecycle missing."),
        ("Scratch","inspectionGuardianA27.node.c","engine_scratch403(",
         "Existing exact namespace bind; no gate weakened.","Finite metadata authority and trusted role composition missing."),
        ("Registry","inspectionGuardianA27.node.c","engine_registry_write403(",
         "Existing journal-backed internal registry retained.","All dimension guarantees and terminal lifecycle incomplete."),
        ("CleanupJournal","bootstrapJournalA403.node.h","r403_bootstrap_provision(",
         "Existing journal pair and reference sideband source.","Actual authority provisioning unperformed and unresolved."),
        ("RecoveryMetadata","storageSitesA403.node.h","R39_RECOVERY",
         "Existing source marker route retained.","Complete actual recovery caller and storage lifecycle missing."),
        ("Other","storageSitesA403.node.h","R39_OTHER",
         "No blanket RPC permission.","Exact source-bound active producer lifecycle missing.")]])
table("metadata-matrix.csv", [
    dict(dimension=d, location=loc("inspectionGuardianA27.node.c","metadata_authority403={0}"),
         physicalScope="Borrowed existing descriptors only; no full metadata guarantee",
         reserve="NOT_IMPLEMENTED", verify="NOT_IMPLEMENTED", consume="NOT_IMPLEMENTED",
         settle="NOT_IMPLEMENTED", release="NOT_IMPLEMENTED", providerAuthority=False)
    for d in ["bytes_extents","inodes_objects","directory_entries","registry_slots",
              "sideband_slots","Scratch_slots","SHM_pages","generation_owner_death"]])
table("SHM-matrix.csv", [
    dict(operation=op, location=loc(f,n), sourceState="CONNECTED_UNQUALIFIED", runtimeExecuted=False)
    for op,f,n in [
        ("inner v2","guardianIoA415.node.h",".iVersion=2"),
        ("typed rights","guardianWireA415.node.h","R420_SHARED_OBJECT_FD"),
        ("fixed backing","guardianSharedA420.node.h","r420_shared_create("),
        ("map","proxySharedA420.node.h","r420_proxy_shm_map("),
        ("eight locks","guardianSharedA420.node.h","r420_shared_locks("),
        ("barrier","proxySharedA420.node.h","r420_proxy_shm_barrier("),
        ("unmap","proxySharedA420.node.h","r420_proxy_shm_unmap("),
        ("lease settle","guardianSharedA420.node.h","R420_SHARED_UNMAP_END"),
        ("durable refs","referenceJournalA418.node.h","sharedObjects[R420_SHARED_OBJECTS]")]])
table("runtime-matrix.csv", [
    dict(area=area, location=loc(f,n), state=state, remaining=remaining)
    for area,f,n,state,remaining in [
        ("Launcher","actorExecA416.node.h","r420_actor_exec_slot(","PARTIAL_SOURCE",
         "Actual secondary role callers, per-role capabilities and qualification."),
        ("Reap","guardianServiceA415.node.h","unsigned matchingLaunch=0;","PARTIAL_SOURCE",
         "All resource/maps/SHM/tickets/cleanup terminal graph; slots are not recycled."),
        ("Env","actorExecA416.node.h","r416_owner_environment(","PRESERVED",
         "Complete secondary actor source-required environment and runtime manifest."),
        ("Loader","pinnedImageA415.node.ts","bindInheritedLease415(","PRESERVED_PARTIAL",
         "PT_INTERP/transitive DSO/all actors/mapped-image closure."),
        ("Kernel","actorExecA416.node.h","CLONE_VM|CLONE_INTO_CGROUP|CLONE_PIDFD","UNQUALIFIED",
         "No launch/kernel qualification authorized."),
        ("Mapping","proxySharedA420.node.h","r420_shared_mapping_inner(","CONNECTED_UNQUALIFIED",
         "Actual map_files backing FD identity required; denial/mismatch refuses. Full actor COW/resource/runtime proof remains required.")]])
for title, file, needle, remains in [
    ("Inspector","inspectionActualA27.node.ts","A24_FIXTURE_POLICY",
     "Trusted non-fixture actor, source pin, bounded physical observation and one-use admission."),
    ("Backup","storeOwnership.node.ts","await backup(stageDb,",
     "Independent same-engine source RO / Scratch RW handles and actual VFS readback/native backup."),
    ("Owner","privateConnectionA29.node.ts","throwBeforeOpening29();",
     "Actual trusted predecessors and admission consume remain missing. Owner constructor now requests limits.attach=0 and reads back; native authorizer rejects ATTACH/DETACH in every phase.")]:
    table(title.lower()+"-matrix.csv", [dict(path=title, location=loc(file,needle),
          sourceComplete=False, remainingLocalEngineering=remains, runtimeExecuted=False)])
table("guard-catalog-matrix.csv", [
    dict(guard=f"G{n}", location=loc("guardCatalog.node.ts","compareV2ReviewedGuardSpecification("),
         exactCandidate="NOT_COMPLETED_IN_THIS_WAVE", approval="ORACLE_UNRESOLVED",
         installed=False, required="Exact source-derived SQL candidate and explicit operational Owner approval")
    for n in range(1,11)])
table("owner-input-matrix.csv", [
    dict(id=i, location=loc(f,n), missing_input=missing, local_work_not_blocked=local,
         supplied=False)
    for i,f,n,missing,local in [
        ("B03","inspectionGuardianA27.node.c","static R40Provider provider40;",
         "Authenticated reserve/release interface, trust root, tenant/volume/namespace binding, signed dimension quantities, expiry, idempotency, replay/recovery/quarantine.",
         "Local pools, VFS/SHM, roles, semantic registry and connected composition."),
        ("Oracle","guardCatalog.node.ts","compareV2ReviewedGuardSpecification(",
         "Exact approved G1-G10 name/table/timing/events/WHEN/body/invariant/disposition.",
         "Exact source-derived candidate packet remains independent local work."),
        ("Product semantics","guardCatalog.node.ts","compareV2ReviewedGuardSpecification(",
         "D9A, Sequence A/B, Survivor, restore and Close Owner decisions; not chosen here.",
         "U2 infrastructure construction; do not edit U3/U4 semantics.")]])
table("new-issues.csv", [
    dict(issue=i, location=loc(f,n), disposition=action, remaining_impact=impact)
    for i,f,n,action,impact in [
        ("Post-delete stale base journal","bootstrapJournalA403.node.h","A completed local DELETE",
         "Checkpoint exact RPC fields while retaining CLEANUP/LOCAL_RELEASED phase; no SYNC regression.",
         "Compile-only; crash/settlement behavior not executed."),
        ("Duplicate launch pidfd reap custody","guardianServiceA415.node.h","unsigned matchingLaunch=0;",
         "Reconcile launcher's separate pidfd after authenticated session exact waitid.",
         "Whole terminal graph and runtime qualification remain incomplete."),
        ("Temp alias and single-DB boundary","guardianServiceA415.node.h","p.kind==SQLITE_OPEN_SUPER_JOURNAL",
         "Single-database Owner refuses ATTACH/DETACH and unsupported SUPER_JOURNAL.",
         "Named suffix aliases remain local source work; multi-DB semantics were not invented."),
        ("Reuse after local unlink","guardianServiceA415.node.h","pool->fd=-1;pool->state=R405_POOL_QUARANTINED",
         "Invalidate borrowed descriptor; retain slot and R39 aggregate charge.",
         "Finite pre-created reusable pools and real provider release remain necessary."),
        ("New finite launch arena","inspectionGuardianA27.node.c","sizeof(r420_launches)",
         "Charge actual static payload expression, without setting completeness/evidence.",
         "Per-site stack/kernel/allocator/DSO/source semantic review remains incomplete.")]])

report = f"""# A40.20 source-construction report

## Outcome — partial implementation, not source complete
This delivery does NOT satisfy the full 30-row construction request.
It includes {len(production)} changed production files and {len(changed)} total
source/tooling paths. No runtime/test/acceptance success or unit closure is claimed.
The populated construction matrix identifies unfinished LOCAL engineering as
local work, not as a provider or Owner blocker.

## Live identity and preservation
Entry/ending branch: `{ENTRY['branch']}`.
Entry/ending HEAD: `{ENTRY['HEAD']}`.
Entry/ending tree: `{ENTRY['tree']}`.
Entry/ending index SHA256: `{ENTRY['indexSHA256']}`.
Entry working tree was clean. Ending intended changes are uncommitted.
Read-only ancestry proves the live checkpoint descends from supplied A419's
reported HEAD. Both supplied archives were hash-checked; neither was restored.
Every tracked path outside the declared persistence/build/delivery scope retains
its entry hash. No protected Health V9/V2, Task8, U3/U4, Main, API, mobile,
schema/migration, config, package or lockfile source was changed.

## Current continuation production increments

The current entry is the preserved live descendant, not an archive restoration.
The previous A40.20 delivery is retained untouched.

1. Temp acquisition validates root and worst-case returned path BEFORE native
   reserve/create/reference issue. Native-name violations after issue quarantine
   the exact reference and object instead of stranding an issued capability.
2. Actual inner proxy advertises io_methods v2 and implements all four callbacks.
   The outer VFS reaches them directly through the required native shared host
   callback, not the old unadmitted sidecar wrapper. Client/Guardian use wire v4,
   typed successful-MAP-only SCM_RIGHTS, durable offers, confirmations, cancels,
   lock transitions and two-phase unmap. Host callback pointers must be same-image.
3. Guardian validates the canonical internal SHM source, full native plan and R39
   policy before effects. It reserves one fixed 4MiB object, journals intent,
   creates/preallocates a memfd and applies permanent size seals before transfer.
   The canonical SHM site now names this producer; generic sidecar SHM issuance
   is no longer authority. No provider receipt or physical execution is claimed.
4. Native client validates exact descriptor identity, maps only offered pages
   MAP_SHARED and verifies the actual kernel map_files backing FD before making
   the pointer visible. Printed maps paths/device strings are not identity proof.
   If map_files access is denied or backing proof fails, the mapping is refused
   and retained for quarantine. No UFFD retry was performed.
5. Eight WAL lock slots are maintained per session/reference, with actual shared/
   exclusive conflict checks and prohibited upgrades. A real seq_cst CPU fence,
   native munmap/close-once, durable terminal acknowledgement and last Guardian
   FD close are implemented. Provider/R39 holds are not fabricated as released.
   Dead/poisoned actors quarantine their shared obligations.
6. Reference sideband v4 persists shared objects, offered/confirmed page bitmaps,
   leases, lock masks, pending transitions and cleanup obligations. Its bounded
   reader validates parent/reference/object cross-bindings. A separate exact old
   v1-v3 decoder retains old hashes/bytes; recovery imports inventory only.
   Frozen A403 v2/object/legacy layout is unchanged. Sideband sizes:
   {json.dumps(BUILD.get('referenceSidebandSizeEvolution'))}.
7. The guarded Owner constructor now requests attach=0 before app SQL and reads
   it back. Native authorizer denies ATTACH/DETACH in every phase, including
   prepared schedules. The existing trusted-before-open gate remains; this is
   not a claim that the real Owner is admitted/opened.
8. New SHM effects have a narrow explicit semantic dossier, with unknown kernel/
   metadata costs left UNKNOWN, not zero. It does not complete the remaining
   canonical/descendant registry or make any allocation admitted.

## Preserved preceding A40.20 baseline (not new work in this continuation)
1. Shared frozen-engine file-kind policy separates kind from storage category,
   validates exactly one kind and READONLY/RW/CREATE/EXCLUSIVE/DELETEONCLOSE.
2. NULL-name TEMP_DB, TEMP_JOURNAL, TRANSIENT_DB and SUBJOURNAL opens request
   one-use Guardian-generated names and grants. Names encode exact epoch,
   generation, bounded slot and kind; no caller-selected temporary directory.
   Creation, preallocation, identity, journal and pool use the existing R39/R40
   issuer. Existing incomplete dimension/resource/provider gates remain intact.
   No supported path claims a super-journal transaction linkage it does not have.
3. Explicit WAL/journal DELETE obtains a durable namespace existence observation.
   Absent entries return SQLITE_IOERR_DELETE_NOENT without a fake object grant.
   Existing entries acquire a typed delete reference. Guardian validates canonical
   site/root/epoch/generation/dev/inode/mount, sole native reference, no active
   copy, exact borrowed pool entry and exact journaled delete ticket. Existing
   local cleanup journals intent, releases allocated blocks, unlinks with unlinkat,
   synchronizes file/root, consumes the base descriptor once, and journals
   LOCAL_RELEASED. Main/source/SHM deletion remains refused.
4. DELETEONCLOSE closes the independent OFD then uses the SAME retained grant/ref
   for deletion, ticket settlement and reference settlement. It does not recurse
   into xDelete or mint a second grant. Ambiguity quarantines and retains charges.
5. Forward sideband v3 distinguishes access/delete-probe observations, preserving
   v1/v2 readers' original zero-byte meaning and equal persisted size. Frozen
   A403 v2/object/legacy layout equality is recorded by the compiler. Post-local-
   delete RPC checkpoints retain actual lifecycle phase and update exact base
   compatibility counters before reference-sideband settlement.
6. Eight fixed launch custody slots have disjoint 64KiB stacks/status/pidfd state.
   The actual existing Owner wrapper and session adoption use them; exact session
   waitid reconciles the launcher's separate pidfd without a second wait on PID.
   Reaped/preparation-failed slots are NOT automatically reused. Secondary actor
   production callers and complete terminal resource accounting are not complete.
7. Common reference issue code is directly shared by ordinary and temp grants.
   A419 canonical VFSNAME, same sealed FD24 loader, six-entry environment,
   healthy idle polling and raw no-VFORK supervisor remain preserved.

## Current-input static/compile records
Source binding SHA256: `{inventory['sourceSHA256']}`.
Current discovered allocation candidates: {len(inventory['sites'])}.
Candidates/reconciliation records are NOT semantic allocation review.
Changed native Host, Reader, Combined and Guardian were compiled with
-Wall -Wextra -Werror. Changed Owner TypeScript was stripped and syntax-parsed,
not linked/evaluated.
Outputs were NOT executed. Static launcher disassembly has no C/PLT calls.
Frozen executable/support file hashes and ELF headers were inspected; those
checks are not actual loaded-image/runtime identities.
Compiler layout equality: {json.dumps(BUILD['v2LayoutCompilerEquality'])}.
Raw commands, stdout/stderr, exact inputs/outputs and superseded/current binding
classification are included. Python syntax is compiled in memory only.

## Still incomplete local engineering
SHM source admission, source-bound semantic costs, real metadata authority,
runtime/crash/concurrency qualification and safe terminal reuse/re-adoption;
legal SQLite suffix aliases and named temp namespace binding; complete
ten-category role-specific actual producers; finite pinned physical metadata
authority; every semantic allocation site's exact cost/actor/phase/destructor/
overlap/admission; actual trusted Inspector, dual-role native Backup, actual
Owner opener; actual secondary role launches, whole-graph terminal reuse; full
PT_INTERP/transitive DSO/runtime/mapping/COW binding; backend-derived sector
policy; exact physical Catalog/operational Guard candidate packet.
The selected single-database Owner rejects ATTACH and super-journal remains
prohibited; no unsupported multi-database implementation is represented as work
to bypass that contract.
These are not falsely described as external blockers. The Owner before-open
guard remains because its connected production predecessors are incomplete.

## Genuine external and Owner inputs
B03 authenticated provider contract/trust/receipts remain UNKNOWN. Local unlink,
preallocation and held counters do not certify remote capacity or release.
Operational Guard Oracle approval remains unresolved. D9A, Sequence A/B, Survivor,
restore and Close are not chosen or rewritten. Exact candidate preparation is
still local work, not a reason to stop unrelated construction.

## Boundaries and gates
No tests/harnesses, runtime/Guardian/Owner/Inspector/Worker launches, SQLite opens,
network/provider/R2 calls, migration, deployment, API restart, Git write or Main
promotion ran. Existing unrelated managed services were not restarted/touched.
U1 inherited CLOSED; U2 OPEN; U3/U4 NOT ACTIVATED; official progress unchanged.
applicationAdmission=CLOSED; nativeMaterialization=REFUSED;
capacityStatus=NOT_RESERVED; provider=UNKNOWN; accounting.complete=false.

## Source inventory
{chr(10).join('- '+n for n in production)}

## Delivery
Full relevant source, changed-source, before-images/ABSENT records, complete diff,
hashes, baseline/ending identities, current build receipts, raw logs, original
Owner handoff and all requested matrices are included. ZIP exact size and SHA256
are in the external delivery manifest.
"""
(OUT / "A40.20_FINAL_TECHNICAL_REPORT.md").write_text(report)
(OUT / "README.md").write_text(
    "# A40.20 source package\n\nRead A40.20_FINAL_TECHNICAL_REPORT.md and construction-matrix.csv.\n"
    "Partial source construction only. No tests, runtime or acceptance; U2 OPEN.\n"
    "source/: complete relevant ending source; changed-source/: increment;\n"
    "before-images/: exact entry versions or ABSENT; evidence/: logs/matrices/diff/hashes.\n"
    "owner-directive/: supplied handoff. No source restoration was performed.\n")
source = sorted(p for folder in (ROOT/PREFIX, ROOT/SCRIPT) for p in folder.rglob("*")
                if p.is_file() and p.suffix in (".ts",".mjs",".cjs",".py",".c",".h",".md")
                and not any(s in p.parts for s in ("node_modules","native-artifacts","__pycache__")))
save("source-hashes.json", {str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in source})
archive = OUT / "RAHAL_P2.12_A40.20_SOURCE_AND_CHANGE_PACKAGE.zip"
assert not archive.exists(), "Preserve historical deliveries; choose a new checkpoint"
with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for p in source:
        z.write(p, "source/"+str(p.relative_to(ROOT)))
    with zipfile.ZipFile(OUT / "entry-source.zip") as before:
        for n, v in sorted(changed.items()):
            z.write(ROOT/n, "changed-source/"+n)
            if v["kind"] == "ADDED":
                z.writestr("before-images/"+n+".ABSENT", "ABSENT_AT_A420_ENTRY\n")
            else:
                data = before.read(n)
                assert sha(data) == v["before"]
                z.writestr("before-images/"+n, data)
    for n, data in owner.items():
        z.writestr("owner-directive/"+n, data)
    for folder in ["generated-artifacts/p212-a34/sqlite-sdk",
                   "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"]:
        for p in (ROOT/folder).glob("*.h"):
            z.write(p, "compile-sdk/"+str(p.relative_to(ROOT)))
    for p in sorted(OUT.rglob("*")):
        if not p.is_file() or p==archive or p.name=="entry-source.zip" or "entry-layout" in p.parts:
            continue
        z.write(p, "evidence/"+str(p.relative_to(OUT)))
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    for p in source:
        assert z.read("source/"+str(p.relative_to(ROOT))) == p.read_bytes()
save("DELIVERY_MANIFEST_A40.20.json", dict(
    archive=str(archive.relative_to(ROOT)), bytes=archive.stat().st_size,
    sha256=sha(archive.read_bytes()), sourceFiles=len(source),
    changedFiles=len(changed), changedProductionFiles=len(production),
    entryHEAD=ENTRY["HEAD"], endingHEAD=ending["HEAD"], sourceComplete=False,
    testsExecuted=False, runtimeExecuted=False, acceptanceExecuted=False,
    U1="CLOSED_INHERITED", U2="OPEN", U3="NOT_ACTIVATED", U4="NOT_ACTIVATED"))
print((OUT / "DELIVERY_MANIFEST_A40.20.json").read_text())
