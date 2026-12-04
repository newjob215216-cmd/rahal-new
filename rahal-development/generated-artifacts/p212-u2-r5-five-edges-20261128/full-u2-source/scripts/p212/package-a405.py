"""A405 complete source/diff and retained evidence package, never gate closure.
No installs, runtime probes, services, DB operations or Git state mutation.
"""
import csv
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import zipfile

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "generated-artifacts/p212-a405"
QUAL = (ROOT / sys.argv[1]).resolve()
assert QUAL.is_relative_to(BASE) and (QUAL / "receipt.json").is_file()
OUT = BASE / ("delivery-" + str(time.time_ns()))
OUT.mkdir(parents=True, exist_ok=False)
ENV = {"PATH": os.environ["PATH"], "LANG": "C", "LC_ALL": "C", "TERM": "dumb",
       "GIT_OPTIONAL_LOCKS": "0", "GIT_PAGER": "cat", "PAGER": "cat"}
commands = []

def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def write(name, obj):
    p = OUT / name
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(obj if isinstance(obj, str) else json.dumps(obj, indent=2) + "\n")

def git(*args):
    start = time.time_ns()
    p = subprocess.run(["git", "--no-pager", *args], cwd=ROOT, env=ENV,
                       text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    commands.append({"command": ["git", "--no-pager", *args], "startNS": start,
                     "endNS": time.time_ns(), "exitCode": p.returncode,
                     "stdout": p.stdout, "stderr": p.stderr})
    assert p.returncode in (0, 1) and not p.stderr
    return p.stdout

def table(name, rows):
    assert rows
    stream = io.StringIO()
    writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
    writer.writeheader()
    writer.writerows(rows)
    write(name, stream.getvalue())

def identity():
    files = {}
    for base in ["artifacts/rahal/lib/rawEvidence", "scripts/p212"]:
        for p in sorted((ROOT / base).rglob("*")):
            if (p.is_file() and not p.is_symlink() and "native-artifacts" not in p.parts
                and "node_modules" not in p.parts and p.suffix in [".ts", ".mjs", ".c", ".h", ".py"]):
                files[str(p.relative_to(ROOT))] = sha(p)
    for name in ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
                 "artifacts/rahal/package.json", "artifacts/api-server/package.json",
                 "scripts/post-merge.sh", "scripts/post-merge.test.mjs"]:
        files[name] = sha(ROOT / name)
    files = dict(sorted(files.items()))
    digest = hashlib.sha256("".join(p + "\0" + h + "\n" for p, h in files.items()).encode()).hexdigest()
    return {"sha256": digest, "files": files}

baseline = json.loads(next(BASE.glob("baseline-*/receipt.json")).read_text())
receipt = json.loads((QUAL / "receipt.json").read_text())
assert not receipt["error"] and receipt["sourceStable"]
source = identity()
assert source["sha256"] == receipt["source"]["sha256"]
assert git("rev-parse", "HEAD").strip() == baseline["HEAD"]
assert git("branch", "--show-current").strip() == baseline["branch"]
assert not git("diff", "--cached", "--name-status")
git("diff", "--check")
preservation = {}
retained = {}
for kind in ["protected", "health", "historical", "a403"]:
    p = ROOT / "generated-artifacts/p212-a404/baseline" / (kind + "-preservation.json")
    rows = json.loads(p.read_text())
    assert all(sha(ROOT / r["path"]) == r["expected"] for r in rows), kind
    preservation[kind] = {"count": len(rows), "allExact": True}
    retained["preservation/" + p.name] = p
write("preservation.json", preservation)
changed = [{"status": row.split("\t")[0], "path": row.split("\t")[1]}
           for row in git("diff", "--name-status", "--no-renames").splitlines()]
changed += [{"status": "A", "path": name} for name in
            git("ls-files", "--others", "--exclude-standard").splitlines()]
changed.sort(key=lambda row: row["path"])
assert changed and all(r["path"].startswith(("artifacts/rahal/lib/rawEvidence/persistence/",
                                           "scripts/p212/")) for r in changed)
assert all(not r["path"].endswith((".json", ".yaml", ".toml")) for r in changed)
diff = git("diff", "--full-index", "--binary", "--no-ext-diff")
for r in changed:
    if r["status"] == "A":
        diff += git("diff", "--no-index", "--full-index", "--binary", "--", "/dev/null", r["path"])
    r["sha256"] = sha(ROOT / r["path"])
    r["bytes"] = (ROOT / r["path"]).stat().st_size
write("full-unified.diff", diff)
write("changed-files.json", changed)
write("exact-name-status.txt", git("diff", "--name-status"))
write("tracked-diff-stat.txt", git("diff", "--stat"))
write("source-manifest.json", source)
write("identity.json", {"baseline": baseline, "finalSource": source, "branch": baseline["branch"],
      "HEAD": baseline["HEAD"], "parentChain": git("rev-list", "--parents", "HEAD"),
      "workingTree": git("status", "--porcelain=v1", "--untracked-files=all"),
      "workingTreeClean": False, "uncommittedChangesIntentionallyRetained": True})

native = [json.loads(line) for line in (QUAL / "new-native-tests.log").read_text().splitlines()
          if line.startswith("{")]
sizes = next(r for r in native if r["event"] == "a405-focused-native")
live = json.loads((QUAL / "inventory/inventory.json").read_text())
original = json.loads((ROOT / "generated-artifacts/p212-a403/focused-1795313991149439096"
                      "/inventory/original-839-dispositions.json").read_text())
ids = {s["site"] for s in live["sites"]}
assert len(original) == 839
for row in original:
    row["currentSitePresent"] = row["site"] in ids
    row["liveFileSHA256"] = source["files"].get(row["file"])
    row["acceptedResourceDisposition"] = False
    row["semanticReviewStatus"] = "OPEN"
    row["noteA405"] = "No generic entry-refusal is promoted to per-site semantic review."
write("original-839-current-dispositions.json", original)
write("current-allocation-sites.json", live["sites"])
write("allocation-review-summary.json", {"originalSites": 839, "currentSites": len(live["sites"]),
      "originalSemanticReviewComplete": False, "acceptedFiniteResourceDispositions": 0,
      "sourceChanges": ["Reader sqlite3_malloc64 replaced by one atomic fixed workspace",
                        "VFS native slots capped at 16, no heap fallback",
                        "physical-object pool capped at 64",
                        "COW region arrays 256 each and event retention capped at 64"],
      "implicitSQLiteNodeLibcKernelMetadataBounds": "UNKNOWN"})
r3 = []
for term in live["bindings"]:
    for phase in ["bootstrap", "load", "copy", "inspect", "transfer", "compare", "recover", "terminate"]:
        r3.append({"term": term["id"], "phase": phase, "source": term["path"],
                   "sourceSHA256": source["files"][term["path"]],
                   "knownPayloadHintBytes": sizes["bootstrapWithPoolBytes"] if term["id"] == "GuardianJournal39" else "UNKNOWN",
                   "metadataMaximum": "UNKNOWN", "instancesWholeEngine": "UNKNOWN",
                   "actorRetainers": "UNKNOWN", "phaseOverlap": "UNKNOWN",
                   "wholeEngineMaximum": "UNKNOWN", "finite": False, "accountingComplete": False,
                   "enforcement": "production_manifest40 inventoryComplete=0/fixedEvidence=0; admission refused"})
assert len(r3) == 200
table("r3-25-by-8.csv", r3)
P = "artifacts/rahal/lib/rawEvidence/persistence/"
rows = []
for category, producer, change, blocker in [
    ("MAIN", "localStorageA40.node.h", "canonical site before create/release; VFS open/write/truncate/sync paths",
     "VFS native Guardian host and exact main-connection selection OPEN"),
    ("WAL", "guardianVfsA405.node.h", "fixed WAL leaf/type, pre-effect callback before open/write/truncate/delete",
     "real reservation transport and file-backed WAL qualification OPEN"),
    ("SHM", "guardianVfsA405.node.h", "distinct SHM category; map/lock/barrier/unmap methods; no xFetch mapping",
     "actual shared-memory reference closure and Guardian transport OPEN"),
    ("SQLITE_TEMP", "guardianVfsA405.node.h", "fixed rollback-journal leaf; anonymous/temp/super-journal routes refused",
     "useful-workflow reachability/production qualification OPEN"),
    ("WORKER_FILES", "storageSitesA403.node.h", "no native caller-authorized path; no VFS escape",
     "actual Worker migration and semantic reachability proof OPEN"),
    ("SCRATCH", "inspectionGuardianA27.node.c", "actual creation remains journal/provider-gated; real pin enters native pool",
     "authenticated complete metadata reservation and positive lifecycle OPEN"),
    ("REGISTRY", "bootstrapJournalA403.node.h", "retained embedded fixed journal region; no new record ABI",
     "complete metadata/provider/all-reference lifecycle OPEN"),
    ("CLEANUP_JOURNAL", "inspectionGuardianA27.node.c", "actual provisioned pair enters bounded native pool",
     "pre-provision metadata callback and full positive reservation OPEN"),
    ("RECOVERY", "bootstrapJournalA403.node.h", "retained torn-state quarantine; no historical format rewrite",
     "full actual-owner recovery/release qualification OPEN"),
    ("OTHER", "storageSitesA403.node.h", "unsupported canonical site remains refused",
     "semantic inventory/reachability proof OPEN")]:
    rows.append({"category": category, "source": P + producer, "sourceSHA256": source["files"][P + producer],
                 "implementation": change, "remaining": blocker, "localReservation": "UNKNOWN",
                 "providerReservation": "UNKNOWN", "providerRelease": "UNKNOWN",
                 "allReferenceClosure": "UNKNOWN", "status": "OPEN"})
table("r5-production-call-map.csv", rows)
table("runtime-mapping-cow.csv", [
    {"area": area, "source": P + file, "sourceSHA256": source["files"][P + file],
     "implementation": change, "status": "OPEN", "remaining": remaining}
    for area, file, change, remaining in [
        ("Owner", "inspectionLeaseA27.node.c", "native source/category/path and exact paired ranges on actual copy/allocation packets", "bounded complete useful Owner profile"),
        ("Guardian", "inspectionGuardianA27.node.c", "actual journal/Scratch pool retention; malformed/failed/short operation quarantine", "complete native reserve/verify metadata authority"),
        ("Broker", "runtimeBootstrapA40.node.h", "retained five-slot bootstrap, not falsely promoted", "production whole-actor migration"),
        ("Worker", "catalogReaderA28.node.c", "single fixed reader; permanent same-engine VFS DSO lifetime", "production bounded Worker/loader integration"),
        ("Inherited descriptors", "descriptorLineageA29.node.h", "retained causal ledger unchanged", "all actual actor initial OFD origins"),
        ("Loader", "runtimeActorA40.node.c", "real addon links device helper and loads under approved runtime", "complete immutable preload/Worker/DSO graph"),
        ("DSO / mapping", "kernelMappingA402.node.h", "no device normalization or backing-identity waiver", "exact backing mismatch remains UNKNOWN"),
        ("Memory COW", "cowObserverA40.node.h", "device route; bounded events; invalidation/quarantine and one-close cleanup", "device open ENOENT; actual event/child-mm correlation UNKNOWN"),
        ("Provider disk COW", "providerReservationA40.node.h", "no fabricated endpoint, key or receipt", "real authenticated reservation/release contract UNKNOWN")]])
prior = ROOT / "generated-artifacts/p212-a404/hard-blocker-delivery/A404-hard-blocker-source-and-evidence.zip"
assert sha(prior) == "7052fb9b04a0b1c34c7d7d32c288e9b51effec0869643b764b5c1e1ec8e47f3f"
retained["historical/A404-hard-blocker-source-and-evidence.zip"] = prior
retained["historical/A404-support-request-not-submitted.md"] = ROOT / "generated-artifacts/p212-a404/hard-blocker-delivery/support-request.md"
for name in ["retained-a40-catalog-object-matrix.csv", "retained-a40-catalog-foreign-key-matrix.csv"]:
    retained["catalog/" + name] = ROOT / "generated-artifacts/p212-a404/hard-blocker-delivery/retained-A403" / name
for p in sorted((ROOT / "attached_assets").glob("*17953185352*")):
    retained["owner-handoff/" + p.name] = p
for p in sorted(BASE.glob("focused-*/**/*")):
    if p.is_file():
        retained["qualification/" + str(p.relative_to(BASE))] = p
retained["baseline/receipt.json"] = next(BASE.glob("baseline-*/receipt.json"))
write("retained-file-hashes.json", {name: {"sha256": sha(p), "bytes": p.stat().st_size}
                                  for name, p in retained.items()})
write("status.json", {**receipt["gates"], "P2.12": "OPEN", "U2SourceComplete": False,
      "fullIntegratedAcceptanceExecuted": False, "supportRequestSubmittedByAgent": False,
      "remainingSource": ["complete metadata pool pre-reservation and reserve/verify callbacks",
                          "VFS Guardian authority transport and production connection selection",
                          "all ten R5 positive create/copy/recovery/cleanup lifecycles",
                          "839-site semantic finite-bound review and whole-engine R3",
                          "bounded actual Owner/Inspector and all actor/loader/mapping routes"]})
write("adoption.json", {"suppliedHeaderSHA256": sha(ROOT / P / "cowUffdDeviceA405.node.h"),
      "suppliedHeaderExact": sha(ROOT / P / "cowUffdDeviceA405.node.h") ==
      sha(ROOT / "attached_assets/cowUffdDeviceA405.node_1795318535272.h"),
      "missingHandoffCFile": True, "implementation": "RAHAL-owned, not the absent handoff .c digest",
      "upstreamImplementationCopied": False, "references": [
          "https://www.kernel.org/doc/html/latest/admin-guide/mm/userfaultfd.html",
          "https://www.sqlite.org/c3ref/vfs.html",
          "https://www.sqlite.org/c3ref/io_methods.html",
          "https://www.sqlite.org/loadext.html"],
      "interpretation": "Public API contracts translated into original source; no floating upstream source imported"})
directive = ROOT / "attached_assets/RAHAL_P2.12_A40.4_MASTER_END_TO_END_CLOSURE_DIRECTIVE_1795318535273.md"
unit = None
crosswalk = []
for number, text in enumerate(directive.read_text().splitlines(), 1):
    if text.startswith("## 4."):
        unit = "U2"
    elif text.startswith("## 5."):
        unit = "U3"
    elif text.startswith("## 6."):
        unit = "U4"
    elif text.startswith("## 7."):
        unit = None
    if unit and text.strip():
        files = []
        for keywords, names in [
            (["cow", "userfaultfd", "pagemap"], ["cowObserverA40.node.h", "cowUffdDeviceA405.node.c"]),
            (["metadata", "reserve", "storage", "r5"], ["localStorageA40.node.h", "localPoolA405.node.h", "providerReservationA40.node.h"]),
            (["vfs", "sqlite"], ["guardianVfsA405.node.h", "catalogReaderA28.node.c"]),
            (["r3", "allocation", "resource", "bound"], ["sourcePolicyA40.node.h", "resourceEnvelopeA40.node.h"]),
            (["actor", "loader", "descriptor", "mapping"], ["runtimeActorA40.node.c", "runtimeTraceA28.node.c"]),
            (["journal", "scratch", "recovery"], ["bootstrapJournalA403.node.h", "inspectionGuardianA27.node.c"])]:
            if unit == "U2" and any(k in text.lower() for k in keywords):
                files.extend(names)
        crosswalk.append({"unit": unit, "directiveLine": number, "requirement": text,
                          "status": "OPEN" if unit == "U2" else "NOT ACTIVATED",
                          "candidateSourceNotCompletionProof": [
                              {"path": P + name, "sha256": source["files"][P + name]}
                              for name in sorted(set(files))],
                          "evidence": "focused receipts/matrices only; not final acceptance" if unit == "U2"
                          else "predecessor unit not closed; no implementation authorized yet"})
write("requirement-source-evidence-crosswalk.json", crosswalk)
write("report.md", f"""# A40.5 source implementation — U2 OPEN

Non-empty production source diff: **{len(changed)} changed/new files**.
Baseline source `{baseline['source']['sha256']}`.
Final source `{source['sha256']}`; `{baseline['branch']}` at `{baseline['HEAD']}` preserved.

## Implemented and focused checked
- Exact supplied UFFD header; new RAHAL-owned .c implementation because the handoff .c was absent.
- Device-only UFFD creation, required-feature negotiation, bounded WP registration and once-only owned-FD cleanup.
- Existing observer now uses device creation, bounded event retention, fork/remap/unmap/remove invalidation and quarantine.
- One actual new device attempt returned **ENOENT (2)**. No repeated denied syscall or second device attempt.
- Real Guardian/Owner copy/allocation packets now bind canonical category/path, offsets and exact entry/exit ranges.
- Failed, short, mismatched or overflowing transitions retain intent/charges and quarantine.
- Actual journal/Scratch pins enter a 64-slot native object pool. This is NOT complete metadata reservation.
- One atomic catalog-reader workspace replaces reader heap allocation; competing/repeated loads refuse.
- Same-engine VFS wrapper covers open/write/truncate/sync/delete, locking, SHM methods and bounded file slots.
- Raw parent-file/VFS pointers, arbitrary file-control paths, anonymous temporary files and xFetch mappings refuse.
- VFS registration uses the actual SQLite extension API table, no second SQLite library/engine/connection.
- The registered VFS image is process-resident using SQLite's permanent-load contract; it is not falsely freed at Database close.
- Actual pinned Node addon loading and pinned SQLite 3.54.0/Source-ID reader loading used disposable file-backed fixtures.

## Explicitly unfinished
The private VFS Guardian host is not installed and the actual production connection is not yet selected through it.
Selecting the wrapper without that authority refuses; this is not successful R5 workflow qualification.
The physical-object pool does not reserve future filesystem metadata or replace missing reserve/verify callbacks.
All 839 original sites remain semantically OPEN; fixed new arenas do not supply Node/V8/SQLite/libc/kernel maxima.
All ten categories still require positive production lifecycle and real local/provider reference-closure evidence.
Actual Owner/Broker/Worker/loader/OFD/mapping integration and memory-COW proof remain OPEN.
The retained mapping mismatch remains refused. No library device normalization was introduced.
Real external provider reservation/release stays UNKNOWN; no client, key, receipt or local-to-remote equivalence was fabricated.

## Evidence boundaries
Focused results are not mandatory integrated acceptance or unit closure.
U1 UNIT CLOSED; U2 OPEN; U3/U4 NOT ACTIVATED.
applicationAdmission=CLOSED; nativeMaterialization=REFUSED; capacityStatus=NOT_RESERVED; accounting.complete=false.
The first focused receipt binds its own earlier exact source; the latest receipt binds the final source above.
The earlier device result is retained, not rerun. Synthetic C event/VFS fixtures test component transitions only,
not real kernel events, provider receipts, useful production workflows or acceptance.
R3/R5/runtime matrices are populated with current source hashes and explicit remaining obligations.
Catalog matrices are historical evidence, retained byte-for-byte, not new acceptance.

## Preservation
All 4,256 protected files, 113 Health pins, 8,293 historical files and 103 A403 retained files matched.
Current source edits are intentionally uncommitted; the working tree is not clean.
No commit/push/history mutation, configuration/dependency/env change, restart, deployment, migration,
Main promotion, live database/R2 access, cgroup or host-policy change occurred.
Prepared support material is retained, not represented as submitted.

The full unified diff includes every untracked new source file as well as tracked modifications.
The ZIP includes the complete current source set, both focused input snapshots/receipts/logs/builds,
Owner handoff, populated matrices, manifests and the exact historical A404 archive.
This delivery is actual source progress, **not completion of the requested end-to-end implementation**.
""")
write("packaging-commands.json", commands)
payload = {**{p: (ROOT / p).read_bytes() for p in source["files"]},
           **{r["path"]: (ROOT / r["path"]).read_bytes() for r in changed},
           **{name: p.read_bytes() for name, p in retained.items()},
           **{"evidence/" + p.name: p.read_bytes() for p in OUT.iterdir() if p.is_file()}}
manifest = {name: {"sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data)}
            for name, data in sorted(payload.items())}
payload["MANIFEST.json"] = (json.dumps(manifest, indent=2) + "\n").encode()

def archive():
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for name, data in sorted(payload.items()):
            info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            z.writestr(info, data)
    return out.getvalue()

data = archive()
digest = hashlib.sha256(data).hexdigest()
assert hashlib.sha256(archive()).hexdigest() == digest
with zipfile.ZipFile(io.BytesIO(data)) as z:
    assert z.testzip() is None
    assert len(z.namelist()) == len(payload)
    for name, record in manifest.items():
        assert hashlib.sha256(z.read(name)).hexdigest() == record["sha256"]
zip_path = OUT / "A405-complete-source-and-evidence.zip"
zip_path.write_bytes(data)
assert sha(zip_path) == digest
external = subprocess.check_output(["sha256sum", str(zip_path)], env=ENV, text=True).split()[0]
assert external == digest
assert subprocess.run(["unzip", "-tqq", str(zip_path)], env=ENV).returncode == 0
assert identity() == source and git("rev-parse", "HEAD").strip() == baseline["HEAD"]
write("packaging-verification.json", {"sha256": digest, "sha256sum": external, "bytes": len(data),
      "payloads": len(manifest), "deterministicRebuildExact": True, "zipCRCVerified": True,
      "everyPayloadHashVerified": True, "sourceAndHEADStable": True, "U2": "OPEN"})
print(json.dumps({"output": str(OUT.relative_to(ROOT)), "archive": str(zip_path.relative_to(ROOT)),
                  "sha256": digest, "bytes": len(data), "changedFiles": len(changed)}))
