"""Active-session development publication and read-only Actions handoff."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import time
from urllib.parse import urlencode, urlsplit
import zipfile

from github_ci import (SHA, DIGEST, REPOSITORY, WORKFLOW_PATH, REPORT_ENTRY, EvidenceError,
                       api, artifact_index, collection, download, raw_name, ref, report_name, worker_jobs)
from post_push import PHASES, checksums, digest, identity_from_checkout, review, render
from run import ROOT, CONFIG, GIT
from triage import redact

BRANCH = CONFIG["branch"]
BRANCH_REF = f"refs/heads/{BRANCH}"
MAX_REPAIRS = 3
PROTECTED = re.compile(
    r"health|rawEvidence/persistence|scripts/p212/|migrations?/|schema/|"
    r"accountDeletion|account-deletion|deploy|(?:^|/)\.env(?:\.|$)|retention|\.npmrc$",
    re.I,
)


def git(*args):
    return subprocess.check_output(GIT + list(args), cwd=ROOT, stderr=subprocess.PIPE)


def write_new(path, value):
    with path.open("x") as stream:
        json.dump(value, stream, indent=2)
        stream.write("\n")


def safe_output(value):
    relative = Path(value)
    if relative.is_absolute() or ".." in relative.parts or relative.parts[:2] != ("generated-artifacts", "ci"):
        raise EvidenceError("Use a fresh relative directory below generated-artifacts/ci")
    path = ROOT / relative
    if any(p.is_symlink() for p in (path, *path.parents)):
        raise EvidenceError("Symlinked session output")
    return path


def names(data):
    return [os.fsdecode(x) for x in data.split(b"\0") if x]


def paths_between(base, sha):
    if base is None:
        return None
    if not SHA.fullmatch(base):
        raise EvidenceError("Push comparison base is invalid")
    if base == "0" * 40:
        return None
    return git("diff", "--name-only", "--no-renames", base, sha).decode().splitlines()


def wait_run(sha, seconds, main):
    if not SHA.fullmatch(sha) or not 0 <= seconds <= 3600:
        raise EvidenceError("An exact SHA and bounded wait (0–3600 seconds) are required")
    deadline = time.monotonic() + seconds
    while True:
        if ref(BRANCH) != sha or ref("main") != main:
            raise EvidenceError("Remote development or protected Main moved; review refused")
        query = urlencode(dict(branch=BRANCH, head_sha=sha, event="push", per_page=100))
        data = collection(f"actions/runs?{query}", "workflow_runs")
        runs = [row for row in data if row.get("path") == WORKFLOW_PATH]
        if len(runs) > 1:
            raise EvidenceError("Multiple orchestrator run IDs for this push; automatic selection refused")
        if runs:
            run = runs[0]
            if (run.get("head_sha") != sha or run.get("head_branch") != BRANCH or run.get("event") != "push"
                    or type(run.get("id")) is not int or type(run.get("run_attempt")) is not int
                    or run["id"] <= 0 or run["run_attempt"] <= 0):
                raise EvidenceError("GitHub run identity differs from the requested push")
            if run.get("status") == "completed":
                return run
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise EvidenceError("No completed exact-SHA development review within the bounded wait")
        time.sleep(min(15, remaining))


def read_run(sha, out, seconds, main, push_base=None):
    """Read-only Git/GitHub operation; files are written only under ignored evidence."""
    run = wait_run(sha, seconds, main)
    run_id, attempt = str(run["id"]), str(run["run_attempt"])
    identity = identity_from_checkout(run_id, attempt, sha)
    git_object = api(f"repos/{REPOSITORY}/git/commits/{sha}")
    if git_object.get("sha") != sha or git_object.get("tree", {}).get("sha") != identity["tree"]:
        raise EvidenceError("Remote commit tree differs from the local checkout")
    out.mkdir()
    evidence = {"identity": identity, "github_conclusion": run.get("conclusion"), "protected_main_sha": main,
                "status": "EVIDENCE FAILURE", "remote_tip_verified": False, "complete": False}
    try:
        jobs = worker_jobs(run_id, attempt, sha, PHASES)
        results = {phase: job["conclusion"] for phase, job in jobs.items()}
        evidence["jobs"] = jobs
        index = artifact_index(run_id)
        dest = out / "published"
        evidence["review_artifact_id"] = download(report_name(run_id, attempt), index, dest, REPORT_ENTRY)
        checksums(dest)
        published = json.loads((dest / "post-push-review.json").read_text())
        if published.get("identity") != identity:
            raise EvidenceError("Published review identifies a different commit/tree/run/attempt")
        paths = paths_between(push_base, sha) if push_base is not None else published.get("git_diff_paths")
        if paths is not None and (not isinstance(paths, list) or any(not isinstance(p, str) for p in paths)):
            raise EvidenceError("Published push selection is invalid")
        # A read-only handoff without the previously recorded push base never
        # authorizes repair. It still cross-checks every file in each artifact.
        bundles, issues = {}, {}
        for phase in PHASES:
            raw = out / phase
            try:
                bundles[phase] = (raw, download(raw_name(phase, run_id, attempt), index, raw))
            except (EvidenceError, OSError, zipfile.BadZipFile, RuntimeError) as error:
                issues[phase] = str(error) if isinstance(error, EvidenceError) else "Raw artifact could not be opened"
        rebuilt = review(identity, paths, results, bundles, issues, jobs)
        if published != rebuilt or (dest / "post-push-review.md").read_text() != render(rebuilt):
            raise EvidenceError("Published review does not match independently rebuilt original evidence")
        if (rebuilt["overall"] == "PASS") != (run.get("conclusion") == "success"):
            raise EvidenceError("GitHub workflow conclusion contradicts the verified overall result")
        current = api(f"repos/{REPOSITORY}/actions/runs/{run_id}")
        if (ref(BRANCH) != sha or ref("main") != main or current.get("run_attempt") != int(attempt)
                or current.get("head_sha") != sha or current.get("status") != "completed"):
            raise EvidenceError("Run attempt or remote refs changed during retrieval")
        write_new(out / "verified-report.json", rebuilt)
        evidence.update(status=rebuilt["overall"], remote_tip_verified=True,
                        complete=rebuilt["overall"] not in ("EVIDENCE FAILURE", "NOT RUN"),
                        pushed_base_verified=push_base is not None,
                        report_sha256=digest((out / "verified-report.json").read_bytes()))
        return evidence["status"]
    except (OSError, ValueError, TypeError, KeyError, AttributeError, zipfile.BadZipFile, EvidenceError) as error:
        evidence["stop_reason"] = str(error) if isinstance(error, EvidenceError) else "Malformed or incomplete Actions evidence"
        raise EvidenceError(evidence["stop_reason"]) from error
    finally:
        write_new(out / "handoff-receipt.json", evidence)


def publication_plan(sha):
    if not SHA.fullmatch(sha) or git("rev-parse", "HEAD").decode().strip() != sha:
        raise EvidenceError("Exact candidate must be current HEAD")
    if git("symbolic-ref", "HEAD").decode().strip() != BRANCH_REF or git("status", "--porcelain=v1", "-z"):
        raise EvidenceError("Publication requires a clean committed candidate on the authorized branch")
    urls = git("remote", "get-url", "--push", "--all", "origin").decode().splitlines()
    if len(urls) != 1:
        raise EvidenceError("Expected exactly one origin push URL")
    url = urlsplit(urls[0])
    if (url.scheme != "https" or url.netloc not in ("github.com", "github.replit.internal")
            or url.path not in (f"/{REPOSITORY}", f"/{REPOSITORY}.git") or url.query or url.fragment):
        raise EvidenceError("Origin push URL is not the reviewed repository")
    base, main = ref(BRANCH), ref("main")
    if base == sha:
        raise EvidenceError("Candidate already published; use read-only handoff")
    try:
        git("merge-base", "--is-ancestor", base, sha)
    except subprocess.CalledProcessError as error:
        raise EvidenceError("Current development tip is not an ancestor; no push") from error
    diff = git("diff", "--binary", "--no-ext-diff", base, sha)
    commits = git("rev-list", "--reverse", base + ".." + sha)
    if not diff or not commits:
        raise EvidenceError("No reviewed source changes to publish")
    changed = names(git("diff", "--no-renames", "--name-only", "-z", base, sha))
    commit_list = commits.decode().splitlines()
    all_paths = [path for commit in commit_list for path in
                 names(git("diff-tree", "--no-commit-id", "-m", "-r", "--no-renames", "--name-only", "-z", commit))]
    return dict(format="rahal-dev-publication-v1", repository=REPOSITORY, branch=BRANCH,
                sha=sha, tree=git("rev-parse", "HEAD^{tree}").decode().strip(),
                base=base, main=main, commits=commit_list,
                diff_sha256=digest(diff), changed=changed, outgoing_touched_paths=sorted(set(all_paths)))


def eligible_repair(session, round_number, plan, decision):
    previous = session / f"round-{round_number-1}" / "handoff"
    receipt = json.loads((previous / "handoff-receipt.json").read_text())
    raw = (previous / "verified-report.json").read_bytes()
    report = json.loads(raw)
    if (receipt.get("complete") is not True or receipt.get("remote_tip_verified") is not True or
            receipt.get("pushed_base_verified") is not True or receipt.get("report_sha256") != digest(raw)
            or report.get("overall") != "FAIL" or report["identity"]["commit"] != plan["base"]):
        raise EvidenceError("No complete same-tip failing review is available for an automatic repair")
    jobs = report["jobs"].values()
    findings = [f for job in jobs for f in job["findings"]]
    if (report["issues"] or any(job["issues"] or job["status"] in ("BLOCKED", "NOT RUN", "EVIDENCE FAILURE")
                                for job in jobs) or
            any(f["disposition"] not in ("PROVISIONAL", "CONFIRMED", "UNKNOWN") or f["missing_evidence"]
                or f["classification"] == "Evidence Failure"
                for f in findings)):
        raise EvidenceError("Insufficient evidence or a required check did not run; no repair")
    current = set(report["failure_fingerprints"])
    seen = set()
    for index in range(round_number - 1):
        path = session / f"round-{index}" / "handoff" / "verified-report.json"
        seen.update(json.loads(path.read_text()).get("failure_fingerprints", []))
    if not current or current & seen:
        raise EvidenceError("Unchanged failure fingerprint or no fingerprint; no automatic repair")
    if any(PROTECTED.search(path.strip()) for path in plan["outgoing_touched_paths"]):
        raise EvidenceError("Protected policy, Health, migration, native or deployment path requires Owner decision")
    if (decision.get("approved_scope") is not True or decision.get("locally_verified") is not True
            or decision.get("protected_or_owner_decision_required") is not False
            or set(decision.get("confirmed_fingerprints", [])) != current
            or not isinstance(decision.get("reviewer_evidence"), str) or not decision["reviewer_evidence"].strip()):
        raise EvidenceError("Independent confirmed cause, scope and local verification are required")


def publish(session, reviewed_sha256, candidate, round_number, seconds, decision=None):
    if type(round_number) is not int or not 0 <= round_number <= MAX_REPAIRS:
        raise EvidenceError("Maximum of three repair rounds for the active implementation")
    plan = publication_plan(candidate)
    plan_data = json.dumps(plan, sort_keys=True).encode()
    if digest(plan_data) != reviewed_sha256:
        raise EvidenceError("Outgoing source/ref inventory differs from the reviewed plan")
    if round_number:
        eligible_repair(session, round_number, plan, decision or {})
    else:
        session.mkdir(parents=True)
    out = session / f"round-{round_number}"
    # Exclusive path creation consumes a round even if the push is refused.
    # There is no fallback, alternate index or automatic rerun.
    out.mkdir()
    write_new(out / "reviewed-publication.json", plan)
    command = GIT + ["-c", "push.followTags=false", "push", "--no-follow-tags",
                     "--recurse-submodules=no", "origin", f"{candidate}:{BRANCH_REF}"]
    result = subprocess.run(command, cwd=ROOT, capture_output=True, timeout=90, check=False)
    (out / "push.log").write_text(redact(result.stdout.decode(errors="replace") +
                                         result.stderr.decode(errors="replace")))
    if result.returncode:
        raise EvidenceError("Git push refused; no bypass or retry")
    if ref(BRANCH) != candidate or ref("main") != plan["main"]:
        raise EvidenceError("Publication readback differs; stopped before poll")
    return read_run(candidate, out / "handoff", seconds, plan["main"], push_base=plan["base"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest="mode", required=True)
    for mode in ("preview", "handoff", "publish"):
        sub = subs.add_parser(mode)
        sub.add_argument("--sha", required=True)
        if mode != "preview":
            sub.add_argument("--output", required=True)
            sub.add_argument("--wait-seconds", type=int, default=0 if mode == "handoff" else 3600)
        if mode == "publish":
            sub.add_argument("--reviewed-plan-sha256", required=True)
            sub.add_argument("--round", type=int, required=True)
            sub.add_argument("--decision", type=Path)
    args = parser.parse_args()
    try:
        if args.mode == "preview":
            plan = publication_plan(args.sha)
            print(json.dumps({**plan, "reviewed_plan_sha256": digest(json.dumps(plan, sort_keys=True).encode())}, indent=2))
            return 0
        output = safe_output(args.output)
        if not 0 <= args.wait_seconds <= 3600:
            raise EvidenceError("Wait must be bounded to 0–3600 seconds")
        if args.mode == "handoff":
            result = read_run(args.sha, output, args.wait_seconds, ref("main"))
        else:
            if not DIGEST.fullmatch(args.reviewed_plan_sha256):
                raise EvidenceError("Reviewed plan SHA-256 is required")
            decision = json.loads(args.decision.read_text()) if args.decision else None
            result = publish(output, args.reviewed_plan_sha256, args.sha, args.round, args.wait_seconds, decision)
        print(f"Verified Actions handoff: {result}")
        return 0 if result == "PASS" else 1
    except (EvidenceError, OSError, TypeError, KeyError, ValueError, subprocess.SubprocessError) as error:
        parser.exit(2, redact(str(error) if isinstance(error, EvidenceError) else
                              "Git, evidence, or session prerequisite failed; no retry") + "\n")


if __name__ == "__main__":
    raise SystemExit(main())
