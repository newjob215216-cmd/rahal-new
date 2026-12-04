"""Bind source change package to read-only Git and already recorded checks."""
import collections
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import zipfile

root = Path.cwd()
evidence = Path(__file__).resolve().parent
baseline = json.loads((evidence / "before/identity.json").read_text())
binding = json.loads((evidence / "candidate-manifest-binding.json").read_text())
changes = binding["changes"]
git = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
       "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def g(*args):
    return subprocess.check_output([*git, *args], cwd=root)


def sha(data):
    return hashlib.sha256(data).hexdigest()


before = baseline["identity"]
after = {
    "branch": os.fsdecode(g("symbolic-ref", "--short", "HEAD")).strip(),
    "head_commit": os.fsdecode(g("rev-parse", "HEAD")).strip(),
    "head_tree": os.fsdecode(g("rev-parse", "HEAD^{tree}")).strip(),
    "index_sha256": sha(Path(os.fsdecode(g("rev-parse", "--git-path", "index")).strip()).read_bytes()),
}
assert all(after[key] == before[key] for key in after), after
assert g("diff", "--cached", "--binary") == (evidence / "before/staged.diff").read_bytes()
assert g("ls-files", "-s", "-z") == (evidence / "before/index-entries").read_bytes()
remote_after = dict(line.split() for line in (evidence / "remote-after.txt").read_text().splitlines())
assert remote_after == baseline["refs"]

historical = {}
historical_root = evidence.parent / "ci-stabilization"
for name, expected in baseline["historical_hashes"].items():
    source = historical_root / name
    if not source.is_file():
        [source] = evidence.parent.glob(f"umbrella-*/{name}")
    historical[name] = sha(source.read_bytes())
    assert historical[name] == expected, name

new = [name for name, state in changes.items() if state["before"] is None]
modified = [name for name, state in changes.items() if state["before"] is not None]
assert len(new) == 24 and len(modified) == 8
assert new == sorted(x for x in os.fsdecode(g("ls-files", "--others", "--exclude-standard", "-z")).split("\0") if x)
assert modified == sorted(x for x in os.fsdecode(g("diff", "--name-only", "-z", "HEAD")).split("\0") if x)
patch = g("diff", "--binary", "HEAD")
counts = os.fsdecode(g("diff", "--numstat", "HEAD")).splitlines()
for name in new:
    command = [*git, "diff", "--no-index", "--binary", "--", "/dev/null", name]
    result = subprocess.run(command, cwd=root, capture_output=True)
    assert result.returncode == 1 and not result.stderr and result.stdout
    patch += result.stdout
    check = subprocess.run([*git, "diff", "--no-index", "--check", "--", "/dev/null", name],
                           cwd=root, capture_output=True)
    assert check.returncode in (0, 1) and not check.stdout and not check.stderr, name
    counts.append(f"{len((root / name).read_bytes().splitlines())}\t0\t{name}")
(evidence / "complete-source.diff").write_bytes(patch)
(evidence / "changed-files.tsv").write_text(
    "status\tinsertions\tdeletions\tfile\n" +
    "\n".join(("A" if l.split("\t")[-1] in new else "M") + "\t" + l
              for l in sorted(counts, key=lambda x: x.split("\t")[-1])) + "\n")
outgoing = g("log", "--reverse", "--format=%H %s", f"{remote_after[after['branch']]}..HEAD")
(evidence / "outgoing-existing-commits.txt").write_bytes(outgoing)
after.update({
    "remote_refs": remote_after,
    "staged_changes": 0,
    "changed_files": len(changes),
    "all_other_manifest_files_unchanged": True,
    "tracked_diff_sha256": sha(g("diff", "--binary", "HEAD")),
    "complete_diff_sha256": sha(patch),
    "historical_inputs_verified": historical,
    "completed_git_push": False,
})
(evidence / "preservation.json").write_text(json.dumps(after, indent=2) + "\n")
health_pg = (historical_root / "postgres-server.log").read_text().splitlines()
health_raw = []
for index, line in enumerate(health_pg):
    if 'could not obtain lock on row in relation "sync_owner_state"' in line:
        health_raw.append("\n".join(f"{j+1}: {health_pg[j]}" for j in range(index, index+5)))
assert len(health_raw) == 8
(evidence / "health-nowait-postgres-excerpt.log").write_text("\n\n".join(health_raw) + "\n")

zip_path = evidence / "RAHAL_TASK15_APPLICATION_FOUNDATIONS_SOURCE_AND_EVIDENCE.zip"
include = [
    p for p in evidence.iterdir()
    if p.is_file() and p != zip_path and p.suffix not in {".zip"}
]
include.extend((evidence / "before").iterdir())
for prefix in ("affected-integrations", "maintenance-trace-ready"):
    include.extend(p for p in (evidence / prefix).iterdir() if p.is_file())

with zipfile.ZipFile(zip_path, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=7) as bundle:
    for path in sorted(include):
        bundle.write(path, str(path.relative_to(evidence)))
    historical_dependency = historical_root / "dependency-review.json"
    bundle.write(historical_dependency, "historical-dependency-review.json")
    for name, change in sorted(changes.items()):
        postimage = (root / name).read_bytes()
        assert sha(postimage) == change["after"]["sha256"], name
        bundle.writestr(f"source/{name}", postimage)
        if change["before"]:
            preimage = g("show", f"{before['head_commit']}:{name}")
            assert sha(preimage) == change["before"]["sha256"], name
            bundle.writestr(f"before-images/{name}", preimage)
with zipfile.ZipFile(zip_path) as bundle:
    assert bundle.testzip() is None
    assert sum(name.startswith("source/") for name in bundle.namelist()) == len(changes)
    assert sum(name.startswith("before-images/") for name in bundle.namelist()) == len(modified)
print(json.dumps({"file": str(zip_path.relative_to(root)), "size_bytes": zip_path.stat().st_size,
                  "sha256": sha(zip_path.read_bytes())}, indent=2))
