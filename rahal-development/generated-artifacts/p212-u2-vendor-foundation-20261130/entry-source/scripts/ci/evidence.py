#!/usr/bin/env python3
"""Collect only explicit CI evidence files, never databases or environment dumps."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

from run import ROOT, GIT, CONFIG, output_dir
from triage import build_packet, write_packet, redact, RECEIPT

SCOPES = (
    "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", "tsconfig.json",
    "tsconfig.base.json", ".gitignore", ".github", ".agents/skills", "scripts",
    "lib", "artifacts/api-server/src", "artifacts/api-server/package.json",
    "artifacts/api-server/tsconfig.json", "artifacts/api-server/build.mjs",
    "artifacts/rahal/lib", "artifacts/rahal/context", "artifacts/rahal/app",
    "artifacts/rahal/components", "artifacts/rahal/tests", "artifacts/rahal/localization",
    "artifacts/rahal/scripts", "artifacts/rahal/server", "artifacts/rahal/package.json",
    "artifacts/rahal-control-center/src", "artifacts/rahal-control-center/package.json",
)


def collect():
    out = output_dir()
    if sys.argv[1:] == ["begin"]:
        # Existing utility: fresh manifest, no overwrite and no secret contents.
        command = ["python3", "-B", "scripts/rahal_source_manifest.py", "create",
                   "--output", str(out.relative_to(ROOT) / "source-manifest.json")]
        for scope in SCOPES:
            command += ["--scope", scope]
        result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True)
        (out / "source-manifest-command.log").write_text(result.stdout + result.stderr)
        if result.returncode:
            raise RuntimeError("Evidence Failure: source manifest creation failed")
        identity = {"role": "ORDINARY_CI_TOOLING_NOT_QUALIFICATION", "platform": sys.platform,
                    "python": sys.version.split()[0]}
        for name, command in (("node", ["node", "--version"]), ("pnpm", ["pnpm", "--version"]),
                              ("head", GIT + ["rev-parse", "HEAD"]),
                              ("tree", GIT + ["rev-parse", "HEAD^{tree}"])):
            r = subprocess.run(command, cwd=ROOT, capture_output=True, text=True)
            identity[name] = {"exit": r.returncode, "value": r.stdout.strip()}
        identity["U2"] = "OPEN"
        identity["UNIT_CLOSED"] = False
        identity["dependency_sha256"] = hashlib.sha256((ROOT / "pnpm-lock.yaml").read_bytes()).hexdigest()
        (out / "tooling-identity.json").write_text(json.dumps(identity, indent=2) + "\n")
        if identity["node"]["value"] != "v" + CONFIG["tooling_node"] or identity["pnpm"]["value"] != CONFIG["pnpm"]:
            raise RuntimeError("Runtime Failure: ordinary CI tooling version mismatch")
        return 0
    results = []
    selections = []
    for path in sorted(out.glob("*.json")):
        if not RECEIPT.fullmatch(path.name):
            continue
        data = json.loads(path.read_text())
        if "exit_code" in data or data.get("status") == "BLOCKED_NOT_RUN":
            results.append({"file": path.name, **data})
    for path in sorted(out.glob("*-selection.json")):
        selections.append({"file": path.name, **json.loads(path.read_text())})
    manifest = out / "source-manifest.json"
    verified = False
    if manifest.is_file():
        r = subprocess.run(["python3", "-B", "scripts/rahal_source_manifest.py", "verify",
                            "--manifest", str(manifest)], cwd=ROOT, capture_output=True, text=True)
        (out / "source-manifest-verification.log").write_text(r.stdout + r.stderr)
        verified = r.returncode == 0
    formatting = out / "formatting-availability.json"
    summary = {"results": results, "selections": selections, "source_manifest_verified": verified,
               "formatting": json.loads(formatting.read_text()) if formatting.is_file() else {"status": "NOT_REQUESTED"},
               "job_status": os.environ.get("CI_JOB_STATUS", "unknown"),
               "qualification": "NOT_PERFORMED", "UNIT_CLOSED": False,
               "test_report_policy": "Native runner output retained in command logs; no arbitrary application report directories uploaded."}
    (out / "failure-summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    # Existing action/exports only: no new pipeline, API, model or application run.
    context = {target: os.environ.get(key, "NOT_RECORDED") for target, key in (
        ("repository", "GITHUB_REPOSITORY"), ("branch", "GITHUB_REF_NAME"),
        ("workflow", "GITHUB_WORKFLOW"), ("run_id", "GITHUB_RUN_ID"),
        ("attempt", "GITHUB_RUN_ATTEMPT"), ("job", "GITHUB_JOB"))}
    context["job"] = os.environ.get("CI_EVIDENCE_JOB", context["job"])
    triage_ok = True
    try:
        write_packet(out, build_packet(out, context))
    except (OSError, ValueError, TypeError) as error:
        triage_ok = False
        failure = json.dumps({
            "classification": "Evidence Failure", "disposition": "BLOCKED",
            "reason": "Triage packet refused: " + redact(str(error)),
            "original_logs": "Retained unchanged; derivation failure must not suppress their export.",
        }, indent=2) + "\n"
        try:
            with (out / "triage-error.json").open("x") as stream:
                stream.write(failure)
        except OSError:
            print("Evidence Failure: unsafe/existing triage-error output refused; original log export continues.",
                  file=sys.stderr)
    # Export only known collector/recorder products. Never glob arbitrary files
    # left by tests, and never follow symlinks into private data.
    export = out / "upload"
    if export.is_symlink():
        raise RuntimeError("Evidence Failure: symlinked upload directory")
    export.mkdir(exist_ok=True)
    allowed = re.compile(
        r"(?:(?:install|fast|component|integration|regression)-\d{2}\.(?:json|log)|"
        r"(?:install|fast|component|integration|regression|qualification)-selection\.json|"
        r"(?:component|qualification)-blocked-\d+\.json|"
        r"source-manifest(?:-command|-verification)?\.(?:json|log)|"
        r"tooling-identity\.json|failure-summary\.json|formatting-availability\.json|qualification-prerequisites\.json|"
        r"triage-packet\.json|triage-report\.md|triage-error\.json|SHA256SUMS)")
    safe_files = [p for p in sorted(out.iterdir())
                  if p.is_file() and not p.is_symlink() and allowed.fullmatch(p.name) and p.name != "SHA256SUMS"]
    (out / "SHA256SUMS").write_text("".join(
        hashlib.sha256(p.read_bytes()).hexdigest() + "  " + p.name + "\n" for p in safe_files))
    for path in out.iterdir():
        if path.is_file() and not path.is_symlink() and allowed.fullmatch(path.name):
            if (export / path.name).is_symlink():
                raise RuntimeError("Evidence Failure: symlinked upload file")
            shutil.copyfile(path, export / path.name)
    step = os.environ.get("GITHUB_STEP_SUMMARY")
    if step:
        with open(step, "a") as stream:
            stream.write(f"## RAHAL evidence\nRecorded commands/blockers: {len(results)}. "
                         f"Source manifest verified: {verified}. Qualification: NOT PERFORMED. U2 OPEN.\n")
    return 0 if verified and triage_ok else 1


if __name__ == "__main__":
    try:
        sys.exit(collect())
    except (OSError, RuntimeError, ValueError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
