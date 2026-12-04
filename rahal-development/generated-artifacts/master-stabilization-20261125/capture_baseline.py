import hashlib
import json
import pathlib
import subprocess
import zipfile

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/master-stabilization-20261125"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def git(*args):
    return subprocess.check_output(G + list(args))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, data):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as stream:
        stream.write(data if isinstance(data, bytes) else data.encode())


head = git("rev-parse", "HEAD").decode().strip()
tree = git("rev-parse", "HEAD^{tree}").decode().strip()
branch = git("branch", "--show-current").decode().strip()
assert branch == "chore/dev-workspace-auth-hardening"
refs = git("ls-remote", "--symref", "origin", "HEAD", "refs/heads/main",
           "refs/heads/chore/dev-workspace-auth-hardening")
save("baseline/remote-refs.txt", refs)
tips = {line.split()[1]: line.split()[0] for line in refs.decode().splitlines()
        if not line.startswith("ref:")}
development = tips["refs/heads/chore/dev-workspace-auth-hardening"]
graph = git("log", "--all", "--reflog", "--format=%H %P")
staged = git("ls-files", "--stage", "-z")
working = git("diff", "--binary", "--no-ext-diff", "--no-textconv")
save("baseline/graph.txt", graph)
save("baseline/staged-entries", staged)
save("baseline/working.diff", working)
save("baseline/staged.diff", git("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv"))
save("baseline/status.txt", git("status", "--porcelain=v1", "--untracked-files=all"))
save("baseline/local-refs.txt", git("show-ref"))
save("baseline/index-observed", (ROOT / ".git/index").read_bytes())
prior = ROOT / "generated-artifacts/health-concurrency-approved-20261125"
parts = []
for index in range(2):
    old = json.loads((prior / f"before-source-part-{index}.json").read_text())
    scopes = list(old["policy"]["scopes"])
    if index == 1:
        untracked = git("ls-files", "--others", "--exclude-standard", "-z").decode().split("\0")
        scopes += [path for path in untracked if path and path not in scopes]
    manifest = OUT / f"baseline/source-part-{index}.json"
    command = ["python3", "-B", "scripts/rahal_source_manifest.py", "create",
               "--output", str(manifest.relative_to(ROOT))]
    for scope in scopes:
        command += ["--scope", scope]
    run = subprocess.run(command, capture_output=True)
    save(f"baseline/source-part-{index}.log", run.stdout + run.stderr)
    assert run.returncode == 0
    parts.append(json.loads(manifest.read_text()))
files = {}
for part in parts:
    assert not (files.keys() & part["files"].keys())
    files.update(part["files"])
save("baseline/source-union.json", json.dumps(files, sort_keys=True, indent=2) + "\n")
untracked_bindings = {path: files[path] for path in
                      git("ls-files", "--others", "--exclude-standard", "-z").decode().split("\0")
                      if path and path in files}
save("baseline/untracked-bindings.json", json.dumps(untracked_bindings, indent=2) + "\n")
for path in ["artifacts/api-server/scripts/typecheck.mjs",
             "artifacts/api-server/scripts/typecheck.test.mjs",
             "docs/engineering/HISTORICAL_HEALTH_COMPILATION.md"]:
    save("before-images/" + path, (ROOT / path).read_bytes())
for path in untracked_bindings:
    save("baseline/untracked-before-images/" + path, (ROOT / path).read_bytes())
outgoing = git("rev-list", "--reverse", development + "..HEAD").decode().splitlines()
save("baseline/outgoing.txt", "\n".join(outgoing) + "\n")
save("baseline/outgoing.diff", git("diff", "--binary", "--no-ext-diff", "--no-textconv", development, "HEAD"))
known = {
    "e51498a0003fb4eb7605cd7b02c810fbd0a82d8e":
        ("generated-artifacts/workflow-correction-20261125/RAHAL_WORKFLOW_CORRECTION_SOURCE_AND_EVIDENCE.zip", "delivery/source/"),
    "eafb09b3af0de70f43a509ceca9e14ab2404568d":
        ("generated-artifacts/stabilization-historical-boundary-20261125/RAHAL_STABILIZATION_HISTORICAL_BOUNDARY_SOURCE_AND_EVIDENCE.zip", "delivery/source/"),
    "ca863a77b33cbdf04ba959b431bec1eac64391d3":
        ("generated-artifacts/health-concurrency-approved-20261125/RAHAL_HEALTH_CONCURRENCY_CORRECTION_SOURCE_AND_EVIDENCE.zip", "source/"),
}
bindings = []
for commit in outgoing:
    paths = git("diff-tree", "--no-commit-id", "--name-only", "-r", commit).decode().splitlines()
    row = {"commit": commit, "paths": paths}
    if commit in known:
        archive, prefix = known[commit]
        row["reviewed_archive_sha256"] = sha((ROOT / archive).read_bytes())
        with zipfile.ZipFile(ROOT / archive) as z:
            assert z.testzip() is None
            row["bindings"] = []
            for path in paths:
                content = git("show", commit + ":" + path)
                assert content == z.read(prefix + path)
                row["bindings"].append({"path": path, "sha256": sha(content)})
        row["reviewed"] = True
    else:
        row["reviewed"] = False
    bindings.append(row)
save("baseline/outgoing-bindings.json", json.dumps(bindings, indent=2) + "\n")
canonical = lambda data: json.dumps(data, sort_keys=True, separators=(",", ":")).encode("ascii")
fingerprint = {
    "format": "rahal-umbrella-baseline-v1", "repository": str(ROOT),
    "branch": branch, "head": head, "tree": tree,
    "parent_commit_graph_sha256": sha(b"\n".join(sorted(graph.splitlines())) + b"\n"),
    "staged_content_sha256": sha(staged), "working_diff_sha256": sha(working),
    "untracked_manifest_sha256": sha(canonical(untracked_bindings)),
    "source_manifest_sha256": sha(canonical({
        "files": files, "missing_paths": sorted(set(path for p in parts for path in p["missing_paths"])),
        "excluded_paths": {path: value for p in parts for path, value in p["excluded_paths"].items()
                           if value != "outside explicit source scope"},
    })),
    "references": {
        "owner_master_directive_sha256": sha((ROOT / "attached_assets/Pasted--RAHAL-MASTER-ENGINEERING-DIRECTIVE-Stabilization-Repos_1795629955534.txt").read_bytes()),
        "prior_stabilization_package_sha256": sha((ROOT / "generated-artifacts/stabilization-reconciliation-20261125/RAHAL_STABILIZATION_RECONCILIATION_SOURCE_AND_EVIDENCE.zip").read_bytes()),
    },
}
save("baseline/UMBRELLA_BASELINE.json", json.dumps({
    "inputs": fingerprint, "fingerprint": sha(canonical(fingerprint)),
    "remote_tips": tips, "source_count": len(files),
    "all_outgoing_reviewed": all(row["reviewed"] for row in bindings),
    "index_observed_sha256": sha((ROOT / ".git/index").read_bytes()),
}, indent=2) + "\n")
print(json.dumps({"head": head, "tree": tree, "outgoing": outgoing,
                  "untracked": list(untracked_bindings), "source_count": len(files)}, indent=2))
