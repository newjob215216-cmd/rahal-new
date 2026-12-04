import hashlib
import json
import pathlib
import subprocess
import sys
import zipfile

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/controlled-stabilization-20261125"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
SCOPE = ["scripts/ci/commands.json", "scripts/ci/test_tooling.py",
         "docs/engineering/POST_PUSH_REVIEW.md"]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, value):
    p = OUT / name
    p.parent.mkdir(parents=True, exist_ok=True)
    with p.open("xb") as stream:
        stream.write(value if isinstance(value, bytes) else value.encode())


def git(*args):
    return subprocess.check_output(G + list(args), stderr=subprocess.PIPE)


def snapshot(phase):
    identity = {
        "head": git("rev-parse", "HEAD").decode().strip(),
        "parent": git("rev-parse", "HEAD^").decode().strip(),
        "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
        "branch": git("branch", "--show-current").decode().strip(),
        "workspace_root": str(ROOT),
        "index_sha256": sha((ROOT / ".git/index").read_bytes()),
        "staged_entries_sha256": sha(git("ls-files", "--stage", "-z")),
    }
    for name, args in {
        "status.txt": ["status", "--porcelain=v1", "--untracked-files=all"],
        "staged.diff": ["diff", "--cached", "--binary"],
        "working.diff": ["diff", "--binary", "--no-ext-diff", "--no-textconv"],
        "graph.txt": ["log", "--all", "--format=%H %P"],
        "local-refs.txt": ["show-ref"],
    }.items():
        save(f"{phase}/{name}", git(*args))
    union = {}
    for i in range(2):
        prior = ROOT / f"generated-artifacts/historical-provenance-20261125/after/source-part-{i}.json"
        scopes = json.loads(prior.read_text())["policy"]["scopes"]
        target = OUT / phase / f"source-part-{i}.json"
        command = ["python3", "-B", "scripts/rahal_source_manifest.py", "create",
                   "--output", str(target.relative_to(ROOT))]
        for scope in scopes:
            command += ["--scope", scope]
        run = subprocess.run(command, capture_output=True)
        save(f"{phase}/source-part-{i}.log", run.stdout + run.stderr)
        assert run.returncode == 0
        files = json.loads(target.read_text())["files"]
        assert not union.keys() & files.keys()
        union.update(files)
    save(f"{phase}/source-union.json", json.dumps(union, sort_keys=True, indent=2) + "\n")
    save(f"{phase}/identity.json", json.dumps(identity, indent=2) + "\n")
    return identity, union


if sys.argv[1] == "baseline":
    identity, files = snapshot("baseline")
    assert identity["branch"] == "chore/dev-workspace-auth-hardening"
    assert not git("status", "--porcelain=v1", "-z")
    save("baseline/remote-refs.txt", git("ls-remote", "--symref", "origin", "HEAD",
                                      "refs/heads/main", "refs/heads/chore/dev-workspace-auth-hardening"))
    base = "ca863a77b33cbdf04ba959b431bec1eac64391d3"
    save("baseline/outgoing.txt", git("log", "--reverse", "--format=%H %P %s", base + "..HEAD"))
    save("baseline/outgoing.diff", git("diff", "--binary", "--no-ext-diff", "--no-textconv", base, "HEAD"))
    for p in SCOPE:
        save("before-images/" + p, (ROOT / p).read_bytes())
    prior = ROOT / "generated-artifacts/historical-provenance-20261125/source"
    for p in ["docs/engineering/HISTORICAL_HEALTH_COMPILATION.md",
              "docs/engineering/HISTORICAL_HEALTH_SOURCE_PROVENANCE.json",
              "docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts"]:
        assert (ROOT / p).read_bytes() == (prior / p).read_bytes()
    assert subprocess.run(G + ["merge-base", "--is-ancestor",
                               "e6002e950e4198171741820c1535d6b6e2f4fd0a", "HEAD"]).returncode == 0
    print(json.dumps(identity, indent=2))
elif sys.argv[1] == "candidate":
    identity, files = snapshot("candidate")
    before = json.loads((OUT / "baseline/source-union.json").read_text())
    changed = [p for p in sorted(files.keys() | before.keys()) if files.get(p) != before.get(p)]
    assert changed == sorted(SCOPE), changed
    original = json.loads((OUT / "baseline/identity.json").read_text())
    assert identity == original
    save("candidate/changed-paths.json", json.dumps(changed, indent=2) + "\n")
    print("Only three approved CI coverage/documentation paths changed; Git identity/index unchanged.")
elif sys.argv[1] == "package":
    save("SHA256SUMS", "".join(f"{sha(p.read_bytes())}  {p.relative_to(OUT)}\n"
                             for p in sorted(OUT.rglob("*")) if p.is_file()))
    output = OUT / "RAHAL_CONTROLLED_STABILIZATION_SOURCE_AND_EVIDENCE.zip"
    with zipfile.ZipFile(output, "x", zipfile.ZIP_DEFLATED) as archive:
        for p in sorted(OUT.rglob("*")):
            if p.is_file() and p != output:
                archive.write(p, p.relative_to(OUT))
    with zipfile.ZipFile(output) as archive:
        assert archive.testzip() is None
    result = {"bytes": output.stat().st_size, "sha256": sha(output.read_bytes())}
    save("PACKAGE_RECEIPT.json", json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))
