"""Read-only exact-commit verification without checking out an older workspace.

The authorized publication is the parent of the preserved local HEAD.
Use byte-identical existing verifier code with the published JSON command data,
not the newer local candidate's command registry. No source, diagnostic or
workflow result is replaced. This wrapper does not authorize automatic repairs.
"""
import hashlib
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/development-sync-20261125"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
PREFLIGHT = json.loads((OUT / "PREFLIGHT.json").read_text())
TARGET = PREFLIGHT["authorized_target"]
MAIN = PREFLIGHT["main_before"]


def git(*args):
    return subprocess.check_output(G + list(args))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def write(name, value):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("x") as stream:
        json.dump(value, stream, indent=2)
        stream.write("\n")


bindings = {}
for script in ["run.py", "triage.py", "github_ci.py", "post_push.py", "dev_feedback.py"]:
    path = "scripts/ci/" + script
    published = git("show", TARGET + ":" + path)
    assert published == (ROOT / path).read_bytes(), path
    bindings[path] = sha(published)
registry = git("show", TARGET + ":scripts/ci/commands.json")
sys.path.insert(0, str(ROOT / "scripts/ci"))
import run as planner

# Expected evidence must use the actual published registry, not local HEAD.
# No production file or existing verifier function is changed.
planner.CONFIG = json.loads(registry)
import post_push as review
import github_ci as github
import dev_feedback as feedback

assert review.CONFIG == planner.CONFIG == feedback.CONFIG
write("VERIFIER_CONTEXT.json", {
    "published_commit": TARGET, "preserved_local_head": PREFLIGHT["local_head"],
    "verifier_code_sha256": bindings, "published_registry_sha256": sha(registry),
    "registry_from": "git show <authorized published commit>:scripts/ci/commands.json",
    "workspace_checkout_or_files_changed": False,
    "fixture_or_application_execution": False,
    "automatic_repair_authorization": False,
})
run = feedback.wait_run(TARGET, 3600, MAIN)
run_id, attempt = str(run["id"]), str(run["run_attempt"])
remote = github.api(f"repos/{github.REPOSITORY}/git/commits/{TARGET}")
tree = git("rev-parse", TARGET + "^{tree}").decode().strip()
assert remote["sha"] == TARGET and remote["tree"]["sha"] == tree == PREFLIGHT["target_tree"]
identity = {
    "repository": github.REPOSITORY, "branch": planner.CONFIG["branch"],
    "commit": TARGET, "tree": tree, "run_id": run_id, "attempt": attempt,
    "workflow": github.WORKFLOW,
    "dependency_sha256": sha(git("show", TARGET + ":pnpm-lock.yaml")),
}
paths = git("diff", "--name-only", "--no-renames",
            PREFLIGHT["development_before"], TARGET).decode().splitlines()
jobs = github.worker_jobs(run_id, attempt, TARGET, review.PHASES)
results = {phase: job["conclusion"] for phase, job in jobs.items()}
index = github.artifact_index(run_id)
hosted = OUT / "hosted"
hosted.mkdir()
report_dir = hosted / "published"
report_artifact = github.download(github.report_name(run_id, attempt), index, report_dir, github.REPORT_ENTRY)
review.checksums(report_dir)
published = json.loads((report_dir / "post-push-review.json").read_text())
assert published["identity"] == identity
bundles = {}
for phase in review.PHASES:
    path = hosted / phase
    bundles[phase] = (path, github.download(github.raw_name(phase, run_id, attempt), index, path))
rebuilt = review.review(identity, paths, results, bundles, {}, jobs)
assert published == rebuilt, "Published review differs from independent original-artifact reconstruction"
assert (report_dir / "post-push-review.md").read_text() == review.render(rebuilt)
assert (rebuilt["overall"] == "PASS") == (run["conclusion"] == "success")

# Verify every reported regular source-file byte against the actual committed
# tree, not only the SHA/tree labels and inter-job inventory agreement.
entries = json.loads((hosted / "fast/source-manifest.json").read_text())["files"]
tree_entries = {}
for record in git("ls-tree", "-r", "-z", TARGET).split(b"\0"):
    if record:
        metadata, path = record.split(b"\t", 1)
        mode, kind, oid = metadata.decode().split()
        tree_entries[path.decode()] = (mode, kind, oid)
queries = {}
for file, entry in entries.items():
    if entry["kind"] != "file":
        continue
    assert file in tree_entries and tree_entries[file][1] == "blob", file
    oid = tree_entries[file][2]
    queries[oid] = None
objects = list(queries)
raw = subprocess.check_output(G + ["cat-file", "--batch"],
                              input=("\n".join(objects) + "\n").encode())
position = 0
for oid in objects:
    end = raw.index(b"\n", position)
    actual_oid, kind, size = raw[position:end].decode().split()
    assert actual_oid == oid and kind == "blob"
    position = end + 1
    size = int(size)
    queries[oid] = sha(raw[position:position + size])
    position += size + 1
assert position == len(raw)
for file, entry in entries.items():
    if entry["kind"] == "file":
        assert queries[tree_entries[file][2]] == entry["sha256"], file
for phase in review.PHASES:
    assert json.loads((hosted / phase / "source-manifest.json").read_text())["files"] == entries

latest = github.api(f"repos/{github.REPOSITORY}/actions/runs/{run_id}")
assert latest["run_attempt"] == int(attempt) and latest["head_sha"] == TARGET
assert latest["status"] == "completed"
assert github.ref(planner.CONFIG["branch"]) == TARGET and github.ref("main") == MAIN
assert git("rev-parse", "HEAD").decode().strip() == PREFLIGHT["local_head"]
write("hosted/verified-report.json", rebuilt)
write("HOSTED_VERIFICATION.json", {
    "identity": identity, "run_url": run["html_url"], "github_conclusion": run["conclusion"],
    "review_overall": rebuilt["overall"], "review_artifact_id": report_artifact,
    "jobs": jobs, "original_artifact_reconstruction_equal": True,
    "reported_regular_source_entries_verified_against_commit": sum(e["kind"] == "file" for e in entries.values()),
    "remote_development_verified": TARGET, "remote_main_unchanged": MAIN,
    "local_candidate_unpublished": PREFLIGHT["local_head"],
    "historical_typecheck_registered_in_this_published_registry": any(
        "typecheck:historical-health" in cmd for cmd in planner.CONFIG["fast"]),
    "automatic_stage_commit": "NOT PROVEN",
    "qualification": rebuilt["qualification"],
})
print(json.dumps({"run_id": run_id, "attempt": attempt, "url": run["html_url"],
                  "overall": rebuilt["overall"],
                  "jobs": {key: val["status"] for key, val in rebuilt["jobs"].items()},
                  "source_entries": len(entries)}, indent=2), flush=True)
