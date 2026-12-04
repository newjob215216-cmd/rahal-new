"""Actual retained cleanup controller, not Owner/Guardian end-to-end qualification.

All source databases and quarantine artifacts are disposable current-run fixtures.
Unknown/replaced objects are deliberately retained, never recursively deleted.
"""
import ctypes
import hashlib
import json
import os
import pathlib
import sqlite3
import subprocess
import sys
import tempfile
import time

ROOT = pathlib.Path(__file__).resolve().parents[2]
P = ROOT / "artifacts/rahal/lib/rawEvidence/persistence"


def sha(path):
    with open(path, "rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def run():
    prior_path = pathlib.Path(sys.argv[1]).resolve()
    assert prior_path.is_relative_to(ROOT / "generated-artifacts/p212-accelerated")
    prior = json.loads((prior_path / "receipt.json").read_text())
    for name, digest in prior["sourceHashes"].items():
        if name.endswith((".c", ".h")):
            assert sha(ROOT / name) == digest, "native build source changed"
    binary = ROOT / prior["artifacts"]["cleanup-fixture"]["path"]
    assert sha(binary) == prior["artifacts"]["cleanup-fixture"]["sha256"]
    out = ROOT / "generated-artifacts/p212-accelerated" / ("cleanup-" + str(time.time_ns()))
    out.mkdir()
    temp = pathlib.Path(tempfile.mkdtemp(prefix="rahal-p212-"))
    assert temp.resolve() == temp and temp.parent == pathlib.Path("/tmp")
    template = temp / "template.sqlite"
    # Prove target BEFORE SQLite opens; no URI, retained path, or external DB.
    assert template.parent == temp and not template.exists()
    db = sqlite3.connect(str(template))
    try:
        db.execute("CREATE TABLE disposable_fixture(value INTEGER)")
        db.execute("INSERT INTO disposable_fixture VALUES (1)")
        db.commit()
    finally:
        db.close()
    template_hash = sha(template)
    env = {"PATH": os.environ["PATH"], "TMPDIR": str(temp)}
    assert "DATABASE_URL" not in env and "MIGRATION_DATABASE_URL" not in env
    assert ctypes.CDLL(None).prctl(36, 1, 0, 0, 0) == 0
    cases = ("main-only", "main-wal", "main-wal-shm", "unknown-empty", "unknown-file",
             "nested-directory", "symlink", "hardlink", "same-byte-replacement",
             "different-replacement", "registered-missing", "root-replaced", "parent-replaced",
             "worker-alive", "open-descriptor", "during-enumeration", "after-enumeration",
             "final-not-empty", "interrupted-unlink", "explicit-recovery",
             "controller-loss-before", "controller-loss-during")
    results = []
    parent = pathlib.Path("/sys/fs/cgroup/user.slice/shell.slice")
    for case in cases:
        dest = temp / case
        dest.mkdir(mode=0o700)
        stage = dest / "stage"
        stage.mkdir(mode=0o700)
        assert stage.resolve().is_relative_to(temp) and template.resolve().is_relative_to(temp)
        group = parent / ("rahal-p212-cleanup-" + str(os.getpid()) + "-" + case)
        group.mkdir()
        leaves, work = [], group / "rahal-a24-cleanup"
        try:
            (group / "cgroup.subtree_control").write_text("+memory +pids")
            for name in ("owner", "broker", "guardian", "rahal-a24-cleanup"):
                leaf = group / name
                leaf.mkdir()
                (leaf / "memory.max").write_text("268435456")
                (leaf / "pids.max").write_text("16")
                leaves.append(leaf)
            (work / "cgroup.subtree_control").write_text("+memory +pids")
            for name in ("worker", "supervisor"):
                leaf = work / name
                leaf.mkdir()
                (leaf / "memory.max").write_text("134217728")
                (leaf / "pids.max").write_text("16")
                leaves.append(leaf)
            def enter():
                (group / "broker/cgroup.procs").write_text("0")
            # argv[5] is deliberately nonexecutable. The open-sqlite case needs
            # the missing approved Node runtime and is NOT selected here.
            command = [str(binary), case, str(stage), str(group), str(template), "/nonexistent/p212-no-runtime-substitution"]
            proc = subprocess.Popen(command, env=env, cwd=temp, preexec_fn=enter,
                                    stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            try:
                stdout, stderr = proc.communicate(timeout=25)
            except subprocess.TimeoutExpired:
                (group / "cgroup.kill").write_text("1")
                stdout, stderr = proc.communicate(timeout=5)
            (out / (case + ".stdout")).write_bytes(stdout)
            (out / (case + ".stderr")).write_bytes(stderr)
            events = []
            for line in stdout.decode().splitlines():
                try:
                    events.append(json.loads(line))
                except json.JSONDecodeError:
                    pass
            terminal = [e for e in events if e.get("event") == "controller-test-result"]
            files = []
            # Retain physical states. Do not follow symlinks or delete unknown
            # objects, including objects intentionally quarantined by a case.
            for f in dest.rglob("*"):
                stat = f.lstat()
                files.append({"path": str(f.relative_to(temp)), "inode": stat.st_ino,
                              "device": stat.st_dev, "size": stat.st_size, "mode": stat.st_mode,
                              "sha256": sha(f) if f.is_file() and not f.is_symlink() else None})
            results.append({"case": case, "command": command, "exitCode": proc.returncode,
                            "status": "PASSED" if proc.returncode == 0 and len(terminal) == 1 and sha(template) == template_hash else "FAILED",
                            "terminal": terminal, "physicalState": files})
        finally:
            (group / "cgroup.kill").write_text("1")
            until = time.monotonic() + 5
            while time.monotonic() < until:
                try:
                    if not os.waitpid(-1, os.WNOHANG)[0]:
                        time.sleep(.01)
                except ChildProcessError:
                    break
            for leaf in reversed(leaves):
                assert not (leaf / "cgroup.procs").read_text().strip()
                leaf.rmdir()
            group.rmdir()
    receipt = {"scope": "ACTUAL_NATIVE_CLEANUP_CONTROLLER_NOT_OWNER_INSPECTION",
               "template": {"path": str(template), "sha256": template_hash, "sqliteVersion": sqlite3.sqlite_version,
                            "approvedOwnerRuntime": False, "targetProvenBeforeOpening": True},
               "nativeBuildReceipt": str(prior_path.relative_to(ROOT) / "receipt.json"),
               "sourceHashes": prior["sourceHashes"], "binarySHA256": sha(binary),
               "testRoot": str(temp), "selected": len(cases), "passed": sum(r["status"] == "PASSED" for r in results),
               "failed": sum(r["status"] == "FAILED" for r in results), "skipped": 0,
               "notQualified": ["open SQLite statement/connection", "whole retained Owner/Guardian", "copy-stage interruption"],
               "results": results, "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED"}
    (out / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps({k: receipt[k] for k in ("scope", "selected", "passed", "failed", "skipped", "notQualified")}, indent=2))
    print("Receipt:", out.relative_to(ROOT) / "receipt.json")
    return int(receipt["failed"] != 0)


if __name__ == "__main__":
    raise SystemExit(run())
