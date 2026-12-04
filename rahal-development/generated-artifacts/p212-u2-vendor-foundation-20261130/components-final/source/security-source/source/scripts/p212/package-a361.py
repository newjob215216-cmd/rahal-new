"""Deterministic, verified complete U2 checkpoint, never a gate closer."""
import csv
import hashlib
import io
import json
import os
import pathlib
import subprocess
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
os.chdir(ROOT)
BASE = ROOT / "generated-artifacts/p212-a361"
OUT = BASE / "final"
ROUND = BASE / (sys.argv[1] if len(sys.argv) == 2 else "round-final")
ENV = {"PATH": os.environ["PATH"], "GIT_OPTIONAL_LOCKS": "0"}
sha = lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()


def git(*args):
    return subprocess.check_output(["git", *args], env=ENV, text=True)


def save(name, value):
    (OUT / name).write_text(json.dumps(value, indent=2) + "\n")


def csvfile(name, rows):
    if not rows:
        raise RuntimeError("EMPTY_MATRIX:" + name)
    fields = list(dict.fromkeys(k for row in rows for k in row))
    with (OUT / name).open("w") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows({k: json.dumps(v, sort_keys=True) if isinstance(v, (dict, list)) else
            "UNKNOWN" if v is None else v for k, v in row.items()} for row in rows)


baseline = json.loads((BASE / "baseline.json").read_text())
source = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
    "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
    env=ENV, text=True))
receipt = json.loads((ROUND / "receipt.json").read_text())
if receipt["sourceIdentity"] != source["sha256"] or not receipt["sourceStable"]:
    raise RuntimeError("FINAL_SOURCE_BUILD_BINDING_DIVERGED")
if any(not r["commandResultAsExpected"] or r.get("inputsUnchanged") is False for r in receipt["records"]):
    raise RuntimeError("CHECKPOINT_HAS_FAILED_CHECKS")
if git("rev-parse", "HEAD").strip() != baseline["head"] or git("branch", "--show-current").strip() != baseline["branch"]:
    raise RuntimeError("GIT_IDENTITY_CHANGED")
if git("diff", "--cached", "--name-status").strip() != baseline["staged"]:
    raise RuntimeError("STAGED_STATE_CHANGED")
git("diff", "--check")
protected = [{"path": p, "expected": h, "actual": sha(ROOT / p)} for p, h in baseline["protected"].items()]
historical = [{"path": p, "expected": h, "actual": sha(ROOT / p)} for p, h in baseline["historical"].items()]
health = [{**r, "actualA361": sha(ROOT / r["path"])} for r in baseline["a35Health"]]
if any(r["expected"] != r["actual"] for r in protected + historical) or any(
    r["expected"] != r["actualA361"] for r in health):
    raise RuntimeError("PROTECTED_OR_HISTORICAL_BYTES_CHANGED")
untracked = list(filter(None, git("ls-files", "--others", "--exclude-standard", "-z").split("\0")))
changed = sorted(set(filter(None, git("diff", baseline["head"], "--name-only", "-z").split("\0"))) | set(untracked))
if any(not(p.startswith("artifacts/rahal/lib/rawEvidence/persistence/") or p.startswith("scripts/p212/")) for p in changed):
    raise RuntimeError("OUT_OF_SCOPE_CHANGE")
OUT.mkdir(exist_ok=False)
save("source-manifest.json", source)
save("protected-preservation.json", protected)
save("health-preservation.json", health)
save("historical-preservation.json", historical)
save("changed-files.json", [{"path": p, "sha256": sha(ROOT / p), "bytes": (ROOT / p).stat().st_size,
    "unit": "U2", "scopeReason": "private persistence implementation" if p.startswith("artifacts/") else
    "U2 private source/build/qualification/evidence tooling"} for p in changed])
crosswalk = [{"path": p, "a35SHA256": baseline["source"]["files"].get(p), "a361SHA256": h,
    "status": "ADDED" if p not in baseline["source"]["files"] else
    "UNCHANGED" if baseline["source"]["files"][p] == h else "CHANGED"} for p, h in source["files"].items()]
csvfile("source-crosswalk.csv", crosswalk)
save("source-crosswalk.json", crosswalk)


def full_diff(base):
    diff = git("diff", base, "--binary", "--")
    for p in untracked:
        result = subprocess.run(["git", "diff", "--no-index", "--binary", "--", "/dev/null", p],
                                env=ENV, text=True, capture_output=True)
        if result.returncode not in (0, 1):
            raise RuntimeError("UNTRACKED_DIFF_FAILED")
        diff += result.stdout
    return diff


(OUT / "a361-only.diff").write_text(full_diff(baseline["head"]))
(OUT / "complete-source.diff").write_text(full_diff("d443f9bdea3b012bf9f64b0f771ef391ea49a60a"))
(OUT / "git-name-status.txt").write_text(git("diff", "--name-status") + "".join("A\t" + p + "\t(untracked)\n" for p in untracked))
(OUT / "git-stat.txt").write_text(git("diff", "--stat"))
matrix = json.loads((ROUND / "export-matrices.stdout").read_text())
save("matrices.json", matrix)
for name, rows in [("r3-maximum-live.csv", matrix["r3"]), ("r5-physical-obligations.csv", matrix["r5"]),
                   ("r4-actors.csv", matrix["r4"]), ("copy-paths.csv", matrix["copy"])]:
    csvfile(name, rows)
expected = matrix["catalog"]["expected"]
catalog_rows = [*expected["tables"], *expected["explicitIndexes"], *expected["autoindexes"],
                *[{"kind": "foreign-key", **row} for row in expected["foreignKeys"]]]
csvfile("catalog.csv", catalog_rows)
save("guard-phase-and-proposals.json", matrix["guard"])
physical = json.loads((ROUND / "physical-catalog-backup.stdout").read_text())
requirements = [
    ("U2.1 exact physical catalog", "PARTIAL", "physical-catalog-backup.stdout", "9 tables/46 explicit/8 PK/39 FK relationships; all definitions match on disposable main/backup; actual retained Owner path not qualified"),
    ("U2.2 phase distinction", "SOURCE_PRESERVED", "export-matrices.stdout", "U2 empty physical operational-trigger inventory; future U3 remains not enforced"),
    ("U2.3 Safe Scratch Inspector", "OPEN", "physical-catalog-backup.stdout", "same-engine online backup and actual native row reader verified in isolation; retained Owner pipeline/main-wal-shm fence incomplete"),
    ("U2.4 all-actor lifecycle", "OPEN", "unlink-lifecycle-0.stdout", "five absence/sync/close/journal helper paths verified; full actor deaths, ENOSPC, interrupts and recovery incomplete"),
    ("U2.5 native mapping/runtime closure", "OPEN", "capability-preflight.stdout", "owned-child seize/syscall stops/pidfd_getfd available in retained probe; kcmp ENOSYS, map_files open EPERM; all-actor/COW immutable backing unqualified"),
    ("U2.6 preventive R3", "OPEN", "resource-layout.stdout", "actual descriptor tables static payload measured; 184 phase rows retain unknown global maxima/overhead/overlap; memory admission refused"),
    ("U2.7 preventive R5", "OPEN", "fixture-root.json", "exact diagnostic fixture directory/mount recorded, not a production Scratch reservation; quotas/CoW/metadata/isolated ENOSPC incomplete"),
    ("U2.8 V1/incompatible immutability", "PARTIAL", "physical-catalog-backup.stdout", "changed catalog fixtures refused; existing V1 receipts retained, final integrated immutability qualification not rerun"),
    ("U2.9 all mandatory tests", "OPEN", "receipt.json", "focused catalog/emitter/unlink checks only; mandatory full acceptance not run and not reported TEST VERIFIED"),
    ("U2.10 final receipt bindings", "CHECKPOINT_BOUND_ONLY", "receipt.json", "current affected checks bound to final source/runtime; unchanged prior probe retains original binding; no final closure suite"),
    ("U2.11 protected preservation", "VERIFIED_FOR_CHECKPOINT", "protected-preservation.json", "all protected outside-boundary files, Health pins, historical evidence and Git boundaries unchanged"),
    ("U3 activation", "NOT_ACTIVATED", "receipt.json", "predecessor U2 is OPEN; no U3 source implementation authorized yet"),
    ("U4 activation", "NOT_ACTIVATED", "receipt.json", "predecessors not closed; no U4 qualification activated"),
]
rows = [{"condition": a, "result": b,
    "receipt": str((ROUND / c).relative_to(ROOT)) if (ROUND / c).is_file() else
    ("generated-artifacts/p212-a361/round-integration/" + c if (BASE / "round-integration" / c).is_file() else
     str((OUT / c).relative_to(ROOT))),
    "receiptSHA256": sha(ROUND / c) if (ROUND / c).is_file() else
      sha(BASE / "round-integration" / c) if (BASE / "round-integration" / c).is_file() else
      sha(OUT / c) if (OUT / c).is_file() else None,
    "currentSourceIdentity": source["sha256"], "evidenceAndRemainingGap": d} for a, b, c, d in requirements]
csvfile("requirements-to-evidence.csv", rows)
save("requirements-to-evidence.json", rows)
report = {
    "label": "A36.1 U2 SOURCE IMPLEMENTATION CHECKPOINT — NOT UNIT CLOSURE",
    "branch": baseline["branch"], "head": baseline["head"], "parent": baseline["parent"],
    "a35DescendantPreserved": baseline["a35Ancestor"], "sourceIdentity": source["sha256"],
    "sourceEntries": len(source["files"]), "changedFiles": changed,
    "SOURCE COMPLETE": False, "BUILD VERIFIED": True, "TEST VERIFIED": False, "UNIT CLOSED": False,
    "U1": "CLOSED", "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED",
    "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
    "capacityStatus": "NOT_RESERVED", "accounting.complete": False,
    "physicalCounts": matrix["catalog"]["observed"],
    "focusedTests": {"catalogBackupNativeAndAuxiliaryCases": physical["selected"], "unlinkCases": 5,
                     "emitterCases": 4, "mandatoryIntegratedAcceptanceRun": False},
    "protectedFiles": len(protected), "HealthPins": len(health), "historicalFiles": len(historical),
    "buildReceipt": str((ROUND / "receipt.json").relative_to(ROOT)), "requirements": rows,
    "externalVM": {"executed": False, "available": "NOT_ESTABLISHED",
        "prerequisites": "already provisioned isolated full VM, exact runtime/support and complete retained-actor suite"},
    "productionSecurityDecision": "No new Owner decision made; frozen baseline is not a production security approval. Separate runtime update/requalification required",
    "prohibitedActionsPerformed": False,
}
save("report.json", report)
text = "# A36.1 U2 implementation checkpoint\n\n"
text += f"Branch `{baseline['branch']}`, preserved HEAD `{baseline['head']}`.\n\n"
text += f"Source identity `{source['sha256']}`; {len(source['files'])} entries; {len(changed)} changed/new files.\n\n"
text += "**BUILD VERIFIED (affected sources only). Not SOURCE COMPLETE, TEST VERIFIED or UNIT CLOSED.**\n\n"
text += f"Physical disposable catalog: `{matrix['catalog']['observed']}`. Exact native reader and same-engine backup executed.\n\n"
text += f"Focused cases: {physical['selected']} catalog/backup/native/auxiliary, five unlink helper, four emitter. Not all-actor acceptance.\n\n"
text += f"Preserved: {len(protected)} outside-boundary files, {len(health)} Health pins, {len(historical)} historical files.\n\n"
text += "## Remaining conditions\n\n" + "\n".join(f"- {a}: **{b}** — {d}" for a, b, _, d in requirements)
text += "\n\n## Changed files\n\n" + "\n".join("- `" + p + "`" for p in changed)
text += "\n\nU1 CLOSED; U2 OPEN; U3/U4 NOT_ACTIVATED. Admission CLOSED; materialization REFUSED; capacity NOT_RESERVED; accounting incomplete.\n"
(OUT / "report.md").write_text(text)
# Include all current source bytes, all changed files (including docs), every
# new raw receipt, and the verified A35 baseline archive. No hidden placeholders.
payload = {p: (ROOT / p).read_bytes() for p in sorted(set(source["files"]) | set(changed))}
for p in BASE.rglob("*"):
    if p.is_file() and not p.is_relative_to(OUT):
        payload[str(p.relative_to(ROOT))] = p.read_bytes()
for p in OUT.iterdir():
    if p.is_file():
        payload[str(p.relative_to(ROOT))] = p.read_bytes()
# Retain all SQLite/plain fixture files from this checkpoint's private roots.
# Never follow links or include arbitrary path trees.
for p in BASE.glob("round-*/fixture-root.json"):
    root = pathlib.Path(json.loads(p.read_text())["path"])
    if not root.is_dir():
        continue
    if not str(root).startswith("/tmp/rahal-p212-a361-") or root.resolve() != root:
        raise RuntimeError("NONPRIVATE_FIXTURE_EXPORT")
    for f in root.iterdir():
        if f.is_file() and not f.is_symlink():
            payload["disposable-fixtures/" + p.parent.name + "/" + f.name] = f.read_bytes()
a35 = ROOT / "generated-artifacts/p212-a35/final/A35-complete-source-and-evidence.zip"
if sha(a35) != baseline["a35ZIPsha256"]:
    raise RuntimeError("A35_ARCHIVE_DIVERGED")
payload[str(a35.relative_to(ROOT))] = a35.read_bytes()
manifest = [{"path": p, "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()} for p, b in sorted(payload.items())]
save("archive-content-manifest.json", manifest)
# Manifest itself is a separate verified sidecar to avoid self-reference.
def construct():
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for path, blob in sorted(payload.items()):
            entry = zipfile.ZipInfo(path, (2026, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            entry.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(entry, blob, compresslevel=9)
    return data.getvalue()
first, second = construct(), construct()
if first != second:
    raise RuntimeError("NONDETERMINISTIC_ARCHIVE")
name = "A361-complete-source-and-evidence.zip"
(OUT / name).write_bytes(first)
archive = zipfile.ZipFile(io.BytesIO(first))
if archive.testzip() is not None:
    raise RuntimeError("ZIP_CRC_FAILED")
for row in manifest:
    if hashlib.sha256(archive.read(row["path"])).hexdigest() != row["sha256"]:
        raise RuntimeError("ZIP_PAYLOAD_HASH_FAILED")
for p, h in source["files"].items():
    if hashlib.sha256(archive.read(p)).hexdigest() != h:
        raise RuntimeError("ZIP_SOURCE_HASH_FAILED")
verification = {"archive": name, "sha256": sha(OUT / name), "bytes": len(first), "entries": len(manifest),
                "twoIndependentConstructionsByteIdentical": True, "allPayloadHashesVerified": True,
                "allSourceEntriesVerified": len(source["files"]), "sidecarManifestSHA256": sha(OUT / "archive-content-manifest.json")}
save("archive-verification.json", verification)
(OUT / (name + ".sha256")).write_text(verification["sha256"] + "  " + name + "\n")
print(json.dumps(verification, indent=2))
