"""Real ptrace/child-exit regression cases; not an admission or U4 pass."""
import ctypes
import hashlib
import json
import os
import pathlib
import subprocess
import sys
import time

P = pathlib.Path(__file__).resolve().parent
OUT = P / "native-artifacts/a30"
target = pathlib.Path(sys.argv[1])
m = json.loads((OUT / "build/manifest.json").read_text())
binary = pathlib.Path(m["artifacts"]["exitFixture"]["path"])
assert hashlib.sha256(binary.read_bytes()).hexdigest() == m["artifacts"]["exitFixture"]["sha256"]
assert ctypes.CDLL(None).prctl(36, 1, 0, 0, 0) == 0
for mode in ("exit-info", "exit-resume", "exit-none", "live-detached", "thread-group-exit"):
    trace = target / (mode + ".ndjson")
    result = subprocess.run([str(binary), mode, str(trace)], capture_output=True, timeout=10)
    (target / (mode + ".stdout")).write_bytes(result.stdout)
    (target / (mode + ".stderr")).write_bytes(result.stderr)
    pid = json.loads(result.stdout)["fixtureTarget"]
    # Drain a real adopted child after the negative test's bounded refusal.
    until = time.monotonic() + 3
    while True:
        try:
            reaped, status = os.waitpid(pid, os.WNOHANG)
            if reaped:
                assert status == 9
                break
        except ChildProcessError:
            assert not pathlib.Path("/proc/%d" % pid).exists()
            break
        assert time.monotonic() < until, "FIXTURE_CHILD_NOT_REAPED"
        time.sleep(0.005)
    events = [json.loads(line) for line in trace.read_text().splitlines()]
    if mode == "live-detached":
        assert result.returncode == 91
        assert events[-1].get("reason") == "TRACE_DEADLINE"
        assert not any(e["event"] in ("exit-reconciled", "fixture-passed") for e in events)
    else:
        assert result.returncode == 0
        assert any(e["event"] == "task-exit" and e["waitStatus"] == 9 for e in events)
        assert any(e["event"] == "exit-reconciled" for e in events)
        assert events[-1]["event"] == "fixture-passed"
        if mode == "thread-group-exit":
            assert len([e for e in events if e["event"] == "task-exit" and e["waitStatus"] == 9]) == 2
            assert any(e["event"] == "exit-stop-drained" and e["tid"] != pid for e in events)
    print(json.dumps({"case": mode, "exitStatus": result.returncode, "passed": True,
                      "runtimeClosureComplete": False}), flush=True)
