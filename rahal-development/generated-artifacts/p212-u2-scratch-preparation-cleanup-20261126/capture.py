"""Read-only source/Git snapshot before the second bounded U2 package."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
OLD = R / "generated-artifacts/p212-u2-inspection-cleanup-20261126"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
     "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def sha(b):
    return hashlib.sha256(b).hexdigest()


def git(*args):
    return subprocess.check_output(G + list(args), cwd=R)


def save(name, value):
    p = O / name
    if p.exists():
        raise RuntimeError("Evidence overwrite refused")
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(value)


def js(name, value):
    save(name, (json.dumps(value, indent=2) + "\n").encode())


identity = {"utc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "workspace": str(R), "branch": git("branch", "--show-current").decode().strip(),
            "head": git("rev-parse", "HEAD").decode().strip(),
            "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
            "index_sha256": sha((R / ".git/index").read_bytes()),
            "staged_sha256": sha(git("ls-files", "--stage", "-z")),
            "status": git("status", "--porcelain=v1").decode()}
js("before-identity.json", identity)
save("before-working.diff", git("diff", "--binary", "--no-ext-diff", "--no-textconv"))
save("before-staged.diff", git("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv"))
save("before-index-entries.bin", git("ls-files", "--stage", "-z"))
save("before-index-flags.txt", git("ls-files", "-v"))
save("before-refs.txt", git("show-ref"))
save("before-graph.txt", b"\n".join(sorted(set(git("log", "--all", "--reflog", "--format=%H %P").splitlines()))) + b"\n")
save("before-local-history.txt", git("log", "-5", "--format=%H %P %s"))
previous = json.loads((OLD / "SOURCE_HASHES.json").read_text())
for name, value in previous.items():
    if sha((R / name).read_bytes()) != value["after"]:
        raise RuntimeError("Previous package diverged; reconciliation required: " + name)
js("previous-five-source-bindings.json", previous)
parts = []
for i in (0, 1):
    prior = json.loads((OLD / f"after-manifest-{i}.json").read_text())
    cmd = ["python3", "-B", "scripts/rahal_source_manifest.py", "create",
           "--output", str(O / f"before-manifest-{i}.json")]
    for scope in prior["policy"]["scopes"]:
        cmd += ["--scope", scope]
    result = subprocess.run(cmd, cwd=R, capture_output=True)
    save(f"before-manifest-{i}.stdout", result.stdout)
    save(f"before-manifest-{i}.stderr", result.stderr)
    if result.returncode:
        raise RuntimeError("Manifest capture failed")
    parts.append(json.loads((O / f"before-manifest-{i}.json").read_text()))
union = {"files": {k: v for p in parts for k, v in p["files"].items()},
         "missing_paths": sorted({v for p in parts for v in p["missing_paths"]}),
         "excluded_paths": {k: v for p in parts for k, v in p["excluded_paths"].items()
                            if v != "outside explicit source scope"}}
js("before-source-union.json", union)
source = "artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts"
save("before-images/" + source, (R / source).read_bytes())
directive = R / "attached_assets/Pasted-WORKSTREAM-RAHAL-P2-12-ACTIVE-UNIT-U2-Schema-and-Catalo_1795654930827.txt"
inputs = {"format": "rahal-umbrella-baseline-v1", "repository": "newjob215216-cmd/rahal",
          **{k: identity[k] for k in ("branch", "head", "tree")},
          "parent_commit_graph_sha256": sha((O / "before-graph.txt").read_bytes()),
          "staged_content_sha256": identity["staged_sha256"],
          "working_diff_sha256": sha((O / "before-working.diff").read_bytes()),
          "untracked_manifest_sha256": sha(b"{}"),
          "source_manifest_sha256": sha(json.dumps(union, sort_keys=True, separators=(",", ":")).encode()),
          "references": {"owner_directive_sha256": sha(directive.read_bytes()),
                         "prior_package_sha256": sha((OLD / "RAHAL_P2.12_U2_INSPECTION_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip").read_bytes())}}
if identity["status"]:
    raise RuntimeError("Unexpected initial changes require reconciliation before editing")
js("umbrella-baseline.json", {"inputs": inputs, "sha256": sha(json.dumps(inputs, sort_keys=True, separators=(",", ":")).encode())})
for p in O.rglob("*"):
    if p.is_file() and p.name != "capture.py":
        p.chmod(0o444)
print(json.dumps({"identity": identity, "source_count": len(union["files"]),
                  "previous_five": "all match previous delivered hashes"}, indent=2))
