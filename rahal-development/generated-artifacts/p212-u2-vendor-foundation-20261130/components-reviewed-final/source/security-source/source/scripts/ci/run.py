#!/usr/bin/env python3
"""CI-only command recorder/planner. No application commands run on import."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import threading
import time
from urllib.parse import urlsplit
from triage import suggest_classification

ROOT = Path(__file__).resolve().parents[2]
CONFIG = json.loads((ROOT / "scripts/ci/commands.json").read_text())
GIT = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
       "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
PERSISTENCE = "artifacts/rahal/lib/rawEvidence/persistence/"


def scrub(value):
    value = re.sub(r"(?i)(https?://|postgres(?:ql)?://)[^\s/@]+:[^\s/@]+@", r"\1[REDACTED]@", value)
    value = re.sub(r"(?i)(authorization\s*[:=]\s*)(?:bearer\s+)?[^\s,]+", r"\1[REDACTED]", value)
    return re.sub(r"\b(?:gh[pousr]_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+)\b", "[REDACTED]", value)


def output_dir():
    value = Path(os.environ.get("CI_EVIDENCE_DIR", "generated-artifacts/ci/local"))
    path = ROOT / value
    if value.is_absolute() or ".." in value.parts or not value.parts[:2] == ("generated-artifacts", "ci"):
        raise RuntimeError("Unsafe evidence path")
    for parent in (path, *path.parents):
        if parent.is_symlink():
            raise RuntimeError("Symlinked evidence path")
    path.mkdir(parents=True, exist_ok=True)
    return path


def changed_paths():
    if os.environ.get("GITHUB_EVENT_NAME") != "push":
        return None  # dispatch/schedule: complete supported selection
    event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
    before = event.get("before", "")
    if not re.fullmatch(r"[0-9a-f]{40}", before) or before == "0" * 40:
        return None
    result = subprocess.run(GIT + ["diff", "--name-only", "--no-renames", before, "HEAD"],
                            cwd=ROOT, capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError("Changed-file base unavailable; refusing a partial selection")
    return result.stdout.splitlines()


def component_plan(paths):
    if paths is None or any(p in ("package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml")
                            or p.startswith(("scripts/ci/", ".github/")) for p in paths):
        return list(CONFIG["components"]), True
    selected = set()
    for p in paths:
        if p.startswith("artifacts/api-server/src/lib/storage/") or p.endswith("/objectStorage.ts"):
            selected.add("storage")
        if p.startswith("artifacts/api-server/src/lib/mapProviders") or p == "artifacts/api-server/src/routes/map.ts":
            selected.add("maps")
        if p.startswith("artifacts/rahal/lib/gps"):
            selected.add("gps")
        if p.startswith("artifacts/rahal/lib/historySync"):
            selected.add("history")
        if p.startswith(("artifacts/rahal/context/Health", "artifacts/rahal/lib/health", "artifacts/rahal/tests/health")):
            selected.add("health")
        if p.startswith(("artifacts/rahal/context/Passport", "artifacts/rahal/lib/passport", "artifacts/rahal/tests/passport")):
            selected.add("passport")
    return sorted(selected), any(p.startswith(PERSISTENCE) or p.startswith("scripts/p212/") for p in paths)


def integration_needed(paths):
    return paths is None or any(p.startswith(("artifacts/api-server/", "lib/", "scripts/ci/", ".github/"))
                                or p in ("package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml") for p in paths)


def required_commands(phase, paths):
    """The same plan is used to execute commands and verify their receipts."""
    groups, _ = component_plan(paths)
    if phase == "install":
        return [["pnpm", "install", "--frozen-lockfile", "--ignore-scripts"]]
    if phase == "fast":
        return list(CONFIG["fast"]) + [cmd for group in groups if group != "storage"
                                       for cmd in CONFIG["components"][group]]
    if phase == "component":
        return [cmd for group in groups if group == "storage" for cmd in CONFIG["components"][group]]
    if phase == "integration":
        return list(CONFIG["integration"]) if integration_needed(paths) else []
    if phase == "regression":
        return list(CONFIG["integration"]) + list(CONFIG["regression"]) + CONFIG["components"]["storage"] + CONFIG["components"]["maps"]
    if phase == "qualification":
        return []
    raise ValueError("Unknown CI phase")


def fixture_environment(env):
    url = env.get("CI_DATABASE_URL", "")
    parsed = urlsplit(url)
    if (env.get("GITHUB_ACTIONS") != "true" or parsed.scheme not in ("postgres", "postgresql")
            or parsed.hostname != "127.0.0.1" or parsed.port != 5432
            or parsed.path != "/rahal_ci" or parsed.username != "postgres"
            or url != "postgresql://postgres:ci_fixture_only@127.0.0.1:5432/rahal_ci"):
        raise RuntimeError("Integration requires the isolated GitHub localhost service")
    return {**env, "NODE_ENV": "test", "DATABASE_URL": url, "MIGRATION_DATABASE_URL": url}


def triage(log):
    return suggest_classification(log)


def record(command, name, out, env):
    start = time.monotonic()
    logfile = out / (name + ".log")
    status = None
    # Stream redacted lines to disk so a cancelled job retains partial output.
    with logfile.open("w") as log:
        log.write("$ " + " ".join(command) + "\n")
        log.flush()
        try:
            with subprocess.Popen(command, cwd=ROOT, env=env, stdout=subprocess.PIPE,
                                  stderr=subprocess.STDOUT, start_new_session=True) as child:
                state = {"bytes": 0, "overflow": False}

                def drain():
                    for raw in iter(child.stdout.readline, b""):
                        text = scrub(raw.decode("utf-8", errors="replace"))
                        state["bytes"] += len(text.encode())
                        if state["bytes"] <= 32 * 1024 * 1024:
                            log.write(text)
                            log.flush()
                        elif not state["overflow"]:
                            log.write("\nEvidence Failure: output exceeded 32 MiB; incomplete log.\n")
                            log.flush()
                            state["overflow"] = True

                reader = threading.Thread(target=drain, daemon=True)
                reader.start()
                try:
                    status = child.wait(timeout=900)
                except subprocess.TimeoutExpired:
                    try:
                        os.killpg(child.pid, signal.SIGTERM)
                    except ProcessLookupError:
                        pass
                    try:
                        child.wait(timeout=10)
                    except subprocess.TimeoutExpired:
                        try:
                            os.killpg(child.pid, signal.SIGKILL)
                        except ProcessLookupError:
                            pass
                        child.wait()
                    status = 124
                reader.join(timeout=10)
                if reader.is_alive():
                    try:
                        os.killpg(child.pid, signal.SIGKILL)
                    except ProcessLookupError:
                        pass
                    reader.join(timeout=5)
                    status = status or 125
                if state["overflow"]:
                    status = status or 125
                if status == 124:
                    log.write("\nCommand deadline exceeded; cause UNKNOWN; no automatic retry.\n")
        except OSError:
            status = 127
            log.write("Dependency Failure: executable could not start.\n")
    contents = logfile.read_text()
    category = triage(contents) if status else None
    result = {"name": name, "command": command, "exit_code": status,
              "duration_seconds": round(time.monotonic() - start, 3),
              "log_sha256": hashlib.sha256(logfile.read_bytes()).hexdigest(),
              "classification": category,
              "classification_disposition": "PROVISIONAL" if category and category != "Unknown / Insufficient Evidence" else "UNKNOWN" if status else None,
              "classification_provisional": bool(status), "retries": 0}
    (out / (name + ".json")).write_text(json.dumps(result, indent=2) + "\n")
    print(f"{name}: exit={status}; log={logfile.name}", flush=True)
    return status != 0


def execute(phase):
    if os.environ.get("GITHUB_ACTIONS") != "true":
        raise RuntimeError("Application commands are CI-only; local validation must not execute them")
    out = output_dir()
    env = dict(os.environ)
    # No live database connection can be inherited, even accidentally.
    for key in list(env):
        if key in ("DATABASE_URL", "MIGRATION_DATABASE_URL") or re.search(r"(?:SECRET|TOKEN|PASSWORD|PRIVATE_KEY)$", key):
            env.pop(key)
    paths = changed_paths()
    groups, native = component_plan(paths)
    commands = required_commands(phase, paths)
    blocked = []
    if phase == "fast":
        (out / "formatting-availability.json").write_text(json.dumps({
            "status": "NOT_CONFIGURED", "reason": "No repository formatting-check script/config was discovered; none invented.",
        }, indent=2) + "\n")
    elif phase == "component":
        # Mapped pure checks already ran in Fast CI; do not duplicate them.
        if native:
            blocked.append("SQLite/native component coverage requires the approved 26.13.0 image, native build inputs and complete current qualification wiring; never substituted by Node 22 tests.")
    elif phase in ("integration", "regression"):
        if phase == "regression" or integration_needed(paths):
            env = fixture_environment(env)
    elif phase == "qualification":
        blocked = [
            "U2 source remains OPEN/incomplete; mandatory final acceptance is not yet eligible.",
            "Exact approved executable/support artifacts and native/kernel/provider trust inputs are unavailable on the hosted runner.",
            "Historical A29 runner reports unexecuted prerequisites and is not a complete current U2 acceptance entry point.",
            "Replit-only qualification boundary requires explicit reconciliation before any external hosted U2 execution.",
        ]
        (out / "qualification-prerequisites.json").write_text(json.dumps({
            "status": "BLOCKED_NOT_RUN", "UNIT_CLOSED": False,
            "expected_identity_from_owner_contract": CONFIG["native_inventory"],
            "evidence_matrix": [
                {"required": item, "status": "NOT_RUN", "reason": "Complete stable-source acceptance and approved runtime/environment are prerequisites"}
                for item in ("test_command_and_exit_status", "approved_runtime_identity",
                             "sqlite_and_schema", "native_build", "resource_accounting",
                             "recovery", "concurrency", "source_and_environment_binding")
            ],
        }, indent=2) + "\n")
    for i, reason in enumerate(blocked):
        (out / f"{phase}-blocked-{i}.json").write_text(json.dumps({
            "status": "BLOCKED_NOT_RUN", "classification": "Runtime Failure" if native else "Evidence Failure",
            "classification_disposition": "BLOCKED",
            "reason": reason, "UNIT_CLOSED": False, "U2": "OPEN", "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED",
        }, indent=2) + "\n")
        print("BLOCKED: " + reason)
    failed = bool(blocked)
    for i, command in enumerate(commands):
        failed = record(command, f"{phase}-{i:02d}", out, env) or failed
    (out / (phase + "-selection.json")).write_text(json.dumps({
        "changed_paths": paths, "selected_components": groups, "commands": commands,
        "status": "FAILED_OR_BLOCKED" if failed else "COMPLETED" if commands else "NOT_APPLICABLE",
        "native_coverage": "BLOCKED" if phase == "component" and native else
                           "EXCLUDED_REQUIRES_APPROVED_RUNTIME" if phase == "regression" else "NOT_SELECTED",
        "coverage_note": "Scheduled regression covers supported ordinary suites only, not full P2.12 native/qualification coverage.",
        "UNIT_CLOSED": False,
    }, indent=2) + "\n")
    return int(failed)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("phase", choices=("install", "fast", "component", "integration", "regression", "qualification"))
    args = parser.parse_args()
    try:
        sys.exit(execute(args.phase))
    except (RuntimeError, OSError, ValueError) as error:
        print("Configuration Failure: " + scrub(str(error)), file=sys.stderr)
        sys.exit(2)
