"""Reproducible evidence reduction, integrity verification and delivery.
No database connection, native experiment or process termination is performed.
"""
import collections
import hashlib
import json
import os
import pathlib
import re
import subprocess
import sys
import zipfile

P = pathlib.Path(__file__).resolve().parent
OUT = P / "native-artifacts/a26"
WORKSPACE = P.parents[4]
CASES = ("normal", "nonzero", "timeout", "truncated", "trailing", "oom",
         "supervisor-oom", "lost-supervisor", "writer-contention", "enospc")


def sha(path):
    h = hashlib.sha256()
    with pathlib.Path(path).open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def load(path):
    return json.loads(pathlib.Path(path).read_text())


def save(name, data):
    (OUT / name).write_text(json.dumps(data, indent=2) + "\n")


def inventory():
    rows = [json.loads(line) for line in (OUT / "normal-syscalls.ndjson").read_text().splitlines()]
    maps = [r for r in rows if r["event"] == "mmap"]
    bindings = collections.defaultdict(list)
    for r in maps:
        key = (r["tid"], r.get("fdDevice"), r.get("fdInode"), r.get("sha256"))
        bindings[key].append(r)
    images = []
    for key, records in bindings.items():
        first = records[0]
        images.append({"tid": key[0], "fdDevice": key[1], "fdInode": key[2], "sha256": key[3],
                       "name": first.get("backingName"), "bytes": first.get("fileBytes"),
                       "pageRounded": (first["fileBytes"] + 4095) // 4096 * 4096 if "fileBytes" in first else None,
                       "seals": first.get("seals"), "records": [r["sequence"] for r in records],
                       "allMmapExact": all(r["exact"] for r in records if not r["failed"]),
                       "vmaIdentities": sorted(set((r.get("vmaDevice"), r.get("vmaInode")) for r in records), key=repr),
                       "elfLoadSegments": first.get("loadSegments"), "simultaneousExtentClaim": False})
    # These later pathname metadata records are explicitly NOT identity proofs.
    manifest = load(OUT / "build/manifest.json")
    actual = load(OUT / "normal.json")
    snapshot_maps = {"owner": actual["ownerStart"]["maps"],
                     "supervisor": actual["result"]["report"]["attribution"]["supervisor"]["maps"],
                     "worker": actual["result"]["report"]["attribution"]["worker"]["maps"]}
    paths = set()
    for text in snapshot_maps.values():
        for line in text.splitlines():
            parts = line.split(maxsplit=5)
            if len(parts) == 6 and parts[5].startswith("/") and "(deleted)" not in parts[5]:
                paths.add(parts[5])
    paths.update(r.get("backingName", "") for r in maps if r.get("backingName", "").startswith("/") and "(deleted)" not in r.get("backingName", ""))
    metadata = []
    for path in sorted(paths):
        try:
            stat = os.stat(path)
            notes = subprocess.run(["readelf", "-n", path], capture_output=True, text=True).stdout
            dynamic = subprocess.run(["readelf", "-d", path], capture_output=True, text=True).stdout
            program = subprocess.run(["readelf", "-l", path], capture_output=True, text=True).stdout
            match = re.search(r"Build ID:\s*(\w+)", notes)
            metadata.append({"path": path, "canonical": os.path.realpath(path), "sha256": sha(path),
                             "bytes": stat.st_size, "pageRounded": (stat.st_size + 4095) // 4096 * 4096,
                             "pathDevice": "%x:%x" % (os.major(stat.st_dev), os.minor(stat.st_dev)), "pathInode": stat.st_ino,
                             "elfBuildId": match.group(1) if match else None,
                             "needed": re.findall(r"\(NEEDED\).*?\[(.*?)\]", dynamic),
                             "interpreter": re.findall(r"Requesting program interpreter: (.*?)\]", program),
                             "mappingIdentityProof": False})
        except OSError as e:
            metadata.append({"path": path, "error": str(e), "mappingIdentityProof": False})
    runtime = {"stage": "A26_ACTUAL_A24_SYSCALL_MAPPING_EVIDENCE", "bridgeMmapCount": len(maps),
               "exactMmapCount": sum(r["exact"] for r in maps),
               "unmatchedMmapCount": sum(not r["exact"] and not r["failed"] for r in maps),
               "images": images, "pathnameMetadataOnly": metadata, "snapshotMaps": snapshot_maps,
               "execEvents": [r for r in rows if r["event"] == "exec"],
               "knownFileCoverageComplete": False, "immutableRuntimeClosure": False,
               "unmatchedClasses": ["recorded same-inode/different-device file-backed mmap",
                                    "kernel exec-loaded executable and ELF interpreter segments",
                                    "inherited mappings without complete descriptor lifetime replay",
                                    "concurrent fd-table mutation not globally serialized",
                                    "native observer dependency/charge closure outside the candidate runtime root"],
               "retainedA24ArtifactHashes": manifest["artifacts"]}
    save("runtime-closure-manifest.json", runtime)
    io = [r for r in rows if r["event"] in ("ownerIOBefore", "ownerIOAfter")]
    save("copy-cache-writeback.json", {"records": io,
         "positionalWriteHighWater": max((r["requestedBytes"] for r in io if r["event"] == "ownerIOBefore" and r["syscall"] == 18), default=0),
         "sourceRoot": actual["sourceRoot"], "allScratchExtentsBeforeFirstCopy": "retained owner control flow plus fallocate/pwrite order",
         "caveat": "syscall-boundary samples, not a continuous maximum of dirty/writeback or a complete reservation ledger"})
    tests = []
    for name in CASES:
        outer = load(OUT / (name + "-outer.json"))
        assert outer["code"] == 0 and outer["removed"] and not outer["timeout"], name
        r = load(OUT / (name + ".json"))
        assert r["sourceUnchanged"] and r["exclusiveReacquired"]
        if name not in ("normal", "writer-contention", "enospc"):
            assert "result" not in r and r["refusal"]["audit"]["stdout"] == ""
        tests.append({"case": name, "executedRunnerCode": outer["code"], "outerRemoved": outer["removed"],
                      "classification": "ACTUAL_BASELINE_MATCH" if name in ("normal", "writer-contention") else
                      "ACTUAL_NAPI_RESERVATION_REFUSAL_AND_SEPARATE_SUCCESSFUL_RECOVERY" if name == "enospc" else "ACTUAL_EXPECTED_REFUSAL",
                      "sourceUnchanged": True, "exclusiveReacquired": True, "rootPeak": outer["root"]["memory.peak"].strip()})
    save("focused-results.json", {"cases": tests, "notComprehensiveU2": True,
         "notExecuted": ["work aggregate OOM", "root OOM", "owner termination", "guardian termination", "source MAIN replacement",
                         "source WAL replacement", "journal appearance/change", "contention during copy",
                         "contention after Worker close before native release", "Scratch cleanup failure",
                         "source revalidation failure", "native descriptor close failure"],
         "R4": "REFUSED", "fullA26Acceptance": "NOT_COMPLETE"})
    print(json.dumps({k: runtime[k] for k in ("bridgeMmapCount", "exactMmapCount", "unmatchedMmapCount", "immutableRuntimeClosure")}))


def verify():
    entry = load(OUT / "entry.json")
    checked = {}
    for name, expected in entry["checks"].items():
        if not name.startswith("historicalA23:"):
            actual = sha(name)
            assert actual == expected, name
            checked[name] = actual
    historical = load(P / "native-artifacts/a24/receipts/reconciliation.json")
    a21 = 0
    for item in historical["A21A22Checks"]:
        if item["scope"] == "A21 retained current":
            assert sha(P / item["name"]) == item["expected"]
            a21 += 1
    for name, expected in historical["A23PreservedProducts"].items():
        assert sha(P / "native-artifacts/a23" / name) == expected
    for name, expected in historical["A23OriginalSources"].items():
        data = subprocess.check_output(["git", "show", "37e3c9addf38a12d57ef660c63b1acfe60b7fc39:" + name], cwd=WORKSPACE)
        assert hashlib.sha256(data).hexdigest() == expected
    for edition in ("a24", "a25"):
        path = P / ("native-artifacts/%s/u2-%s-report-and-evidence.zip" % (edition, edition))
        assert sha(path) == entry["archives"][edition]["sha256"]
        with zipfile.ZipFile(path) as z:
            assert z.testzip() is None
            m = json.loads(z.read("delivery-manifest.json"))
            for name, expected in m["files"].items():
                assert hashlib.sha256(z.read(name)).hexdigest() == expected["sha256"]
                if edition == "a25":
                    local = (P / "native-artifacts/a25" / name.removeprefix("evidence/")) if name.startswith("evidence/") else P / pathlib.Path(name).name
                    assert local.is_file() and sha(local) == expected["sha256"], str(local)
    protected = subprocess.run(["sha256sum", "--check", "--quiet", "generated-artifacts/u2-a11-receipts/protected.sha256"],
                               cwd=WORKSPACE, capture_output=True, text=True)
    (OUT / "protected-exit.txt").write_text(protected.stdout + protected.stderr)
    assert protected.returncode == 0
    def git(*args):
        return subprocess.check_output(["git", *args], cwd=WORKSPACE, text=True).strip()
    assert git("rev-parse", "main") == entry["git"]["main"]
    source_hashes = {f.name: sha(f) for f in P.glob("*A26.node.*") if f.is_file()}
    report = P / "u2-a26-build-report.md"
    if report.exists():
        assert len(re.findall(r"^## \d+\.", report.read_text(), flags=re.M)) == 20
        source_hashes[report.name] = sha(report)
    remaining = sorted(str(x) for x in pathlib.Path("/sys/fs/cgroup/user.slice/shell.slice").glob("rahal-a26-*"))
    assert not remaining
    save("exit-verification.json", {"git": {"branch": git("branch", "--show-current"), "head": git("rev-parse", "HEAD"),
         "tree": git("rev-parse", "HEAD^{tree}"), "main": git("rev-parse", "main"), "workingTree": git("status", "--short")},
         "retainedFileHashes": checked, "a26SourceHashes": source_hashes, "protectedPaths": 4270,
         "A21RetainedSources": a21, "A23RetainedProducts": len(historical["A23PreservedProducts"]),
         "A23HistoricalSources": len(historical["A23OriginalSources"]),
         "protectedCommandExit": protected.returncode, "remainingA26Groups": remaining, "fullA26Acceptance": "NOT_COMPLETE"})
    print(json.dumps({"verifiedRetainedFiles": len(checked), "protectedPaths": 4270, "remainingA26Groups": remaining}))


def package():
    archive = OUT / "u2-a26-report-and-evidence.zip"
    payloads = {}
    for f in P.glob("*A26.node.*"):
        if f.is_file():
            payloads["sources/" + f.name] = f
    payloads["u2-a26-build-report.md"] = P / "u2-a26-build-report.md"
    for f in OUT.rglob("*"):
        if f.is_file() and f.name not in ("u2-a26-report-and-evidence.zip", "delivery-manifest.json", "delivery.json"):
            payloads["evidence/" + str(f.relative_to(OUT))] = f
    manifest = {"scope": "A26 actual-path partial implementation; full qualification NOT COMPLETE",
                "files": {n: {"bytes": f.stat().st_size, "sha256": sha(f)} for n, f in sorted(payloads.items())},
                "gates": {"R3": "OPEN", "R4": "REFUSED / NOT COMPLETE", "R5": "OPEN", "U2": "OPEN",
                          "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED", "capacityStatus": "NOT_RESERVED",
                          "accounting.complete": False, "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED"},
                "runtimeBinariesExcluded": "Retained approved Node/SQLite and external DSOs referenced by exact hashes, not duplicated",
                "protectedTask": "Health Task #8 unchanged"}
    save("delivery-manifest.json", manifest)
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name, path in sorted(payloads.items()):
            z.write(path, name)
        z.write(OUT / "delivery-manifest.json", "delivery-manifest.json")
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        for name, expected in manifest["files"].items():
            data = z.read(name)
            assert hashlib.sha256(data).hexdigest() == expected["sha256"] and len(data) == expected["bytes"]
        entries = len(z.namelist())
    delivery = {"zip": str(archive.relative_to(WORKSPACE)), "bytes": archive.stat().st_size,
                "entries": entries, "sha256": sha(archive), "CRCVerified": True,
                "allManifestedHashesVerified": True, "fullA26Acceptance": "NOT_COMPLETE"}
    save("delivery.json", delivery)
    print(json.dumps(delivery))


if __name__ == "__main__":
    {"inventory": inventory, "verify": verify, "package": package}[sys.argv[1]]()
