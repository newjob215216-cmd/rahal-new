#!/usr/bin/env python3
"""Offline evidence packets. No tests, network, Git writes, retries or repairs."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit, urlunsplit

CATEGORIES = (
    "Production Defect", "Test Defect", "Dependency Failure", "Runtime Failure",
    "Configuration Failure", "Infrastructure or Service Failure", "Race Condition",
    "Evidence Failure", "Unknown / Insufficient Evidence",
)
DISPOSITIONS = ("CONFIRMED", "PROVISIONAL", "UNKNOWN", "BLOCKED", "NOT RUN")
UNKNOWN = CATEGORIES[-1]
RECEIPT = re.compile(r"(?:install|fast|component|integration|regression)-\d+\.json|"
                     r"(?:component|qualification)-blocked-\d+\.json")
MAX_JSON = 8 * 1024 * 1024
MAX_LOG = 32 * 1024 * 1024 + 4096


def redact(text):
    """Only sanitized excerpts/allowlisted metadata enter derived reports."""
    text = str(text)
    text = re.sub(r"-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----[\s\S]*?"
                  r"(?:-----END (?:[A-Z0-9]+ )?PRIVATE KEY-----|$)", "[PRIVATE KEY REDACTED]", text)
    text = re.sub(r"\x1b\[[0-9;]*m", "", text)

    def url(match):
        try:
            p = urlsplit(match.group())
            host = p.hostname or ""
            if p.port:
                host += ":" + str(p.port)
            return urlunsplit((p.scheme, host, p.path, "", ""))
        except ValueError:
            return "[URL REDACTED]"

    text = re.sub(r"[A-Za-z][A-Za-z0-9+.-]*://[^\s<>\"']+", url, text)
    text = re.sub(r"(?i)(authorization\s*[:=]\s*)(?:bearer\s+)?[^\s,]+", r"\1[REDACTED]", text)
    text = re.sub(r"\b(?:gh[pousr]_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+|"
                  r"eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)\b", "[REDACTED]", text)
    text = re.sub(r"(?i)((?:--)?(?:password|passwd|client_secret|secret_key|api[_-]?key|"
                  r"access[_-]?token|[A-Z_]*(?:SECRET|TOKEN|PASSWORD|PRIVATE_KEY|SECRET_ACCESS_KEY))"
                  r"[\"']?\s*[:=]\s*)(?:\"[^\"\r\n]*\"|'[^'\r\n]*'|[^\"'\s,]+)",
                  r"\1[REDACTED]", text)
    text = re.sub(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b", "[ADDRESS]", text)
    return text


def normalize_signature(text):
    text = redact(text)
    text = re.sub(r"\b\d{4}-\d\d-\d\d[T ][\d:.]+Z?\b", "<timestamp>", text)
    text = re.sub(r"\b\d\d:\d\d:\d\d(?:\.\d+)?\b", "<timestamp>", text)
    text = re.sub(r"/home/runner/work/[^/\s]+/[^/\s]+/", "<workspace>/", text)
    text = re.sub(r"(?:/home/runner/work/_temp/|/tmp/)[^/\s]+", "<temp>", text)
    text = re.sub(r"(?i)\b(pid|runner(?:_id)?|process id)\s*[:=#]\s*[A-Za-z0-9_-]+",
                  r"\1=<ephemeral>", text)
    text = re.sub(r"\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b", "<uuid>", text, flags=re.I)
    return re.sub(r"\s+", " ", text).strip()


def fingerprint(workflow, job, command, signature, toolchain):
    stable = {"version": 1, "workflow": normalize_signature(workflow),
              "job": normalize_signature(job),
              "command": [normalize_signature(x) for x in command],
              "signature": normalize_signature(signature),
              "toolchain": {k: normalize_signature(v) for k, v in sorted(toolchain.items())}}
    return "rahal-triage-v1:" + hashlib.sha256(
        json.dumps(stable, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def suggest_classification(log):
    # A pattern is a symptom, never a proven technical cause. Never infer races.
    rules = (
        ("Evidence Failure", r"(?i)manifest missing|source.manifest.*(?:false|mismatch)|mirror differs|Evidence Failure"),
        ("Dependency Failure", r"(?i)ERR_MODULE_NOT_FOUND|Cannot find module|Command [\"']?eslint[\"']? not found|executable could not start|TS2307"),
        ("Runtime Failure", r"(?i)SIGSEGV|illegal instruction|runtime.*mismatch|EPERM"),
        ("Configuration Failure", r"(?i)unknown option|eslint.*config|DATABASE_URL.*required"),
        ("Infrastructure or Service Failure", r"ECONNREFUSED|ENETUNREACH|ENOTFOUND"),
        ("Test Defect", r"(?i)test.*syntax|no test files found"),
        ("Production Defect", r"error TS\d+|OpenAPI spec validation failed"),
    )
    return next((category for category, pattern in rules if re.search(pattern, log)), UNKNOWN)


def validate_review(category, disposition, concurrency_evidence=()):
    if category not in CATEGORIES or disposition not in DISPOSITIONS:
        raise ValueError("Unknown classification/disposition")
    if category == "Race Condition" and not any(
        x.get("kind") in ("ordering_trace", "concurrent_witness") and x.get("reference")
        and x.get("required_ordering") and x.get("observed_violation") and x.get("causal_link")
        for x in concurrency_evidence
    ):
        raise ValueError("Race classification requires direct ordering/concurrency evidence")
    # Structural validation is NOT verification that the cited evidence is true.


def duplicate_groups(packets):
    groups = {}
    for packet in packets:
        for finding in packet["findings"]:
            groups.setdefault(finding["fingerprint"], []).append({
                "source": packet["source"], "run": packet["run"], "finding": finding["id"]})
    return {key: value for key, value in groups.items() if len(value) > 1}


def regular_file(root, name, limit):
    if Path(name).name != name:
        raise ValueError("Evidence inputs must be explicit basenames")
    path = Path(root) / name
    if any(p.is_symlink() for p in (path, *path.parents)):
        raise ValueError("Symlinked evidence input refused")
    if not path.exists():
        return None
    if not path.is_file() or path.stat().st_size > limit:
        raise ValueError("Unsupported/oversized evidence input")
    return path


def json_input(root, name):
    path = regular_file(root, name, MAX_JSON)
    data = json.loads(path.read_text()) if path else {}
    if not isinstance(data, dict):
        raise ValueError("Evidence JSON must contain an object")
    return data


def signatures(log):
    lines = [x for x in log.splitlines() if not x.startswith("$ ")]
    hits = [x for x in lines if re.search(
        r"error TS\d+|Error:|ERR_MODULE_NOT_FOUND|not found|OpenAPI spec validation failed|"
        r"AssertionError|BLOCKED|REMOVED:|CHANGED:|Evidence Failure|FAIL ", x)]
    return redact("\n".join(hits[:8])[:4096]) or "No supported error signature captured; inspect original log."


def build_packet(root, context=None):
    root = Path(root)
    context = context or {}
    identity = json_input(root, "tooling-identity.json")
    manifest = json_input(root, "source-manifest.json")
    summary = json_input(root, "failure-summary.json")
    source_identity = manifest.get("identity", {})
    value = lambda name: identity.get(name, {}).get("value", "NOT_RECORDED")
    source = {"repository": redact(context.get("repository", "NOT_RECORDED")),
              "branch": redact(context.get("branch", source_identity.get("branch", "NOT_RECORDED"))),
              "commit": redact(context.get("commit", value("head"))),
              "tree": redact(context.get("tree", value("tree")))}
    run = {key: redact(context.get(key, "NOT_RECORDED"))
           for key in ("workflow", "run_id", "attempt", "job", "step")}
    toolchain = {key: redact(value(key) if key in ("node", "pnpm") else
                             identity.get(key, "NOT_RECORDED"))
                 for key in ("node", "pnpm", "python", "platform", "role")}
    binding_issues = []
    for key, observed in (("commit", value("head")), ("tree", value("tree"))):
        if observed != "NOT_RECORDED" and source[key] != observed:
            binding_issues.append("Supplied " + key + " differs from original measured identity.")
    findings, passed = [], []
    for candidate in sorted(root.iterdir()):
        if not RECEIPT.fullmatch(candidate.name):
            continue
        receipt = json_input(root, candidate.name)
        blocked = receipt.get("status") == "BLOCKED_NOT_RUN"
        if not blocked and receipt.get("exit_code") == 0:
            passed.append({"receipt": candidate.name, "command": [redact(x) for x in receipt.get("command", [])]})
            continue
        command = [redact(x) for x in receipt.get("command", [])]
        name = candidate.stem
        logfile = regular_file(root, name + ".log", MAX_LOG)
        missing = list(binding_issues)
        if blocked:
            if receipt.get("classification") not in CATEGORIES:
                missing.append("Blocked receipt has no valid original classification.")
            if not isinstance(receipt.get("reason"), str) or not receipt["reason"].strip():
                missing.append("Blocked receipt does not identify the missing prerequisite.")
            for key in ("exit_code", "duration_seconds"):
                if receipt.get(key) is not None:
                    missing.append(key + " contradicts BLOCKED_NOT_RUN; execution evidence is inconsistent.")
        text, log_hash, sampled = "", None, False
        if logfile:
            data = logfile.read_bytes()
            log_hash = hashlib.sha256(data).hexdigest()
            sampled = len(data) > 128 * 1024
            text = (data[:65536] + b"\n[SIGNATURE SAMPLE GAP]\n" + data[-65536:]
                    if sampled else data).decode(errors="replace")
            if receipt.get("log_sha256") is not None and receipt["log_sha256"] != log_hash:
                missing.append("Log digest does not match original receipt; evidence integrity unresolved.")
        elif not blocked or receipt.get("log_sha256") is not None:
            missing.append("Referenced command log missing." if blocked else "Original command log missing.")
        signature = redact(receipt.get("reason", "")) if blocked else signatures(text)
        category = (receipt.get("classification") if blocked else suggest_classification(signature))
        if category not in CATEGORIES:
            category = UNKNOWN
        disposition = "BLOCKED" if blocked else "UNKNOWN" if category == UNKNOWN else "PROVISIONAL"
        if missing:
            category, disposition = "Evidence Failure", "PROVISIONAL"
        for key in ("exit_code", "duration_seconds"):
            if not blocked and key not in receipt:
                missing.append(key + " not recorded.")
        for key, item in run.items():
            if item == "NOT_RECORDED":
                missing.append(key + " not recorded.")
        for group in (source, toolchain):
            missing.extend(key + " not recorded." for key, item in group.items()
                           if item == "NOT_RECORDED")
        locations = re.findall(r"[\w./-]+\.(?:tsx?|py|ya?ml)(?:\(\d+,\d+\)|:\d+(?::\d+)?)", signature)
        next_diagnostic = "Inspect the bound source and original log; distinguish source, fixture, environment and harness causes."
        if blocked:
            next_diagnostic = (
                ("Resolve the reported source/receipt integrity issues first. " if disposition != "BLOCKED" else "")
                + "Verify the runtime, environment, build or qualification prerequisite stated by the original blocker before execution: "
                + (signature or "Missing prerequisite description; inspect the blocker receipt, not a nonexistent command log.")
            )
        execution_status = (("NOT RUN" if all(receipt.get(k) is None for k in ("exit_code", "duration_seconds"))
                             else "UNKNOWN") if blocked else "RECORDED" if "exit_code" in receipt else "UNKNOWN")
        findings.append({
            "id": name, "command": command, "exit_code": receipt.get("exit_code"),
            "receipt_status": receipt.get("status"), "execution_status": execution_status,
            "job_step": run["step"],
            "duration_seconds": receipt.get("duration_seconds"), "observed_symptom": signature,
            "confirmed_facts": ["Original receipt records " + ("BLOCKED_NOT_RUN" if blocked
                                else "exit code " + str(receipt.get("exit_code"))) + "."],
            "proven_technical_cause": "NOT_ESTABLISHED",
            "original_machine_classification": receipt.get("classification"),
            "original_classification_provisional": receipt.get("classification_provisional"),
            "classification": category, "disposition": disposition,
            "classification_kind": "DETERMINISTIC_SUGGESTION_NOT_REVIEWED_ROOT_CAUSE",
            "hypotheses": ["The suggested category is a hypothesis pending source/raw-evidence review."]
                          if disposition == "PROVISIONAL" else [],
            "missing_evidence": missing, "source_locations": locations,
            "reproducibility": ("NOT APPLICABLE; command did not run." if execution_status == "NOT RUN"
                                else "UNKNOWN; contradictory blocker receipt." if blocked
                                else "UNVERIFIED; no rerun performed"),
            "next_diagnostic": next_diagnostic,
            "owner_authorization": "Required before any execution, fix or Git operation beyond the current directive.",
            "references": {"receipt": candidate.name, "log": logfile.name if logfile else None,
                           "log_sha256": log_hash,
                           "artifact": redact(context.get("artifact", "NOT_RECORDED"))},
            "signature_sampling": "NOT RUN; no command log expected" if execution_status == "NOT RUN" and not logfile
                                  else "NO LOG CAPTURED" if not logfile
                                  else "FIRST_AND_LAST_64_KiB" if sampled else "FULL_BOUNDED_LOG",
            "fingerprint": fingerprint(run["workflow"], run["job"], command, signature, toolchain),
        })
    if summary.get("source_manifest_verified") is False:
        signature = "Source manifest verification failed or was unavailable; consult original verification log."
        command = ["python3", "-B", "scripts/rahal_source_manifest.py", "verify",
                   "--manifest", "<evidence>/source-manifest.json"]
        findings.append({
            "id": "source-verification", "command": command, "exit_code": None,
            "job_step": redact(context.get("source_verification_step", "NOT_RECORDED")),
            "duration_seconds": None, "observed_symptom": signature,
            "confirmed_facts": ["Original summary records source_manifest_verified=false."],
            "proven_technical_cause": "NOT_ESTABLISHED",
            "original_machine_classification": None, "classification": "Evidence Failure",
            "disposition": "PROVISIONAL", "hypotheses": [],
            "missing_evidence": ["Exact exit/duration not present in legacy verification summary."],
            "source_locations": [], "reproducibility": "UNVERIFIED; no rerun performed",
            "next_diagnostic": "Inspect source-manifest-verification.log and generated-output cleanup sequence.",
            "owner_authorization": "Required before execution or fixes.",
            "references": {"log": "source-manifest-verification.log", "summary": "failure-summary.json",
                           "artifact": redact(context.get("artifact", "NOT_RECORDED"))},
            "fingerprint": fingerprint(run["workflow"], run["job"], command, signature, toolchain)})
    return {"format": "rahal-triage-v1", "source": source, "run": run, "toolchain": toolchain,
            "investigation": {key: redact(context.get("workspace_" + key, "NOT_RECORDED"))
                              for key in ("head", "tree", "index", "status")},
            "environment_policy": "Allowlisted identity only; no private environment dump.",
            "findings": findings, "passed_commands": passed,
            "duplicates": duplicate_groups([{"source": source, "run": run, "findings": findings}]),
            "interpretation": "Repeated fingerprint means repeated symptom, not a shared proven cause. No authority to fix, retry or close a gate."}


def render_markdown(packet):
    rows = ["# Test failure triage", "", "## Identity"]
    for key in ("source", "run", "toolchain", "investigation"):
        rows += ["", "### " + key]
        rows += [f"- {name}: `{value}`" for name, value in packet[key].items()]
    rows += ["", "## Findings", "", "Deterministic suggestions are not completed root-cause review."]
    for f in packet["findings"]:
        not_run = f.get("execution_status") == "NOT RUN"
        is_blocker = f.get("receipt_status") == "BLOCKED_NOT_RUN"
        absent_execution = "NOT RUN" if not_run else "NOT_RECORDED"
        command_text = " ".join(f["command"])
        if not_run:
            command_text = "NOT RUN; " + ("planned command: " + command_text if command_text else "no command executed")
        rows += ["", "### " + f["id"], "",
                 "- Fingerprint: `" + f["fingerprint"] + "`",
                 "- Classification / confidence: " + f["classification"] + " / " + f["disposition"],
                 "- Original machine classification: " + str(f.get("original_machine_classification")),
                 "- Job / step: " + packet["run"]["job"] + " / " + f.get("job_step", packet["run"]["step"]),
                 "- Execution status: " + f.get("execution_status", "NOT_RECORDED"),
                 "- Exact command (credentials redacted): `" + (command_text or "No command recorded") + "`",
                 "- Exit / duration seconds: " + str(f["exit_code"] if f["exit_code"] is not None else absent_execution)
                 + " / " + str(f["duration_seconds"] if f["duration_seconds"] is not None else absent_execution),
                 ("- Observed blocker:\n\n```text\n" if is_blocker else "- Observed failure signature:\n\n```text\n")
                 + f["observed_symptom"] + "\n```",
                 "- Confirmed facts: " + json.dumps(f["confirmed_facts"]),
                 "- Proven technical cause: " + f["proven_technical_cause"],
                 "- Hypotheses: " + json.dumps(f["hypotheses"]),
                 "- Missing evidence: " + json.dumps(f["missing_evidence"]),
                 "- Relevant source locations: " + json.dumps(f["source_locations"]),
                 "- Reproducibility: " + f["reproducibility"],
                 "- Original evidence references: " + json.dumps(f["references"], sort_keys=True),
                 "- Smallest next diagnostic: " + f["next_diagnostic"],
                 "- Owner authorization: " + f["owner_authorization"]]
    rows += ["", "## Passed commands (not triaged)", json.dumps(packet["passed_commands"], indent=2),
             "", "## Duplicate symptoms", json.dumps(packet["duplicates"], indent=2),
             "", "## Environment and limits",
             packet["environment_policy"],
             "Configured runner/service versions are not independently measured runtime identities.",
             "", packet["interpretation"]]
    return "\n".join(rows) + "\n"


def write_packet(out, packet):
    out = Path(out)
    if any(p.is_symlink() for p in (out, *out.parents)):
        raise ValueError("Symlinked triage output refused")
    names = ("triage-packet.json", "triage-report.md")
    if any((out / n).exists() or (out / n).is_symlink() for n in names):
        raise ValueError("Historical triage output cannot be overwritten")
    out.mkdir(parents=True, exist_ok=True)
    for name, text in zip(names, (json.dumps(packet, indent=2) + "\n", render_markdown(packet))):
        with (out / name).open("x") as stream:
            stream.write(text)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2]
    output = args.output if args.output.is_absolute() else root / args.output
    try:
        output.relative_to(root / "generated-artifacts")
        if ".." in output.parts:
            raise ValueError("Unsafe output path")
        check = subprocess.run(["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
                                "-c", "core.untrackedCache=false", "check-ignore", "-q",
                                str(output)], cwd=root)
        if check.returncode:
            raise ValueError("Triage output must be Git-ignored")
        write_packet(output, build_packet(args.input, json_input(args.input, "triage-context.json")))
    except (ValueError, OSError) as error:
        parser.exit(2, redact(error) + "\n")
