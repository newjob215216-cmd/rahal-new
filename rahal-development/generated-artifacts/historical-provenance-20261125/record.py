import hashlib
import json
import pathlib
import subprocess
import sys
import zipfile

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/historical-provenance-20261125"
TARGET = "docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts"
DOC = "docs/engineering/HISTORICAL_HEALTH_COMPILATION.md"
MANIFEST = "docs/engineering/HISTORICAL_HEALTH_SOURCE_PROVENANCE.json"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
PRIOR = ROOT / "generated-artifacts/approved-historical-annotation-20261125"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def save(name, data):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as f:
        f.write(data if isinstance(data, bytes) else data.encode())


def git(*args):
    return subprocess.check_output(G + list(args))


def snapshot(phase):
    files = {}
    for i in range(2):
        old = json.loads((PRIOR / f"after/source-part-{i}.json").read_text())
        scopes = old["policy"]["scopes"]
        path = OUT / phase / f"source-part-{i}.json"
        command = ["python3", "-B", "scripts/rahal_source_manifest.py",
                   "create", "--output", str(path.relative_to(ROOT))]
        for scope in scopes:
            command += ["--scope", scope]
        run = subprocess.run(command, capture_output=True)
        save(f"{phase}/source-part-{i}.log", run.stdout + run.stderr)
        assert run.returncode == 0
        part = json.loads(path.read_text())
        assert not files.keys() & part["files"].keys()
        files.update(part["files"])
    save(f"{phase}/source-union.json", json.dumps(files, indent=2, sort_keys=True) + "\n")
    identity = {
        "head": git("rev-parse", "HEAD").decode().strip(),
        "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
        "branch": git("branch", "--show-current").decode().strip(),
        "index_sha256": digest((ROOT / ".git/index").read_bytes()),
        "staged_entries_sha256": digest(git("ls-files", "--stage", "-z")),
        "staged_diff_sha256": digest(git("diff", "--cached", "--binary")),
        "refs_sha256": digest(git("show-ref")),
    }
    for name, args in {
        "status.txt": ["status", "--porcelain=v1", "--untracked-files=all"],
        "graph.txt": ["log", "--all", "--format=%H %P"],
        "refs.txt": ["show-ref"],
        "working.diff": ["diff", "--binary", "--no-ext-diff", "--no-textconv"],
        "staged.diff": ["diff", "--cached", "--binary"],
    }.items():
        save(f"{phase}/{name}", git(*args))
    save(f"{phase}/identity.json", json.dumps(identity, indent=2) + "\n")
    return identity, files


def prior_evidence():
    result = {}
    for directory in [PRIOR, ROOT / "generated-artifacts/master-stabilization-20261125",
                      ROOT / "generated-artifacts/health-concurrency-approved-20261125"]:
        for p in sorted(directory.rglob("*")):
            if p.is_file():
                result[str(p.relative_to(ROOT))] = digest(p.read_bytes())
    return result


if sys.argv[1] == "before":
    identity, _ = snapshot("before")
    save("before/prior-evidence-sha256.json", json.dumps(prior_evidence(), indent=2) + "\n")
    for p in [TARGET, DOC]:
        save("before-images/" + p, (ROOT / p).read_bytes())
    original = (PRIOR / "before-images" / TARGET).read_bytes()
    current = (ROOT / TARGET).read_bytes()
    annotation = b"// @ts-expect-error pg has no package-local declaration in this fixture.\n"
    assert original.count(annotation) == 1
    assert current == original.replace(annotation, b"")
    assert digest(original) == "d674ae486065b363aefa02b4e6b210611608d3394bfb8947df2282c93d2bf83a"
    save("historical-original/phase1Harness.ts", original)
    (OUT / "historical-original/phase1Harness.ts").chmod(0o444)
    save("historical-original/SHA256SUMS", digest(original) + "  phase1Harness.ts\n")
    (OUT / "historical-original/SHA256SUMS").chmod(0o444)
    # diff's exit 1 is expected for exactly one approved deletion.
    run = subprocess.run(["diff", "-u", "--label", "original-frozen/" + TARGET,
                          "--label", "approved-maintained/" + TARGET,
                          str(PRIOR / "before-images" / TARGET), str(ROOT / TARGET)],
                         capture_output=True)
    assert run.returncode == 1
    save("EXACT_APPROVED_SOURCE.diff", run.stdout)
    print(json.dumps(identity, indent=2))
elif sys.argv[1] == "after":
    identity, files = snapshot("after")
    before_identity = json.loads((OUT / "before/identity.json").read_text())
    assert identity == before_identity
    before = json.loads((OUT / "before/source-union.json").read_text())
    changed = [p for p in sorted(files.keys() | before.keys()) if files.get(p) != before.get(p)]
    assert changed == sorted([DOC, MANIFEST]), changed
    assert (ROOT / TARGET).read_bytes() == (OUT / "before-images" / TARGET).read_bytes()
    old_evidence = json.loads((OUT / "before/prior-evidence-sha256.json").read_text())
    assert prior_evidence() == old_evidence
    run = subprocess.run(G + ["diff", "--check"], capture_output=True)
    save("diff-check.log", run.stdout + run.stderr)
    assert run.returncode == 0
    save("COMPLETE_WORKING.diff", git("diff", "--binary", "--no-ext-diff", "--no-textconv"))
    for p in [TARGET, DOC, MANIFEST]:
        save("source/" + p, (ROOT / p).read_bytes())
    save("PRESERVATION.json", json.dumps({
        "identity_unchanged": True, "identity": identity,
        "source_entries_before": len(before), "source_entries_after": len(files),
        "this_batch_changed_paths": changed, "fixture_unchanged_this_batch": True,
        "all_prior_evidence_files_unchanged": len(old_evidence),
        "only_original_to_descendant_source_change": "one approved comment deletion",
        "git_diff_check": "PASS", "git_writes": "NOT PERFORMED",
        "native_qualification": "NOT RUN", "U2": "OPEN", "U3_U4": "NOT ACTIVATED",
    }, indent=2) + "\n")
    print((OUT / "PRESERVATION.json").read_text())
elif sys.argv[1] == "package":
    added = subprocess.run(G + ["diff", "--no-index", "--binary", "--",
                                "/dev/null", MANIFEST], capture_output=True)
    assert added.returncode == 1
    save("COMPLETE_CHANGE.diff", (OUT / "COMPLETE_WORKING.diff").read_bytes() + added.stdout)
    save("SHA256SUMS", "".join(f"{digest(p.read_bytes())}  {p.relative_to(OUT)}\n"
                             for p in sorted(OUT.rglob("*")) if p.is_file()))
    output = OUT / "RAHAL_HISTORICAL_SOURCE_PROVENANCE_AND_EVIDENCE.zip"
    with zipfile.ZipFile(output, "x", zipfile.ZIP_DEFLATED) as archive:
        for p in sorted(OUT.rglob("*")):
            if p.is_file() and p != output:
                archive.write(p, p.relative_to(OUT))
    with zipfile.ZipFile(output) as archive:
        assert archive.testzip() is None
    output.chmod(0o444)
    receipt = {"bytes": output.stat().st_size, "sha256": digest(output.read_bytes()),
               "read_only": True, "worm_storage": "NOT CLAIMED"}
    save("PACKAGE_RECEIPT.json", json.dumps(receipt, indent=2) + "\n")
    print(json.dumps(receipt, indent=2))
