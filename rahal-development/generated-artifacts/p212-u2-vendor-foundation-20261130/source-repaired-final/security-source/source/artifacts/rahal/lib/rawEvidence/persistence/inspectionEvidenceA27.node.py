"""Read-only retained-evidence reconciliation. Outputs only into A27."""
import hashlib
import json
import pathlib
import subprocess
import sys
import zipfile

P = pathlib.Path(__file__).resolve().parent
OUT = P / "native-artifacts/a27"
ROOT = P.parents[4]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def file_sha(path):
    h = hashlib.sha256()
    with pathlib.Path(path).open("rb") as f:
        for b in iter(lambda: f.read(65536), b""):
            h.update(b)
    return h.hexdigest()


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def entry():
    OUT.mkdir(exist_ok=True, mode=0o700)
    result = {"git": {"branch": git("branch", "--show-current"), "head": git("rev-parse", "HEAD"),
                      "tree": git("rev-parse", "HEAD^{tree}"), "main": git("rev-parse", "main"),
                      "workingTree": git("status", "--short")},
              "archives": {}, "retainedHashes": {}}
    for edition, expected in [
        ("a26", "1be3ed4d5b9227f59cf6f7f907ac21ffb7e76622f1120df30e27aebca31dd563"),
        ("a25", "f4b1b3fca092ff0fc3f44011c21e19ac58f72f54069e81f6ce570c65d507bce4"),
        ("a24", "1e98e93e8e11c7b2ee63064815a2f3ff680f3fdcf12392ffc0da5faa1c059cfb")]:
        archive = P / f"native-artifacts/{edition}/u2-{edition}-report-and-evidence.zip"
        assert file_sha(archive) == expected
        with zipfile.ZipFile(archive) as z:
            assert z.testzip() is None
            manifest = json.loads(z.read("delivery-manifest.json"))
            for name, item in manifest["files"].items():
                data = z.read(name)
                assert sha(data) == item["sha256"] and len(data) == item["bytes"]
                if edition == "a26":
                    local = P / "native-artifacts/a26" / name[9:] if name.startswith("evidence/") else P / pathlib.Path(name).name
                    assert local.is_file() and file_sha(local) == item["sha256"], str(local)
                    result["retainedHashes"][str(local)] = item["sha256"]
            result["archives"][edition] = {"sha256": expected, "CRC": True, "payloads": len(manifest["files"]), "entries": len(z.namelist())}
    a24 = json.loads((P / "native-artifacts/a24/receipts/reconciliation.json").read_text())
    for item in a24["A21A22Checks"]:
        if item["scope"] == "A21 retained current":
            path = P / item["name"]
            assert file_sha(path) == item["expected"]
            result["retainedHashes"][str(path)] = item["expected"]
    for name, expected in a24["A23OriginalSources"].items():
        assert sha(subprocess.check_output(["git", "show", "37e3c9addf38a12d57ef660c63b1acfe60b7fc39:" + name], cwd=ROOT)) == expected
    for name, expected in a24["A23PreservedProducts"].items():
        path = P / "native-artifacts/a23" / name
        assert file_sha(path) == expected
        result["retainedHashes"][str(path)] = expected
    prior = json.loads((P / "native-artifacts/a26/exit-verification.json").read_text())
    for name, expected in prior["retainedFileHashes"].items():
        assert file_sha(name) == expected
        result["retainedHashes"][name] = expected
    manifest = json.loads((P / "native-artifacts/a26/build/manifest.json").read_text())
    for item in [*manifest["artifacts"].values(), *manifest["resolvedDependencyFiles"]]:
        assert file_sha(item["path"]) == item["sha256"]
        result["retainedHashes"][item["path"]] = item["sha256"]
    protected = subprocess.run(["sha256sum", "--check", "--quiet", "generated-artifacts/u2-a11-receipts/protected.sha256"], cwd=ROOT, capture_output=True, text=True)
    assert protected.returncode == 0
    result.update(protectedPaths=4270, protectedCommandExit=protected.returncode)
    (OUT / "entry.json").write_text(json.dumps(result, indent=2) + "\n")
    reconcile()
    print(json.dumps({"entry": result["git"], "archives": result["archives"], "retainedFiles": len(result["retainedHashes"]), "protectedPaths": 4270}))


def reconcile():
    a26 = P / "native-artifacts/a26"
    batch = a26 / "final-focused-command-batch.txt"
    commands = [json.loads(s) for s in batch.read_text().splitlines() if s.startswith('{"case":')]
    assert len(commands) == 10
    index = {"sourceBatch": {"path": str(batch), "sha256": file_sha(batch)},
             "priorIndex": {"path": str(a26 / "focused-results.json"), "sha256": file_sha(a26 / "focused-results.json")},
             "briefReportedCaseCount": 5, "observedPriorIndexCaseCount": len(json.loads((a26 / "focused-results.json").read_text())["cases"]),
             "reconciliation": "Do not equate brief, old index and final batch. Current observed old index actually lists ten cases; preserved verbatim.",
             "cases": []}
    for row in commands:
        name = row["case"]
        assert row["code"] == 0 and row["removed"] and not row["timeout"]
        outer = json.loads((a26 / f"{name}-outer.json").read_text())
        inner = json.loads((a26 / f"{name}.json").read_text())
        files = {}
        for suffix in (".json", "-outer.json", "-owner-bootstrap.json", "-command.txt", "-syscalls.ndjson"):
            path = a26 / (name + suffix)
            if path.exists():
                files[suffix] = {"path": str(path), "sha256": file_sha(path), "bytes": path.stat().st_size}
        value = inner.get("result", inner.get("refusal", {}).get("audit"))
        index["cases"].append({"case": name, "command": f"python3 {P}/inspectionRunA26.node.py {name}" + (" --trace" if outer["syscallBridge"] else ""),
                               "exit": outer["code"], "files": files,
                               "guardianPointer": "inner.result.audit" if "result" in inner else
                               "inner.recovery.audit" if name == "enospc" else "inner.refusal.audit",
                               "sourceBefore": inner["sourceHashes"], "sourceAfterAssertion": inner["sourceUnchanged"],
                               "sourceAfterDigestsSeparatelyRecorded": False,
                               "sourceAfterEvidence": "executed assert.deepEqual(files.map(hash),before) in preserved source; separate after-array not retained",
                               "cgroupCleanup": outer["removed"], "leaseReacquired": inner["exclusiveReacquired"],
                               "caveat": "result/audit is actual inspection or expected refusal; never infer successful inspection from a negative outcome"})
    (OUT / "canonical-a26-evidence-index.json").write_text(json.dumps(index, indent=2) + "\n")

def summarize():
    """Reclassify from actual actor exits, never from recovery/command names."""
    cases = []
    for path in sorted((OUT / "runs").glob("*/receipt.json")):
        r = json.loads(path.read_text())
        name = r["case"]
        events = r["events"]
        if name.startswith("owner-"):
            passed = r["explicitRecovery"] and any(e.get("event") == "owner-reaped" and e.get("waitStatus") == 9 for e in events)
        elif name.startswith(("guardian-", "both-")):
            passed = r["brokerExit"] == -9 and r["explicitRecovery"] and any(e["waitStatus"] == 9 for e in r["observerReaps"])
        else:
            passed = r["brokerExit"] == 0 and any(e.get("event") == "owner-result" for e in events) and any(
                e.get("event") == "owner-reaped" and e.get("waitStatus") == 0 for e in events)
        receipt_files = {str(p.relative_to(OUT)): {"bytes": p.stat().st_size, "sha256": file_sha(p)}
                         for p in path.parent.iterdir() if p.is_file()}
        owner_file = OUT / (name + "-owner.json")
        if owner_file.exists():
            receipt_files[str(owner_file.relative_to(OUT))] = {"bytes": owner_file.stat().st_size, "sha256": file_sha(owner_file)}
        phases = [e["detail"] for e in events if e.get("event") == "phase"]
        source_before = [e for e in events if e.get("event") == "source-initial"]
        source_final = [e for e in events if e.get("event") == "source-final"]
        recovery = path.parent / "explicit-recovery.json"
        if recovery.exists():
            extra = json.loads(recovery.read_text())
            source_final += [json.loads(s) for s in extra["stdout"].splitlines() if s.startswith('{"event":"source-final"')]
        assert len(source_before) == 3
        assert len(source_final) == 3
        assert [e["sha256"] for e in source_before] == [e["sha256"] for e in source_final]
        cases.append({"case": name, "qualification": "PASS" if passed else "FAILED_EXECUTION_RECOVERED",
                      "command": f"python3 {P}/inspectionRunA27.node.py {name}",
                      "brokerExit": r["brokerExit"], "sourceBefore": source_before, "sourceFinal": source_final,
                      "brokerArtifactHashes": sorted({e["selfSHA256"] for e in events if "selfSHA256" in e}),
                      "phases": phases, "groupsRemoved": r["groupsRemoved"], "evidence": receipt_files,
                      "scope": "Worker-active uses retained timeout gate before SQLite open" if name == "owner-worker" else
                      "No successful inspection; corrected classification overrides original zero command exit" if not passed else
                      "Actual retained path; negative refusal/death is not successful inspection"})
    unresolved = []
    actual = OUT.parent / "a26/normal-syscalls.ndjson"
    for line in actual.read_text().splitlines():
        e = json.loads(line)
        if e.get("event") == "mmap":
            unresolved.append({**e, "status": "UNRESOLVED_FD_TABLE_BINDING",
                               "identityMismatch": not e["exact"]})
        elif e.get("event") == "exec":
            unresolved.append({**e, "status": "EXEC_INTERNAL_UNRESOLVED"})
    (OUT / "unresolved-runtime-mappings.json").write_text(json.dumps({
        "source": str(actual), "sha256": file_sha(actual),
        "allFileMmaps": sum(e.get("event") == "mmap" for e in unresolved),
        "deviceInodeOffsetMismatches": sum(e.get("identityMismatch", False) for e in unresolved),
        "note": "Even matching-device rows retain the multithreaded descriptor-table race; not upgraded by single-thread controls.",
        "records": unresolved, "R4": "REFUSED"}, indent=2) + "\n")
    inventory = {}
    for e in unresolved:
        if e.get("backingName"):
            key = (e["backingName"], e.get("sha256"))
            item = inventory.setdefault(key, {"path": key[0], "sha256AtPinnedFD": key[1], "sequences": [], "source": "actual A26 trace"})
            item["sequences"].append(e.get("sequence"))
    manifest = json.loads((OUT / "build/manifest.json").read_text())
    mapping_events = [json.loads(s) for s in (OUT / "mapping/command.txt").read_text().splitlines() if s.startswith("{")]
    (OUT / "runtime-inventory.json").write_text(json.dumps({
        "actualPriorRuntime": list(inventory.values()), "retainedResolvedFiles": manifest["resolvedDependencyFiles"],
        "currentArtifacts": manifest["artifacts"], "a27": manifest["a27"],
        "controlledFixtureEvents": mapping_events,
        "completeExecutedClosure": False,
        "uncovered": ["all-thread CLONE_FILES serialization for actual Node",
                      "A27 Owner/Guardian/helper late dynamic loads", "kernel exec-internal interpreter mappings",
                      "immutable diagnostic/recovery/probe closure", "exact private-COW relocation allowlists"],
        "R4": "REFUSED"}, indent=2) + "\n")
    result = {"cases": cases, "passCount": sum(c["qualification"] == "PASS" for c in cases),
              "failedCurrentCases": [c["case"] for c in cases if c["qualification"] != "PASS"],
              "notExecuted": ["writer-after-copy", "Owner death during live SQLite statement execution",
                              "all Guardian-death phase permutations", "top-root OOM",
                              "integrated source MAIN/WAL/SHM replacement/journal injection",
                              "full multithreaded runtime mapping qualification", "complete immutable runtime closure"],
              "mappingFixtureExit": json.loads((OUT / "mapping/outer.json").read_text())["exit"],
              "R3": "OPEN", "R4": "REFUSED / NOT COMPLETE", "R5": "OPEN", "U2": "OPEN",
              "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
              "capacityStatus": "NOT_RESERVED", "accounting": {"complete": False}, "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED"}
    (OUT / "qualification-index.json").write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps({"passed": result["passCount"], "failed": result["failedCurrentCases"], "mappingFixtureExit": result["mappingFixtureExit"]}))

def exit_verification():
    entry_data = json.loads((OUT / "entry.json").read_text())
    for path, expected in entry_data["retainedHashes"].items():
        assert file_sha(path) == expected, path
    protected = subprocess.run(["sha256sum", "--check", "--quiet", "generated-artifacts/u2-a11-receipts/protected.sha256"],
                               cwd=ROOT, capture_output=True, text=True)
    assert protected.returncode == 0
    sources = {str(p.relative_to(ROOT)): {"sha256": file_sha(p), "bytes": p.stat().st_size}
               for p in sorted(P.glob("*A27.node.*")) if p.is_file()}
    report = P / "u2-a27-build-report.md"
    if report.exists():
        sources[str(report.relative_to(ROOT))] = {"sha256": file_sha(report), "bytes": report.stat().st_size}
    result = {"git": {"branch": git("branch", "--show-current"), "head": git("rev-parse", "HEAD"),
                      "tree": git("rev-parse", "HEAD^{tree}"), "main": git("rev-parse", "main"), "workingTree": git("status", "--short")},
              "protectedPaths": 4270, "protectedCommandExit": protected.returncode,
              "retainedFileHashes": entry_data["retainedHashes"], "a27SourceHashes": sources}
    (OUT / "exit-verification.json").write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps({"retained": len(result["retainedFileHashes"]), "protectedPaths": 4270, "newSources": len(sources)}))


if __name__ == "__main__":
    {"entry": entry, "reconcile": reconcile, "summarize": summarize, "exit": exit_verification}[sys.argv[1]]()
