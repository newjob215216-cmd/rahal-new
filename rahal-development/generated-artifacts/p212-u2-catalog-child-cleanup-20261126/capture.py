"""Fresh pre-edit snapshot; reads source/Git and writes only this ignored directory."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
PREV = R / "generated-artifacts/p212-u2-scratch-preparation-cleanup-20261126"
FIRST = R / "generated-artifacts/p212-u2-inspection-cleanup-20261126"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
     "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def sha(b):
    return hashlib.sha256(b).hexdigest()


def git(*args):
    return subprocess.check_output(G + list(args), cwd=R)


def save(name, data):
    p = O / name
    if p.exists():
        raise RuntimeError("Refusing evidence overwrite")
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(data)


def js(name, data):
    save(name, (json.dumps(data, indent=2) + "\n").encode())


initial = {"utc": datetime.datetime.now(datetime.timezone.utc).isoformat(), "workspace": str(R),
           "branch": git("branch", "--show-current").decode().strip(),
           "head": git("rev-parse", "HEAD").decode().strip(), "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
           "index_sha256": sha((R / ".git/index").read_bytes()),
           "staged_sha256": sha(git("ls-files", "--stage", "-z")),
           "status": git("status", "--porcelain=v1").decode()}
js("before-identity.json", initial)
for name, args in [
    ("before-working.diff", ["diff", "--binary", "--no-ext-diff", "--no-textconv"]),
    ("before-staged.diff", ["diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv"]),
    ("before-index-entries.bin", ["ls-files", "--stage", "-z"]),
    ("before-index-flags.txt", ["ls-files", "-v"]),
    ("before-refs.txt", ["show-ref"]),
    ("before-local-history.txt", ["log", "-5", "--format=%H %P %s"]),
]:
    save(name, git(*args))
save("before-graph.txt", b"\n".join(sorted(set(git("log", "--all", "--reflog", "--format=%H %P").splitlines()))) + b"\n")
previous = {p: v["after"] for p, v in json.loads((FIRST / "SOURCE_HASHES.json").read_text()).items()}
previous.update({v["path"]: v["after_sha256"] for v in json.loads((PREV / "SOURCE_HASHES.json").read_text())})
if len(previous) != 7 or any(sha((R / p).read_bytes()) != v for p, v in previous.items()):
    raise RuntimeError("Previous seven files require reconciliation")
js("previous-seven-source-bindings.json", previous)
parts = []
for i in (0, 1):
    old = json.loads((PREV / f"after-manifest-{i}.json").read_text())
    argv = ["python3", "-B", "scripts/rahal_source_manifest.py", "create",
            "--output", str(O / f"before-manifest-{i}.json")]
    for scope in old["policy"]["scopes"]:
        argv += ["--scope", scope]
    r = subprocess.run(argv, cwd=R, capture_output=True)
    save(f"before-manifest-{i}.stdout", r.stdout)
    save(f"before-manifest-{i}.stderr", r.stderr)
    if r.returncode:
        raise RuntimeError("Manifest capture failed")
    parts.append(json.loads((O / f"before-manifest-{i}.json").read_text()))
union = {"files": {k: v for p in parts for k, v in p["files"].items()},
         "missing_paths": sorted({v for p in parts for v in p["missing_paths"]}),
         "excluded_paths": {k: v for p in parts for k, v in p["excluded_paths"].items()
                            if v != "outside explicit source scope"}}
js("before-source-union.json", union)
source = "artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts"
save("before-images/" + source, (R / source).read_bytes())
directive = R / "attached_assets/Pasted-OWNER-DIRECTIVE-WORKSTREAM-RAHAL-P2-12-ACTIVE-UNIT-U2-S_1795656201142.txt"
inputs = {"format": "rahal-umbrella-baseline-v1", "repository": "newjob215216-cmd/rahal",
          **{k: initial[k] for k in ("branch", "head", "tree")},
          "parent_commit_graph_sha256": sha((O / "before-graph.txt").read_bytes()),
          "staged_content_sha256": initial["staged_sha256"],
          "working_diff_sha256": sha((O / "before-working.diff").read_bytes()),
          "untracked_manifest_sha256": sha(b"{}"),
          "source_manifest_sha256": sha(json.dumps(union, sort_keys=True, separators=(",", ":")).encode()),
          "references": {"owner_directive_sha256": sha(directive.read_bytes()),
                         "previous_two_file_package_sha256": sha((PREV / "RAHAL_P2.12_U2_SCRATCH_PREPARATION_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip").read_bytes()),
                         "previous_five_file_package_sha256": sha((FIRST / "RAHAL_P2.12_U2_INSPECTION_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip").read_bytes())}}
if initial["status"]:
    raise RuntimeError("Unexpected initial changes require reconciliation")
js("umbrella-baseline.json", {"inputs": inputs, "sha256": sha(json.dumps(inputs, sort_keys=True, separators=(",", ":")).encode())})
for p in O.rglob("*"):
    if p.is_file() and p.name != "capture.py":
        p.chmod(0o444)
print(json.dumps({"identity": initial, "previous_seven": "all match exact delivered hashes",
                  "source_count": len(union["files"])}, indent=2))
