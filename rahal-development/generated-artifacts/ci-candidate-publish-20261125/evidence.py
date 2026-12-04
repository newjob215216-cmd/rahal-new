import hashlib
import json
import pathlib
import subprocess
import sys
import zipfile

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/ci-candidate-publish-20261125"
SESSION = ROOT / "generated-artifacts/ci/candidate-publication-20261125"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
TARGET = "1b6bf883b7704220dec1e290ad1ed99d0e70a72d"
BASE = "9f75dc6a4a3640f408008e3f8a0d2e1131833273"
MAIN = "f53eabb3c6a552b603d9d169a146281a765d2f86"
PATHS = ["docs/engineering/POST_PUSH_REVIEW.md", "scripts/ci/commands.json",
         "scripts/ci/test_tooling.py"]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def git(*args):
    return subprocess.check_output(G + list(args))


def save(name, value):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as stream:
        stream.write(value if isinstance(value, bytes) else value.encode())


def dump(name, value):
    save(name, json.dumps(value, indent=2) + "\n")


if sys.argv[1] == "before":
    assert git("rev-parse", "HEAD").decode().strip() == TARGET
    assert git("rev-parse", "HEAD^").decode().strip() == BASE
    assert not git("status", "--porcelain=v1", "-z")
    assert git("diff", "--name-only", BASE, TARGET).decode().splitlines() == PATHS
    diff = git("diff", "--binary", "--no-ext-diff", "--no-textconv", BASE, TARGET)
    reviewed = ROOT / "generated-artifacts/controlled-stabilization-20261125/COMPLETE_UNCOMMITTED.diff"
    assert diff == reviewed.read_bytes()
    save("COMPLETE_SOURCE.diff", diff)
    for file in PATHS:
        save("source/" + file, (ROOT / file).read_bytes())
        save("before-images/" + file, git("show", BASE + ":" + file))
    save("before/local-refs.txt", git("show-ref"))
    save("before/remote-refs.txt", git("ls-remote", "origin", "refs/heads/main",
                                     "refs/heads/chore/dev-workspace-auth-hardening"))
    save("before/status.txt", git("status", "--porcelain=v1", "--untracked-files=all"))
    save("before/staged.diff", git("diff", "--cached", "--binary"))
    identity = {
        "head": TARGET, "parent": BASE, "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
        "branch": git("branch", "--show-current").decode().strip(),
        "index_sha256": sha((ROOT / ".git/index").read_bytes()),
        "staged_entries_sha256": sha(git("ls-files", "--stage", "-z")),
        "reviewed_diff_sha256": sha(diff),
    }
    dump("before/identity.json", identity)
    for i in range(2):
        previous = ROOT / f"generated-artifacts/development-sync-20261125/before/source-part-{i}.json"
        manifest = OUT / f"before/source-part-{i}.json"
        cmd = ["python3", "-B", "scripts/rahal_source_manifest.py", "create",
               "--output", str(manifest.relative_to(ROOT))]
        for scope in json.loads(previous.read_text())["policy"]["scopes"]:
            cmd += ["--scope", scope]
        run = subprocess.run(cmd, capture_output=True)
        save(f"before/source-part-{i}.log", run.stdout + run.stderr)
        assert run.returncode == 0
    print(json.dumps(identity, indent=2))
elif sys.argv[1] == "after":
    identity = json.loads((OUT / "before/identity.json").read_text())
    assert git("rev-parse", "HEAD").decode().strip() == TARGET
    assert not git("status", "--porcelain=v1", "-z")
    assert sha((ROOT / ".git/index").read_bytes()) == identity["index_sha256"]
    assert sha(git("ls-files", "--stage", "-z")) == identity["staged_entries_sha256"]
    for i in range(2):
        command = ["python3", "-B", "scripts/rahal_source_manifest.py", "verify",
                   "--manifest", str((OUT / f"before/source-part-{i}.json").relative_to(ROOT))]
        run = subprocess.run(command, capture_output=True)
        save(f"after/source-part-{i}.log", run.stdout + run.stderr)
        assert run.returncode == 0
    refs = git("ls-remote", "origin", "refs/heads/main", "refs/heads/chore/dev-workspace-auth-hardening")
    tips = {r.split()[1]: r.split()[0] for r in refs.decode().splitlines()}
    assert tips["refs/heads/main"] == MAIN
    assert tips["refs/heads/chore/dev-workspace-auth-hardening"] == TARGET
    save("after/remote-refs.txt", refs)
    save("after/local-refs.txt", git("show-ref"))
    save("after/status.txt", git("status", "--porcelain=v1", "--untracked-files=all"))
    run = subprocess.run(G + ["diff", "--check"], capture_output=True)
    save("after/diff-check.log", run.stdout + run.stderr)
    assert run.returncode == 0
    dump("PRESERVATION.json", {
        "identity": identity, "all_eligible_source_unchanged": True,
        "index_and_staged_entries_unchanged": True, "working_tree": "CLEAN",
        "remote_development": TARGET, "remote_main_unchanged": MAIN,
        "stage_or_commit_attempts": 0, "automatic_stage_commit": "NOT PROVEN",
        "qualification": "NOT RUN", "U2": "OPEN", "U3_U4": "NOT ACTIVATED",
    })
    print("Preservation verified; Development exact, Main unchanged, source/index unchanged and tree clean.")
elif sys.argv[1] == "package":
    for path in (SESSION / "round-0").rglob("*"):
        if path.is_file():
            save("publication-and-hosted/" + str(path.relative_to(SESSION / "round-0")), path.read_bytes())
    prior = ROOT / "generated-artifacts/controlled-stabilization-20261125"
    for file in ["ci-tooling-tests.log", "manifest-mirrors-config-diff-check.log", "STAGING_REFUSAL.txt"]:
        save("prior-local-evidence/" + file, (prior / file).read_bytes())
    save("SHA256SUMS", "".join(f"{sha(p.read_bytes())}  {p.relative_to(OUT)}\n"
                             for p in sorted(OUT.rglob("*")) if p.is_file()))
    output = OUT / "RAHAL_CI_CANDIDATE_PUBLICATION_SOURCE_AND_EVIDENCE.zip"
    with zipfile.ZipFile(output, "x", zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(OUT.rglob("*")):
            if path.is_file() and path != output:
                archive.write(path, path.relative_to(OUT))
    with zipfile.ZipFile(output) as archive:
        assert archive.testzip() is None
    receipt = {"bytes": output.stat().st_size, "sha256": sha(output.read_bytes())}
    dump("PACKAGE_RECEIPT.json", receipt)
    print(json.dumps(receipt, indent=2))
