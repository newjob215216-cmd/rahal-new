import hashlib
import json
import pathlib
import subprocess
from urllib.parse import urlsplit, urlunsplit

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/development-sync-20261125"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
BASE = "ca863a77b33cbdf04ba959b431bec1eac64391d3"
TARGET = "9f75dc6a4a3640f408008e3f8a0d2e1131833273"
LOCAL = "1b6bf883b7704220dec1e290ad1ed99d0e70a72d"
MAIN = "f53eabb3c6a552b603d9d169a146281a765d2f86"
EXPECTED = [
    "53614a1da17d39da4a08932929c8499043fb9c61",
    "e6002e950e4198171741820c1535d6b6e2f4fd0a",
    TARGET,
]


def git(*args):
    return subprocess.check_output(G + list(args), stderr=subprocess.PIPE)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, data):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as stream:
        stream.write(data if isinstance(data, bytes) else data.encode())


assert git("rev-parse", "HEAD").decode().strip() == LOCAL
assert git("branch", "--show-current").decode().strip() == "chore/dev-workspace-auth-hardening"
assert not git("status", "--porcelain=v1", "-z")
assert git("rev-list", "--reverse", BASE + ".." + TARGET).decode().splitlines() == EXPECTED
assert git("rev-parse", LOCAL + "^").decode().strip() == TARGET
subprocess.run(G + ["merge-base", "--is-ancestor", BASE, TARGET], check=True)
subprocess.run(G + ["merge-base", "--is-ancestor", TARGET, LOCAL], check=True)
previous = ROOT / "generated-artifacts/controlled-stabilization-20261125"
outgoing = git("diff", "--binary", "--no-ext-diff", "--no-textconv", BASE, TARGET)
assert outgoing == (previous / "COMPLETE_COMMITTED_OUTGOING.diff").read_bytes()
candidate = git("diff", "--binary", "--no-ext-diff", "--no-textconv", TARGET, LOCAL)
assert candidate == (previous / "COMPLETE_UNCOMMITTED.diff").read_bytes()
paths = git("diff", "--name-only", TARGET, LOCAL).decode().splitlines()
assert paths == ["docs/engineering/POST_PUSH_REVIEW.md", "scripts/ci/commands.json",
                 "scripts/ci/test_tooling.py"]
for path in paths:
    assert (ROOT / path).read_bytes() == (previous / "source" / path).read_bytes()
refs = git("ls-remote", "--symref", "origin", "HEAD", "refs/heads/main",
           "refs/heads/chore/dev-workspace-auth-hardening")
tips = {r.split()[1]: r.split()[0] for r in refs.decode().splitlines()
        if not r.startswith("ref:")}
assert tips["refs/heads/main"] == MAIN
assert tips["refs/heads/chore/dev-workspace-auth-hardening"] == BASE
save("before/remote-refs.txt", refs)
save("before/local-refs.txt", git("show-ref"))
save("before/status.txt", git("status", "--porcelain=v1", "--untracked-files=all"))
save("before/staged.diff", git("diff", "--cached", "--binary"))
save("before/working.diff", git("diff", "--binary"))
save("OUTGOING_THREE_COMMITS.diff", outgoing)
save("SEPARATE_UNPUBLISHED_CANDIDATE.diff", candidate)
save("OUTGOING_HISTORY.txt", git("log", "--reverse", "--format=%H %P %s", "--numstat", BASE + ".." + TARGET))
save("OUTGOING_NAME_STATUS.txt", git("diff", "--name-status", BASE, TARGET))
save("OUTGOING_STAT.txt", git("diff", "--stat", BASE, TARGET))
union = {}
for i in range(2):
    scopes = json.loads((previous / f"candidate/source-part-{i}.json").read_text())["policy"]["scopes"]
    target = OUT / f"before/source-part-{i}.json"
    command = ["python3", "-B", "scripts/rahal_source_manifest.py", "create",
               "--output", str(target.relative_to(ROOT))]
    for scope in scopes:
        command += ["--scope", scope]
    run = subprocess.run(command, capture_output=True)
    save(f"before/source-part-{i}.log", run.stdout + run.stderr)
    assert run.returncode == 0
    union.update(json.loads(target.read_text())["files"])
assert union == json.loads((previous / "candidate/source-union.json").read_text())
save("before/source-union.json", json.dumps(union, sort_keys=True, indent=2) + "\n")
raw_url = git("remote", "get-url", "--push", "origin").decode().strip()
url = urlsplit(raw_url)
assert url.hostname == "github.replit.internal" and url.path == "/newjob215216-cmd/rahal.git"
record = {
    "branch": "chore/dev-workspace-auth-hardening", "workspace": str(ROOT),
    "local_head": LOCAL, "local_tree": git("rev-parse", LOCAL + "^{tree}").decode().strip(),
    "local_parent": TARGET, "authorized_target": TARGET,
    "target_tree": git("rev-parse", TARGET + "^{tree}").decode().strip(),
    "target_parent": git("rev-parse", TARGET + "^").decode().strip(),
    "development_before": BASE, "main_before": MAIN, "outgoing_commits": EXPECTED,
    "outgoing_diff_sha256": sha(outgoing), "candidate_diff_sha256": sha(candidate),
    "candidate_status": "Already committed locally in preserved descendant; not authorized for this push",
    "candidate_paths": paths, "reviewed_evidence_matches": True,
    "index_sha256": sha((ROOT / ".git/index").read_bytes()),
    "staged_entries_sha256": sha(git("ls-files", "--stage", "-z")),
    "eligible_source_entries": len(union),
    "origin_redacted": urlunsplit((url.scheme, url.hostname, url.path, "", "")),
}
save("PREFLIGHT.json", json.dumps(record, indent=2) + "\n")
print(json.dumps(record, indent=2))
