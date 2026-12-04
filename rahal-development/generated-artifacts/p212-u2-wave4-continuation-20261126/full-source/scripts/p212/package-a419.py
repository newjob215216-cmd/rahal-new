"""Package the A40.19 live descendant. Read-only Git; no application execution.

This records incomplete construction honestly. It does not run tests,
acceptance, launch actors, open SQLite, obtain provider authority or edit Git.
"""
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
assert OUT.parent == ROOT / "generated-artifacts/p212-a419"
PREFIX = "artifacts/rahal/lib/rawEvidence/"
P = PREFIX + "persistence/"
SCRIPT = "scripts/p212/"
ENTRY = json.loads((OUT / "entry.json").read_text())
RESULT = json.loads((OUT / "build-results.json").read_text())
assert RESULT["errors"] is None and not RESULT["testsExecuted"]
assert not RESULT["acceptanceExecuted"] and not RESULT["applicationStartup"]
GIT = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
       "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
LOG = []


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, value):
    (OUT / name).write_text(json.dumps(value, indent=2) + "\n")


def csvfile(name, rows):
    assert rows
    with (OUT / name).open("w", newline="") as f:
        w = csv.DictWriter(f, list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def git(name, *args):
    command = GIT + list(args)
    r = subprocess.run(command, cwd=ROOT, capture_output=True)
    a, b = OUT / (name + ".stdout"), OUT / (name + ".stderr")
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
    return P + file + ":" + str(next(i for i, x in enumerate(lines, 1) if needle in x))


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
git("newer-descendant", "merge-base", "--is-ancestor",
    "85ecbcef6e9aa63704d16c693a993a78bfffc3b2", ENTRY["HEAD"])
changed, preserved = {}, {}
for n, h in ENTRY["tracked"].items():
    f = ROOT / n
    actual = sha(f.read_bytes()) if f.is_file() else "ABSENT"
    if actual == h:
        preserved[n] = h
    else:
        changed[n] = dict(kind="MODIFIED", before=h, after=actual)
for n in filter(None, git("untracked", "ls-files", "--others", "--exclude-standard", "-z").decode().split("\0")):
    if n not in ENTRY["untracked"]:
        changed[n] = dict(kind="ADDED", before="ABSENT", after=sha((ROOT / n).read_bytes()))
assert changed and all(n.startswith((PREFIX, SCRIPT)) and x["after"] != "ABSENT"
                       for n, x in changed.items())
production = sorted(n for n in changed if n.startswith(PREFIX))
save("ending.json", dict(ending, changedFiles=changed, indexSHA256=ENTRY["indexSHA256"]))
save("preserved-tracked-files.json", preserved)
csvfile("changed-files.csv", [dict(path=n, **changed[n]) for n in sorted(changed)])
diff = git("complete-diff", "diff", "--no-ext-diff", "--no-textconv", "--binary",
           "--full-index", ENTRY["HEAD"], "--", PREFIX, SCRIPT)
for n, v in sorted(changed.items()):
    if v["kind"] == "ADDED":
        diff += (f"diff --git a/{n} b/{n}\nnew file mode 100644\n" +
                 "".join(difflib.unified_diff([], (ROOT/n).read_text().splitlines(keepends=True),
                                             fromfile="/dev/null", tofile="b/"+n))).encode()
(OUT / "complete-source.diff").write_bytes(diff)

# Never relabel a superseded build as evidence for ending source.
commands = json.loads((OUT / "commands.json").read_text())
validity, current = [], {}
for c in commands:
    stale = [p for p, h in c["inputs"].items()
             if not Path(p).is_file() or sha(Path(p).read_bytes()) != h]
    stale_out = [p for p, h in c["outputs"].items()
                 if not Path(p).is_file() or sha(Path(p).read_bytes()) != h]
    validity.append(dict(name=c["name"], exitCode=c["exitCode"],
                         staleInputs=stale, staleOutputs=stale_out))
    if not stale and not stale_out and not c["exitCode"]:
        current[c["name"]] = c
required = ["source-discovery-static", "changed-TypeScript-syntax",
            "compile-catalogReaderA28.node.c", "compile-catalogCombinedA28.node.c",
            "compile-inspectionGuardianA27.node.c", "layout-compile-entry",
            "layout-compile-final", "layout-symbols-entry", "layout-symbols-final",
            "launcher-disassembly", "frozen-node-ELF-dependencies"]
assert all(n in current for n in required), [n for n in required if n not in current]
save("command-source-validity.json", validity)
save("current-input-compile-records.json", dict(scope="COMPILE_STATIC_SYNTAX_ONLY",
     commands=[current[n] for n in required], testsExecuted=False, runtimeExecuted=False))
inventory = json.loads((OUT / "current-allocation-inventory.json").read_text())
assert inventory["sourceSHA256"] == RESULT["inventory"]["sourceSHA256"]
assert all(sha((ROOT/n).read_bytes()) == h for n, h in inventory["files"].items())

handoff = ROOT / "attached_assets/RAHAL_P2.12_A40.19_MASTER_HANDOFF_1795392215065.zip"
with zipfile.ZipFile(handoff) as z:
    assert z.testzip() is None
    owner = {n: z.read(n) for n in z.namelist()}
for line in owner["SHA256SUMS.txt"].decode().splitlines():
    digest, name = line.split(None, 1)
    assert sha(owner[name.strip()]) == digest
rows = list(csv.DictReader(io.StringIO(owner["A40.19_CODE_CONSTRUCTION_MATRIX.csv"].decode())))
assert len(rows) == 23
progress = {
    "F01": ("SOURCE_CORRECTED_UNQUALIFIED", "inspectionGuardianA27.node.c",
            "if(polled<0&&errno==EINTR)", "Timeout continues through bounded maintenance; EINTR retries; real error quarantines.",
            "Owner-deferred runtime/acceptance remains required."),
    "F02": ("SOURCE_CORRECTED_UNQUALIFIED", "guardianOpsA415.node.h", "#define R405_VFS_NAME",
            "Registration, response and validation use one name; proxy allocation is transferred without a fake duplicate stack layer.",
            "No VFSNAME result is used as authority. Runtime acceptance deferred."),
    "F03": ("SOURCE_CORRECTED_UNQUALIFIED", "actorExecA416.node.h", "#define R416_EXEC_ENTRIES",
            "One bounds definition; six constructed entries; no inherited enumeration; output/preload inputs explicit.",
            "Full runtime/import/secondary-actor environment closure remains part of F06/F14."),
    "F06": ("LOCAL_SOURCE_INCOMPLETE", "guardianServiceA415.node.h", "r417_service_adopt(",
            "Exact session/pidfd maintenance connected; primary path retained.",
            "Actual Inspector/Worker/Recovery one-use launch and terminal budget/slot recycle wiring remain local work."),
    "F07": ("SOURCE_CONSTRUCTED_UNQUALIFIED", "actorExecA416.node.h", "CLONE_VM|CLONE_INTO_CGROUP|CLONE_PIDFD",
            "No VFORK; raw parent polls CLOEXEC status and kernel-created pidfd; deadline kills exact child; no C return while mm sharing is uncertain.",
            "Source review/kernel qualification deferred; unkillable pre-exec child intentionally retains raw custody and cannot resume C."),
    "F14": ("LOCAL_SOURCE_INCOMPLETE", "pinnedImageA415.node.ts", "bindInheritedLease415(",
            "Preload is sealed before launch, inherited as FD24 and bound to the same N-API image; no second pathname lease DSO.",
            "PT_INTERP, transitive DSOs, Worker/Recovery/additional native-image manifests and loading remain incomplete."),
    "F15": ("LOCAL_SOURCE_INCOMPLETE", "guardianServiceA415.node.h", "r417_service_maintenance(",
            "Bounded exact-child pidfd reap; close-once socket/pidfd; durable lifecycle; primary loss reaches recovery.",
            "Complete actor-budget/SHM/object terminal accounting and safe session slot recycling remain local work."),
    "F16": ("LOCAL_SOURCE_INCOMPLETE", "referenceJournalA418.node.h", "uint32_t live,bound,quarantined,lifecycle",
            "Sideband v2 lifecycle meaning; same-size v1/v2 read-only decoder; A403 v2 persisted layout unchanged.",
            "Complete cross-actor/SHM page and mapping inventory remains unimplemented."),
}
locations = {
 "F04": ("guardianVfsA405.node.h","unsigned expected="),
 "F05": ("guardianServiceA415.node.h","q->category>=4"),
 "F08": ("guardianIoA415.node.h",".iVersion=1"),
 "F09": ("privateConnectionA29.node.ts","throwBeforeOpening29();"),
 "F10": ("inspectionGuardianA27.node.c","metadata_authority403={0}"),
 "F11": ("sourcePolicyA40.node.h","production_terms40[]"),
 "F12": ("guardCatalog.node.ts","compareV2ReviewedGuardSpecification("),
 "F13": ("storeOwnership.node.ts","await backup(stageDb,"),
 "F17": ("guardianVfsA405.node.h","r405_vfs_delete405("),
 "F18": ("guardianIoA415.node.h","r415_proxy_control("),
 "F19": ("guardianVfsA405.node.h","r405_vfs_shm_map405("),
 "F20": ("resourceEnvelopeA40.node.h","#define R40_TERMS"),
 "B03": ("inspectionGuardianA27.node.c","static R40Provider provider40;"),
 "B11": ("guardCatalog.node.ts","compareV2ReviewedGuardSpecification("),
 "D9A/Sequence/Close": ("guardCatalog.node.ts","compareV2ReviewedGuardSpecification("),
}
for r in rows:
    key = r["id"]
    if key in progress:
        state, file, needle, implemented, remains = progress[key]
    else:
        file, needle = locations[key]
        state = "OWNER_EXTERNAL_UNSUPPLIED" if key in ("B03", "B11", "D9A/Sequence/Close") else "LOCAL_SOURCE_INCOMPLETE"
        implemented = "Existing live source preserved; this row was not completed in A40.19."
        remains = r["exact_build_action"]
    r.update(current_state=state, exact_ending_location=loc(file, needle),
             actual_increment=implemented, remaining_dependency=remains,
             accepted=False, tested=False)
csvfile("construction-matrix.csv", rows)

previous = ROOT / "generated-artifacts/p212-a418/delivery-1795388706796644370"
prior_path = previous / "RAHAL_P2.12_A40.18_SOURCE_AND_CHANGE_PACKAGE.zip"
assert prior_path.stat().st_size == 2847953
assert sha(prior_path.read_bytes()) == "f03415058a1faf8518e14c6c681d305d198332ec0e22b1cbe9ae22701ece00a1"
with zipfile.ZipFile(prior_path) as z:
    assert z.testzip() is None
    historical = []
    for n in z.namelist():
        if n.startswith("source/"):
            p = ROOT / n[7:]
            historical.append(dict(path=n[7:], oldSHA256=sha(z.read(n)),
                                   currentSHA256=sha(p.read_bytes()) if p.is_file() else "ABSENT"))
save("historical-source-comparison.json", historical)
old = list(csv.DictReader((previous / "canonical-and-descendant-resource-sites.csv").open()))
old = {r["site"]: r for r in old}
sites = {r["site"]: r for r in inventory["sites"]}
resources = []
for key in sorted(set(old) | set(sites)):
    a, b = old.get(key), sites.get(key)
    resources.append(dict(site=key, canonical=a["canonical"] if a else False,
        current=b is not None, file=b["file"] if b else a["file"],
        sourceSHA256=b["sha256"] if b else "NOT_DISCOVERED",
        line=b["line"] if b else "NOT_DISCOVERED",
        creator=b["creator"] if b else a["creator"], semanticReview="NOT_COMPLETE",
        disposition="LOCAL_REVIEW_REQUIRED", bytes="UNKNOWN", metadata="UNKNOWN",
        cardinality="UNKNOWN", actors="UNKNOWN", lifetime="UNREVIEWED",
        overlap="UNREVIEWED", destructor="UNREVIEWED", preEffectReserve="NOT_PROVEN_PER_SITE",
        terminalRelease="NOT_PROVEN_PER_SITE", requiredInput="ENGINEERING_REVIEW_NOT_PROVIDER_AUTHORITY"))
csvfile("resource-site-matrix.csv", resources)
csvfile("new-owned-resources.csv", [
 dict(owner=who, location=loc(f,n), known_payload=payload, full_cost="UNKNOWN",
      admission="Existing whole-engine gate; not accepted", terminal=terminal)
 for who,f,n,payload,terminal in [
 ("Raw supervisor","actorExecA416.node.h","sub $128,%rsp","128-byte raw parent scratch; separate 65536-byte child stack","Exact exec/exit boundary; uncertainty cannot return to C"),
 ("Kernel pidfd","actorExecA416.node.h",".pidfd=(uintptr_t)","One per active launch; kernel cost unreviewed","Exact child reap and close-once; no provider release"),
 ("Launch plan","actorExecA416.node.h","typedef struct {","Compiler ABI offsets recorded; enclosing C stack cost unreviewed","Return only after mm split/death proof"),
 ("Environment","inspectionGuardianA27.node.c","char root_env416[","Three bounded string arrays plus seven-pointer vector","Native launch parent stack lifetime"),
 ("Lease image","pinnedImageA415.node.ts","bindInheritedLease415(","Fourth pinned image; streaming block at most65536 bytes","Retained process-lifetime DSO; failure quarantines"),
 ("Session lifecycle","guardianSessionsA417.node.h","unsigned lifecycle","Three runtime scalar fields; sideband v2 lifecycle word","No recycle while reference/resource obligations unresolved"),
 ]])
categories = ["MAIN","WAL","SHM","SQLiteTemp","WorkerFiles","Scratch","Registry",
              "CleanupJournal","RecoveryMetadata","Other"]
details = [
 ("Scratch only; original-source RO issuer absent","guardianServiceA415.node.h","r415_acquire_service(","MAIN subset; source/backup role separation incomplete"),
 ("Scratch WAL subset","guardianServiceA415.node.h","r415_acquire_service(","Requires complete SHM v2 and metadata reuse"),
 ("Memory-only page capability selected, not implemented","guardianIoA415.node.h",".iVersion=1","All page/SCM_RIGHTS/lock/mapping lifecycle work remains"),
 ("MAIN_JOURNAL subset","guardianVfsA405.node.h","unsigned expected=","Required temp/sub/super/transient/NULL/delete-on-close routes absent"),
 ("Internal native dynamic-site foundation","storageSitesA403.node.h","R39_WORKER_FILES","No complete actual authenticated Worker producer"),
 ("Bootstrap/Scratch namespace binding foundation","bootstrapJournalA403.node.h","r403_namespace_bind(","Finite physical metadata/object slots and issuer incomplete"),
 ("Embedded native registry foundation","bootstrapJournalA403.node.h","R403_REGISTRY_BYTES","Full reserve/recovery/cleanup dimensions incomplete"),
 ("Actual original journal and sideband provisioning","bootstrapJournalA403.node.h","r403_bootstrap_provision(","Authority inputs remain unissued; no provisioning executed"),
 ("Native source marker site","storageSitesA403.node.h","R39_RECOVERY","Full lifecycle and provider dimensions incomplete"),
 ("Explicit internal dynamic-site foundation","storageSitesA403.node.h","R39_OTHER","Registered actual producer and complete bounds missing; no catch-all") ]
csvfile("category-matrix.csv", [
 dict(category=category, role=role, location=loc(f,n), remaining=remaining,
      status="INCOMPLETE_NOT_ACCEPTED") for category,(role,f,n,remaining) in zip(categories,details)])
csvfile("metadata-matrix.csv", [
 dict(dimension=d, implemented="Existing pinned object inventory only; no issued metadata authority",
      exact_location=loc("inspectionGuardianA27.node.c","metadata_authority403={0}"),
      remaining="Actual pre-created slots; independent reserve/verify/consume/settle/recovery",
      local_or_provider="LOCAL_ENGINEERING", status="INCOMPLETE")
 for d in ["bytes","inodes_objects","directory_entries","registry_slots","sideband_slots",
           "Scratch_slots","SHM_pages","generation_and_owner_death"]])
csvfile("SHM-matrix.csv", [
 dict(path=x, location=loc(f,n), state="NOT_IMPLEMENTED_OR_NOT_CONNECTED",
      authority="No SHM page rights issued; iVersion1 retained", qualification="NOT_RUN")
 for x,f,n in [
 ("page memfd creation and size seals","guardianServiceA415.node.h","r415_physical("),
 ("SCM_RIGHTS page purpose","guardianWireA415.node.h","R415_NAMESPACE_FD"),
 ("xShmMap","guardianVfsA405.node.h","r405_vfs_shm_map405("),
 ("eight-slot xShmLock","guardianVfsA405.node.h","r405_vfs_shm_lock405("),
 ("barrier","guardianVfsA405.node.h","r405_vfs_barrier405("),
 ("unmap and kernel mapping proof","guardianVfsA405.node.h","r405_vfs_shm_unmap405("),
 ("lease settlement","guardianClientA415.node.h","r415_shm_settle("),
 ("durable SHM inventory","referenceJournalA418.node.h","uint64_t shmLease")]])
csvfile("runtime-matrix.csv", [
 dict(component=x, location=loc(f,n), source_status=s,
      actual_runtime_proof="NOT_EXECUTED_IN_THIS_WAVE", accepted=False)
 for x,f,n,s in [
 ("Node exec image","actorExecA416.node.h","r416_actor_exec(","Pinned executable; raw supervised launch source compiled"),
 ("Host / Reader / Owner support","inspectionGuardianA27.node.c","int nativeHost415=","Existing three sealed inherited images retained"),
 ("Preloaded lease","pinnedImageA415.node.ts","bindInheritedLease415(","Fourth sealed FD; same-image N-API binding connected"),
 ("PT_INTERP and DT_NEEDED","sealedImageA415.node.h","r416_seal_image_limit(","Complete immutable chain not connected; readelf inventory is static only"),
 ("Worker / Inspector / Recovery","guardianServiceA415.node.h","r417_service_adopt(","Production secondary launch/admission incomplete"),
 ("Primary idle/reap","guardianServiceA415.node.h","r417_service_maintenance(","Exact-child maintenance source connected; retained unresolved obligations"),
 ("Mapping / COW","actorExecA416.node.h","CLONE_VM|CLONE_INTO_CGROUP|CLONE_PIDFD","No mapping discrepancy waived; no COW qualification asserted")]])
guard_sources = ["guardCatalog.node.ts","guardSpecification.node.ts",
                 "guardResponsibilities.node.ts","operationalGuards.node.ts",
                 "operationalMutationContract.node.ts"]
save("guard-catalog-source-register.json", [
 dict(path=P+n, sha256=sha((ROOT/P/n).read_bytes()),
      operationalApproval=False, modified=(P+n in changed))
 for n in guard_sources])
# Preserve the actual existing draft content as historical supporting input;
# never turn it into an approval or manufacture absent operational SQL.
for n in ["exact-literal-guard-drafts.json","guard-and-semantic-source-clauses.json"]:
    assert (previous/n).is_file()
    (OUT/("HISTORICAL_A418_"+n)).write_bytes((previous/n).read_bytes())
csvfile("Guard-Catalog-matrix.csv", [
 dict(requirement=f"G{i}", current_source=loc("guardCatalog.node.ts","compareV2ReviewedGuardSpecification("),
      current_status="ORACLE_UNRESOLVED", candidate_packet="Existing drafts and exact source included; complete operational packet not completed",
      approval="NOT_SUPPLIED_OR_INFERRED", installed=False)
 for i in range(1,11)])
issues = [
 dict(id="A419-N01", location=loc("actorExecA416.node.h","23:"),
      finding="A pre-exec child that cannot be killed/reaped must retain raw supervision, not resume C with a shared mm.",
      engineering="Independent operational monitoring and complete resource/runtime proof remain required; no runtime experiment authorized.",
      impact="No launch/runtime acceptance; no resource release inferred."),
 dict(id="A419-N02", location=loc("guardianServiceA415.node.h","r417_service_maintenance("),
      finding="Reap/descriptor closure does not settle actor budgets, object obligations or unknown mappings.",
      engineering="Complete per-actor resource and SHM cleanup graph before safe session recycling.",
      impact="Session slots retained; F06/F15 remain incomplete."),
 dict(id="A419-N03", location=loc("pinnedImageA415.node.ts","bindInheritedLease415("),
      finding="Sealed preload plus pathname N-API reload would split static lease/channel state.",
      engineering="Connected same FD24 N-API load and label-bound lookup; guarded process cannot silently fall back to pathname.",
      impact="Source correction compiled/parsed only; Worker/Recovery image chains still incomplete."),
 dict(id="A419-N04", location=loc("inspectionRunA27.node.py","M[\"artifacts\"][\"lease\"][\"sha256\"], str(OUT)"),
      finding="Launch ABI now requires the preload digest and output root; old argc15 launch requests cannot satisfy it.",
      engineering="Updated the in-repository selected caller; source-restricted build manifests must be regenerated before later qualification.",
      impact="Historical receipts retained; no old manifest relabelled current.")
]
csvfile("newly-discovered-issues.csv", issues)
preservation = dict(entry=ENTRY["HEAD"], ending=ending["HEAD"],
    branchPreserved=True, treePreserved=True, indexPreserved=True,
    existingTrackedOutsideScopePreserved=True, entryClean=not ENTRY["status"],
    protectedChanges=[], historyWrites=False, configurationChanges=False,
    packageLockChanges=False, secretsAccess=False, testsRun=False,
    actorLaunch=False, appStartup=False, SQLiteOpened=False, networkCalls=False,
    R2Calls=False, migration=False, deployment=False, APIRestart=False,
    U3Modified=False, U4Modified=False, MainPromotion=False)
save("preservation-results.json", preservation)
(OUT / "OWNER_INPUT_AND_LOCAL_DEPENDENCIES.md").write_text("""# A40.19 dependency disposition

This delivery does **not** complete the construction matrix.

## Local engineering, not a request for Owner architecture choices
F04/F05/F17: canonical SQLite open classes, all ten actual producers, typed
delete/delete-on-close, logical slot reuse and role-aware source/Scratch grants.
F06/F15: secondary actor launch/adopt, full cleanup and safe session reuse.
F08/F16/F19: memory-only SHM v2 pages, rights, eight locks, maps and durable leases.
F09/F13: trusted Inspector, source RO/destination RW capabilities, independently
guarded backup destination, actual admitted Owner open and first-operation policy.
F10: real pre-created metadata pool and all independent dimensions.
F11/F20: complete semantic registry, exact resource costs/overlap/destructors.
F12: complete physical catalog comparator and operational G1–G10 candidate packet.
F14: complete PT_INTERP/transitive DSO/actor/startup manifest and immutable loading.
F18: remaining exact file-control semantics and all predecessor callback paths.
These have not been completed; no external contract is blamed for their absence.

## External input B03 (not supplied)
Actual provider/tenant/workspace/namespace identity, reserve/release interface,
canonical receipt schema, pinned trust root, idempotency, replay, expiry and
recovery semantics, signed receipts covering all mandatory quantities.
The existing typed boundary remains UNKNOWN/NOT_RESERVED. No endpoint or
receipt was invented. Local allocation is not provider capacity.

## Owner-only decisions
Exact approved operational G1–G10 definitions and retain/replace/drop decisions
where accepted source does not determine them. Existing draft/source records
are included but a complete new operational decision packet was not prepared.
D9A, Sequence A/B, Survivor, restore and unsupported Close semantics remain
unchanged. No Owner decision was invented and no U3/U4 implementation was changed.
""")
state = dict(U1="CLOSED_INHERITED", U2="OPEN", U3="NOT_ACTIVATED", U4="NOT_ACTIVATED",
    sourceComplete=False, applicationAdmission="CLOSED", nativeMaterialization="REFUSED",
    capacityStatus="NOT_RESERVED", accountingComplete=False, providerStatus="UNKNOWN",
    testsExecuted=False, acceptanceExecuted=False, officialProgressChanged=False)
save("gate-state.json", state)
report = f"""# A40.19 technical delivery

## Disposition
**SOURCE INCOMPLETE — this is not completion of the requested construction matrix.**
Actual code was changed, but independent local production work remains. No test,
runtime, acceptance, PASS, SOURCE COMPLETE or UNIT CLOSED is claimed.

## Live baseline and preservation
Branch: `{ENTRY['branch']}`; HEAD: `{ENTRY['HEAD']}`;
tree: `{ENTRY['tree']}`. Entry was clean. The supplied A418 HEAD was independently
proved an ancestor. No archive source was restored. Ending branch/HEAD/tree/index
are unchanged. Every tracked file outside the authorized source/tooling changes
matches its entry hash. No protected application/Health/mobile/schema/config/lock
file was changed. No Git writes, service restart, network/provider call,
application/Guardian/Owner startup, SQLite open, migration, deployment or UFFD retry.

## Connected source changes
1. F01: normal idle timeout returns to bounded exact-session maintenance; EINTR
   retries; unexpected errors quarantine. Reaped/poisoned primary enters recovery.
2. F02: one canonical `R405_VFS_NAME`; registered, returned and validated exact
   bytes. Same-engine output allocation transferred, no duplicated fake VFS layer.
3. F03: six native-constructed environment entries, shared entry/string/aggregate
   bounds, no arbitrary inherited entries or secret enumeration. Explicit source
   consumers and launch arguments preserved in source. No NODE_OPTIONS/PATH pass-through.
4. F07: clone3 VM+INTO_CGROUP+PIDFD without VFORK. Raw parent/child paths have
   disjoint stacks. Parent remains syscall-only until CLOEXEC EOF or exact child
   exit. It enforces a monotonic pre-exec deadline, targets only the kernel pidfd
   and reaps the exact child. No diagnostic write can block the kill deadline.
   Unprovable death retains raw custody indefinitely instead of entering C.
5. F15/F16 increment: bounded pidfd/waitid maintenance, close-once descriptor
   custody and v2 sideband lifecycle. v1/v2 read-only decode retained; frozen A403
   v2/object/legacy persisted compiler layouts unchanged. No unknown obligations
   are released and no session slot is silently recycled.
6. F14 increment: actual preload is sealed and inherited at FD24. Its N-API
   binding loads the same image, preventing a second pathname DSO with separate
   static state. Guarded lookup refuses missing/replaced/quarantined bindings.
   This does not complete the interpreter/transitive loader/secondary actor chain.
7. The fourth image has an explicit source resource term; its unreviewed costs
   remain unknown. R40_TERMS was not raised and accounting was not marked complete.

## Changed production files ({len(production)})
""" + "\n".join("- `" + n + "`" for n in production) + f"""

## Compile/static results — not tests
Reader shared extension, combined extension and native Guardian compiled with
`-Wall -Wextra -Werror`. Raw supervisor disassembly contains no C/PLT calls.
Changed TypeScript was stripped and parsed into **unlinked, unexecuted** module
objects. Changed Python was parsed with compile(), never executed as application.
The approved Node executable was used only for filesystem source discovery and
syntax parsing; no application modules were imported by those commands.
Frozen Node/support identities were checked with Python and sha256sum.
Current input/output hashes and raw stdout/stderr accompany all compile records;
superseded commands remain explicitly labelled, not relabelled.

Frozen v2 compiler layouts: NamespaceImage 67968 bytes; hash offset 67896;
LocalObject 240 bytes; legacy image 64896 bytes. Entry/final equality was required.
Static readelf is not an actual loaded-image or mapping identity proof.

## Still incomplete
See all 23 rows of construction-matrix.csv, all ten category rows, metadata,
SHM, runtime and resource matrices. The semantic allocation inventory is not
reviewed to completion. No unknown cost is represented as an accepted zero.
The finite metadata pool, SHM v2, all ten actual category lifecycles, secondary
actors, trusted Inspector, dual-role backup, actual Owner opener, full physical
catalog/Oracle packet and runtime closure remain local work. Existing mandatory
admission refusals remain, including the real Owner before-open refusal.

The actual selected A27 launch entry remains a qualification caller, not proof
that the real application Owner path is connected. The old/new call-chain
distinction is explicit: registration/load/launch source changes are not admission.

## Owner/external dependencies
B03 provider contract/trust/receipts remain unsupplied. Operational Oracle and
the named product decisions remain Owner-governed. The accompanying dependency
packet distinguishes these from unfinished local engineering. No new broad
architecture approval or invented authority is substituted for implementation.

## Official state
U1 inherited CLOSED; U2 OPEN; U3/U4 NOT ACTIVATED.
Admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED;
provider UNKNOWN; accounting incomplete. No official progress advancement claimed.

## Package
Full ending relevant source, all {len(changed)} changed files, before-images
(explicit ABSENT for additions), complete unified diff, hashes, original Owner
handoff, raw new compile/static logs, exact identities and populated matrices.
ZIP byte count and SHA-256 are in the external delivery manifest.
"""
(OUT / "A40.19_FINAL_TECHNICAL_REPORT.md").write_text(report)
source = sorted(p for folder in (ROOT/PREFIX, ROOT/SCRIPT) for p in folder.rglob("*")
                if p.is_file() and p.suffix in (".ts",".mjs",".cjs",".py",".c",".h",".md")
                and not any(s in p.parts for s in ("node_modules","native-artifacts","__pycache__")))
save("source-hashes.json", {str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in source})
archive = OUT / "RAHAL_P2.12_A40.19_SOURCE_AND_CHANGE_PACKAGE.zip"
assert not archive.exists(), "Preserve completed archives; use a new delivery checkpoint"
with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for p in source:
        z.write(p, "source/" + str(p.relative_to(ROOT)))
    with zipfile.ZipFile(OUT / "entry-source.zip") as before:
        for n, v in sorted(changed.items()):
            z.write(ROOT/n, "changed-source/"+n)
            if v["kind"] == "ADDED":
                z.writestr("before-images/"+n+".ABSENT", "ABSENT_AT_A419_ENTRY\n")
            else:
                data=before.read(n)
                assert sha(data)==v["before"]
                z.writestr("before-images/"+n,data)
    for n, data in owner.items():
        z.writestr("owner-directive/"+n, data)
    for n in ("sqlite3.h","sqlite3ext.h"):
        z.write(ROOT/"generated-artifacts/p212-a34/sqlite-sdk"/n, "compile-sdk/"+n)
    for p in sorted(OUT.rglob("*")):
        if p.is_file() and p!=archive and p.name!="entry-source.zip" and "entry-layout" not in p.relative_to(OUT).parts:
            z.write(p, "evidence/"+str(p.relative_to(OUT)))
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    for n in changed:
        assert z.read("changed-source/"+n)==(ROOT/n).read_bytes()
    for p in source:
        assert z.read("source/"+str(p.relative_to(ROOT)))==p.read_bytes()
    count = len(z.namelist())
manifest = dict(file=archive.name, bytes=archive.stat().st_size,
    sha256=sha(archive.read_bytes()), entries=count, sourceFiles=len(source),
    changedFiles=len(changed), changedProductionFiles=len(production),
    baseline=ENTRY["HEAD"], ending=ending["HEAD"], **state)
save("DELIVERY_MANIFEST_A40.19.json", manifest)
print(json.dumps(manifest))
