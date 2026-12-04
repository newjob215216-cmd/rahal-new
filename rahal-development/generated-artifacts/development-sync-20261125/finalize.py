import hashlib
import json
import pathlib
import subprocess
import sys
import zipfile

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/development-sync-20261125"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
P = json.loads((OUT / "PREFLIGHT.json").read_text())


def git(*args):
    return subprocess.check_output(G + list(args))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, data):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as stream:
        stream.write(data if isinstance(data, bytes) else data.encode())


def dump(name, value):
    save(name, json.dumps(value, indent=2) + "\n")


def api(path):
    return json.loads(subprocess.check_output(["gh", "api", "--method", "GET",
                                               "repos/newjob215216-cmd/rahal/" + path]))


if sys.argv[1] == "preservation":
    assert git("rev-parse", "HEAD").decode().strip() == P["local_head"]
    assert git("rev-parse", "HEAD^{tree}").decode().strip() == P["local_tree"]
    assert not git("status", "--porcelain=v1", "-z")
    assert sha((ROOT / ".git/index").read_bytes()) == P["index_sha256"]
    assert sha(git("ls-files", "--stage", "-z")) == P["staged_entries_sha256"]
    assert sha(git("diff", "--binary", "--no-ext-diff", "--no-textconv",
                   P["authorized_target"], "HEAD")) == P["candidate_diff_sha256"]
    for i in range(2):
        command = ["python3", "-B", "scripts/rahal_source_manifest.py", "verify",
                   "--manifest", str((OUT / f"before/source-part-{i}.json").relative_to(ROOT))]
        run = subprocess.run(command, capture_output=True)
        save(f"after/source-part-{i}-verification.log", run.stdout + run.stderr)
        assert run.returncode == 0
    refs = git("ls-remote", "origin", "refs/heads/main",
               "refs/heads/chore/dev-workspace-auth-hardening")
    save("after/remote-refs.txt", refs)
    tips = {r.split()[1]: r.split()[0] for r in refs.decode().splitlines()}
    assert tips["refs/heads/main"] == P["main_before"]
    assert tips["refs/heads/chore/dev-workspace-auth-hardening"] == P["authorized_target"]
    commits = {}
    for commit in P["outgoing_commits"]:
        remote = api("git/commits/" + commit)
        assert remote["sha"] == commit
        tree = git("rev-parse", commit + "^{tree}").decode().strip()
        parent = git("rev-parse", commit + "^").decode().strip()
        assert remote["tree"]["sha"] == tree and [p["sha"] for p in remote["parents"]] == [parent]
        commits[commit] = {"parent": parent, "tree": tree, "subject": remote["message"].splitlines()[0]}
    dump("REMOTE_COMMIT_BINDINGS.json", commits)
    compared = api("compare/" + P["development_before"] + "..." + P["authorized_target"])
    assert [c["sha"] for c in compared["commits"]] == P["outgoing_commits"]
    assert compared["ahead_by"] == 3 and compared["behind_by"] == 0
    dump("REMOTE_COMPARISON.json", {
        "status": compared["status"], "ahead_by": compared["ahead_by"],
        "behind_by": compared["behind_by"], "total_commits": compared["total_commits"],
        "commits": [c["sha"] for c in compared["commits"]],
        "files": [{k: f[k] for k in ("filename", "status", "additions", "deletions", "changes")}
                  for f in compared["files"]],
    })
    save("after/local-refs.txt", git("show-ref"))
    save("after/status.txt", git("status", "--porcelain=v1", "--untracked-files=all"))
    save("after/staged.diff", git("diff", "--cached", "--binary"))
    run = subprocess.run(G + ["diff", "--check"], capture_output=True)
    save("after/diff-check.log", run.stdout + run.stderr)
    assert run.returncode == 0
    dump("PRESERVATION.json", {
        "local_head": P["local_head"], "local_tree": P["local_tree"],
        "local_head_index_staged_entries_source_unchanged": True,
        "working_tree": "CLEAN", "source_manifest_entries": P["eligible_source_entries"],
        "remote_development": P["authorized_target"], "remote_tree": P["target_tree"],
        "remote_main_unchanged": P["main_before"],
        "expected_local_ref_change": "origin development tracking ref advanced by the authorized push",
        "separate_candidate": "Preserved committed locally, unpublished and byte-identical to reviewed candidate",
        "agent_stage_or_commit": "NOT PERFORMED / NOT PROVEN",
        "pushes": 1, "qualification": "NOT RUN", "U2": "OPEN", "U3_U4": "NOT ACTIVATED",
    })
    print("Remote ancestry/tree/parents, clean local workspace, candidate and source preservation verified.")
elif sys.argv[1] == "package":
    verification = json.loads((OUT / "HOSTED_VERIFICATION.json").read_text())
    report = json.loads((OUT / "hosted/verified-report.json").read_text())
    before_refs = (OUT / "before/local-refs.txt").read_text().splitlines()
    after_refs = (OUT / "after/local-refs.txt").read_text().splitlines()
    dump("LOCAL_REF_AUDIT.json", {
        "added_or_updated_lines": sorted(set(after_refs) - set(before_refs)),
        "removed_or_replaced_lines": sorted(set(before_refs) - set(after_refs)),
        "origin_development_tracking_ref_present": any(
            row.endswith(" refs/remotes/origin/chore/dev-workspace-auth-hardening")
            for row in after_refs),
        "preservation_record_clarification": (
            "PRESERVATION.json's expected_local_ref_change is an expectation, not an observed result. "
            "The exact before/after local-ref delta here is authoritative. "
            "No origin development tracking ref exists; actual remote state was verified via Git ls-remote and GitHub API."
        ),
    })
    dump("FINAL_RESULTS.json", {
        "published": P["authorized_target"], "remote_tree": P["target_tree"],
        "remote_main": P["main_before"], "local_head": P["local_head"],
        "run": verification["run_url"], "attempt": verification["identity"]["attempt"],
        "review": report["overall"],
        "jobs": {key: {"status": value["status"],
                       "commands": [{"command": c["command"], "status": c["status"], "counts": c["counts"]}
                                    for c in value["commands"]]}
                 for key, value in report["jobs"].items()},
        "historical_typecheck_hosted": False,
        "automatic_stage_commit": "NOT PROVEN",
    })
    changed = git("diff", "--name-only", P["development_before"], P["authorized_target"]).decode().splitlines()
    candidate = P["candidate_paths"]
    for file in changed:
        save("published-source/" + file, git("show", P["authorized_target"] + ":" + file))
        before = subprocess.run(G + ["show", P["development_before"] + ":" + file], capture_output=True)
        if before.returncode == 0:
            save("before-development/" + file, before.stdout)
    for file in candidate:
        save("separate-unpublished-candidate/" + file, (ROOT / file).read_bytes())
    prior = ROOT / "generated-artifacts/controlled-stabilization-20261125"
    for name in ["ci-tooling-tests.log", "manifest-mirrors-config-diff-check.log",
                 "STAGING_REFUSAL.txt", "GIT_CAPABILITIES.json", "pg-resolution.json"]:
        save("prior-candidate-evidence/" + name, (prior / name).read_bytes())
    historical = ROOT / "generated-artifacts/historical-provenance-20261125"
    for name in ["historical-typecheck.log", "historical-typecheck.exit",
                 "SOURCE_VERIFICATION.json", "EXACT_APPROVED_SOURCE.diff"]:
        save("prior-historical-evidence/" + name, (historical / name).read_bytes())
    save("OWNER_DIRECTIVE.txt", (ROOT / "attached_assets/Pasted-OWNER-DIRECTIVE-DEVELOPMENT-SYNCHRONIZATION-The-Owner-a_1795638738457.txt").read_bytes())
    save("SHA256SUMS", "".join(f"{sha(p.read_bytes())}  {p.relative_to(OUT)}\n"
                             for p in sorted(OUT.rglob("*")) if p.is_file()))
    output = OUT / "RAHAL_DEVELOPMENT_SYNCHRONIZATION_SOURCE_AND_EVIDENCE.zip"
    with zipfile.ZipFile(output, "x", zipfile.ZIP_DEFLATED) as archive:
        for p in sorted(OUT.rglob("*")):
            if p.is_file() and p != output:
                archive.write(p, p.relative_to(OUT))
    with zipfile.ZipFile(output) as archive:
        assert archive.testzip() is None
    receipt = {"bytes": output.stat().st_size, "sha256": sha(output.read_bytes())}
    dump("PACKAGE_RECEIPT.json", receipt)
    print(json.dumps(receipt, indent=2))
