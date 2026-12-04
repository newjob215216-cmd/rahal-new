"""Package exact live A418 source and compile-only evidence; never close U2."""
import csv
import datetime
import difflib
import hashlib
import io
import json
import re
import subprocess
import sys
import time
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]).resolve()
assert OUT.parent == ROOT / "generated-artifacts/p212-a418"
ENTRY = json.loads((OUT / "entry.json").read_text())
RESULT = json.loads((OUT / "build-results.json").read_text())
assert RESULT["errors"] is None and RESULT["testsExecuted"] is False
PREFIX = "artifacts/rahal/lib/rawEvidence/"
P = PREFIX + "persistence/"
SCRIPT = "scripts/p212/"
LOG = []


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(n, value):
    (OUT / n).write_text(json.dumps(value, indent=2) + "\n")


def csvfile(n, rows):
    assert rows
    stream = io.StringIO()
    writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
    writer.writeheader()
    writer.writerows(rows)
    (OUT / n).write_text(stream.getvalue())


def git(label, *args):
    command = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
               "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false", *args]
    clock = time.monotonic()
    started = datetime.datetime.now(datetime.timezone.utc).isoformat()
    r = subprocess.run(command, cwd=ROOT, capture_output=True, timeout=45)
    stem = f"package-{len(LOG)+1:03}-{label}"
    for suffix, data in (("stdout", r.stdout), ("stderr", r.stderr)):
        (OUT / (stem + "." + suffix)).write_bytes(data)
    LOG.append(dict(command=command, started=started, elapsedSeconds=time.monotonic()-clock,
                    exitCode=r.returncode, stdout=stem+".stdout", stderr=stem+".stderr"))
    save("package-commands.json", LOG)
    assert r.returncode == 0, (label, r.stderr)
    return r.stdout


def locate(file, needle):
    path = ROOT / P / file
    lines = path.read_text().splitlines()
    found = [i+1 for i, line in enumerate(lines) if needle in line]
    assert found, (file, needle)
    return f"{P}{file}:{','.join(map(str, found))}"


ending = {k: git(k, *a).decode().strip() for k, a in (
    ("branch", ["branch", "--show-current"]), ("head", ["rev-parse", "HEAD"]),
    ("tree", ["rev-parse", "HEAD^{tree}"]), ("status", ["status", "--porcelain=v1"]))}
assert all(ending[k] == ENTRY[k] for k in ("branch", "head", "tree"))
assert sha((ROOT / ENTRY["indexPath"]).read_bytes()) == ENTRY["indexSHA256"]
assert not git("staged", "diff", "--cached", "--name-only")
git("diff-check", "diff", "--no-ext-diff", "--no-textconv", "--check")
git("name-status", "diff", "--no-ext-diff", "--no-textconv", "--name-status")
git("stat", "diff", "--no-ext-diff", "--no-textconv", "--stat")
git("historical-ancestor", "merge-base", "--is-ancestor",
    "f3c7f5531de57bd709608f6197928500fa26d21b", ENTRY["head"])
changed, preserved = {}, {}
for n, before in ENTRY["files"].items():
    path = ROOT / n
    after = sha(path.read_bytes()) if path.is_file() else "ABSENT"
    if before == after:
        preserved[n] = before
    else:
        changed[n] = dict(kind="MODIFIED", before=before, after=after)
for n in filter(None, git("new", "ls-files", "--others", "--exclude-standard", "-z").decode().split("\0")):
    if n not in ENTRY["untracked"]:
        changed[n] = dict(kind="ADDED", before="ABSENT", after=sha((ROOT/n).read_bytes()))
assert changed and all(n.startswith((PREFIX, SCRIPT)) and v["after"] != "ABSENT" for n, v in changed.items())
production = [n for n in changed if n.startswith(PREFIX)]
save("ending.json", dict(ending, indexSHA256=ENTRY["indexSHA256"], changedFiles=changed))
save("preserved-tracked-files.json", preserved)
csvfile("changed-files.csv", [dict(path=n, scope="production" if n in production else "build_delivery",
                                  **v) for n, v in sorted(changed.items())])
diff = git("complete-diff", "diff", "--no-ext-diff", "--no-textconv", "--binary", "--full-index",
           ENTRY["head"], "--", PREFIX, SCRIPT)
for n, v in sorted(changed.items()):
    if v["kind"] == "ADDED":
        diff += (f"diff --git a/{n} b/{n}\nnew file mode 100644\n" +
                 "".join(difflib.unified_diff([], (ROOT/n).read_text().splitlines(keepends=True),
                                             fromfile="/dev/null", tofile="b/"+n))).encode()
(OUT / "complete-source.diff").write_bytes(diff)

# Bind every included success to its actual ending inputs/output bytes. Prior
# builds are retained as raw historical/superseded commands, never relabelled.
commands = json.loads((OUT / "commands.json").read_text())
latest = {}
validity = []
for c in commands:
    stale = [p for p, h in c["inputs"].items()
             if not Path(p).is_file() or sha(Path(p).read_bytes()) != h]
    stale_outputs = [p for p, h in c["outputs"].items()
                     if not Path(p).is_file() or sha(Path(p).read_bytes()) != h]
    validity.append(dict(name=c["name"], exitCode=c["exitCode"], staleInputs=stale,
                         staleOutputs=stale_outputs, stdout=c["stdout"], stderr=c["stderr"]))
    if not stale and not stale_outputs and c["exitCode"] == 0:
        latest[c["name"]] = c
required = ["source-discovery-static", "compile-catalogReaderA28.node.c",
            "compile-catalogCombinedA28.node.c", "compile-inspectionGuardianA27.node.c",
            "layout-compile-entry", "layout-compile-final", "layout-symbols-entry",
            "layout-symbols-final", "launcher-disassembly", "frozen-node-ELF-dependencies"]
assert all(n in latest for n in required), [n for n in required if n not in latest]
save("command-source-validity.json", validity)
save("current-input-build-receipts.json", dict(scope="LOCAL_COMPILE_STATIC_ONLY",
                                              commands=[latest[n] for n in required],
                                              testsExecuted=False, acceptanceExecuted=False))
inventory = json.loads((OUT / "current-allocation-inventory.json").read_text())
assert inventory["sourceSHA256"] == RESULT["inventory"]["sourceSHA256"]
assert all((ROOT/n).is_file() and sha((ROOT/n).read_bytes()) == h for n, h in inventory["files"].items())
canonical_path = ROOT / "generated-artifacts/p212-a402/qualification-complete/inventory/inventory.json"
canonical = json.loads(canonical_path.read_text())
assert len(canonical["sites"]) == 839
original = {s["site"]: s for s in canonical["sites"]}
current = {s["site"]: s for s in inventory["sites"]}
rows = []
for sid in sorted(set(original) | set(current)):
    old, now = original.get(sid), current.get(sid)
    site = now or old
    rows.append(dict(site=sid, canonical=old is not None, current=now is not None,
        file=site["file"], symbol=site["function"], creator=site["creator"],
        allocator=site["allocator"], line=now["line"] if now else "NOT_DISCOVERED",
        oldSHA256=old["sha256"] if old else "NOT_CANONICAL",
        currentSHA256=now["sha256"] if now else "NOT_DISCOVERED",
        candidateTerm=(now.get("candidateTerm") or "NONE") if now else "NONE",
        disposition="UNKNOWN_REVIEW_REQUIRED", admission="NOT_PROVEN_PER_SITE",
        bytes="UNKNOWN", metadata="UNKNOWN", instances="UNKNOWN", actors="UNKNOWN",
        lifetime="UNREVIEWED", overlap="UNREVIEWED", destructor="UNREVIEWED",
        quarantine="Existing global admission stays closed; no finite per-site proof asserted",
        engineeringOwner="ENGINEERING_LOCAL_WORK_REMAINS", requiredOwnerProviderInput="NONE_FOR_SEMANTIC_REVIEW"))
csvfile("canonical-and-descendant-resource-sites.csv", rows)
reconciliation = dict(canonical=839, current=len(current), rows=len(rows),
    canonicalStillDiscovered=len(set(original) & set(current)),
    canonicalNoLongerDiscovered=len(set(original) - set(current)),
    newDescendantSites=len(set(current) - set(original)), semanticReviewComplete=False,
    perSiteRegistryIntegrated=False, wholeEngineMaximum="UNKNOWN",
    limitations=inventory["limitations"])
save("resource-reconciliation-summary.json", reconciliation)

locs = {
    "B01": ("sourcePolicyA40.node.h", "inventoryComplete=0"),
    "B02": ("inspectionGuardianA27.node.c", "metadata_authority403={0}"),
    "B03": ("inspectionGuardianA27.node.c", "static R40Provider provider40"),
    "B04": ("actorExecA416.node.h", "r416_actor_exec"),
    "B05": ("guardianServiceA415.node.h", "r415_service_dispatch"),
    "B06": ("guardianIoA415.node.h", ".iVersion=1"),
    "B07": ("guardianServiceA415.node.h", "r418_reference_snapshot"),
    "B08": ("privateConnectionA29.node.ts", "throwBeforeOpening29();"),
    "B09": ("storeOwnership.node.ts", "pages = await backup"),
    "B10": ("guardianServiceA415.node.h", "q->category>=4"),
    "B11": ("guardCatalog.node.ts", "ORACLE_UNRESOLVED"),
    "B12": ("inspectionRunA27.node.py", "nativeImages"),
    "N01": ("bootstrapJournalA403.node.h", "r418_reference_recover"),
    "N02": ("pinnedImageA415.node.ts", "pinImage415"),
    "N03": ("inspectionRunA27.node.py", "nativeImages"),
    "N04": ("inspectionGuardianA27.node.c", "--bootstrap"),
    "N05": ("sourcePolicyA40.node.h", 'TERM40("Owner"'),
    "N06": ("resourceEnvelopeA40.node.h", "#define R40_TERMS"),
    "N07": ("guardianServiceA415.node.h", "r417_reference_moved"),
    "N08": ("actorExecA416.node.h", "r416_seal"),
    "F04": ("guardianIoA415.node.h", 'sqlite3_mprintf("%s",name)'),
    "F05": ("guardianServiceA415.node.h", "q->category>=4"),
    "F06": ("guardianServiceA415.node.h", "r418_observe_service"),
    "F07": ("guardianVfsA405.node.h", "r405_vfs_delete405"),
    "F08": ("guardianVfsA405.node.h", "r405_vfs_control405"),
    "F09": ("guardianSessionsA417.node.h", "SYS_pidfd_open"),
    "F10": ("actorExecA416.node.h", "r418_launch_abort"),
    "F11": ("guardianServiceA415.node.h", "r->progressed+=reply->observed"),
    "F12": ("guardCatalog.node.ts", "ORACLE_UNRESOLVED"),
    "U3-1": ("guardResponsibilities.node.ts", "G1_G10_RESPONSIBILITIES"),
    "U3-2": ("guardSpecification.node.ts", "SEQUENCE_POLICY_A_OR_B"),
    "U4-1": ("guardianIoA415.node.h", ".iVersion=1"),
}
# N08's exact unresolved dependency is the image-only pin, not a nonexistent
# function in the trampoline header.
locs["N08"] = ("sealedImageA415.node.h", "r416_seal_image_limit")
progress = {
    "B04": "Added bounded vectors, no descriptor collisions, CLOEXEC error channel, syscall-only failure report, pidfd custody and bounded abort/reap; actual clone/cgroup/runtime proof deferred.",
    "B07": "Per-Owner whole-operation serialization, independent reference IDs and pidfd-backed sessions; exact separately versioned reference sideband wired to real journal before ACK. Secondary production actor launch and concurrent acceptance remain incomplete.",
    "N01": "Read-only A418 pair decoder, source/hash/inode/sequence/base-image crossbinding; old v1/v2 layouts unchanged. Compiler size/offset equality recorded, recovery not executed.",
    "F04": "Authenticated bottom VFS name bytes reach same-engine sqlite3_mprintf char**; bounded VFSNAME request no longer rejected for nonzero output capacity.",
    "F06": "VFS xAccess now invokes separately typed namespace observation with durable intent/observation/terminal records; absent names do not obtain file grants. Category plans still require accepted bounds.",
    "F08": "Added null-safe documented notifications, optional SIZE_HINT settlement and exact VFSNAME ABI; remaining file classes and delete paths incomplete.",
    "F09": "Actual Owner bootstrap receives kernel credentials under a bounded deadline; every adopted session retains pidfd and start-time identity. Secondary launch callers remain unconnected.",
    "F10": "Actual launch path gained status pipe, pidfd and abort/reap custody; CLONE_VFORK syscall itself is not independently deadline-supervised.",
    "F11": "Each read/write chunk retains actual partial byte progress including error paths; sideband preserves exact admitted extent, dirty/result/ticket/cleanup state.",
}
directive = ROOT / "attached_assets/RAHAL_P2.12_A40.18_MASTER_HANDOFF_1795388618064.zip"
with zipfile.ZipFile(directive) as z:
    blockers = list(csv.DictReader(io.StringIO(z.read("A40.18_BLOCKER_CLOSURE_MATRIX.csv").decode())))
assert len(blockers) == 32
for r in blockers:
    key = r["id"]
    r["exact_current_source"] = locate(*locs[key])
    r["source_progress"] = progress.get(key, "Existing source preserved; requested complete integration remains unfinished.")
    r["current_state"] = "NOT_ACTIVATED" if key.startswith(("U3", "U4")) else (
        "SOURCE_REPAIRED_ACCEPTANCE_DEFERRED" if key in ("F04", "F06", "F11") else "OPEN")
    r["precise_missing_input"] = (
        "Actual provider/tenant/namespace contract; signed reserve/release schema, pinned verifier/trust root, idempotency/expiry/replay, all mandatory dimensions."
        if key == "B03" else
        "Approved exact operational G1-G10 SQL and transition semantics; D9A/Sequence A-or-B/Survivor/Close only where prior authority is unresolved."
        if key in ("B11", "F12") else
        "Owner acceptance deferred by A40.18; predecessor unit must be accepted CLOSED before activating this unit."
        if key.startswith(("U3", "U4")) else
        "No new Owner/provider decision excuses this local implementation gap; engineering source/integration work remains.")
csvfile("U2-blocker-and-source-matrix.csv", blockers)
csvfile("U3-source-preparation-matrix.csv", [
    dict(item=r["id"], state="NOT_ACTIVATED", source=r["exact_current_source"],
         remaining=r["current_gap"], requiredInput=r["precise_missing_input"])
    for r in blockers if r["id"].startswith("U3")])
csvfile("U4-harness-preparation-matrix.csv", [
    dict(item="Native qualification", state="NOT_ACTIVATED", source=locate(*locs["U4-1"]),
         remaining="Independent processes/file-backed SQLite/WAL/SHM/commit ambiguity/crash/reopen/full runtime harness not complete or executed.",
         requiredInput="U2 acceptance and CLOSED, then U3 acceptance and CLOSED; later Owner-run U4 qualification.")])
categories = [
    ("MAIN", "r415_acquire_service / r415_physical", "Existing admitted-object route only; Owner original-source opener still refused."),
    ("WAL", "r415_acquire_service / r416_change_lock", "Fresh OFDs retained; full SHM NORMAL multi-process path absent."),
    ("SHM", "r415_shm_settle / r415_proxy_methods", "Actual proxy remains iVersion=1; memory-page transport/leases/locks not implemented."),
    ("SQLiteTemp", "r415_acquire_service / r403_sites[3]", "Main-journal subset only; temp/transient/sub/super-journal classes not connected."),
    ("WorkerFiles", "r408_dynamic_site / r40_local_create", "Dynamic source gate only; actual Worker producer/adoption lifecycle missing."),
    ("Scratch", "r403_bootstrap_provision / engine_scratch403 / r403_namespace_bind", "Separate bootstrap/Scratch capabilities preserved; metadata/provider prerequisites missing."),
    ("Registry", "engine_registry_write403 / r403_record_for", "Actual embedded registry writer retained; full operational lifecycle acceptance deferred."),
    ("CleanupJournal", "r403_bootstrap_provision / r418_reference_commit", "Two additional reserved identity-bound sideband files plus exact records; no provider-release proof."),
    ("RecoveryMetadata", "r403_recovery_open / r418_reference_recover", "Read-only source-bound inventory, orphan/torn refusal; no authority restored."),
    ("Other", "r408_dynamic_site / r40_local_create / r40_local_release", "Actual complete producer/copy/recovery/cleanup callers still missing."),
]
csvfile("ten-category-caller-matrix.csv", [
    dict(category=c, actualPath=p, state="INCOMPLETE_NOT_ACCEPTED", remaining=d)
    for c, p, d in categories])
csvfile("local-metadata-dimensions.csv", [
    dict(dimension=d, currentSource=locate(*locs["B02"]), state="UNKNOWN_NO_AUTHORITY",
         implementation=s, remaining="Implement finite physical backing pool with independently verified receipts; do not equate fallocate/counters with future filesystem capacity.")
    for d, s in [
        ("file bytes", "Existing native object and bootstrap extent preallocation only."),
        ("inodes/objects", "New sideband pair is included in required bootstrap inode/object quantities (4 journals total)."),
        ("directory entries", "New sideband pair included in required bootstrap entry quantities (4 journals total)."),
        ("registry records", "Fixed embedded registry exists; aggregate metadata authority absent."),
        ("journal slots", "A403 pair plus explicitly versioned A418 pair; reserve before O_CREAT."),
        ("Scratch objects", "Guardian creation/bind preserved, no synthetic metadata receipt."),
        ("SHM objects/pages", "No page pool or authority implemented."),
        ("outstanding references/leases", "Fixed 8x16 native table; exact durable inventory, not physical metadata reservation."),
        ("cleanup/quarantine", "Sideband retains uncertain effects; no release/reuse inferred from historical bytes."),
        ("COW/snapshots/replicas", "Actual outer provider dimensions remain UNKNOWN/NOT_RESERVED."),
    ]])
csvfile("runtime-and-SHM-source-matrix.csv", [
    dict(component=k, state=s, exactSource=locate(f, term), remaining=m)
    for k, s, f, term, m in [
        ("SHM v2", "NOT_IMPLEMENTED", "guardianIoA415.node.h", ".iVersion=1", "All four actual callbacks, page-scoped rights, locks and lease settlement."),
        ("Actor launcher", "SOURCE_EXTENDED_UNACCEPTED", "actorExecA416.node.h", "r418_launch_abort", "Secondary actors; independent timeout supervising a stalled CLONE_VFORK; actual kernel/cgroup/COW qualification."),
        ("Sessions", "SOURCE_EXTENDED_UNACCEPTED", "guardianSessionsA417.node.h", "SYS_pidfd_open", "All permitted production actor launch/adoption/reap routes."),
        ("Dynamic runtime", "INCOMPLETE", "sealedImageA415.node.h", "r416_seal_image_limit", "Immutable PT_INTERP and transitive DT_NEEDED, all permitted addons and actual loaded-backing reconciliation."),
        ("Provider", "EXTERNAL_CONTRACT_REQUIRED", "inspectionGuardianA27.node.c", "static R40Provider provider40", "Actual authenticated provider authority, not object-management APIs."),
    ]])
issues = [
    ("A418-01", "SOURCE_REPAIRED_UNACCEPTED", "guardianGrantPolicyA417.node.h", "VFSNAME",
     "VFSNAME was rejected before IO for its 4096-byte output capacity and bottom control returned only a scalar.",
     "Bounded byte response plus same-engine char** allocation and exact supported request extent.", "Deferred real same-engine file-control acceptance."),
    ("A418-02", "SOURCE_REPAIRED_UNACCEPTED", "guardianServiceA415.node.h", "r418_observe_service",
     "Absent sidecars could not have existing-object storage authority.",
     "Separate read-only namespace observation, durably intent/observed/terminal recorded; no file grant issued.", "Category maximums/resource/metadata prerequisites still need source completion."),
    ("A418-03", "SOURCE_REPAIRED_UNACCEPTED", "bootstrapJournalA403.node.h", "r418_reference_recover",
     "Frozen v2 retained only a reference count, insufficient for exact recovery inventory.",
     "Explicit A418 sideband pair, actual reference tuple, pair/base/hash/identity/count validation and quarantine-only recovery.", "SHM tuple fields explicitly rejected until implemented; no crash/recovery execution."),
    ("A418-04", "SOURCE_REPAIRED_UNACCEPTED", "guardianServiceA415.node.h", "r->progressed+=reply->observed",
     "Partial pread/pwrite error returned without retaining actual completed bytes.",
     "Track actual prefix per chunk, including error, before journal checkpoint; client checks response progress.", "Owner-run partial-effect/crash acceptance deferred."),
    ("A418-05", "SOURCE_REPAIRED_UNACCEPTED", "actorExecA416.node.h", "statusWrite",
     "Launcher did not report pre-exec syscall failure or preserve pidfd-supervised early-exit custody.",
     "CLOEXEC status pipe with syscall-only child error write, bounded parent observation, exact pidfd abort/reap and retained uncertainty.", "clone3 CLONE_VFORK can itself stall before the parent polling deadline begins."),
    ("A418-06", "SOURCE_REPAIRED_UNACCEPTED", "guardianClientA415.node.h", "r418_client_operation",
     "Frame-only serialization did not serialize the full before/effect/after/settlement transaction.",
     "Bounded per-Owner whole-operation lane and independent connection IDs.", "Cross-actor per-object queue/BUSY propagation and admitted concurrent workload remain incomplete."),
    ("A418-07", "OPEN_LOCAL_ENGINEERING", "actorExecA416.node.h", "r416_clone_exec_raw(&a",
     "CLONE_VFORK blocks the launching parent inside clone3 while a child execveat can stall.",
     "An independently admitted supervisor/deadline must supervise this syscall interval; do not claim parent post-return poll bounds it.", "Local supervisor integration remains; no generic fork/clone permission requested."),
]
csvfile("newly-discovered-issues.csv", [
    dict(id=i, state=s, exactSource=locate(f, needle), currentBehavior=b,
         engineeringSolution=solution, remainingImpact=impact)
    for i, s, f, needle, b, solution, impact in issues])

# Exact source excerpts, not executed SQL, preserve all historical drafts.
packets = []
for file in ("guardResponsibilities.node.ts", "guardCatalog.node.ts", "guardSpecification.node.ts",
             "operationalGuards.node.ts", "operationalMutationContract.node.ts"):
    path = ROOT / P / file
    lines = path.read_text().splitlines()
    packets.append(dict(file=P+file, sha256=sha(path.read_bytes()),
        unresolved=[dict(line=i+1, text=line) for i, line in enumerate(lines)
                    if re.search(r"D9A|Sequence|SEQUENCE|Survivor|SURVIVOR|Close|CLOSE|ORACLE_UNRESOLVED", line)]))
save("guard-and-semantic-source-clauses.json", packets)
literal_sql = re.findall(r'^\s+sql: "(CREATE TRIGGER [^"\n]+)",$', (ROOT/P/"guardCatalog.node.ts").read_text(), re.M)
save("exact-literal-guard-drafts.json", [
    dict(sql=s, sha256=sha(s.encode()), status="HISTORICAL_DRAFT_NOT_APPROVED_OR_INSTALLED",
         source=locate("guardCatalog.node.ts", s))
    for s in literal_sql])
(OUT / "OWNER_INPUT_AND_LOCAL_WORK.md").write_text("""# Exact remaining inputs and local work

## External D-B03
Supply actual provider/tenant/workspace/namespace identity; canonical signed
reserve/release schema and contract; pinned verifier/key trust provenance;
idempotency, expiry, replay, recovery and independently authenticated release
acknowledgement; byte, metadata, object/inode, directory-entry, COW, snapshot
and replica coverage. `provider40` remains empty, UNKNOWN / NOT_RESERVED.

## Owner-governed Guard/semantic definitions
Approve exact operational G1–G10 SQL/transition consequences only where not
already unambiguously accepted. Existing literal SQL drafts and complete
unchanged design sources are attached, with hashes and exact unresolved source
clauses. They are NOT a complete new operational Oracle decision packet:
engineering still owes extraction/reconciliation of every generated draft.
No D9A, Sequence A/B, Survivor, restoration or Close alternative was selected.
No trigger was installed, and no SQL executed.

## SHM decision boundary
A40.18 selects page-scoped memory-only SHM descriptors. No conflicting Owner
clause was established here. SHM implementation remains LOCAL ENGINEERING,
not a generic Owner design question. MAIN/WAL/journal FDs must stay Guardian-owned.

## Local work cannot be relabelled as an external blocker
Full semantic site review, finite metadata pool, SHM v2, deletion/temp classes,
secondary actors, runtime dependency closure, ten-category callers, Inspector,
backup verification, catalog comparison and actual Owner admission remain local
implementation work. The matrix distinguishes these from provider/Owner inputs.

## Qualification
All acceptance was deferred by A40.18. U2 is OPEN. U3/U4 are NOT ACTIVATED.
""")

historical = ROOT / "generated-artifacts/p212-a417/delivery-1795374971013163742/RAHAL_P2.12_A40.17_SOURCE_AND_CHANGE_PACKAGE.zip"
assert historical.stat().st_size == 2489060
assert sha(historical.read_bytes()) == "94ae873c9e872f367c59760c202aab2fc4b2b2ef47d02bb595a70c3aed10bdae"
comparison = []
with zipfile.ZipFile(historical) as z:
    assert z.testzip() is None
    for member in z.namelist():
        if member.startswith("source/"):
            n = member[len("source/"):]
            path = ROOT / n
            comparison.append(dict(path=n, historicalSHA256=sha(z.read(member)),
                                   currentSHA256=sha(path.read_bytes()) if path.is_file() else "ABSENT",
                                   entrySHA256=ENTRY["files"].get(n, "NOT_TRACKED_AT_ENTRY")))
save("historical-A40.17-comparison.json", comparison)
state = dict(U1="CLOSED", U2="OPEN", U3="NOT_ACTIVATED", U4="NOT_ACTIVATED",
             source="SOURCE INCOMPLETE — LOCAL ITEMS REMAIN", build="CHANGED_COMPONENTS_BUILD_VERIFIED",
             test="NOT_RUN_DEFERRED_BY_OWNER", unitClosed=False,
             applicationAdmission="CLOSED", nativeMaterialization="REFUSED",
             capacityStatus="NOT_RESERVED", accountingComplete=False, officialProgress="25%")
save("unit-state.json", state)
save("preservation-results.json", dict(
    branchHEADTreeIndex="IDENTICAL_TO_LIVE_ENTRY", entryClean=not ENTRY["status"],
    workingTreeClean=False, protectedAndOtherTrackedFiles="BYTE_IDENTICAL_TO_ENTRY",
    unchangedTrackedFiles=len(preserved), ignoredHistoricalEvidence="No overwrite/restore/deletion performed; not exhaustively hashed at entry.",
    prohibitedActionsPerformed=False, sourceOnly=True, testsRun=False, acceptanceRun=False,
    noActions=["commit/push/reset/rebase/merge/cherry-pick/branch/index writes",
               "Main promotion", "API/service startup/restart", "deployment/migration",
               "live database/R2/provider/network calls", "secrets/configuration/package/lockfile edits",
               "UFFD retry", "U3/U4 activation"]))

source_files = sorted({p for folder in (ROOT/PREFIX, ROOT/SCRIPT) for p in folder.rglob("*")
                       if p.is_file() and not p.is_symlink() and p.suffix in
                       (".ts", ".mjs", ".cjs", ".py", ".c", ".h", ".md")
                       and not any(x in p.parts for x in ("node_modules", "native-artifacts"))})
save("source-hashes.json", {str(p.relative_to(ROOT)): sha(p.read_bytes()) for p in source_files})
report = f"""# A40.18 source construction and exact technical status

## Outcome
**SOURCE INCOMPLETE — LOCAL ITEMS REMAIN.** This is real connected production
source progress, not fulfillment of the entire requested U2 source wave.
U1 CLOSED (inherited); U2 OPEN; U3/U4 NOT ACTIVATED; official progress 25%.
Application admission CLOSED, native materialization REFUSED, capacity
NOT_RESERVED, accounting.complete=false. No TEST VERIFIED or UNIT CLOSED claim.

## Entry and ending identity
Branch `{ending['branch']}`; HEAD `{ending['head']}`; tree `{ending['tree']}`.
Index SHA-256 `{ENTRY['indexSHA256']}`. All four remained identical to entry.
Entry clean; final tree intentionally contains {len(changed)} changed/new files:
{len(production)} production and {len(changed)-len(production)} build/delivery scripts.
All other tracked paths were byte-compared and preserved. Current HEAD was
verified as a descendant of the historical A40.17 HEAD; no archive was restored.
The complete A40.17 source ZIP was hash/CRC verified and its actual members
compared, not applied. Historical ignored evidence was not exhaustively hashed.

## Connected production changes
1. **Exact reference journal**: A403 provisioning reserves four journal inodes/
   entries and the additional rounded sideband bytes before O_CREAT. A418 owns
   a distinct versioned two-slot format; v1/v2 layout and read-only behavior
   remain. Each successful v2 checkpoint writes its source/hash/sequence-bound
   reference inventory before acknowledgement. References preserve session,
   actor/start, Guardian epoch, socket identity, namespace generation,
   connection, source token, reservation/generation, local OFD generation,
   actual file identity, open flags/locks, admitted ticket/range/deadline,
   partial progress/dirty/result/after state and cleanup/terminal state.
   Guardian epoch + fresh-open generation labels a retained OFD; it is NOT a
   fabricated kernel OFD comparison receipt. SHM fields must remain zero and
   are rejected until implemented. Recovery validates both pairs, hashes,
   identities, sequence, source and exact object counts/ticket crossbindings;
   orphan/torn/mismatched states quarantine. No historical bytes restore
   sessions, file descriptors, issuer, provider receipt or authority.
2. **Namespace xAccess**: actual VFS → native client → authenticated service →
   reserved sideband intent → descriptor-rooted O_PATH/faccessat2 observation →
   observed/terminal records → reply. Missing sidecars get a read-only
   namespace observation, never an invented storage grant. Root/leaf/category/
   source/namespace generation are checked before the transient FD. Unknown
   category bounds still refuse; this does not complete temp classes or SHM.
3. **VFS controls**: actual bounded bottom-layer VFS name bytes are
   authenticated and copied to a SQLite-owned char** with the same engine API.
   VFSNAME's bounded payload no longer fails scalar-length validation.
   SYNC/COMMIT_PHASETWO/OVERWRITE notifications accept documented NULL arguments
   without claiming fsync/commit/overwrite authority. SIZE_HINT returns the
   documented unsupported result through normal ticket settlement, not fake
   preallocation. HAS_MOVED/rename/unlink preservation remains intact.
4. **Partial effects**: Guardian retains actual partial read/write bytes on
   failure and exact cumulative progress before the journal checkpoint. Client
   validates data/progress correlation. Uncertainty retains/quarantines charge.
5. **Actor/session custody**: actual Owner bootstrap enables and checks kernel
   credentials under a bounded receive deadline. Per-session pidfds supplement
   exact PID/start/parent/socket checks. Native launcher bounds argv/env counts
   and bytes, rejects duplicate/colliding source FDs, creates a CLOEXEC
   pre-exec failure pipe outside 20..23, emits errors through assembly syscalls
   only, retains pidfd state and uses exact owned-child abort/reap on failure.
   A lost/partial status never becomes application-authenticated authority.
   A stalled clone3/CLONE_VFORK syscall still needs independent supervision.
6. **Per-Owner serialization**: one session per process is now explicit.
   BEFORE through verified ticket settlement uses a bounded whole-operation
   lane, while SQLite references have independent IDs/fresh Guardian OFDs.
   This is NOT complete cross-actor queue/BUSY/concurrency implementation.

## Local source-quality evidence, not acceptance
Current-input Reader, combined extension and Guardian compiled under
`-O2 -Wall -Wextra -Werror -fstack-usage`. No compiled output was executed.
The approved Node was used only for filesystem-based static source discovery,
not SQLite, application startup or qualification. Its executable/support
hashes were independently checked (Python and sha256sum); support scope was
command-local only. ELF/DT_NEEDED and launcher disassembly are static evidence,
not proof of actual loader mappings or runtime closure.

Entry and final journal layouts were compiled separately and compared via
object symbol sizes, without running either projection:
`R403NamespaceImage=67968`, its sha offset `67896`,
`R40LocalObject=240`, `R416LegacyBootstrap=64896` bytes, equal at entry/final.
Raw command stdout/stderr and exact input/output hashes are included. Earlier
commands with superseded source bindings are labelled, not reused as final proof.
No network-connected tests, prior focused test batches, U2 acceptance,
U3 acceptance, U4 qualification, SQLite connection or actor startup was run.

## Remaining resource and source work
Canonical: 839 sites. Current discovery: {len(current)}; canonical still found:
{reconciliation['canonicalStillDiscovered']}; new descendants:
{reconciliation['newDescendantSites']}; no longer discovered:
{reconciliation['canonicalNoLongerDiscovered']}.
The {len(rows)}-row union is attached with exact source hashes/locations and
UNKNOWN review fields. **It is not a completed semantic registry.**
No grouping/cost/actor/lifetime/destructor/peak proof was fabricated and the
64-term cap was not arbitrarily enlarged.

Still local: finite metadata allocator/receipts, all SHM v2 page/lease/lock
operations, secondary actual actors, ten-category full producer/recovery/
cleanup paths, temp/delete-on-close/xDelete, runtime dependency/mapping closure,
trusted Inspector/one-use admission, source-versus-backup authority, actual
destination VFS verification, complete physical catalog and startup controller.
`throwBeforeOpening29()` and the real metadata/provider refusals remain.
The matrix lists all 32 supplied blockers plus new exact source findings.
These are NOT all external blockers, and this delivery does not claim every
independent local implementation path is complete.

## Exact Owner/provider inputs
Provider contract/trust provenance and signed dimension-complete reservation/
release receipts are genuinely external and remain unsupplied. Exact unresolved
Guard Oracle/D9A/Sequence/Survivor/Close semantics are Owner governed.
The attached packet distinguishes them from unfinished engineering; it does
not invent SQL approvals, provider keys, endpoints or local/provider equivalence.
No general architecture choice or broad clone permission was requested.

## Delivery contents
All {len(source_files)} ending relevant live source files, {len(changed)} changed
files, every existing changed-file before-image (new-file ABSENT explicitly
recorded), full diff including additions, complete source hashes, raw static/
compile logs and outputs, exact source bindings, entry/final preservation,
resource/category/metadata/runtime/SHM/U2/U3/U4 matrices, Owner-input packet and
all ten A40.18 handoff members are included. No secrets, caches, live data,
node_modules, Health data or R2 objects are included.
ZIP exact byte size/SHA-256 are in the separately attached delivery manifest;
an archive cannot embed its own cryptographic hash without changing it.
"""
(OUT / "A40.18_FINAL_TECHNICAL_REPORT.md").write_text(report)
(OUT / "README.md").write_text(
    "# A40.18 source and change package\n\nSOURCE INCOMPLETE — LOCAL ITEMS REMAIN.\n"
    "U2 OPEN; U3/U4 NOT ACTIVATED. Compile/static checks only, no tests/acceptance.\n\n"
    "Read evidence/A40.18_FINAL_TECHNICAL_REPORT.md and the 32-row blocker matrix.\n"
    "source/ contains the complete ending relevant slice; changed-source/ the delta;\n"
    "before-images/ contains exact entry bytes; complete-source.diff includes additions.\n"
    "No source archive was restored over live files. No Git state was written.\n")

archive = OUT / "RAHAL_P2.12_A40.18_SOURCE_AND_CHANGE_PACKAGE.zip"
before = zipfile.ZipFile(OUT / "entry-source.zip")
members = []
with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    def put(path, name):
        z.write(path, name)
        members.append(name)
    for path in source_files:
        put(path, "source/" + str(path.relative_to(ROOT)))
    for n, v in sorted(changed.items()):
        put(ROOT/n, "changed-source/" + n)
        if v["before"] != "ABSENT":
            data = before.read(n)
            assert sha(data) == v["before"]
            z.writestr("before-images/" + n, data)
            members.append("before-images/" + n)
    put(OUT / "complete-source.diff", "complete-source.diff")
    for path in sorted(OUT.rglob("*")):
        rel = path.relative_to(OUT)
        if not path.is_file() or path == archive or rel.parts[0] == "entry-layout":
            continue
        if path.name in ("entry-source.zip", "DELIVERY_MANIFEST_A40.18.json"):
            continue
        put(path, "evidence/" + str(rel))
    with zipfile.ZipFile(directive) as supplied:
        for n in supplied.namelist():
            assert "/" not in n and not n.startswith(".")
            z.writestr("owner-handoff/" + n, supplied.read(n))
            members.append("owner-handoff/" + n)
    for n in ("sqlite3.h", "sqlite3ext.h"):
        put(ROOT/"generated-artifacts/p212-a34/sqlite-sdk"/n, "build-headers/"+n)
assert len(members) == len(set(members))
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    for path in source_files:
        assert z.read("source/" + str(path.relative_to(ROOT))) == path.read_bytes()
    for n, v in changed.items():
        assert z.read("changed-source/" + n) == (ROOT/n).read_bytes()
        if v["before"] != "ABSENT":
            assert sha(z.read("before-images/"+n)) == v["before"]
manifest = dict(file=archive.name, bytes=archive.stat().st_size, sha256=sha(archive.read_bytes()),
    entries=len(members), sourceFiles=len(source_files), changedFiles=len(changed),
    changedProductionFiles=len(production), sourceComplete=False,
    localCompilation="VERIFIED_FOR_CHANGED_COMPONENTS", testsExecuted=False, acceptanceExecuted=False,
    U2="OPEN", U3="NOT_ACTIVATED", U4="NOT_ACTIVATED")
save("DELIVERY_MANIFEST_A40.18.json", manifest)
print(json.dumps(manifest))
