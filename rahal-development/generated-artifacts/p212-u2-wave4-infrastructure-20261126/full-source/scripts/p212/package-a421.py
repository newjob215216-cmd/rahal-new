"""Ending live-source/evidence package. Never changes Git or starts services."""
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
assert OUT.parent == ROOT / "generated-artifacts/p212-a421"
P = "artifacts/rahal/lib/rawEvidence/persistence/"
ENTRY = json.loads((OUT / "entry.json").read_text())
BUILD = json.loads((OUT / "build-results.json").read_text())
assert BUILD["errors"] is None
assert BUILD["focusedSourceTestsExecuted"] and not BUILD["acceptanceExecuted"]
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
        writer = csv.DictWriter(f, list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def git(label, *args):
    command = GIT + list(args)
    result = subprocess.run(command, cwd=ROOT, capture_output=True)
    stdout, stderr = OUT / (label + ".stdout"), OUT / (label + ".stderr")
    stdout.write_bytes(result.stdout)
    stderr.write_bytes(result.stderr)
    LOG.append(dict(command=command, exitCode=result.returncode,
                    stdout=str(stdout), stderr=str(stderr)))
    save("package-commands.json", LOG)
    assert result.returncode == 0, result.stderr.decode(errors="replace")
    return result.stdout


ending = dict(branch=git("branch", "branch", "--show-current").decode().strip(),
              HEAD=git("HEAD", "rev-parse", "HEAD").decode().strip(),
              tree=git("tree", "rev-parse", "HEAD^{tree}").decode().strip(),
              status=git("status", "status", "--porcelain=v1", "-uall").decode())
assert all(ending[k] == ENTRY[k] for k in ("branch", "HEAD", "tree"))
assert sha(Path(ENTRY["indexPath"]).read_bytes()) == ENTRY["indexSHA256"]
assert not git("staged", "diff", "--cached", "--name-only")
git("diff-check", "diff", "--no-ext-diff", "--no-textconv", "--check")
git("name-status", "diff", "--no-ext-diff", "--no-textconv", "--name-status")
git("stat", "diff", "--no-ext-diff", "--no-textconv", "--stat")
git("historical-ancestry", "merge-base", "--is-ancestor",
    "443164eaa2d50f479b29fe6db6aec0df6c246b5b", ENTRY["HEAD"])
changed, preserved = {}, {}
for name, before in ENTRY["tracked"].items():
    path = ROOT / name
    after = sha(path.read_bytes()) if path.is_file() else "ABSENT"
    if after == before:
        preserved[name] = before
    else:
        changed[name] = dict(kind="MODIFIED", before=before, after=after)
for name in filter(None, git("untracked", "ls-files", "--others",
                            "--exclude-standard", "-z").decode().split("\0")):
    if name not in ENTRY["untracked"]:
        changed[name] = dict(kind="ADDED", before="ABSENT",
                             after=sha((ROOT / name).read_bytes()))
assert changed and all(name.startswith((P, "scripts/p212/")) and item["after"] != "ABSENT"
                       for name, item in changed.items())
production = sorted(name for name in changed if name.startswith(P))
protected = {name: h for name, h in ENTRY["tracked"].items()
             if not name.startswith((P, "scripts/p212/")) or
             name in (P+"sqlite.node.ts", P+"model.ts") or
             any(term in name.lower() for term in ("health", "canonicalhealthidentity",
                                                   "migration", "passport", "garage"))}
assert all((ROOT / n).is_file() and sha((ROOT / n).read_bytes()) == h
           for n, h in protected.items())
table("changed-files.csv", [dict(path=n, **changed[n]) for n in sorted(changed)])
save("ending.json", dict(ending, changedFiles=changed, indexSHA256=ENTRY["indexSHA256"]))
save("protected-source-comparison.json", dict(equal=True, files=protected))
save("preserved-tracked-files.json", preserved)
save("preservation.json", dict(branch=True, HEAD=True, tree=True, index=True,
     stagedUnchanged=True, outsideScopeTrackedHashesUnchanged=True,
     HealthV9=True, HealthV2=True, Task8=True, historicalEvidence=True,
     schemaDeclarations=True, config=True, packageAndLockfiles=True,
     GitWrites=False, mainPromotion=False, APIOrApplicationRestart=False,
     migration=False, deployment=False, liveDatabaseOrR2=False, providerCall=False,
     fixtureSQLiteOpened=False, runtimeQualified=False, acceptanceExecuted=False,
     pureSourceRegressionsExecuted=True))
diff = git("complete-diff", "diff", "--no-ext-diff", "--no-textconv",
           "--binary", "--full-index", ENTRY["HEAD"], "--", P, "scripts/p212/")
for name, item in sorted(changed.items()):
    if item["kind"] == "ADDED":
        diff += (f"diff --git a/{name} b/{name}\nnew file mode 100644\n" +
                 "".join(difflib.unified_diff([], (ROOT/name).read_text().splitlines(keepends=True),
                                             fromfile="/dev/null", tofile="b/"+name))).encode()
(OUT / "complete-source.diff").write_bytes(diff)
commands = json.loads((OUT / "commands.json").read_text())
current, validity = {}, []
for command in commands:
    stale = [p for p, h in command["inputs"].items()
             if not Path(p).is_file() or sha(Path(p).read_bytes()) != h]
    stale_outputs = [p for p, h in command["outputs"].items()
                     if not Path(p).is_file() or sha(Path(p).read_bytes()) != h]
    validity.append(dict(name=command["name"], exitCode=command["exitCode"],
                         staleInputs=stale, staleOutputs=stale_outputs))
    if not stale and not stale_outputs and command["exitCode"] == 0:
        current[command["name"]] = command
required = [
    "source-discovery-static", "compile-connectionHostA29.node.c",
    "compile-catalogReaderA28.node.c", "compile-catalogCombinedA28.node.c",
    "compile-inspectionGuardianA27.node.c", "changed-TypeScript-syntax",
    "changed-worker-construction-and-syntax", "changed-TypeScript-semantic",
    "historical-resource-reconciliation", "launcher-disassembly",
    "layout-compile-entry", "layout-compile-final", "layout-symbols-entry", "layout-symbols-final",
    "compile-focused-source-reader", "compile-focused-source-guardian",
    "focused-source-regression-reader", "focused-source-regression-guardian",
    "ELF-undefined-connectionHostA29.node.c", "ELF-undefined-catalogReaderA28.node.c",
    "ELF-undefined-catalogCombinedA28.node.c", "ELF-undefined-inspectionGuardianA27.node.c",
]
assert all(n in current for n in required), [n for n in required if n not in current]
save("command-source-validity.json", validity)
save("current-input-records.json", {n: current[n] for n in required})
inventory = json.loads((OUT / "current-allocation-inventory.json").read_text())
assert all(sha((ROOT/n).read_bytes()) == h for n, h in inventory["files"].items())
assert inventory["sourceSHA256"] == BUILD["inventory"]["sourceSHA256"]
reconciled = json.loads((OUT / "resource-reconciliation.json").read_text())
assert reconciled["currentSourceSHA256"] == inventory["sourceSHA256"]

baseline = ROOT / "generated-artifacts/p212-a420/continuation-1795396869778965904/RAHAL_P2.12_A40.20_SOURCE_AND_CHANGE_PACKAGE.zip"
assert sha(baseline.read_bytes()) == "c3ecb2496c338c984ae5d5a7db816e4e9f8aeb88776b4dbc985bebaba74d3d9f"
with zipfile.ZipFile(baseline) as archive:
    assert archive.testzip() is None
    matrices = {n.split("/")[-1]: archive.read(n) for n in archive.namelist()
                if n.startswith("evidence/") and n.endswith("-matrix.csv")}
construction = list(csv.DictReader(io.StringIO(matrices["construction-matrix.csv"].decode())))
assert len(construction) == 30
updates = {
 "C01": "File-kind validator rejects super-journal before effects under single-DB contract.",
 "C02": "Registered temp names can reopen only their exact current physical slot/generation/kind; arbitrary named create refused.",
 "C03": "Acquisition and namespace observation share Guardian-side registered-temp resolver.",
 "C04": "Registered temp DELETE probes now use the same canonical site resolution; MAIN/SHM ordinary DELETE still refused.",
 "C05": "Removed unreachable legacy SHM path; actual inner methods are the sole SHM callback route.",
 "C07": "Closed backing is excluded from current lookup without clearing its live/charge/tombstone; new lifetime needs a new charged slot.",
 "C08": "Lock graph validates generation/epoch/namespace before interpreting conflicts.",
 "C09": "Terminal/closed/offer graph and duplicate backing/generation shape validation strengthened without sideband layout change.",
 "C10": "Registered temp observation/acquisition/cleanup source paths connected to existing issuer.",
 "C15": "Native direct read-only MAIN profile, zero ATTACH, pre-SQL authorizer/limits and actual worker construction connected.",
 "C17": "Actual Store guard retained; no trusted before-open admission is fabricated.",
 "C18": "Current worker source uses the approved immutable FD22 extension and authenticated registration anchor; secondary-actor custody remains incomplete.",
 "C19": "Worker source no longer uses in-memory application connection/ATTACH scratch.",
 "C21": "Retired SHM graph retains charges; no reuse is claimed while release or actor/metadata obligations remain unproved.",
 "C22": "Historical 1007-row union and 975-site current discovery are reconciled without dropping source-hash variants.",
 "C23": "Actual row acquisition requires native read-only MAIN profile readback; immutable worker emits actual native SHM-handle observation.",
 "C26": "Single-DB source profile rejects ATTACH/DETACH, DDL/DML and unknown authorizer routes before SQL effects.",
}
for row in construction:
    row["A421_increment"] = updates.get(row["id"], "No completion claimed; inherited requirement remains open.")
    row["A421_state"] = "CONNECTED_SUBSET_NOT_QUALIFIED" if row["id"] in updates else "LOCAL_SOURCE_INCOMPLETE"
    row["A421_sourceComplete"] = False
    row["A421_accepted"] = False
table("construction-matrix.csv", construction)
for name, content in matrices.items():
    if name == "construction-matrix.csv":
        continue
    inherited = list(csv.DictReader(io.StringIO(content.decode())))
    assert inherited
    for row in inherited:
        row["A421_currentDisposition"] = "OPEN; inherited limitations are not closed by this source increment"
        row["A421_finalSourceSet"] = inventory["sourceSHA256"]
    table(name, inherited)
# Explicit current overlays, not a false promotion of inherited receipts.
table("connected-paths.csv", [
 dict(area=area, source=source, implementation=implementation, remaining=remaining,
      runtimeQualified=False) for area,source,implementation,remaining in [
  ("VFS",P+"guardianVfsA405.node.h","Inner-only SHM; generated temp kind validation; no ordinary category-2 file grant.",
   "Named suffix aliases, original-source role, all admitted producers/lifecycles."),
  ("Guardian",P+"guardianServiceA415.node.h","One registered-temp site resolver for acquire/observe/delete.",
   "Ten-category role-specific producers and multidimensional metadata consumption/release."),
  ("SHM",P+"guardianSharedA420.node.h","Exact generation/epoch graph; retained retired objects; independently charged fresh backing.",
   "Verified complete terminal resource release and slot reuse; actual concurrent/crash qualification."),
  ("Reader",P+"catalogReaderA28.node.c","Actual MAIN/scratch query selection; zero-ATTACH readonly profile; native authorizer and real SHM receipt.",
   "Trusted production lease/admission composition, full resource accounting and operational Guard Oracle."),
  ("Worker",P+"workerTransformA29.node.mjs","Actual generated worker uses authenticated anchor and RO Guardian MAIN, current image digest and native readbacks.",
   "Guardian-launched role/session, FD20/22 custody, runtime manifest, source immutability/cleanup acceptance."),
  ("Resource registry","scripts/p212/reconcile-resources-a421.py","All historical/current site records and source-hash variants retained.",
   "Semantic costs/overlap/destructors/limits for every admitted route; UNKNOWN never means zero."),
 ]])

blockers = [
 ("LOCAL", "Metadata authority", P+"inspectionGuardianA27.node.c", "metadata_authority403={0}",
  "Finite physically backed inode/entry/extent/registry/journal/Scratch/SHM authority and real callbacks/consumption/settlement remain unfinished."),
 ("LOCAL", "Resource admission", P+"sourcePolicyA40.node.h", "TERM40(",
  "Historical/current reconciliation is not complete semantic site review or whole-engine preventive admission."),
 ("LOCAL", "Ten categories and source roles", P+"storageSitesA403.node.h", "r403_sites[10]",
  "Original-source RO capability, actual WorkerFiles/Other/internal producers, role-specific cleanup/recovery/release remain unfinished."),
 ("LOCAL", "Backup", P+"storeOwnership.node.ts", "await backup(stageDb",
  "Replace retained helper with actual approved same-engine source/destination handles and Guardian-authorized destination lifecycle."),
 ("LOCAL", "Owner opener", P+"privateConnectionA29.node.ts", "throwBeforeOpening29();",
  "Trusted one-use inspection/resource predecessor is missing; guard is deliberately retained."),
 ("LOCAL", "Inspector controller", P+"inspectionActualA27.node.ts", "A24_FIXTURE_POLICY",
  "Native Reader and actual worker source advanced, but fixture controller is not relabelled trusted production admission."),
 ("LOCAL", "Actor runtime chain", P+"actorExecA416.node.h", "r420_actor_exec_slot",
  "Connect actual Owner/Inspector/Worker/Recovery launches to exact parent/PIDFD/session/FD custody/resource/runtime manifests and reap."),
 ("LOCAL", "Temp suffix graph", P+"sqliteFilePolicyA420.node.h", "r420_temp_kind",
  "Registered-name reopening is implemented; parent-child SQLite suffix aliases and full physical slot lifecycle are not."),
 ("LOCAL", "SHM reclamation", P+"guardianSharedA420.node.h", "r421_shared_main_graph",
  "Freshly charged generations are supported; retained slots may not recycle without verified metadata/provider/resource release."),
 ("ENVIRONMENT", "Mapping/COW", P+"proxySharedA420.node.h", "r420_shared_mapping_inner",
  "Exact backing proof remains required. No unchanged EPERM/UFFD probe repeated and no runtime mapping qualification claimed."),
 ("OWNER_EXTERNAL", "Provider B03", P+"providerReservationA40.node.h", "R40ProviderVerify",
  "Actual authenticated Replit reservation/release protocol, pinned trust provenance and exact volume/tenant/dimension receipts are missing."),
 ("OWNER", "Guard Oracle", P+"guardCatalog.node.ts", "operationallyAccepted: false",
  "Exact operational G1-G10 guard approval/Oracle is not supplied; no trigger installed or unknown catalog treated as empty accepted inventory."),
 ("OWNER", "Runtime pin conflict", str(Path("attached_assets/Pasted--A40-21-MASTER-CONTINUOUS-EXECUTION-AND-CLOSURE-DIRECTI_1795432032481.txt")), "adde40d1b7dfa",
  "A40.21 specifies adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0; retained previously approved executable is 0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b. Explicit resolution required before qualification."),
 ("OWNER_LATER_GATED", "Unsupported semantics", P+"operationalMutationContract.node.ts", None,
  "D9A, Sequence A/B, Survivor, Restore and unsupported Close decisions remain distinct; U3/U4 are not activated."),
]
rows = []
for kind, area, source, needle, missing in blockers:
    lines = (ROOT/source).read_text().splitlines()
    line = next((i for i, text in enumerate(lines, 1) if needle and needle in text), None)
    assert needle is None or line is not None, (source, needle)
    rows.append(dict(kind=kind, area=area, source=source, line=line,
                     exactRemainingDependency=missing, closed=False))
table("remaining-blockers.csv", rows)
table("owner-input-packet.csv", [row for row in rows if row["kind"].startswith("OWNER")])
save("gate-states.json", dict(U1="CLOSED_INHERITED", U2="OPEN", U3="NOT_ACTIVATED",
     U4="NOT_ACTIVATED", officialClosedUnitProgress="25%", sourceComplete=False,
     changedNativeBuildVerified=True, changedPureSourceChecksVerified=True,
     productionTestVerified=False, UNIT_CLOSED=False, applicationAdmission="CLOSED",
     nativeMaterialization="REFUSED", capacityStatus="NOT_RESERVED", provider="UNKNOWN",
     accounting=dict(complete=False)))
save("source-hashes.json", inventory["files"])
save("continuity.json", dict(unit="U2", branch=ENTRY["branch"], HEAD=ENTRY["HEAD"],
     sourceSetSHA256=inventory["sourceSHA256"], completedSource=updates,
     remaining=rows, nextMandatoryAction="Continue incomplete U2 local source integration; no U3/U4 activation",
     resourceRuntimeState="No campaign runtime or actor launched; no provider capacity reserved"))
report = f"""# A40.21 technical report

## Status: source progress, NOT source completion or unit closure

U1 remains inherited CLOSED. U2 remains OPEN. U3/U4 remain NOT ACTIVATED.
Official closed-unit progress remains 25%. This delivery does not satisfy the
Owner's complete source/integration/qualification endpoint. Remaining **local**
implementation is explicitly listed, not misclassified as an external blocker.

SOURCE COMPLETE: no. Changed native BUILD VERIFIED: yes.
Changed pure source checks: verified, not production TEST VERIFIED.
Integrated U2 acceptance: not run, because U2 source is not complete/stable.
UNIT CLOSED: no. Application admission CLOSED; native materialization REFUSED;
capacity NOT_RESERVED; provider UNKNOWN; accounting.complete=false.

## Live source identity

Workspace: {ROOT}. Runtime metadata is recorded verbatim in entry.json.
Branch: {ENTRY['branch']}
HEAD: {ENTRY['HEAD']}
Tree: {ENTRY['tree']}
Index SHA256: {ENTRY['indexSHA256']}
Source-set SHA256: {inventory['sourceSHA256']}
Changed production paths: {len(production)}; total changed source/tooling paths: {len(changed)}.
The live HEAD descends from the historical supplied A40.20 checkpoint. No archive
was restored over live files. Entry working tree was clean; ending changes are
intentionally uncommitted. Git branch, HEAD, tree and index match entry exactly.

## Connected implementation

1. Guardian temp acquisition, observation and DELETE probes share canonical
   source-site resolution. A generated name alone is insufficient: exact
   registered slot/generation/category/epoch and held R39 obligation are checked.
   Reopens must match the actual SQLite file kind. No arbitrary named creation,
   parent/default fallback, MAIN/SHM ordinary DELETE or super-journal enabled.
2. Removed the unreachable legacy outer SHM grant path. Valid installed hosts
   already require the real shared callback; category-2 ordinary grants are
   prohibited. All four callbacks now exclusively reach the actual inner proxy.
   Retained host ABI callback fields are not relabelled live SHM authority.
3. SHM current-backing selection excludes closed descriptors without setting
   live=0 or erasing charges. A later WAL lifetime requires a distinct slot and
   independently admitted reservation. Generation/epoch/namespace, tickets,
   actor uncertainty and map/lock/pending/reference obligations gate retirement.
   This is NOT unverified slot reclamation. Provider/metadata release is missing.
4. Recovery shape checks reject duplicate reservations/generations/current
   backing and contradictory closed/active-reference/offer states. A403 v2,
   A418 legacy reader and v4 sideband layouts are preserved.
5. The same-engine Reader supports actual read-only MAIN with ATTACH=0, not a
   second attached database. It configures/readbacks native limits and installs
   a read-only authorizer before caller SQL. Native profile and actual VFS/SHM
   handle observations are exposed as bounded factual receipts, not credentials.
   Legacy capture/limit setters are not published on this direct-main profile.
6. The actual generated A29/A30 Worker source now calls authenticated Guardian
   registration, opens the real RO Guardian URI, loads exact immutable FD22,
   verifies the native profile and uses the real row consumer. It no longer
   opens a memory application database, ATTACHes Scratch, relaxes limits or
   reads a fictional SHM filename. The real builder embeds its just-built
   extension digest. Secondary-actor/session/FD custody and trusted admission
   are still unfinished: source generation alone is not a launched production
   Inspector. The Owner's throwBeforeOpening29 is preserved.
7. Historical registry provenance is lossless. The A40.19 archive actually
   contains a **1007-row union matrix and 965 current discoveries**. The supplied
   A40.20 archive contains a **1031-row union and 975 current discoveries**.
   These counts describe different sets, not 32 silently discarded candidates.
   The ending union has {reconciled['preservedUnionCount']} stable IDs,
   {reconciled['currentDiscoveryCount']} current discoveries and
   {reconciled['canonicalSites']} canonical IDs. Every historical row/source-hash
   variant is retained in resource-reconciliation.json. Complete semantic costs,
   multiplicity/overlap/destructors and whole-engine admission remain unproved.
   UNKNOWN is never zero or an accepted review.

## Checks and evidence

Four actual native components compiled with -Wall -Wextra -Werror. Exact
current-input records and raw stdout/stderr are included, with earlier failed
attempts retained and marked obsolete if inputs changed. Changed TypeScript
syntax/semantic checks and both actual Worker source constructions are included.
Two new pure-C regression executables exercised changed policy, authorizer,
query and SHM graph functions. They did not run Guardian's entry, initialize
SQLite, open databases, create backing, start actors or prove physical behavior.
Frozen layout sizes/offsets were compiled before/after and compared. The native
raw no-VFORK launcher was disassembled, not executed. git diff --check succeeded.
An actual same-engine integration error found by the new link check was fixed:
the native Inspector now disables C extension loading via the extension API's
db_config entry, not an unresolved global SQLite function. All four ending ELF
images are checked for forbidden undefined sqlite3_* symbols. This verifies the
link boundary, not N-API loading or runtime qualification.
No unchanged historical acceptance batches or unchanged UFFD/EPERM probes ran.

## Qualification identity conflict — unresolved

A40.21's executable SHA256 is
`adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0`.
The previously Owner-approved retained executable hashes
`0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`.
Neither a version label nor a near-match digest resolves this conflict.
The retained binary was used only as its previously approved static build tool
(compiler/source generation/TypeScript parsing), NOT for qualification.
No new Node artifact was downloaded or substituted. The exact support library
was hash/ELF checked with command-scoped LD_LIBRARY_PATH only.

## Remaining work and Owner input

remaining-blockers.csv gives exact current source locations and classifications.
construction-matrix.csv retains all 30 Owner rows and adds current source
dispositions; connected-paths.csv records the ending connected boundaries.
Inherited matrices remain explicitly OPEN with the final source identity; old
runtime receipts are not promoted. Complete physical guard/Inspector/Backup,
metadata, resource, ten-category and actor/startup composition are unfinished.
The full current catalog/guard/schema source is in the archive, not a made-up
approved Oracle packet. No operational Guard acceptance is claimed.

owner-input-packet.csv separates provider B03 trust/receipts, Guard Oracle,
runtime pin conflict and later-gated unresolved Owner semantics. Local
engineering still remains independently; external inputs are not offered as
the sole reason source construction is incomplete.

## Preservation

All tracked paths outside persistence/build tooling retain their exact hashes.
Protected Health V9/V2, Task8, schema declarations, migrations, APIs, mobile,
configuration/package/lockfiles and historical evidence are unchanged.
No commit/push/merge/rebase/reset/clean, Main promotion, deployment, migration,
API/application restart, network/provider/R2/live database access or integrated
unit acceptance occurred. No U3/U4 implementation was activated.
"""
(OUT / "A40.21_TECHNICAL_REPORT.md").write_text(report)
(OUT / "README.md").write_text(
    "# A40.21 source-and-change evidence\n\n"
    "This is an incomplete source-construction delivery, not U2 SOURCE COMPLETE "
    "or a closure package. Read A40.21_TECHNICAL_REPORT.md and remaining-blockers.csv.\n"
    "Actual source, complete diff, before-images/ABSENT markers, current-input "
    "build/focused-check logs, all historical resource provenance and matrices "
    "are included. No secrets, environment files or databases are packaged.\n")
archive_path = OUT / "RAHAL_P2.12_A40.21_SOURCE_AND_CHANGE_PACKAGE.zip"
assert not archive_path.exists()
with zipfile.ZipFile(OUT / "entry-source.zip") as before, \
     zipfile.ZipFile(archive_path, "x", zipfile.ZIP_DEFLATED) as archive:
    for name in sorted(inventory["files"]):
        archive.write(ROOT/name, "source/"+name)
    for name in sorted(changed):
        archive.write(ROOT/name, "changed-source/"+name)
        if changed[name]["kind"] == "ADDED":
            archive.writestr("before-images/"+name+".ABSENT", "ABSENT AT ENTRY\n")
        else:
            archive.writestr("before-images/"+name, before.read(name))
    for path in sorted(OUT.rglob("*")):
        relative = path.relative_to(OUT)
        if not path.is_file() or relative.parts[0] in ("entry-layout",) or path in (
                archive_path, OUT/"entry-source.zip"):
            continue
        archive.write(path, "evidence/"+str(relative))
    directive = "attached_assets/Pasted--A40-21-MASTER-CONTINUOUS-EXECUTION-AND-CLOSURE-DIRECTI_1795432032481.txt"
    archive.write(ROOT/directive, "owner-input/"+Path(directive).name)
    sums = []
    for name in sorted(archive.namelist()):
        sums.append(sha(archive.read(name))+"  "+name)
    archive.writestr("SHA256SUMS.txt", "\n".join(sums)+"\n")
with zipfile.ZipFile(archive_path) as archive:
    assert archive.testzip() is None
    for line in archive.read("SHA256SUMS.txt").decode().splitlines():
        digest, name = line.split("  ", 1)
        assert sha(archive.read(name)) == digest
receipt = dict(path=str(archive_path.relative_to(ROOT)), bytes=archive_path.stat().st_size,
               SHA256=sha(archive_path.read_bytes()), ZIPIntegrity=True,
               productionFiles=len(production), changedFiles=len(changed),
               sourceSetSHA256=inventory["sourceSHA256"], U2="OPEN", sourceComplete=False)
save("delivery-receipt.json", receipt)
print(json.dumps(receipt, indent=2))
