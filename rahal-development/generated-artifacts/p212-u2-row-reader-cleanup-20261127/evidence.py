"""Task-local evidence collection. Never edits source, Git, or prior evidence."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import resource

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
GIT = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
       "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
PREFIX = "artifacts/rahal/lib/rawEvidence/persistence/"
FILES = [PREFIX + n for n in ["catalogAcquireA28.node.ts", "catalogReaderA28.node.c",
         "rowReaderCleanup.node.test.ts", "rowReaderCleanup.node.test.c"]]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def git(*args):
    return subprocess.check_output(GIT + list(args), cwd=ROOT)


def write(name, data):
    p = OUT / name
    p.parent.mkdir(parents=True, exist_ok=True)
    with p.open("xb") as f:
        f.write(data if isinstance(data, bytes) else
                (json.dumps(data, indent=2) + "\n").encode())


def identity():
    index = ROOT / git("rev-parse", "--git-path", "index").decode().strip()
    return {"head": git("rev-parse", "HEAD").decode().strip(),
            "parent": git("rev-parse", "HEAD^").decode().strip(),
            "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
            "branch": git("branch", "--show-current").decode().strip(),
            "indexSHA256": sha(index.read_bytes()),
            "stagedSHA256": sha(git("diff", "--cached", "--binary")),
            "flagsSHA256": sha(git("ls-files", "-v", "-z")),
            "refsSHA256": sha(git("for-each-ref", "--format=%(refname) %(objectname) %(upstream)")),
            "status": git("status", "--porcelain=v1", "--untracked-files=all").decode()}


if sys.argv[1] == "baseline":
    entry = identity()
    assert entry["head"] == "ccf139bfaf2b49bb590a047a9e5c42e5422da3d8"
    assert entry["indexSHA256"] == "d1ca42d9c7ba0d0a36ac5382f5e7f56b9cd048425a5d0d9a44ffb874a756586d"
    assert entry["status"] == ""
    manifest = json.loads((ROOT / "generated-artifacts/p212-u2-wave4-infrastructure-20261126/after-source.json").read_text())
    assert len(manifest) == 4755
    assert all(sha((ROOT / p).read_bytes()) == v["sha256"] for p, v in manifest.items())
    write("baseline.json", entry)
    write("before-source.json", manifest)
    for p in FILES:
        if (ROOT / p).is_file():
            write("before/" + p, (ROOT / p).read_bytes())
    print(json.dumps(entry, indent=2))
elif sys.argv[1] == "run":
    label, cmd = sys.argv[2], sys.argv[3:]
    assert not (OUT / (label + ".json")).exists()
    inputs = {p: sha((ROOT / p).read_bytes()) for p in FILES if (ROOT / p).is_file()}
    start = datetime.datetime.now(datetime.timezone.utc).isoformat()
    env = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C"}
    result = subprocess.run(cmd, cwd=ROOT, env=env, capture_output=True, timeout=180,
                            preexec_fn=lambda: resource.setrlimit(resource.RLIMIT_CORE, (0, 0)))
    write(label + ".stdout", result.stdout)
    write(label + ".stderr", result.stderr)
    receipt = {"command": cmd, "exitCode": result.returncode, "startedUTC": start,
               "inputs": inputs, "stdoutSHA256": sha(result.stdout),
               "stderrSHA256": sha(result.stderr), "identity": identity(),
               "executable": str(Path(shutil.which(cmd[0])).resolve()),
               "executableSHA256": sha(Path(shutil.which(cmd[0])).resolve().read_bytes()),
               "scope": "FOCUSED_TOOLING_OR_STUB_API_TEST_NOT_SQLITE_RUNTIME_QUALIFICATION"}
    write(label + ".json", receipt)
    print(result.stdout.decode(errors="replace"), result.stderr.decode(errors="replace"))
    print(json.dumps({"command": cmd, "exitCode": result.returncode}))
    sys.exit(result.returncode)
elif sys.argv[1] == "finish":
    entry = json.loads((OUT / "baseline.json").read_text())
    end = identity()
    assert all(end[k] == entry[k] for k in entry if k != "status")
    before = json.loads((OUT / "before-source.json").read_text())
    changed = [p for p, v in before.items() if sha((ROOT / p).read_bytes()) != v["sha256"]]
    assert set(changed) == set(FILES[:2]), changed
    assert set(git("ls-files", "--others", "--exclude-standard").decode().splitlines()) == set(FILES[2:])
    write("ending.json", end)
    inventory = {}
    for p in FILES:
        b = (OUT / "before" / p)
        inventory[p] = {"before": sha(b.read_bytes()) if b.exists() else None,
                        "after": sha((ROOT / p).read_bytes())}
        write("source/" + p, (ROOT / p).read_bytes())
    write("changed-files.json", inventory)
    diff = git("diff", "--binary", "--", *FILES[:2])
    for p in FILES[2:]:
        r = subprocess.run(GIT + ["diff", "--no-index", "--", "/dev/null", p],
                           cwd=ROOT, capture_output=True)
        assert r.returncode == 1
        diff += r.stdout
    write("complete.diff", diff)
    print(json.dumps({"preservation": "PASS", "unchangedBaselinePaths": 4753,
                      "changed": inventory, "ending": end}, indent=2))
