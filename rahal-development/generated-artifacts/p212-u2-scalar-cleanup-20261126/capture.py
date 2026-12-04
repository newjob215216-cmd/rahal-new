"""Read-only pre-edit identity/source capture; no source restoration or Git writes."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
LAST = R / "generated-artifacts/p212-u2-catalog-smoke-cleanup-20261126"
P = "artifacts/rahal/lib/rawEvidence/persistence/"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c", "core.untrackedCache=false",
     "-c", "diff.autoRefreshIndex=false"]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def git(*args):
    return subprocess.check_output(G + list(args), cwd=R)


def save(name, data):
    p = O / name
    if p.exists():
        raise RuntimeError("Refusing evidence overwrite: " + str(p))
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(data)


def js(name, value):
    save(name, (json.dumps(value, indent=2) + "\n").encode())


initial = {"utc": datetime.datetime.now(datetime.timezone.utc).isoformat(), "workspace": str(R),
           "branch": git("branch", "--show-current").decode().strip(), "head": git("rev-parse", "HEAD").decode().strip(),
           "tree": git("rev-parse", "HEAD^{tree}").decode().strip(), "index_sha256": sha((R / ".git/index").read_bytes()),
           "staged_sha256": sha(git("ls-files", "--stage", "-z")), "status": git("status", "--porcelain=v1").decode()}
js("before-identity.json", initial)
for name, args in [
    ("before-working.diff", ["diff", "--binary", "--no-ext-diff", "--no-textconv"]),
    ("before-staged.diff", ["diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv"]),
    ("before-index-entries.bin", ["ls-files", "--stage", "-z"]), ("before-index-flags.txt", ["ls-files", "-v"]),
    ("before-refs.txt", ["show-ref"]), ("before-local-history.txt", ["log", "-5", "--format=%H %P %s"]),
]:
    save(name, git(*args))
save("before-graph.txt", b"\n".join(sorted(set(git("log", "--all", "--reflog", "--format=%H %P").splitlines()))) + b"\n")
nine = json.loads((LAST / "previous-seven-source-bindings.json").read_text())
for row in json.loads((LAST / "previous-outer-cleanup-bindings.json").read_text()) + json.loads((LAST / "SOURCE_HASHES.json").read_text()):
    if row["path"] != P + "storeOwnership.node.ts":
        nine[row["path"]] = row["after_sha256"]
if len(nine) != 9 or any(sha((R / p).read_bytes()) != h for p, h in nine.items()):
    raise RuntimeError("Previous nine need reconciliation")
js("previous-nine-source-bindings.json", nine)
last_source = json.loads((LAST / "SOURCE_HASHES.json").read_text())
if any(sha((R / row["path"]).read_bytes()) != row["after_sha256"] for row in last_source):
    raise RuntimeError("Last delivery needs reconciliation")
js("previous-delivery-bindings.json", last_source)
parts = []
for i in (0, 1):
    old = json.loads((LAST / f"after-manifest-{i}.json").read_text())
    args = ["python3", "-B", "scripts/rahal_source_manifest.py", "create", "--output", str(O / f"before-manifest-{i}.json")]
    for scope in old["policy"]["scopes"]:
        args += ["--scope", scope]
    r = subprocess.run(args, cwd=R, capture_output=True)
    save(f"before-manifest-{i}.stdout", r.stdout)
    save(f"before-manifest-{i}.stderr", r.stderr)
    if r.returncode:
        raise RuntimeError("Manifest capture failed")
    parts.append(json.loads((O / f"before-manifest-{i}.json").read_text()))
union = {"files": {k: v for part in parts for k, v in part["files"].items()},
         "missing_paths": sorted({v for part in parts for v in part["missing_paths"]}),
         "excluded_paths": {k: v for part in parts for k, v in part["excluded_paths"].items()
                            if v != "outside explicit source scope"}}
js("before-source-union.json", union)
save("before-images/" + P + "storeOwnership.node.ts", (R / (P + "storeOwnership.node.ts")).read_bytes())
old_packages = json.loads((LAST / "umbrella-baseline.json").read_text())["inputs"]["references"]["prior_packages"]
packages = {**old_packages}
name = str((LAST / "RAHAL_P2.12_U2_CATALOG_SMOKE_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip").relative_to(R))
packages[name] = sha((R / name).read_bytes())
if any(sha((R / p).read_bytes()) != h for p, h in packages.items()):
    raise RuntimeError("Historical archive mismatch")
if initial["status"]:
    raise RuntimeError("Unexpected initial changes: reconcile before editing")
inputs = {"format": "rahal-umbrella-baseline-v1", "repository": "newjob215216-cmd/rahal",
          **{k: initial[k] for k in ("branch", "head", "tree")},
          "parent_commit_graph_sha256": sha((O / "before-graph.txt").read_bytes()), "staged_content_sha256": initial["staged_sha256"],
          "working_diff_sha256": sha((O / "before-working.diff").read_bytes()), "untracked_manifest_sha256": sha(b"{}"),
          "source_manifest_sha256": sha(json.dumps(union, sort_keys=True, separators=(",", ":")).encode()),
          "references": {
              "owner_directive_sha256": sha((R / "attached_assets/Pasted-OWNER-DIRECTIVE-PROJECT-RAHAL-ACTIVE-UNIT-P2-12-U2-SCHE_1795658171029.txt").read_bytes()),
              "owner_register_text_sha256": sha((R / "generated-artifacts/p212-readiness-audit-20261126/authority/RAHAL_Owner_Decision_Register.txt").read_bytes()),
              "prior_packages": packages}}
js("umbrella-baseline.json", {"inputs": inputs, "sha256": sha(json.dumps(inputs, sort_keys=True, separators=(",", ":")).encode())})
for p in O.rglob("*"):
    if p.is_file() and p.name != "capture.py":
        p.chmod(0o444)
print(json.dumps({"identity": initial, "previous_nine": "all exact matches", "latest_delivery": "exact match",
                  "source_count": len(union["files"])}, indent=2))
