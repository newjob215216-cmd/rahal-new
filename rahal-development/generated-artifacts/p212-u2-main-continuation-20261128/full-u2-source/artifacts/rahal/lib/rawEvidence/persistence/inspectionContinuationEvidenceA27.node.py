"""Reconcile this continuation without overwriting any prior A27 evidence.
Run only after the recorded native commands have exited successfully.
"""
import hashlib
import json
import pathlib
import subprocess
import zipfile

P = pathlib.Path(__file__).resolve().parent
ROOT = P.parents[4]
OUT = P / "native-artifacts/a27-continuation"


def digest(path):
    h = hashlib.sha256()
    with pathlib.Path(path).open("rb") as f:
        for data in iter(lambda: f.read(65536), b""):
            h.update(data)
    return h.hexdigest()


def item(path):
    return {"path": str(path.relative_to(ROOT)), "bytes": path.stat().st_size, "sha256": digest(path)}


def reconcile():
    selected = {}
    for edition in ("qualified", "current"):
        for path in sorted((OUT / edition / "runs").glob("*/receipt.json")):
            selected[path.parent.name] = path
    assert len(selected) == 24, sorted(selected)
    current_manifest = json.loads((OUT / "current/build/manifest.json").read_text())
    current_broker = current_manifest["a27"]["broker"]["sha256"]
    cases = []
    for name, path in sorted(selected.items()):
        r = json.loads(path.read_text())
        assert r["qualificationPassed"] and r["groupsRemoved"]
        manifest = json.loads((path.parents[2] / "build/manifest.json").read_text())
        assert manifest["a27"]["broker"]["sha256"] == current_broker
        events = r["events"]
        before = [e for e in events if e.get("event") == "source-initial"]
        final = [e for e in events if e.get("event") == "source-final"]
        recovery = path.parent / "explicit-recovery.json"
        if recovery.exists():
            final += [json.loads(line) for line in json.loads(recovery.read_text())["stdout"].splitlines()
                      if line.startswith('{"event":"source-final"')]
        assert len(before) == 3
        negative = name.startswith("source-")
        if negative:
            assert r["quarantineRetained"] and not r["explicitRecovery"]
            assert not any(e.get("event") == "owner-result" for e in events)
            source = pathlib.Path(r["sourceFixtureRetained"])
            assert (source / ".a27-inspection.quarantine").exists()
            proof = (path.parent / "command.txt").read_text()
            assert any(e.get("event") == "quarantine" and (
                e.get("sourceVerified") is False or (
                    e.get("detail") == "uncertain-native-proof-marker-and-lease-retained" and
                    "A27_NATIVE_REFUSED:pinned-source-continuity:" in proof
                )
            ) for e in events)
            kind = "PASS_EXPECTED_SOURCE_REFUSAL_QUARANTINE_RETAINED"
        else:
            assert len(final) == 3
            assert [e["sha256"] for e in before] == [e["sha256"] for e in final]
            if name in ("normal", "checkpoint", "reader-after-copy", "writer-after-copy"):
                assert r["brokerExit"] == 0 and any(e.get("event") == "owner-result" for e in events)
                assert any(e.get("event") == "owner-reaped" and e.get("waitStatus") == 0 for e in events)
                kind = "PASS_ACTUAL_INSPECTION"
            elif name.startswith("owner-"):
                assert r["explicitRecovery"] and any(e.get("event") == "owner-reaped" and e.get("waitStatus") == 9 for e in events)
                kind = "PASS_OWNER_DEATH_RECOVERY"
            elif name.startswith(("guardian-", "both-")):
                assert r["brokerExit"] == -9 and r["explicitRecovery"] and any(e["waitStatus"] == 9 for e in r["observerReaps"])
                kind = "PASS_GUARDIAN_LOSS_RECOVERY"
            else:
                assert r["brokerExit"] == 0 and any(e.get("event") == "owner-result" for e in events)
                kind = "PASS_EXPECTED_RESOURCE_REFUSAL"
        cases.append({
            "case": name, "classification": kind, "receipt": item(path),
            "brokerSHA256": current_broker, "brokerExit": r["brokerExit"],
            "command": f"RAHAL_A27_OUT={path.parents[2]} python3 {P}/inspectionRunA27.node.py {name}",
            "commandExit": 0, "commandExitEvidence": item(path.parents[2] / "qualification-batch.txt"),
            "sourceBefore": before, "sourceFinal": final,
            "deliberatelyChangedSource": negative,
            "files": [item(f) for f in sorted(path.parent.iterdir()) if f.is_file()],
            "groupsRemoved": True, "recoveryCompleted": r["explicitRecovery"],
            "quarantineRetained": r.get("quarantineRetained", False),
            "scope": "Actual Worker executable at retained timeout gate BEFORE SQLite; not live SQL termination" if name == "owner-worker"
            else "Controlled aggregate fault before SQLite" if name == "work-aggregate"
            else "Refusal is not accepted inspection" if negative or "REFUSAL" in kind else kind
        })
    # An earlier command batch stopped after three passes; do not call its
    # overall exit successful or claim one combined 24-command execution.
    result = {
        "cases": cases, "caseCount": 24,
        "successfulInspections": sum(c["classification"] == "PASS_ACTUAL_INSPECTION" for c in cases),
        "negativeSourceRefusals": sum(c["deliberatelyChangedSource"] for c in cases),
        "provenance": "Union of 3 completed qualified commands and 21 completed current commands; NOT one executed 24-command batch.",
        "failedBatchesPreserved": ["final", "release", "qualified"],
        "notExecuted": ["Owner death during live SQLite statement", "all Guardian death phases", "top-root OOM",
                        "hardlink and unknown Scratch permutations", "marker power-loss crash consistency",
                        "actual Node all-thread descriptor serialization", "complete immutable runtime dependency closure"],
        "gates": {"R3": "OPEN", "R4": "REFUSED / NOT COMPLETE", "R5": "OPEN", "U2": "OPEN",
                  "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
                  "capacityStatus": "NOT_RESERVED", "accounting.complete": False,
                  "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED", "schemaLimit": 64}
    }
    (OUT / "qualification-index.json").write_text(json.dumps(result, indent=2) + "\n")
    # Reuse exact retained unresolved rows, never promote them after a control.
    for name in ("unresolved-runtime-mappings.json", "canonical-a26-evidence-index.json", "runtime-inventory.json"):
        old = P / "native-artifacts/a27" / name
        (OUT / name).write_bytes(old.read_bytes())
    verify = subprocess.run(["sha256sum", "--check", "--quiet", "generated-artifacts/u2-a11-receipts/protected.sha256"],
                            cwd=ROOT, capture_output=True, text=True)
    assert verify.returncode == 0, verify.stderr
    retained = json.loads((P / "native-artifacts/a27/entry.json").read_text())["retainedHashes"]
    for name, expected in retained.items():
        assert digest(name) == expected, name
    for edition, expected in json.loads((OUT / "entry.json").read_text())["priorArchivesVerified"].items():
        path = P / f"native-artifacts/{edition}/u2-{edition}-report-and-evidence.zip"
        assert digest(path) == expected
        with zipfile.ZipFile(path) as z:
            assert z.testzip() is None
            m = json.loads(z.read("delivery-manifest.json"))
            for name, meta in m["files"].items():
                data = z.read(name)
                assert len(data) == meta["bytes"] and hashlib.sha256(data).hexdigest() == meta["sha256"]
    assert not list(pathlib.Path("/sys/fs/cgroup/user.slice/shell.slice").glob("rahal-a27-*"))
    git = lambda *a: subprocess.check_output(["git", *a], cwd=ROOT, text=True).strip()
    changed = subprocess.check_output(["git", "status", "--short"], cwd=ROOT, text=True).rstrip("\n")
    for line in changed.splitlines():
        assert line[3:].startswith(str(P.relative_to(ROOT)) + "/") or line[3:].startswith(".agents/memory/"), line
    sources = [item(f) for f in sorted(P.glob("*A27.node.*")) if f.is_file()]
    sources.append(item(P / "u2-a27-continuation-report.md"))
    (OUT / "exit-verification.json").write_text(json.dumps({
        "protectedPaths": 4270, "protectedCommandExit": 0, "retainedFiles": len(retained),
        "retainedFileHashes": retained, "archivesAndPayloadsReverified": True,
        "branch": git("branch", "--show-current"), "head": git("rev-parse", "HEAD"), "tree": git("rev-parse", "HEAD^{tree}"),
        "main": git("rev-parse", "main"), "workingTree": changed, "currentSources": sources,
        "noA27CgroupsRemain": True, "sourceQuarantineFixturesRetained": True,
        "HealthTask8": "UNCHANGED_NOT_COMPLETED"
    }, indent=2) + "\n")
    print(json.dumps({"cases": len(cases), "protectedPaths": 4270, "retainedFiles": len(retained), "R4": "REFUSED"}))


if __name__ == "__main__":
    reconcile()
