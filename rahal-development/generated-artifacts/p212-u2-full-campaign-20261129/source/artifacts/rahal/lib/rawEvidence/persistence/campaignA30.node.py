"""Canonical, append-only A30 implementation/test index. No database access."""
import argparse
import datetime
import hashlib
import json
import pathlib
import shutil
import subprocess

P = pathlib.Path(__file__).resolve().parent
OUT = P / "native-artifacts/a30"
ROOT = P.parents[4]

def sha(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1048576), b""):
            h.update(block)
    return h.hexdigest()

def sources():
    return {str(f.relative_to(ROOT)): sha(f) for f in sorted(P.iterdir()) if f.is_file()}

def fresh_json(path, value):
    with path.open("x") as stream:
        json.dump(value, stream, indent=2)
        stream.write("\n")

parser = argparse.ArgumentParser()
parser.add_argument("action", choices=("start", "record"))
parser.add_argument("--receipt")
args = parser.parse_args()
if args.action == "start":
    OUT.mkdir(mode=0o700, exist_ok=False)
    retained = OUT / "baseline"
    retained.mkdir(mode=0o700)
    before = sources()
    for source in P.iterdir():
        if source.is_file():
            shutil.copy2(source, retained / source.name)
    preserved = {}
    for version in ("a28", "a29"):
        folder = P / "native-artifacts" / version
        preserved[version] = {str(f.relative_to(folder)): sha(f) for f in sorted(folder.rglob("*")) if f.is_file()}
    fresh_json(OUT / "entry.json", {
        "head": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip(),
        "sources": before, "historicalArtifacts": preserved,
        "directive": {"path": "attached_assets/Pasted--OWNER-MASTER-DIRECTIVE-RAHAL-P2-12-A30-MASTER-ENGINEER_1795174420903.txt",
                      "sha256": sha(ROOT / "attached_assets/Pasted--OWNER-MASTER-DIRECTIVE-RAHAL-P2-12-A30-MASTER-ENGINEER_1795174420903.txt")},
    })
    fresh_json(OUT / "implementation-record.json", {"baseline": "A29", "items": [], "unitState":
        {"U1": "CLOSED_PREDECESSOR", "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED", "P2.12": "OPEN"},
        "officiallyClosedUnitsPercent": 25, "codeImplementationEstimatePercent": None})
    fresh_json(OUT / "test-index.json", {"executions": [], "historicalResultsCounted": 0})
else:
    incoming = json.loads(pathlib.Path(args.receipt).read_text())
    assert all(k in incoming for k in ("id", "unit", "implementation", "contract", "build", "test", "limitations", "next"))
    current = sources()
    base = json.loads((OUT / "entry.json").read_text())["sources"]
    incoming["sourceHashes"] = {f: {"before": base.get(f), "after": h} for f, h in current.items() if base.get(f) != h}
    incoming["recordedAt"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    archive = OUT / "records"
    archive.mkdir(exist_ok=True, mode=0o700)
    fresh_json(archive / (incoming["id"] + ".json"), incoming)
    record = json.loads((OUT / "implementation-record.json").read_text())
    record["items"].append(incoming)
    # The canonical index advances; immutable per-item records are never replaced.
    (OUT / "implementation-record.json").write_text(json.dumps(record, indent=2) + "\n")
    index = json.loads((OUT / "test-index.json").read_text())
    index["executions"].extend(incoming.get("executions", []))
    (OUT / "test-index.json").write_text(json.dumps(index, indent=2) + "\n")
print(json.dumps({"action": args.action, "record": str(OUT / "implementation-record.json")}))
