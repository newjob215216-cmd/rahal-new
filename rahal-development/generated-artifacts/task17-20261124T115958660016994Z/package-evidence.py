"""Package only the verified task source and explicitly selected evidence."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import zipfile

root = Path.cwd()
out = Path(__file__).resolve().parent
rel = out.relative_to(root)
git = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
       "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def g(*args):
    return subprocess.check_output(git + list(args), cwd=root)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, data):
    (out / name).write_text(json.dumps(data, indent=2) + "\n")


old, live, manifests = {}, {}, []
for index in (1, 2):
    before = json.loads((out / "before" / f"manifest-{index}.json").read_text())
    final = rel / f"candidate-manifest-{index}.json"
    old.update(before["files"])
    scopes = [token for path in before["policy"]["scopes"] for token in ("--scope", path)]
    create = ["python3", "-B", "scripts/rahal_source_manifest.py", "create", "--output", str(final), *scopes]
    verify = ["python3", "-B", "scripts/rahal_source_manifest.py", "verify", "--manifest", str(final)]
    with (out / "manifest_verification.log").open("ab") as stream:
        # Resume after an interrupted read-only verification without replacing
        # a manifest file already recorded during the first command.
        for command in (verify,) if final.is_file() else (create, verify):
            stream.write(("$ " + subprocess.list2cmdline(command) + "\n").encode())
            stream.flush()
            subprocess.run(command, check=True, stdout=stream, stderr=subprocess.STDOUT)
    candidate = json.loads(final.read_text())
    for key in ("branch", "head_commit", "head_tree", "index_sha256"):
        assert candidate["identity"][key] == before["identity"][key], key
    live.update(candidate["files"])
    manifests.append({"name": final.name, "sha256": sha(final.read_bytes())})

modified = sorted(n for n in old if old[n] != live.get(n))
added = sorted(live.keys() - old.keys())
allowed = {
    ".agents/skills/rahal-dev-loop/SKILL.md", ".github/skills/rahal-dev-loop/SKILL.md",
    ".github/actions/rahal-evidence/action.yml", ".github/workflows/rahal-component.yml",
    ".github/workflows/rahal-fast.yml", ".github/workflows/rahal-integration.yml",
    ".github/workflows/rahal-post-push.yml", "docs/engineering/POST_PUSH_REVIEW.md",
    "scripts/ci/dev_feedback.py", "scripts/ci/evidence.py", "scripts/ci/github_ci.py",
    "scripts/ci/post_push.py", "scripts/ci/run.py", "scripts/ci/test_post_push.py",
    "scripts/ci/validate.mjs",
}
assert set(added + modified) == allowed and all(n in live for n in modified)
assert len(old) == 4699 and len(live) == len(old) + len(added)
assert g("diff", "--cached", "--binary") == (out / "before/staged.diff").read_bytes() == b""
assert g("ls-files", "-s", "-z") == (out / "before/index-entries").read_bytes()
status_paths = lambda args: sorted(os.fsdecode(n) for n in g(*args).split(b"\0") if n)
assert modified == status_paths(("diff", "--name-only", "-z", "HEAD"))
assert added == status_paths(("ls-files", "--others", "--exclude-standard", "-z"))
source = {n: {"before": old.get(n), "after": live[n]} for n in sorted(allowed)}
write = lambda name, data: (out / name).write_bytes(data)
patch = g("diff", "--binary", "HEAD")
for n in added:
    args = ("/dev/null", n)
    result = subprocess.run(git + ["diff", "--no-index", "--binary", "--", *args], capture_output=True)
    assert result.returncode == 1 and result.stdout and not result.stderr
    patch += result.stdout
    check = subprocess.run(git + ["diff", "--no-index", "--check", "--", *args], capture_output=True)
    assert check.returncode in (0, 1) and not check.stdout and not check.stderr
write("complete-source.diff", patch)
(out / "changed-files.tsv").write_text("status\tfile\n" + "".join(
    f"{'A' if n in added else 'M'}\t{n}\n" for n in sorted(allowed)))
save("candidate-binding.json", dict(
    incoming_files=len(old), candidate_files=len(live), manifests=manifests,
    fingerprint=sha(json.dumps(live, sort_keys=True, separators=(",", ":")).encode()),
    complete_diff_sha256=sha(patch), files=source, unchanged_staged_tree=True,
    unchanged_protected_manifest_paths=True, unchanged_git_remote_refs=True,
))
guard = next((out.parent).glob("umbrella-*/git-write-guard.log"))
bundle_path = out / "RAHAL_TASK17_DEVELOPMENT_CI_SOURCE_AND_EVIDENCE.zip"
with zipfile.ZipFile(bundle_path, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=7) as bundle:
    for p in sorted(out.iterdir()):
        if p.is_file() and p.suffix != ".zip":
            bundle.write(p, p.name)
    for p in sorted((out / "before").iterdir()):
        bundle.write(p, "before/" + p.name)
    bundle.write(guard, "historical-git-write-guard.log")
    for n, item in source.items():
        after_data = Path(n).read_bytes()
        assert sha(after_data) == item["after"]["sha256"]
        bundle.writestr(f"source/{n}", after_data)
        if item["before"]:
            before_data = g("show", f"HEAD:{n}")
            assert sha(before_data) == item["before"]["sha256"]
            bundle.writestr(f"before-images/{n}", before_data)
with zipfile.ZipFile(bundle_path) as bundle:
    assert bundle.testzip() is None
    assert sum(name.startswith("source/") for name in bundle.namelist()) == len(allowed)
    assert sum(name.startswith("before-images/") for name in bundle.namelist()) == len(modified)
print(json.dumps(dict(files=len(allowed), added=len(added), modified=len(modified), path=str(bundle_path),
                      size_bytes=bundle_path.stat().st_size, sha256=sha(bundle_path.read_bytes())), indent=2))
