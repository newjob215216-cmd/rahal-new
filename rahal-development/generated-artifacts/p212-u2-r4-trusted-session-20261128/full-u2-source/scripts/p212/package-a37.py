"""Deterministic complete source/evidence checkpoint. Never a unit closer."""
import csv
import hashlib
import io
import json
import os
import pathlib
import re
import subprocess
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
os.chdir(ROOT)
BASE = ROOT / "generated-artifacts/p212-a37"
name = sys.argv[1] if len(sys.argv) == 2 else ""
assert re.fullmatch(r"round-[a-z0-9-]+", name)
ROUND = BASE / name
OUT = BASE / "final"
ENV = {"PATH": os.environ["PATH"], "GIT_OPTIONAL_LOCKS": "0"}
sha = lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()


def git(*args):
    return subprocess.check_output(["git", *args], env=ENV, text=True)


def save(name, data):
    with (OUT / name).open("x") as f:
        f.write(json.dumps(data, indent=2) + "\n")


def csvfile(name, rows):
    assert rows, "EMPTY_MATRIX"
    keys = list(dict.fromkeys(k for row in rows for k in row))
    with (OUT / name).open("x") as f:
        writer = csv.DictWriter(f, fieldnames=keys)
        writer.writeheader()
        writer.writerows({k: json.dumps(v) if isinstance(v, (dict, list)) else
            "UNKNOWN" if v is None else v for k, v in r.items()} for r in rows)


source = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
    "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
    env=ENV, text=True))
baseline = json.loads((BASE / "baseline/live-baseline.json").read_text())
receipt = json.loads((ROUND / "receipt.json").read_text())
assert receipt["source"] == source and receipt["sourceStable"] and receipt["focusedCommandsAsExpected"]
assert git("rev-parse", "HEAD") == baseline["git"]["head"]["output"]
assert git("branch", "--show-current") == baseline["git"]["branch"]["output"]
assert git("diff", "--cached", "--name-status") == baseline["git"]["staged"]["output"]
git("diff", "--check")
preservation = {}
for category in ["protected", "health", "historical"]:
    rows = json.loads((BASE / ("baseline/" + category + "-preservation.json")).read_text())
    checks = [{**r, "observedFinalA37": sha(ROOT / r["path"])} for r in rows]
    assert all(r["expected"] == r["observedFinalA37"] for r in checks)
    preservation[category] = checks
prior = ROOT / "generated-artifacts/p212-a361/final"
archive = prior / "A361-complete-source-and-evidence.zip"
assert sha(archive) == "092ed7167d900509a8d0b59a7a49afbbdf67e4fb6b5a43aa7800aff19ecd5d63"
prior_manifest = json.loads((prior / "archive-content-manifest.json").read_text())
prior_generated = [r for r in prior_manifest if r["path"].startswith("generated-artifacts/")]
for row in prior_generated:
    assert sha(ROOT / row["path"]) == row["sha256"]

head = baseline["git"]["head"]["output"].strip()
untracked = list(filter(None, git("ls-files", "--others", "--exclude-standard", "-z").split("\0")))
changed = sorted(set(filter(None, git("diff", head, "--name-only", "-z").split("\0"))) | set(untracked))
assert changed and all(p.startswith(("artifacts/rahal/lib/rawEvidence/persistence/", "scripts/p212/")) for p in changed)
OUT.mkdir(exist_ok=False)
for category, rows in preservation.items():
    save(category + "-preservation.json", rows)
save("a361-generated-preservation.json", prior_generated)
save("source-manifest.json", source)
save("changed-files.json", [{"path": p, "bytes": (ROOT / p).stat().st_size, "sha256": sha(ROOT / p)} for p in changed])
crosswalk = [{"path": p, "a361": baseline["historicalSource"]["files"].get(p), "a37": h,
              "result": "NEW" if p not in baseline["historicalSource"]["files"] else
              "UNCHANGED" if h == baseline["historicalSource"]["files"][p] else "CHANGED"}
             for p, h in source["files"].items()]
save("source-crosswalk.json", crosswalk)
csvfile("source-crosswalk.csv", crosswalk)


def diff(base):
    result = git("diff", base, "--binary", "--")
    for p in untracked:
        item = subprocess.run(["git", "diff", "--no-index", "--binary", "--", "/dev/null", p],
                              env=ENV, capture_output=True, text=True)
        assert item.returncode in (0, 1)
        result += item.stdout
    return result


for name, data in {
    "a37-only.diff": diff(head),
    "complete-source.diff": diff("d443f9bdea3b012bf9f64b0f771ef391ea49a60a"),
    "git-name-status.txt": git("diff", head, "--name-status") +
        "".join("A\t" + p + " (untracked)\n" for p in untracked),
    "git-stat.txt": git("diff", head, "--stat") + "\nUntracked source files:\n" + "\n".join(untracked) + "\n"
}.items():
    with (OUT / name).open("x") as f:
        f.write(data)

matrices = json.loads((ROUND / "matrices.stdout").read_text())
save("matrices.json", matrices)
for name, key in [("r3-maximum-live.csv", "r3"), ("r4-actors.csv", "r4"),
                  ("r5-physical-obligations.csv", "r5"), ("copy-paths.csv", "copy")]:
    csvfile(name, matrices[key])
save("r3-additional-obligations.json", matrices["a37AdditionalAllocationObligations"])
save("guard-phase-and-proposals.json", matrices["guard"])
save("catalog.json", matrices["catalog"])
csvfile("catalog.csv", [{"kind": k, "inventory": v, "actualSafeOwnerPath": "NOT_QUALIFIED"}
                       for k, v in matrices["catalog"]["expected"].items()])

fault_rows = []
for actor in ["Owner", "Guardian", "Worker", "tracer", "broker", "supervisor", "recovery helper"]:
    for scenario in ["normal finish", "death before create", "death after create before registration",
                     "death after registration", "death during reservation", "death during read",
                     "death after write chunk", "death after file sync", "death before directory sync",
                     "death after directory sync", "death before verification", "death after verification",
                     "death during close", "death after unlink before journal", "restart",
                     "repeated recovery", "double cleanup", "quarantine ambiguous ownership"]:
        fault_rows.append({"actor": actor, "scenario": scenario, "result": "NOT_RUN_SOURCE_INCOMPLETE",
            "actualActorReceipt": None, "helperEvidenceIsSubstitute": False,
            "remaining": "retained all-actor pipeline, pre-exec causal closure and accounting not qualified"})
for scenario in ["ENOSPC", "EDQUOT", "EINTR", "EIO", "short read", "short write", "failed fdatasync",
                 "failed file fsync", "failed parent fsync", "close error", "unlink error", "rmdir error",
                 "rename error", "partial journal write", "journal reopen error", "retained FD after unlink",
                 "duplicated descriptor", "inherited descriptor", "SCM_RIGHTS", "stale alias",
                 "shared FD table", "shared mmspace"]:
    fault_rows.append({"actor": "actual integrated process tree", "scenario": scenario,
        "result": "NOT_RUN_SOURCE_INCOMPLETE", "actualActorReceipt": None,
        "helperEvidenceIsSubstitute": False, "remaining": "full native lifecycle and bounded storage suite outstanding"})
csvfile("actor-lifecycle-and-faults.csv", fault_rows)
save("actor-lifecycle-and-faults.json", fault_rows)

requirements = []
gaps = [
    ("U2.1", "PARTIAL", "physical-catalog", "9/46/8/39 actual diagnostic definitions; retained Owner path unqualified"),
    ("U2.2", "SOURCE_PRESERVED", "physical-catalog", "U2 observed zero triggers; final retained actor phase suite unqualified"),
    ("U2.3", "OPEN", "reader-boundaries", "bounds and known-valid extension refusal tested; retained MAIN/WAL/SHM fence, restart and recovery incomplete"),
    ("U2.4", "OPEN", "registry-io-0", "18 registry cases plus ambiguous-close/helper regressions; not actual all-actor lifecycle"),
    ("U2.5", "OPEN", "owned-child-capabilities", "owned-child subset available; kcmp ENOSYS and map_files EPERM; all-actor causal/COW closure unqualified"),
    ("U2.6", "OPEN", "layout-check", "184 R3 phase rows retain unknown overhead/maxima/overlap; additional Owner error retention explicitly unknown"),
    ("U2.7", "OPEN", "path-metadata", "path statx observed; outer quota/CoW/physical allocation unproved; no bounded guest ENOSPC"),
    ("U2.8", "PARTIAL", "registry-io-8", "V1/unknown/truncated registry immutability focused tests; full integrated fixture suite incomplete"),
    ("U2.9", "OPEN", None, "mandatory suite not run because source incomplete; focused successes are not acceptance"),
    ("U2.10", "CHECKPOINT_BOUND_ONLY", None, "new receipts bind current source; no final closure identity"),
    ("U2.11", "VERIFIED_FOR_CHECKPOINT", None, "4256 protected/113 Health/8293 historical files and A361 generated payloads unchanged"),
    ("U3", "NOT_ACTIVATED", None, "predecessor U2 open; no U3 changes"),
    ("U4", "NOT_ACTIVATED", None, "predecessors not closed; no U4 changes")]
for requirement, result, label, gap in gaps:
    record = next((r for r in receipt["records"] if r["label"] == label), None)
    evidence_path = str((ROUND / "receipt.json").relative_to(ROOT))
    requirements.append({"requirement": requirement, "result": result, "remaining": gap,
        "sourceIdentity": source["sha256"], "sourceManifest": "source-manifest.json",
        "command": record["command"] if record else None, "exitCode": record["exitCode"] if record else None,
        "stdout": record["stdout"] if record else None, "stderr": record["stderr"] if record else None,
        "receipt": evidence_path, "receiptSHA256": sha(ROUND / "receipt.json"),
        "runtime": receipt["runtime"], "environment": receipt["environment"],
        "scope": "focused checkpoint, never mandatory integrated acceptance"})
save("requirements-to-evidence.json", requirements)
csvfile("requirements-to-evidence.csv", requirements)

research = json.loads((BASE / "research/repository-review.json").read_text())
licenses = ["GPL-2.0 license text; QEMU contains per-file exceptions",
            "GPL-2.0; README notes LGPL/Expat components",
            "GPL-2.0 license text; per-file audit not completed",
            "GPL-2.0 license text; per-file audit not completed",
            "BOLA Buena Onda License Agreement v1.1", "Apache-2.0"]
for row, license in zip(research, licenses):
    row["licenseObserved"] = license
    row["sourceCopiedIntoApplication"] = False
    row["releaseHistoryIssuesAndPRReview"] = "NOT_COMPLETED_NOT_AN_ADOPTED_DEPENDENCY"
save("repository-review-observations.json", research)
csvfile("repository-review-observations.csv", research)
physical = json.loads((ROUND / "physical-catalog.stdout").read_text())
boundaries = json.loads((ROUND / "reader-boundaries.stdout").read_text())
report = {
    "label": "A37.1 U2 SOURCE CHECKPOINT — NOT DIRECTIVE COMPLETION",
    "branch": git("branch", "--show-current").strip(), "head": head,
    "sourceIdentity": source["sha256"], "sourceEntries": len(source["files"]), "changedFiles": changed,
    "units": {"U1": {"state": "CLOSED", "priorClosurePreserved": True},
              "U2": {"state": "OPEN", "SOURCE COMPLETE": False, "BUILD VERIFIED": True,
                     "buildScope": "affected sources only", "TEST VERIFIED": False, "UNIT CLOSED": False},
              "U3": {"state": "NOT_ACTIVATED", "SOURCE COMPLETE": False, "BUILD VERIFIED": False,
                     "TEST VERIFIED": False, "UNIT CLOSED": False},
              "U4": {"state": "NOT_ACTIVATED", "SOURCE COMPLETE": False, "BUILD VERIFIED": False,
                     "TEST VERIFIED": False, "UNIT CLOSED": False}},
    "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
    "capacityStatus": "NOT_RESERVED", "accounting.complete": False,
    "environment": json.loads((BASE / "environment/replit-preflight.json").read_text()),
    "nativePathEvidence": {"receipt": str((ROUND / "path-metadata.stdout").relative_to(ROOT)),
                          "sha256": sha(ROUND / "path-metadata.stdout"),
                          "actualAcceptedScratchRootBound": False, "reservationProved": False,
                          "note": "Adds actual statx evidence after initial read-only collector; initial receipt left unchanged"},
    "focusedChecks": {"registryCases": 18, "ambiguousCloseRegression": 1, "unlinkCases": 5,
                     "readerBoundaries": boundaries["passed"], "catalogBackupNativeAuxiliaryCases": physical["passed"],
                     "progressAndEmitter": "passed auxiliary helpers, not actor acceptance"},
    "caveats": ["column_bytes may allocate inside SQLite before explicit column_text; R3 remains unproved",
                "TCG not boot-tested; no installed QEMU, no /dev/kvm; standard installer prohibited by config/restart boundary",
                "kernel capability exit 77 is unresolved required evidence, not a PASS",
                "research partially reviewed, no upstream code adopted; no guest image signature verified because no image used",
                "initial harness failure retained; first successful regression predates final source and is not final-source acceptance",
                "no all-actor lifecycle, final 39-edge transaction suite, complete R3/R5 derivation or full mandatory acceptance"],
    "preservation": {k: len(v) for k, v in preservation.items()},
    "a361GeneratedPayloadsPreserved": len(prior_generated),
    "requirements": requirements, "prohibitedActionsPerformed": False
}
save("report.json", report)
with (OUT / "report.md").open("x") as f:
    f.write("# A37.1 U2 implementation checkpoint — not unit closure\n\n")
    f.write(f"Branch: `{report['branch']}`. Preserved HEAD: `{head}`.\n\n")
    f.write(f"Source SHA-256: `{source['sha256']}` ({len(source['files'])} entries).\n\n")
    f.write(f"{len(changed)} changed/new files, complete current source files and both diffs included.\n\n")
    f.write("U1 CLOSED; U2 OPEN; U3/U4 NOT_ACTIVATED. U2 SOURCE COMPLETE=false; "
            "BUILD VERIFIED=true for affected sources only; TEST VERIFIED=false; UNIT CLOSED=false.\n\n")
    f.write("Application admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED; accounting incomplete.\n\n")
    f.write("## Implemented and tested\n\n"
            "Bounded registry I/O, creation-parent durability, ambiguous-close quarantine, released-root recovery "
            "identity, incomplete FD-scan refusal, retained Owner numeric-FD close handling, and native reader byte checks.\n\n")
    f.write("Focused checks: 18 registry cases, one repeated ambiguous-close case, five unlink cases, "
            "five same-engine reader boundaries, nine catalog/backup/native/auxiliary cases, progress/emitter checks. "
            "Strict C and affected-storage TypeScript checks passed. See exact commands and raw stdout/stderr.\n\n")
    f.write("## Remaining conditions\n\n")
    for r in requirements:
        f.write(f"- **{r['requirement']} {r['result']}**: {r['remaining']}.\n")
    f.write("\n## Limits and preservation\n\n")
    for line in report["caveats"]:
        f.write("- " + line + ".\n")
    f.write("\nAll 4,256 protected, 113 Health and 8,293 historical files rehashed. "
            "A361 archive and generated payloads preserved. No commits, pushes, migrations, deployments, "
            "API restarts, live DB access, policy changes, or U3/U4 activation performed.\n\n")
    f.write("## Changed files\n\n" + "\n".join("- `" + p + "`" for p in changed) + "\n")

# Assemble complete source + evidence + the immutable historical archive.
payload = {}
def add(name, path):
    data = pathlib.Path(path).read_bytes()
    assert name not in payload or payload[name] == data
    payload[name] = data

for p in source["files"]:
    add(p, ROOT / p)
for p in changed:
    add(p, ROOT / p)
for p in sorted(BASE.rglob("*")):
    if p.is_file():
        add(str(p.relative_to(ROOT)), p)
add(str(archive.relative_to(ROOT)), archive)
for p in [
    "attached_assets/RAHAL_P2.12_A37.1_MASTER_REPLIT_ONLY_SEQUENTIAL_CLOSURE_1795294665949.md",
    "attached_assets/README-SEND-TO-REPLIT-A37.1_1795294665948.txt",
    "attached_assets/RAHAL_P2.12_A36.1_MASTER_SEQUENTIAL_EXECUTION_AND_CLOSURE_1795287781339.md"]:
    add(p, ROOT / p)
fixture_rows = []
for path in sorted(BASE.glob("round-*/*-fixture.json")):
    info = json.loads(path.read_text())
    directory = pathlib.Path(info["path"])
    assert re.fullmatch(r"/tmp/rahal-p212-a37-[a-zA-Z0-9_-]+", str(directory))
    st = directory.lstat()
    assert directory.resolve() == directory and st.st_mode & 0o777 == 0o700
    assert st.st_dev == info["dev"] and st.st_ino == info["ino"]
    for item in sorted(directory.iterdir()):
        s = item.lstat()
        assert item.is_file() and not item.is_symlink() and s.st_nlink == 1 and s.st_uid == os.getuid()
        assert re.fullmatch(r"[a-z0-9-]+\.sqlite|sqlite-targets\.jsonl", item.name)
        assert s.st_size <= 8388608
        key = "fixtures/" + path.parent.name + "/" + directory.name + "/" + item.name
        add(key, item)
        fixture_rows.append({"path": str(item), "archivePath": key, "bytes": s.st_size, "sha256": sha(item)})
save("fixture-content-manifest.json", fixture_rows)
add(str((OUT / "fixture-content-manifest.json").relative_to(ROOT)), OUT / "fixture-content-manifest.json")


def construct():
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name, data in sorted(payload.items()):
            entry = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            entry.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return stream.getvalue()


first, second = construct(), construct()
assert first == second
manifest = [{"path": p, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
            for p, data in sorted(payload.items())]
save("archive-content-manifest.json", manifest)
target = OUT / "A37-complete-source-and-evidence.zip"
with target.open("xb") as f:
    f.write(first)
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None and set(z.namelist()) == set(payload)
    for row in manifest:
        data = z.read(row["path"])
        assert len(data) == row["bytes"] and hashlib.sha256(data).hexdigest() == row["sha256"]
    for p, digest in source["files"].items():
        assert hashlib.sha256(z.read(p)).hexdigest() == digest
save("archive-verification.json", {"sha256": sha(target), "bytes": len(first),
    "entries": len(manifest), "independentConstructionsIdentical": True,
    "everyPayloadHashVerified": True, "sourceEntriesVerified": len(source["files"]),
    "manifestIsExternalSidecar": True, "sourceIdentity": source["sha256"]})
with (OUT / "A37-complete-source-and-evidence.zip.sha256").open("x") as f:
    f.write(sha(target) + "  " + target.name + "\n")
print(json.dumps({"archive": str(target.relative_to(ROOT)), "sha256": sha(target),
                  "source": source["sha256"], "changed": len(changed), "entries": len(manifest)}))
