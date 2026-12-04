"""Current Owner-authorized increment evidence; never writes Git or live data."""
from pathlib import Path
import hashlib
import json
import os
import runpy
import subprocess
import sys
from datetime import datetime, timezone

ROOT = Path.cwd()
OUT = Path(__file__).resolve().parent
M = runpy.run_path(str(ROOT / "scripts/rahal_source_manifest.py"))
GIT = M["GIT"]
DIRECTIVE = "attached_assets/Pasted-PROJECT-OWNER-AUTHORIZATION-The-Owner-has-explicitly-ap_1795872776175.txt"

def sha(b):
    return hashlib.sha256(b).hexdigest()

def put(name, data):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as f:
        f.write(data)

def save(name, value):
    put(name, (json.dumps(value, indent=2, ensure_ascii=True) + "\n").encode())

def git(*args):
    return M["git"](ROOT, *args)

def capture(label):
    scopes = [("artifacts",)]
    # Reuse the proven disjoint partition, plus any new eligible root.
    roots = set(json.loads((ROOT / "generated-artifacts/p212-u2-wave4-infrastructure-20261126/before-manifest-1.json").read_text())["policy"]["scopes"])
    roots.update(n.split("/")[0] for n in git("ls-files").decode().splitlines())
    roots.discard("artifacts")
    scopes.append(tuple(sorted(roots)))
    parts = [M["snapshot"](ROOT, scope) for scope in scopes]
    union = {"files": {}, "missing_paths": [], "excluded_paths": {}}
    for i, part in enumerate(parts):
        save(f"{label}-manifest-{i}.json", part)
        union["files"].update(part["files"])
        union["missing_paths"].extend(part["missing_paths"])
        union["excluded_paths"].update({n: reason for n, reason in part["excluded_paths"].items()
                                       if reason != "outside explicit source scope"})
    union["missing_paths"] = sorted(set(union["missing_paths"]))
    save(f"{label}-source-manifest.json", union)
    identity = M["identity"](ROOT)
    identity.update({"utc": datetime.now(timezone.utc).isoformat(),
                     "parent": git("rev-parse", "HEAD^").decode().strip(),
                     "runtime_metadata": {n: os.environ.get(n) for n in
                                          ["REPL_ID", "REPL_SLUG", "REPL_OWNER", "REPLIT_ENVIRONMENT"]},
                     "workspace_ui_identity": "Owner-designated current Main Version workspace; UI App ID not independently available"})
    save(f"{label}-identity.json", identity)
    commands = {
        "refs.txt": ("for-each-ref", "--format=%(refname) %(objectname) %(symref)"),
        "graph.txt": ("log", "--all", "--reflog", "--format=%H %P"),
        "index-entries.bin": ("ls-files", "--stage", "-z"),
        "index-flags.txt": ("ls-files", "-v"),
        "staged.diff": ("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv"),
        "working.diff": ("diff", "--binary", "--no-ext-diff", "--no-textconv"),
        "untracked.bin": ("ls-files", "--others", "--exclude-standard", "-z"),
    }
    for name, args in commands.items():
        put(f"{label}-{name}", git(*args))
    skills = {}
    for p in sorted((ROOT / ".agents/skills").glob("*/SKILL.md")):
        mirror = ROOT / ".github/skills" / p.parent.name / "SKILL.md"
        assert p.read_bytes() == mirror.read_bytes()
        skills[p.parent.name] = sha(p.read_bytes())
    assert len(skills) == 8
    save(f"{label}-skills.json", skills)
    canonical = lambda x: json.dumps(x, sort_keys=True, separators=(",", ":")).encode("ascii")
    untracked = {n: union["files"][n] for n in git("ls-files", "--others", "--exclude-standard").decode().splitlines()
                 if n in union["files"]}
    fingerprint = {
        "format": "rahal-umbrella-baseline-v1", "repository": identity["repository_root"],
        "branch": identity["branch"], "head": identity["head_commit"], "tree": identity["head_tree"],
        "parent_commit_graph_sha256": sha(b"\n".join(sorted((OUT / f"{label}-graph.txt").read_bytes().splitlines())) + b"\n"),
        "staged_content_sha256": sha((OUT / f"{label}-index-entries.bin").read_bytes()),
        "working_diff_sha256": sha((OUT / f"{label}-working.diff").read_bytes()),
        "untracked_manifest_sha256": sha(canonical(untracked)),
        "source_manifest_sha256": sha(canonical(union)),
        "references": {"owner_authorization_sha256": sha((ROOT / DIRECTIVE).read_bytes())},
    }
    save(f"{label}-umbrella.json", {"inputs": fingerprint, "sha256": sha(canonical(fingerprint))})
    print(json.dumps({"label": label, "identity": identity, "source_files": len(union["files"]),
                      "umbrella": sha(canonical(fingerprint))}, indent=2))
    if label == "before":
        put("authority/current-authorization.txt", (ROOT / DIRECTIVE).read_bytes())
        for name, entry in union["files"].items():
            if entry["kind"] == "file" and (name.startswith("artifacts/rahal/lib/rawEvidence/persistence/")
                                          or name.startswith("docs/authority/")):
                put("before-images/" + name, (ROOT / name).read_bytes())
    return identity, union

if __name__ == "__main__":
    capture(sys.argv[1])
