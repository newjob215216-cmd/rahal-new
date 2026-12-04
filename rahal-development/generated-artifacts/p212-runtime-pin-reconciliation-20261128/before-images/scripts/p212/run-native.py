"""Focused builds/kernel evidence only. Never qualifies a substitute runtime."""
import ctypes
import hashlib
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile
import time

ROOT = pathlib.Path(__file__).resolve().parents[2]
P = ROOT / "artifacts/rahal/lib/rawEvidence/persistence"
# Owner-approved verified official executable; not a support/runtime closure grant.
APPROVED = "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"
ENV = {"PATH": os.environ["PATH"]}


def sha(path):
    with open(path, "rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def run():
    out = ROOT / "generated-artifacts/p212-accelerated" / ("native-" + str(time.time_ns()))
    out.mkdir(parents=True)
    temp = pathlib.Path(tempfile.mkdtemp(prefix="rahal-p212-"))
    assert temp.parent == pathlib.Path("/tmp") and temp.resolve() == temp
    env = {**ENV, "TMPDIR": str(temp), "RAHAL_P212_TEST_ROOT": str(temp)}
    node = pathlib.Path(subprocess.check_output(["node", "-p", "process.execPath"], env=env, text=True).strip()).resolve()
    headers = node.parent.parent / "include/node"
    commands, binaries, results = [], {}, []
    source_set = {str(p.relative_to(ROOT)): sha(p) for p in P.iterdir() if p.is_file()}
    def execute(command, name, timeout=60):
        result = subprocess.run(list(map(str, command)), cwd=ROOT, env=env,
                                capture_output=True, text=True, timeout=timeout)
        (out / (name + ".stdout")).write_text(result.stdout)
        (out / (name + ".stderr")).write_text(result.stderr)
        commands.append({"name": name, "command": list(map(str, command)), "exitCode": result.returncode})
        return result
    for source, name, extra in [
        ("runtimeTraceA28.node.c", "runtime-trace", []),
        ("runtimeScopeUnknownA30.node.c", "unknown-lineage", []),
        ("runtimeScopeA30.node.c", "scope-fixture", []),
        ("runtimeExitA30.node.c", "exit-fixture", ["-pthread"]),
        ("scratchCleanupA30.node.c", "cleanup-fixture", []),
        ("inspectionAddressSpace.node.c", "address.node", ["-fPIC", "-shared", "-I", str(headers)]),
    ]:
        binary = out / name
        result = execute(["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror",
                          *extra, P / source, "-o", binary], "build-" + name)
        binaries[name] = {"path": str(binary.relative_to(ROOT)), "sha256": sha(binary) if result.returncode == 0 else None}
    # Real ptrace-stopped process exercising the actual included tracer code.
    if "--build-only" not in sys.argv and binaries["unknown-lineage"]["sha256"]:
        assert ctypes.CDLL(None).prctl(36, 1, 0, 0, 0) == 0  # this harness becomes a child subreaper
        parent = pathlib.Path("/sys/fs/cgroup/user.slice/shell.slice")
        group = parent / ("rahal-p212-" + str(os.getpid()) + "-" + str(time.time_ns()))
        group.mkdir()
        try:
            (group / "memory.max").write_text("268435456")
            (group / "pids.max").write_text("16")
            events = temp / "unknown-events.ndjson"
            assert events.parent == temp and not events.exists()
            def enter():
                (group / "cgroup.procs").write_text("0")
            command = [str(out / "unknown-lineage"), str(events)]
            proc = subprocess.Popen(command, cwd=temp, env=env, preexec_fn=enter,
                                    stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            try:
                stdout, stderr = proc.communicate(timeout=10)
            except subprocess.TimeoutExpired:
                (group / "cgroup.kill").write_text("1")
                stdout, stderr = proc.communicate(timeout=5)
            (out / "unknown-lineage.stdout").write_bytes(stdout)
            (out / "unknown-lineage.stderr").write_bytes(stderr)
            commands.append({"name": "native-unknown-lineage", "command": command, "exitCode": proc.returncode})
            rows = [json.loads(line) for line in events.read_text().splitlines()] if events.exists() else []
            (out / "unknown-events.ndjson").write_text(events.read_text() if events.exists() else "")
            results.append({"case": "REAL_PTRACE_UNKNOWN_LINEAGE",
                            "status": "PASSED" if proc.returncode == 91 and rows and rows[-1].get("reason") == "FREEZE_SHARING_UNKNOWN" else "FAILED",
                            "expectedExit": 91, "actualExit": proc.returncode, "events": rows})
        finally:
            (group / "cgroup.kill").write_text("1")
            until = time.monotonic() + 5
            while time.monotonic() < until:
                try:
                    pid, _ = os.waitpid(-1, os.WNOHANG)
                    if not pid:
                        time.sleep(.01)
                        continue
                except ChildProcessError:
                    break
            assert not (group / "cgroup.procs").read_text().strip()
            group.rmdir()
    if "--build-only" not in sys.argv and binaries["address.node"]["sha256"]:
        mount = temp / "bounded-fs"
        mount.mkdir(mode=0o700)
        command = ["unshare", "--user", "--map-root-user", "--mount", "sh", "-eu", "-c",
                   'mount --make-rprivate /; mount -t tmpfs -o size=1048576,nosuid,nodev tmpfs "$1"; '
                   'exec "$2" "$3" "$1" "$4"', "p212",
                   str(mount), str(node), str(ROOT / "scripts/p212/reservation-fixture.mjs"), str(out / "address.node")]
        result = execute(command, "real-enospc")
        results.append({"case": "PRIVATE_TMPFS_REAL_ENOSPC", "status": "PASSED" if result.returncode == 0 else "FAILED",
                        "runtime": "CURRENT_NODE_FOCUSED_NAPI_NOT_APPROVED_OWNER_RUNTIME"})
    approved = P / "native-artifacts/a24/runtime/node-v26.13.0-linux-x64/bin/node"
    results.append({"case": "FULL_RETAINED_OWNER_AND_TRACER",
                    "status": "BLOCKED" if not approved.exists() or sha(approved) != APPROVED else "NOT_EXECUTED",
                    "reason": "Exact retained Node/runtime source/support delivery required; no substitute is admitted",
                    "expectedNodeSHA256": APPROVED})
    receipt = {"sourceHashes": source_set, "commands": commands, "artifacts": binaries,
               "runtime": {"path": str(node), "sha256": sha(node)}, "temporaryRoot": str(temp),
               "results": results, "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED",
               "scope": "FOCUSED_NATIVE_COMPONENTS_NOT_OWNER_QUALIFICATION"}
    (out / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps({"output": str(out.relative_to(ROOT)), "commands": commands, "results": results}, indent=2))
    return int(any(r["status"] == "FAILED" for r in results) or any(c["exitCode"] != 0 for c in commands if c["name"].startswith("build-")))


if __name__ == "__main__":
    raise SystemExit(run())
