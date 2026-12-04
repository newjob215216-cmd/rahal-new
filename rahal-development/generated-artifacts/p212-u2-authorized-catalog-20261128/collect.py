"""Collect bounded historical evidence; no test/runtime/provider execution."""
from pathlib import Path
import hashlib
import json
import re
import runpy
import sys
import zipfile

ROOT = Path.cwd()
BASE = Path(__file__).resolve().parent
OUT = BASE/sys.argv[1]
E = runpy.run_path(str(BASE/"evidence.py"))
git = E["git"]
def put(name, data):
    path = OUT/name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as f:
        f.write(data)
def save(name, value):
    put(name,(json.dumps(value,indent=2)+"\n").encode())
sha = lambda b: hashlib.sha256(b).hexdigest()
before = json.loads((BASE/"before-source-manifest.json").read_text())

archive = ROOT/"attached_assets/0_RAHAL_Two_Approved_Decision_Documents_1795873226637.zip"
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    expected = z.read("RAHAL_Two_Approved_Decision_Documents_SHA256SUMS.txt").decode()
    verified = {}
    for line in expected.splitlines():
        match = re.fullmatch(r"([a-f0-9]{64})  (.+)  \((\d+) bytes\)", line)
        assert match
        digest, name, size = match.groups()
        data = z.read(name)
        assert sha(data) == digest and len(data) == int(size)
        verified[name] = {"sha256": digest, "bytes": len(data)}
        put("authority/approved-decisions/"+name, data)
save("authority/approved-decisions-verification.json",
     {"archive":str(archive.relative_to(ROOT)),"archiveSHA256":sha(archive.read_bytes()),"verified":verified})
prior = ROOT/"generated-artifacts/p212-u2-f02-provenance-authority-20261128"
for name in ["ODR.pdf","ODR.txt","LOCKSTEP.pdf","LOCKSTEP.txt","W2.txt","W3.txt","W4I.txt"]:
    put("authority/retained/"+name,(prior/"authority"/name).read_bytes())
for name in ["REPORT.md","COMMIT_PROVENANCE.md","GENESIS_RECOVERY_MATRIX.md","preservation.json"]:
    put("historical/F02-authority-audit/"+name,(prior/name).read_bytes())

families = [
    ("Wave 1 cleanup","p212-u2-inspection-cleanup-20261126","Cleanup/error preservation"),
    ("Wave 2","p212-u2-wave2-20261126","Metadata admission and first-effect wiring"),
    ("Wave 3","p212-u2-wave3-20261126","Markers/recovery/checkpoint binding"),
    ("Wave 4","p212-u2-wave4-20261126","Retirement/refusal/raw handoff"),
    ("Wave 4 infrastructure","p212-u2-wave4-infrastructure-20261126","Provider/storage/lifecycle continuity"),
]
matrix, package_preservation = [], {}
for label, folder, criterion in families:
    base = ROOT/"generated-artifacts"/folder
    path = next(base.glob("*.zip"))
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        checksums = z.read("SHA256SUMS").decode()
        count = 0
        for line in checksums.splitlines():
            expected, name = line.split("  ",1)
            assert sha(z.read(name)) == expected
            count += 1
    package_preservation[str(path.relative_to(ROOT))] = sha(path.read_bytes())
    manifest = {"files":{}}
    manifest_inputs = {}
    for name in ["after-manifest-0.json","after-manifest-1.json"]:
        path_part = base/name
        part = json.loads(path_part.read_text())
        manifest["files"].update(part["files"])
        manifest_inputs[str(path_part.relative_to(ROOT))] = sha(path_part.read_bytes())
    manifest_bytes = (json.dumps(manifest,sort_keys=True)+"\n").encode()
    source = manifest["files"]
    changes = [n for n,e in source.items() if n not in before["files"] or before["files"][n] != e]
    same = [n for n,e in source.items() if before["files"].get(n) == e]
    put("historical/"+folder+"/source-manifest.json",manifest_bytes)
    receipts = []
    for pattern in ["*receipt*.json"]:
        receipts += sorted(base.glob(pattern))
    # Bind every retained command record, not only successful final attempts.
    receipts += sorted(base.glob("checks-attempt*/*receipt*.json"))
    receipt_rows = []
    for receipt_path in sorted(set(receipts)):
        relative = receipt_path.relative_to(base)
        data = json.loads(receipt_path.read_text())
        put("historical/"+folder+"/"+str(relative), receipt_path.read_bytes())
        item = {"path":str(receipt_path.relative_to(ROOT)),
                "sha256":sha(receipt_path.read_bytes()),"record":data}
        logs = []
        stem = receipt_path.name.replace(".receipt.json","")
        for ext in ["stdout","stderr"]:
            log = receipt_path.with_name(stem+"."+ext)
            if log.is_file():
                raw = log.read_bytes()
                put("historical/"+folder+"/"+str(log.relative_to(base)),raw)
                logs.append({"path":str(log.relative_to(ROOT)),"sha256":sha(raw),
                             "recordedHashMatches": data.get(ext+"_sha256")==sha(raw) if isinstance(data,dict) else None})
        item["logs"] = logs
        receipt_rows.append(item)
    save("historical/"+folder+"/command-records.json",receipt_rows)
    matrix.append({
        "wave":label,"requirementCoveredHistorically":criterion,
        "archive":str(path.relative_to(ROOT)),"archiveSHA256":sha(path.read_bytes()),
        "CRCVerified":True,"checksummedEntriesVerified":count,
        "originalSourceIdentity":json.loads((base/("before-identity.json")).read_text()) if (base/"before-identity.json").exists() else None,
        "manifestSHA256":sha(manifest_bytes),"manifestInputs":manifest_inputs,"unchangedSourceCount":len(same),
        "changedPathsSinceHistoricalSource":changes,
        "currentApplicability":"Retained construction/continuity evidence; no whole historical runtime batch promoted to current-source acceptance",
        "reuse":"Unchanged source and historical result identities preserved; changed dependencies explicitly invalidate whole-batch acceptance",
        "commandRecordIndex":"historical/"+folder+"/command-records.json",
    })
save("evidence-applicability.json",matrix)
save("prior-package-hashes.json",package_preservation)
put("outgoing-history.txt",git("log","--reverse","--format=%H %T %P %s",
    "1b6bf883b7704220dec1e290ad1ed99d0e70a72d..HEAD"))
put("outgoing-name-status.txt",git("diff","--name-status",
    "1b6bf883b7704220dec1e290ad1ed99d0e70a72d","HEAD","--"))
put("outgoing-stat.txt",git("diff","--stat",
    "1b6bf883b7704220dec1e290ad1ed99d0e70a72d","HEAD","--"))
save("publication-boundary.json",{
    "remoteDevelopment":"1b6bf883b7704220dec1e290ad1ed99d0e70a72d",
    "outgoingCounts":git("rev-list","--left-right","--count",
        "1b6bf883b7704220dec1e290ad1ed99d0e70a72d...HEAD").decode().strip(),
    "status":"BLOCKED","reason":"Complete pre-existing outgoing scope is not a clean reviewed publication candidate; F01 attribution/authorization remains unproven in retained local audit. No write guard bypass or remote publication attempted.",
    "gitWritesPerformed":False,"hostedChecksForWorkingCandidate":"NOT_RUN",
    "regressionDispatch":"NOT_RUN: hosted workflow registration list does not include Regression",
})
workflow_rows = []
for path in sorted((ROOT/".github/workflows").glob("*.yml")):
    text = path.read_text()
    put("workflow-inputs/"+path.name,path.read_bytes())
    workflow_rows.append({"path":str(path.relative_to(ROOT)),"sha256":sha(path.read_bytes()),
        "triggersAndDependencies":[line for line in text.splitlines() if
                                  re.search(r"workflow_call|workflow_dispatch|schedule:|cron:|push:|branches:|needs:|uses:.*workflows/|permissions:|contents:|actions:",line)],
        "qualification":"Readiness only; not native qualification" if "qualification" in path.name else None})
save("workflow-inventory.json",workflow_rows)
print(json.dumps({"priorPackages":len(matrix),"authorityPayloads":len(verified),
                  "outgoing":git("rev-list","--left-right","--count",
                  "1b6bf883b7704220dec1e290ad1ed99d0e70a72d...HEAD").decode().strip()}))
