"""Build a fail-closed, same-commit review from the existing CI evidence."""
import argparse
import hashlib
import html
import json
import math
import os
from pathlib import Path
import re
import subprocess
import zipfile

from github_ci import (DIGEST, SHA, REPOSITORY, WORKFLOW, EvidenceError,
                       artifact_index, download, raw_name, worker_jobs)
from run import CONFIG, GIT, ROOT, changed_paths, component_plan, output_dir, required_commands
from triage import RECEIPT, build_packet, json_input, redact, regular_file, MAX_LOG

PHASES = ("fast", "component", "integration")
RESULTS = ("success", "failure", "cancelled", "skipped")
FORMAT = "rahal-post-push-v1"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode()


def checksums(root):
    ledger = regular_file(root, "SHA256SUMS", 65536)
    if ledger is None:
        raise EvidenceError("SHA256SUMS missing")
    records = {}
    for line in ledger.read_text().splitlines():
        sha, separator, name = line.partition("  ")
        if not separator or not DIGEST.fullmatch(sha) or name in records or name == "SHA256SUMS":
            raise EvidenceError("Invalid checksum ledger")
        path = regular_file(root, name, MAX_LOG)
        if path is None or digest(path.read_bytes()) != sha:
            raise EvidenceError("Artifact entry missing or checksum mismatch")
        records[name] = sha
    if set(records) != {p.name for p in root.iterdir() if p.name != "SHA256SUMS"}:
        raise EvidenceError("Checksum ledger does not cover the exact artifact")
    return records


def expected_test_counts(command):
    return any(arg in ("vitest", "unittest", "test", "--test") or arg.startswith("test:")
               for arg in command)


def test_counts(text):
    """Read explicit runner summaries only. Never estimate counts from file names."""
    text = re.sub(r"\x1b\[[0-9;]*m", "", text)
    reports = []
    rows = re.findall(r"^\s*Tests\s+([^\r\n]+)$", text, re.M)
    for row in rows:
        counts = {"passed": 0, "failed": 0, "skipped": 0, "todo": 0}
        full = re.fullmatch(r"((?:\d+ (?:passed|failed|skipped|todo)(?:\s*\|\s*)?)+)(?:\s+\((\d+)\))?", row.strip())
        if not full:
            continue
        pairs = re.findall(r"(\d+) (passed|failed|skipped|todo)", full.group(1))
        if len(pairs) != len({key for _, key in pairs}):
            continue
        counts.update({key: int(number) for number, key in pairs})
        total = sum(counts.values())
        if total and (full.group(2) is None or int(full.group(2)) == total):
            reports.append({"total": total, **counts})
    tap = {key: re.findall(rf"^# {key} (\d+)$", text, re.M)
           for key in ("tests", "pass", "fail", "skipped", "todo", "cancelled")}
    if all(len(tap[k]) == 1 for k in ("tests", "pass", "fail", "skipped", "todo")) and len(tap["cancelled"]) <= 1:
        total, passed, failed, skipped, todo = (int(tap[k][0]) for k in ("tests", "pass", "fail", "skipped", "todo"))
        cancelled = int(tap["cancelled"][0]) if tap["cancelled"] else 0
        if total > 0 and total == passed + failed + skipped + todo + cancelled:
            reports.append(dict(total=total, passed=passed, failed=failed, skipped=skipped, todo=todo, cancelled=cancelled))
    python = re.findall(r"^Ran (\d+) tests? in [\d.]+s$", text, re.M)
    ending = re.findall(r"^(OK|FAILED)(?: \(([^)]+)\))?$", text, re.M)
    if len(python) == len(ending) == 1:
        total = int(python[0])
        status, extras = ending[0]
        pairs = re.findall(r"([a-z ]+)=(\d+)", extras)
        fields = {key.strip(): int(count) for key, count in pairs}
        if (not extras or ", ".join(f"{key.strip()}={count}" for key, count in pairs) == extras) and (
                fields.keys() <= {"failures", "errors", "skipped", "expected failures", "unexpected successes"}):
            failed = sum(fields.get(k, 0) for k in ("failures", "errors", "unexpected successes"))
            skipped = fields.get("skipped", 0) + fields.get("expected failures", 0)
            if total > 0 and failed + skipped <= total and (status == "FAILED") == bool(failed):
                reports.append(dict(total=total, passed=total-failed-skipped, failed=failed, skipped=skipped, todo=0))
    return reports[0] if len(reports) == 1 else None


def identity_from_checkout(run_id, attempt, commit):
    def git(*args):
        return subprocess.check_output(GIT + list(args), cwd=ROOT, text=True).strip()
    tree = git("rev-parse", "HEAD^{tree}")
    if (not SHA.fullmatch(commit) or git("rev-parse", "HEAD") != commit
            or not SHA.fullmatch(tree) or not run_id.isdecimal() or not attempt.isdecimal()
            or min(int(run_id), int(attempt)) <= 0):
        raise EvidenceError("Checkout and Actions source/run identities are not bound")
    return dict(repository=REPOSITORY, branch=CONFIG["branch"], commit=commit, tree=tree,
                run_id=run_id, attempt=attempt, workflow=WORKFLOW,
                dependency_sha256=digest((ROOT / "pnpm-lock.yaml").read_bytes()))


def inspect_job(root, phase, identity, paths, host_result):
    files = checksums(root)
    tooling = json_input(root, "tooling-identity.json")
    manifest = json_input(root, "source-manifest.json")
    summary = json_input(root, "failure-summary.json")
    packet = json_input(root, "triage-packet.json")
    selection = json_input(root, f"{phase}-selection.json")
    install_plan = json_input(root, "install-selection.json")
    errors = []
    bound = all(tooling.get(k, {}).get("exit") == 0 and tooling[k].get("value") == identity[expected]
                for k, expected in (("head", "commit"), ("tree", "tree")))
    source = manifest.get("identity", {})
    entries = manifest.get("files", {})
    if (not bound or source.get("head_commit") != identity["commit"] or source.get("head_tree") != identity["tree"]
            or not entries or summary.get("source_manifest_verified") is not True
            or "source-manifest-verification.log" not in files):
        errors.append("Verified source manifest/checkout identity missing or different")
    dependencies = tooling.get("dependency_sha256")
    if dependencies != identity["dependency_sha256"] or entries.get("pnpm-lock.yaml", {}).get("sha256") != dependencies:
        errors.append("Dependency lock digest missing or different")
    if (tooling.get("role") != "ORDINARY_CI_TOOLING_NOT_QUALIFICATION" or
            tooling.get("node", {}).get("value") != "v" + CONFIG["tooling_node"] or
            tooling.get("pnpm", {}).get("value") != CONFIG["pnpm"] or
            tooling.get("U2") != "OPEN" or tooling.get("UNIT_CLOSED") is not False):
        errors.append("Required tooling runtime or qualification boundary is unverified")
    context = {k: identity[k] for k in ("repository", "branch", "workflow", "run_id", "attempt")}
    context["job"] = phase
    context["step"] = f"{phase} command recorder (install receipts: frozen dependency step)"
    fresh = build_packet(root, context)
    if ("triage-error.json" in files or packet.get("format") != fresh["format"] or packet.get("source") != fresh["source"]
            or any(packet.get("run", {}).get(k) != context[k] for k in ("job", "workflow", "run_id", "attempt"))):
        errors.append("Original triage packet missing or belongs to another source, job or attempt")
    commands = required_commands(phase, paths)
    install = required_commands("install", paths)
    groups, native = component_plan(paths)
    blockers = {"component-blocked-0.json"} if phase == "component" and native else set()
    expected = {f"{phase}-{i:02d}.json": cmd for i, cmd in enumerate(commands)}
    expected["install-00.json"] = install[0]
    observed = {name for name in files if RECEIPT.fullmatch(name)}
    if observed != expected.keys() | blockers:
        errors.append("Missing or unexpected command/blocker receipts: " +
                      ", ".join(sorted(observed ^ (expected.keys() | blockers))))
    if (selection.get("changed_paths", "<missing>") != paths or selection.get("selected_components") != groups
            or selection.get("commands") != commands or install_plan.get("commands") != install
            or install_plan.get("changed_paths", "<missing>") != paths):
        errors.append("Command selection does not match the exact pushed diff and configured plan")
    failed, test_incomplete, command_rows = False, False, []
    for name, command in sorted(expected.items()):
        receipt = json_input(root, name)
        logfile = name.removesuffix(".json") + ".log"
        elapsed, code = receipt.get("duration_seconds"), receipt.get("exit_code")
        valid = (receipt.get("name") == name.removesuffix(".json") and receipt.get("command") == command and
                 type(code) is int and type(elapsed) in (int, float) and math.isfinite(elapsed) and elapsed >= 0
                 and type(receipt.get("retries")) is int and receipt["retries"] == 0
                 and logfile in files and receipt.get("log_sha256") == files.get(logfile))
        row = dict(receipt=name, command=command, exit_code=code if valid else None,
                   duration_seconds=elapsed if valid else None, counts=None,
                   status="NOT RUN / NO VALID RECEIPT" if not valid else "PASS" if code == 0 else "FAIL")
        if not valid:
            errors.append(f"{name}: original command/log/digest/exit is incomplete")
        else:
            failed |= code != 0
        if valid and expected_test_counts(command):
            row["counts"] = test_counts((root / logfile).read_text(errors="replace"))
            if row["counts"] is None or (code == 0 and any(row["counts"].get(k) for k in
                                                          ("failed", "cancelled", "skipped", "todo"))):
                errors.append(f"{name}: test counts are unavailable or include failed/unexecuted required tests")
                test_incomplete = True
        command_rows.append(row)
    for name in sorted(blockers & observed):
        receipt = json_input(root, name)
        if (receipt.get("status") != "BLOCKED_NOT_RUN" or receipt.get("classification") != "Runtime Failure"
                or receipt.get("classification_disposition") != "BLOCKED" or not receipt.get("reason")
                or any(receipt.get(k) is not None for k in ("exit_code", "duration_seconds", "log_sha256"))
                or name.removesuffix(".json") + ".log" in files):
            errors.append("Native blocker lacks truthful Runtime Failure / BLOCKED / NOT RUN evidence")
    findings = [dict(f, references=dict(f["references"])) for f in fresh["findings"]]
    expected_status = "FAILED_OR_BLOCKED" if failed or blockers else "COMPLETED" if commands else "NOT_APPLICABLE"
    if selection.get("status") != expected_status or install_plan.get("status") != "COMPLETED":
        errors.append("Selection status does not match command and blocker evidence")
    declared = summary.get("job_status")
    if declared != host_result:
        errors.append("Final job result differs from the worker evidence summary")
    if host_result == "success" and (failed or blockers):
        errors.append("Successful job contradicts failed or blocked command evidence")
    status = ("NOT RUN" if host_result in ("cancelled", "skipped") else "EVIDENCE FAILURE" if errors else
              "FAIL" if failed else "BLOCKED" if blockers else "FAIL" if host_result == "failure"
              else "PASS" if commands else "NOT APPLICABLE")
    return dict(status=status, github_result=host_result, issues=errors, commands=command_rows,
                findings=findings, planned_tests=sum(expected_test_counts(cmd) for cmd in commands),
                incomplete_test_counts=test_incomplete, required=bool(commands or blockers),
                source_manifest_sha256=files.get("source-manifest.json"),
                source_files_sha256=digest(canonical(entries)) if entries else None,
                toolchain=fresh["toolchain"])


def review(identity, paths, host_results, artifacts, artifact_issues=None, worker_metadata=None):
    jobs = {}
    artifact_issues = artifact_issues or {}
    for phase in PHASES:
        item = artifacts.get(phase)
        outcome = host_results.get(phase, "<unknown>")
        if item and outcome in RESULTS:
            try:
                result = inspect_job(item[0], phase, identity, paths, outcome)
            except (EvidenceError, OSError, TypeError, ValueError, AttributeError, KeyError, OverflowError):
                result = dict(status="EVIDENCE FAILURE", github_result=outcome,
                              issues=["Malformed, missing or corrupt job evidence"], commands=[], findings=[])
        else:
            result = dict(status="NOT RUN" if outcome in ("cancelled", "skipped") else "EVIDENCE FAILURE",
                          github_result=outcome, issues=[artifact_issues.get(phase, "Current-attempt artifact unavailable")],
                          commands=[], findings=[])
        result["artifact_id"] = item[1] if item else None
        if worker_metadata is not None:
            metadata = worker_metadata.get(phase)
            result["github_job"] = metadata
            if not metadata or metadata["conclusion"] != outcome:
                result["issues"].append("Completed same-attempt GitHub worker identity is missing or inconsistent")
                if result["status"] not in ("NOT RUN", "FAIL", "BLOCKED"):
                    result["status"] = "EVIDENCE FAILURE"
        jobs[phase] = result
    source_digests = {j["source_files_sha256"] for j in jobs.values() if j.get("source_files_sha256")}
    issues = ["Jobs disagree on their source-file inventory"] if len(source_digests) > 1 else []
    if not source_digests:
        issues.append("No measured source-file inventory")
    dispositions = {j["status"] for j in jobs.values()}
    overall = ("EVIDENCE FAILURE" if issues or "EVIDENCE FAILURE" in dispositions else
               "FAIL" if "FAIL" in dispositions else "BLOCKED" if "BLOCKED" in dispositions else
               "NOT RUN" if "NOT RUN" in dispositions else "PASS")
    fingerprints = sorted({f["fingerprint"] for j in jobs.values() for f in j["findings"]})
    return dict(format=FORMAT, identity=identity, git_diff_paths=paths, jobs=jobs,
                issues=issues, overall=overall, failure_fingerprints=fingerprints,
                qualification={"classification": "Runtime Failure", "disposition": "BLOCKED",
                               "execution": "NOT RUN", "U2": "OPEN", "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED"})


def render(report):
    def safe(value):
        escaped = html.escape(redact(value)).translate(str.maketrans({
            "|": "&#124;", "`": "&#96;", "[": "&#91;", "]": "&#93;", "@": "&#64;",
        }))
        return escaped.replace("\n", "<br>")
    identity = report["identity"]
    link = f"https://github.com/{REPOSITORY}/actions/runs/{identity['run_id']}/attempts/{identity['attempt']}"
    lines = ["# RAHAL Post-Push Review", "", f"**Overall: {report['overall']}**", "",
             *(f"- {key}: `{safe(value)}`" for key, value in identity.items()),
             f"- [GitHub Actions run and jobs]({link})", "",
             "Native qualification: **Runtime Failure / BLOCKED / NOT RUN**. U2 OPEN; U3/U4 inactive.", ""]
    lines += [f"- Evidence issue: {safe(text)}" for text in report["issues"]]
    for phase, job in report["jobs"].items():
        lines += ["", f"## {phase.title()}: {job['status']}", f"- GitHub job result: `{safe(job['github_result'])}`"]
        if metadata := job.get("github_job"):
            lines.append(f"- [Worker job {metadata['id']}](https://github.com/{REPOSITORY}/actions/runs/{identity['run_id']}/job/{metadata['id']})")
        if job["artifact_id"]:
            lines.append(f"- [Original raw evidence](https://github.com/{REPOSITORY}/actions/runs/{identity['run_id']}/artifacts/{job['artifact_id']})")
        for label in ("source_manifest_sha256", "source_files_sha256", "toolchain"):
            if job.get(label):
                lines.append(f"- {label}: `{safe(job[label])}`")
        lines += [f"- Missing/invalid evidence: {safe(text)}" for text in job["issues"]]
        if job["commands"]:
            lines += ["", "| Receipt | Status | Exit | Seconds | Test counts |", "|---|---|---:|---:|---|"]
        for row in job["commands"]:
            counts = row["counts"]
            label = ", ".join(f"{key}: {value}" for key, value in counts.items()) if counts else (
                "UNKNOWN" if expected_test_counts(row["command"]) else "Not a test command")
            lines.append(f"| `{row['receipt']}` | {row['status']} | {row['exit_code']} | {row['duration_seconds']} | {label} |")
        for finding in job["findings"]:
            lines += ["", f"- **{safe(finding['id'])}**: {safe(finding['classification'])} / {safe(finding['disposition'])}; "
                      f"{safe(finding['execution_status'])}; `{safe(finding['fingerprint'])}`",
                      f"  - Signature: {safe(finding['observed_symptom'][:1600])}",
                      f"  - Original classification: {safe(finding.get('original_machine_classification'))}",
                      f"  - Raw reference: {safe(finding['references'].get('log') or finding['references'].get('receipt'))}"]
    next_step = ("No repair indicated." if report["overall"] == "PASS" else
                 "Review the original evidence and missing prerequisites before any new execution. "
                 "Classifications are provisional; this report grants no repair, rerun or qualification authority.")
    return "\n".join(lines + ["", "## Next step", next_step, ""])


def write_report(root, report):
    root.mkdir()
    report_data = (json.dumps(report, indent=2) + "\n").encode()
    markdown = render(report).encode()
    for name, data in (("post-push-review.md", markdown), ("post-push-review.json", report_data)):
        (root / name).write_bytes(data)
    (root / "SHA256SUMS").write_text(f"{digest(markdown)}  post-push-review.md\n{digest(report_data)}  post-push-review.json\n")
    return markdown


def workflow():
    if (os.getenv("GITHUB_ACTIONS") != "true" or os.getenv("GITHUB_EVENT_NAME") != "push"
            or os.getenv("GITHUB_REPOSITORY", "").lower() != REPOSITORY
            or os.getenv("GITHUB_REF_NAME") != CONFIG["branch"] or os.getenv("GITHUB_WORKFLOW") != WORKFLOW):
        raise EvidenceError("Not an authorized development push workflow")
    out = output_dir()
    sha, run_id, attempt = (os.environ[key] for key in ("GITHUB_SHA", "GITHUB_RUN_ID", "GITHUB_RUN_ATTEMPT"))
    identity = identity_from_checkout(run_id, attempt, sha)
    results = {name: os.getenv(f"NEEDS_{name.upper()}", "") for name in PHASES}
    items, problems = {}, {}
    try:
        index = artifact_index(run_id)
    except EvidenceError as error:
        index = []
        problems.update({phase: str(error) for phase in PHASES})
    for phase in PHASES:
        try:
            if phase in problems:
                continue
            path = out / phase
            aid = download(raw_name(phase, run_id, attempt), index, path)
            items[phase] = (path, aid)
        except (EvidenceError, OSError, zipfile.BadZipFile, RuntimeError) as error:
            problems[phase] = str(error) if isinstance(error, EvidenceError) else "Raw artifact could not be opened"
    try:
        paths = changed_paths()
    except (OSError, ValueError, RuntimeError):
        paths = None
        problems.update({phase: "Cannot prove the push comparison base; totals are not verified" for phase in PHASES})
        items = {}
    try:
        metadata = worker_jobs(run_id, attempt, sha, PHASES)
    except EvidenceError:
        metadata = {}
    report = review(identity, paths, results, items, problems, metadata)
    markdown = write_report(out / "report", report)
    if summary := os.getenv("GITHUB_STEP_SUMMARY"):
        with open(summary, "ab") as stream:
            stream.write(markdown)
    return 0 if report["overall"] == "PASS" else 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["workflow"])
    parser.parse_args()
    try:
        raise SystemExit(workflow())
    except (EvidenceError, OSError, KeyError, subprocess.SubprocessError) as error:
        parser.exit(2, redact(error) + "\n")
