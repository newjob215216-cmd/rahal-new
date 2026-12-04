import hashlib
import json
import pathlib
import subprocess
import sys
import zipfile

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/approved-historical-annotation-20261125"
TARGET = "docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts"
GIT = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
       "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, data):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as stream:
        stream.write(data if isinstance(data, bytes) else data.encode())


def git(*args):
    return subprocess.check_output(GIT + list(args))


def capture(phase):
    data = {
        "head": git("rev-parse", "HEAD").decode().strip(),
        "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
        "branch": git("branch", "--show-current").decode().strip(),
        "index_sha256": sha((ROOT / ".git/index").read_bytes()),
        "staged_entries_sha256": sha(git("ls-files", "--stage", "-z")),
        "staged_diff_sha256": sha(git("diff", "--cached", "--binary")),
    }
    for name, args in {
        "status.txt": ["status", "--porcelain=v1", "--untracked-files=all"],
        "working.diff": ["diff", "--binary", "--no-ext-diff", "--no-textconv"],
        "staged.diff": ["diff", "--cached", "--binary"],
        "refs.txt": ["show-ref"],
        "graph.txt": ["log", "--all", "--format=%H %P"],
    }.items():
        save(f"{phase}/{name}", git(*args))
    union = {}
    prior = ROOT / "generated-artifacts/master-stabilization-20261125/baseline"
    for i in range(2):
        scopes = json.loads((prior / f"source-part-{i}.json").read_text())["policy"]["scopes"]
        if i == 1 and "SUPPORT_SUBMISSION.md" not in scopes:
            scopes.append("SUPPORT_SUBMISSION.md")
        output = OUT / phase / f"source-part-{i}.json"
        cmd = ["python3", "-B", "scripts/rahal_source_manifest.py", "create",
               "--output", str(output.relative_to(ROOT))]
        for scope in scopes:
            cmd += ["--scope", scope]
        run = subprocess.run(cmd, capture_output=True)
        save(f"{phase}/source-part-{i}.log", run.stdout + run.stderr)
        assert run.returncode == 0
        part = json.loads(output.read_text())
        assert not union.keys() & part["files"].keys()
        union.update(part["files"])
    save(f"{phase}/source-union.json", json.dumps(union, sort_keys=True, indent=2) + "\n")
    save(f"{phase}/identity.json", json.dumps(data, indent=2) + "\n")
    return data, union


if sys.argv[1] == "before":
    identity, _ = capture("before")
    assert identity["branch"] == "chore/dev-workspace-auth-hardening"
    save("before-images/" + TARGET, (ROOT / TARGET).read_bytes())
    save("AUTHORITY.md", """# Exact Owner-approved historical annotation correction

Authority: Owner response “Approve one-line comment removal” to
“Authorize the exact frozen annotation correction?” in this conversation.
This is the specific exception required by Master Directive Section 8.

Scope: remove only the obsolete pg @ts-expect-error comment from the archived
phase1Harness.ts. Do not change runtime code, dependencies, compiler resolution,
existing receipts, SQL, locking or qualification state.

Verification: existing historical no-emit compiler command, comment-free emitted
JavaScript comparison, complete scoped source manifests and Git diff check.
No tests, database opens, native qualification, restarts or network operations.
No staging, commit or push performed as part of this narrow approval.
U2 OPEN; U3/U4 NOT ACTIVATED.
""")
    print(json.dumps(identity, indent=2))
elif sys.argv[1] == "after":
    identity, after = capture("after")
    before_identity = json.loads((OUT / "before/identity.json").read_text())
    before = json.loads((OUT / "before/source-union.json").read_text())
    assert identity == before_identity, "Git identity or index changed"
    changed = [p for p in sorted(before.keys() | after.keys()) if before.get(p) != after.get(p)]
    assert changed == [TARGET], changed
    old = (OUT / "before-images" / TARGET).read_bytes()
    new = (ROOT / TARGET).read_bytes()
    annotation = b"// @ts-expect-error pg has no package-local declaration in this fixture.\n"
    assert old.count(annotation) == 1 and new == old.replace(annotation, b"")
    assert sha(old) == "d674ae486065b363aefa02b4e6b210611608d3394bfb8947df2282c93d2bf83a"
    assert sha(new) == "503f5407e31a263b0df5784efad6e8cbfcc6a9181c693c5872ae19e4d1752006"
    save("source/" + TARGET, new)
    save("COMPLETE_SOURCE.diff", git("diff", "--binary", "--no-ext-diff", "--no-textconv"))
    save("CHANGED_FILES.txt", git("diff", "--name-status"))
    save("DIFF_STAT.txt", git("diff", "--stat"))
    result = subprocess.run(GIT + ["diff", "--check"], capture_output=True)
    save("diff-check.log", result.stdout + result.stderr)
    assert result.returncode == 0
    preservation = {
        "identity_before": before_identity, "identity_after": identity,
        "eligible_source_entries": len(after), "changed_paths": changed,
        "exact_approved_one_line_deletion": True,
        "before_sha256": sha(old), "after_sha256": sha(new),
        "all_other_eligible_source_entries_unchanged": True,
        "refs_unchanged": (OUT / "before/refs.txt").read_bytes() == (OUT / "after/refs.txt").read_bytes(),
        "git_diff_check": "PASS", "staged_committed_pushed": False,
        "U2": "OPEN", "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED",
        "runtime_tests_native_qualification_network_operations": "NOT RUN",
    }
    assert preservation["refs_unchanged"]
    save("PRESERVATION.json", json.dumps(preservation, indent=2) + "\n")
    print(json.dumps(preservation, indent=2))
elif sys.argv[1] == "package":
    save("SHA256SUMS", "".join(
        f"{sha(p.read_bytes())}  {p.relative_to(OUT)}\n"
        for p in sorted(OUT.rglob("*")) if p.is_file()))
    output = OUT / "RAHAL_APPROVED_HISTORICAL_ANNOTATION_SOURCE_AND_EVIDENCE.zip"
    with zipfile.ZipFile(output, "x", zipfile.ZIP_DEFLATED) as archive:
        for p in sorted(OUT.rglob("*")):
            if p.is_file() and p != output:
                archive.write(p, p.relative_to(OUT))
    with zipfile.ZipFile(output) as archive:
        assert archive.testzip() is None
    receipt = {"file": output.name, "bytes": output.stat().st_size,
               "sha256": sha(output.read_bytes())}
    save("PACKAGE_RECEIPT.json", json.dumps(receipt, indent=2) + "\n")
    print(json.dumps(receipt, indent=2))
