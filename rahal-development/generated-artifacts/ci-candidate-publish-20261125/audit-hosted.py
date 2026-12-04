"""Analyze verified original artifacts; no workflow, source or runtime execution."""
import hashlib
import json
import pathlib
import subprocess

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/ci-candidate-publish-20261125"
HANDOFF = ROOT / "generated-artifacts/ci/candidate-publication-20261125/round-0/handoff"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
TARGET = "1b6bf883b7704220dec1e290ad1ed99d0e70a72d"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, value):
    path = OUT / name
    with path.open("x") as stream:
        json.dump(value, stream, indent=2)
        stream.write("\n")


report = json.loads((HANDOFF / "verified-report.json").read_text())
receipt = json.loads((HANDOFF / "handoff-receipt.json").read_text())
assert report["identity"]["commit"] == TARGET
assert receipt["complete"] and receipt["remote_tip_verified"] and receipt["pushed_base_verified"]
assert receipt["report_sha256"] == sha((HANDOFF / "verified-report.json").read_bytes())
entries = json.loads((HANDOFF / "fast/source-manifest.json").read_text())["files"]
tree = subprocess.check_output(G + ["ls-tree", "-r", "-z", TARGET])
objects = {}
for row in tree.split(b"\0"):
    if row:
        meta, path = row.split(b"\t", 1)
        mode, kind, oid = meta.decode().split()
        objects[path.decode()] = (mode, kind, oid)
required = list(dict.fromkeys(objects[file][2] for file, entry in entries.items() if entry["kind"] == "file"))
data = subprocess.check_output(G + ["cat-file", "--batch"], input=("\n".join(required) + "\n").encode())
position, digests = 0, {}
for oid in required:
    end = data.index(b"\n", position)
    observed, kind, size = data[position:end].decode().split()
    assert observed == oid and kind == "blob"
    position = end + 1
    size = int(size)
    digests[oid] = sha(data[position:position + size])
    position += size + 1
assert position == len(data)
for file, entry in entries.items():
    if entry["kind"] == "file":
        assert digests[objects[file][2]] == entry["sha256"], file
for phase in ("fast", "component", "integration"):
    assert json.loads((HANDOFF / phase / "source-manifest.json").read_text())["files"] == entries

rows = []
historical = None
blockers = []
for phase, job in report["jobs"].items():
    for command in job["commands"]:
        row = {"phase": phase, **command}
        if "typecheck:historical-health" in command["command"]:
            historical = row
            row["raw_log"] = str((HANDOFF / phase / command["receipt"].replace(".json", ".log")).relative_to(ROOT))
        rows.append(row)
    blockers.extend({"phase": phase, **finding} for finding in job["findings"])
assert historical is not None
for file in sorted((HANDOFF / "component").glob("component-blocked-*.json")):
    save("NATIVE_BLOCKER_RECEIPT.json", json.loads(file.read_text()))
summary = {
    "identity": report["identity"],
    "run_url": f"https://github.com/newjob215216-cmd/rahal/actions/runs/{report['identity']['run_id']}",
    "review_overall": report["overall"],
    "job_status": {key: job["status"] for key, job in report["jobs"].items()},
    "verified_source_entries": len(entries),
    "source_bytes_match_published_git_tree": True,
    "historical_command": historical,
    "all_command_results": rows,
    "findings": blockers,
    "qualification": report["qualification"],
    "automatic_stage_commit": "NOT PROVEN",
}
save("HOSTED_RESULTS.json", summary)
print(json.dumps({"run": summary["run_url"], "overall": summary["review_overall"],
                  "jobs": summary["job_status"], "historical": historical,
                  "findings": [(f["classification"], f["disposition"]) for f in blockers]}, indent=2))
