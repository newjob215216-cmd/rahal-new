"""Read-only pre-edit provenance capture; write only this ignored evidence directory."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess
import urllib.parse

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
     "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def git(*args):
    return subprocess.check_output(G + list(args), cwd=R)


def digest(b):
    return hashlib.sha256(b).hexdigest()


def save(name, data):
    p = O / name
    if p.exists():
        raise RuntimeError("Evidence overwrite refused: " + str(p))
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(data)


def js(name, data):
    save(name, (json.dumps(data, indent=2) + "\n").encode())


identity = {
    "utc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "branch": git("branch", "--show-current").decode().strip(),
    "head": git("rev-parse", "HEAD").decode().strip(),
    "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
    "status": git("status", "--porcelain=v1").decode(),
    "index_sha256": digest((R / ".git/index").read_bytes()),
    "staged_sha256": digest(git("ls-files", "--stage", "-z")),
}
save("staged.diff", git("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv"))
save("before-working.diff", git("diff", "--binary", "--no-ext-diff", "--no-textconv"))
save("index-entries.bin", git("ls-files", "--stage", "-z"))
save("index-flags.txt", git("ls-files", "-v"))
save("refs.txt", git("show-ref"))
graph = b"\n".join(sorted(set(git("log", "--all", "--reflog", "--format=%H %P").splitlines()))) + b"\n"
save("graph.txt", graph)
save("local-history.txt", git("log", "-12", "--format=%H %P %s"))
save("remote-refs.txt", git("ls-remote", "--symref", "origin", "HEAD", "refs/heads/main",
                             "refs/heads/chore/dev-workspace-auth-hardening"))
u = urllib.parse.urlsplit(git("remote", "get-url", "origin").decode().strip())
identity["origin_redacted"] = urllib.parse.urlunsplit((u.scheme, u.hostname, u.path, "", ""))
js("before-identity.json", identity)
parts = []
for i in (0, 1):
    old = json.loads((R / f"generated-artifacts/p212-readiness-audit-20261126/source-part-{i}.json").read_text())
    scopes = old["policy"]["scopes"]
    output = O / f"before-manifest-{i}.json"
    cmd = ["python3", "-B", "scripts/rahal_source_manifest.py", "create", "--output", str(output)]
    for scope in scopes:
        cmd += ["--scope", scope]
    result = subprocess.run(cmd, cwd=R, capture_output=True)
    save(f"before-manifest-{i}.stdout", result.stdout)
    save(f"before-manifest-{i}.stderr", result.stderr)
    if result.returncode:
        raise RuntimeError("Manifest capture failed")
    parts.append(json.loads(output.read_text()))
files = {}
for part in parts:
    files.update(part["files"])
union = {"files": files, "missing_paths": sorted({v for p in parts for v in p["missing_paths"]}),
         "excluded_paths": {k: v for p in parts for k, v in p["excluded_paths"].items()
                            if v != "outside explicit source scope"}}
js("source-manifest-union.json", union)
directive = R / "attached_assets/Pasted--RAHAL-P2-12-AUTHORITY-RECONCILIATION-AND-U2-IMPLEMENTA_1795652489226.txt"
refs = {"owner_directive_sha256": digest(directive.read_bytes()),
        "prior_audit_zip_sha256": digest((R / "generated-artifacts/p212-readiness-audit-20261126/RAHAL_P2.12_U2_READINESS_U4_PREREQUISITE_AUDIT.zip").read_bytes())}
js("authority-bindings.json", refs)
fingerprint_input = {
    "format": "rahal-umbrella-baseline-v1", "repository": "newjob215216-cmd/rahal",
    "branch": identity["branch"], "head": identity["head"], "tree": identity["tree"],
    "parent_commit_graph_sha256": digest(graph), "staged_content_sha256": identity["staged_sha256"],
    "working_diff_sha256": digest((O / "before-working.diff").read_bytes()),
    "untracked_manifest_sha256": digest(b"{}"),
    "source_manifest_sha256": digest(json.dumps(union, sort_keys=True, separators=(",", ":")).encode("ascii")),
    "references": refs,
}
if identity["status"]:
    raise RuntimeError("Reconcile unexpected working changes before implementation")
js("umbrella-baseline.json", {"inputs": fingerprint_input, "sha256": digest(json.dumps(
    fingerprint_input, sort_keys=True, separators=(",", ":")).encode("ascii"))})
for name in ("catalogAcquireA28.node.ts", "inspectionProcessA24.node.ts", "workerTransformA29.node.mjs"):
    path = "artifacts/rahal/lib/rawEvidence/persistence/" + name
    save("before-images/" + path, (R / path).read_bytes())
for p in O.glob("before-*"):
    if p.is_file():
        p.chmod(0o444)
print(json.dumps({"identity": identity, "source_files": len(files), "before_images": 3}, indent=2))
