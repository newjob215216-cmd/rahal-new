"""Current-input evidence; no Git writes, network, database or actor execution."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess
import sys

R = Path("/home/runner/workspace")
O = Path(__file__).resolve().parent
LAST = R / "generated-artifacts/p212-u2-scalar-cleanup-20261126"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
     "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def sha(b):
    return hashlib.sha256(b).hexdigest()


def save(name, data):
    p = O / name
    p.parent.mkdir(parents=True, exist_ok=True)
    with p.open("xb") as f:
        f.write(data)


def js(name, data):
    save(name, (json.dumps(data, indent=2) + "\n").encode())


def git(*args):
    return subprocess.check_output(G + list(args), cwd=R)


def identity():
    return {"utc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "workspace": str(R), "branch": git("branch", "--show-current").decode().strip(),
            "head": git("rev-parse", "HEAD").decode().strip(),
            "parent": git("rev-parse", "HEAD^").decode().strip(),
            "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
            "index_sha256": sha((R / ".git/index").read_bytes()),
            "staged_sha256": sha(git("ls-files", "--stage", "-z")),
            "status": git("status", "--porcelain=v1").decode()}


def manifest(phase):
    files = {}
    for i in (0, 1):
        old = json.loads((LAST / f"after-manifest-{i}.json").read_text())
        name = f"{phase}-manifest-{i}.json"
        argv = ["python3", "-B", "scripts/rahal_source_manifest.py", "create",
                "--output", str(O / name)]
        for scope in old["policy"]["scopes"]:
            argv += ["--scope", scope]
        run(phase + f"-manifest-{i}", argv)
        run(phase + f"-manifest-{i}-verify",
            ["python3", "-B", "scripts/rahal_source_manifest.py", "verify", "--manifest", str(O / name)])
        files.update(json.loads((O / name).read_text())["files"])
    js(phase + "-source.json", files)
    return files


def run(label, argv):
    before = identity()
    result = subprocess.run(argv, cwd=R, capture_output=True)
    save(label + ".stdout", result.stdout)
    save(label + ".stderr", result.stderr)
    js(label + ".receipt.json", {"argv": argv, "cwd": str(R),
       "exit_code": result.returncode, "identity": before,
       "stdout_sha256": sha(result.stdout), "stderr_sha256": sha(result.stderr)})
    if result.returncode:
        raise RuntimeError(label + ": failed; original receipt retained")


if __name__ == "__main__":
    phase = sys.argv[1]
    js(phase + "-identity.json", identity())
    for name, args in [
        ("working.diff", ["diff", "--binary", "--no-ext-diff", "--no-textconv"]),
        ("staged.diff", ["diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv"]),
        ("refs.txt", ["show-ref"]), ("index-entries.bin", ["ls-files", "--stage", "-z"]),
        ("index-flags.txt", ["ls-files", "-v"]),
        ("untracked.bin", ["ls-files", "--others", "--exclude-standard", "-z"]),
        ("history.txt", ["log", "-12", "--format=%H %P %s"]),
        ("graph.txt", ["log", "--all", "--reflog", "--format=%H %P"]),
    ]:
        save(phase + "-" + name, git(*args))
    files = manifest(phase)
    if phase == "before":
        # Source files only; manifest policy excludes credentials/live data.
        p = "artifacts/rahal/lib/rawEvidence/persistence/"
        for path in files:
            if path.startswith(p) and (R / path).is_file():
                save("before-images/" + path, (R / path).read_bytes())
        packages = dict(json.loads((LAST / "umbrella-baseline.json").read_text())
                        ["inputs"]["references"]["prior_packages"])
        packages[str((LAST / "RAHAL_P2.12_U2_SCALAR_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip").relative_to(R))] = \
            "a6e5fca21774172f4adc3ae256a876bd30aa7fcbbf1401a2c84e394f4a9c6ef4"
        assert all(sha((R / p).read_bytes()) == h for p, h in packages.items())
        js("historical-packages.json", packages)
        authorities = [
            "replit.md", "AGENTS.md",
            "attached_assets/Pasted--OWNER-DIRECTIVE-RAHAL-P2-12-U2-Integrated-Production-R_1795660561392.txt",
            "generated-artifacts/p212-readiness-audit-20261126/authority/P2.12_LOCKSTEP_v1.0.txt",
            "generated-artifacts/p212-readiness-audit-20261126/authority/RAHAL_Owner_Decision_Register.txt"]
        js("authority-bindings.json", {p: sha((R / p).read_bytes()) for p in authorities})
        js("skill-mirrors.json", {str(p): {
            "canonical": sha(p.read_bytes()),
            "mirror": sha((R / ".github/skills" / p.parent.name / "SKILL.md").read_bytes())}
            for p in sorted((R / ".agents/skills").glob("*/SKILL.md"))})
    print(json.dumps({"phase": phase, "identity": identity(), "source_files": len(files)}, indent=2))
