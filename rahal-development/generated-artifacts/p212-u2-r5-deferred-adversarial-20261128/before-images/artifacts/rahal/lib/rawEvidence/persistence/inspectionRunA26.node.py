"""Cold-exec the actual A24 owner under finite, separate cgroup domains.
This observer never opens SQLite, copies source files, or holds the lease.
"""
import hashlib
import json
import os
import pathlib
import subprocess
import sys
import time

P = pathlib.Path(__file__).resolve().parent
OUT = P / "native-artifacts/a26"
NAME = sys.argv[1] if len(sys.argv) > 1 else "normal"
TRACE = len(sys.argv) > 2 and sys.argv[2] == "--trace"
assert NAME in ("normal", "nonzero", "timeout", "truncated", "trailing", "oom", "supervisor-oom", "lost-supervisor", "enospc", "writer-contention")
NODE = P / "native-artifacts/a24/runtime/approved-node"
assert hashlib.sha256(NODE.read_bytes()).hexdigest() == "adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0"
ROOT = pathlib.Path("/sys/fs/cgroup/user.slice/shell.slice") / ("rahal-a26-%d-%s" % (os.getpid(), NAME))


def write(group, name, value):
    (group / name).write_text(str(value))
    if name not in ("cgroup.subtree_control", "cgroup.procs", "cgroup.kill"):
        assert (group / name).read_text().strip() == str(value)


def controls(group, memory, pids):
    group.mkdir()
    for name, value in (("memory.max", memory), ("memory.swap.max", 0), ("memory.oom.group", 0), ("pids.max", pids)):
        write(group, name, value)


def counters(group):
    return {n: (group / n).read_text() for n in ("memory.current", "memory.peak", "memory.max", "memory.stat", "memory.events", "memory.events.local", "cgroup.procs", "cgroup.events")}


# Bootstrap root ceiling is already finite; owner tightens it after measuring.
controls(ROOT, 805306368 + 536870912 + 33554432 + 16777216, 72)
write(ROOT, "cgroup.subtree_control", "+memory +pids")
controls(ROOT / "owner", 536870912, 16)
controls(ROOT / "guardian", 33554432, 4)
entry = counters(ROOT)


def enter():
    # No SQLite or source path operation occurs in this bootstrap.
    (ROOT / "owner/cgroup.procs").write_text("0")


env = {"LD_LIBRARY_PATH": str(NODE.parent), "PATH": os.environ["PATH"]}
private_tmp = None
if NAME == "enospc":
    private_tmp = OUT / ("tmpfs-%d" % os.getpid())
    private_tmp.mkdir(mode=0o700)
    env.update(TMPDIR=str(private_tmp), LD_PRELOAD=str(OUT / "build/deny-pfn.so"))
started = time.monotonic()
with (OUT / (NAME + "-command.txt")).open("w") as log:
    command = [str(NODE), "--experimental-strip-types", "--max-old-space-size=64",
               str(P / "inspectionActualA26.node.ts"), str(ROOT), NAME]
    if private_tmp:
        command = [str(OUT / "build/isolate"), str(private_tmp)] + command
    if TRACE:
        command = [str(OUT / "build/trace"), str(OUT / (NAME + "-syscalls.ndjson")), str(ROOT / "owner")] + command
    child = subprocess.Popen(command, env=env, stdout=log, stderr=subprocess.STDOUT, preexec_fn=None if TRACE else enter)
    timed_out = False
    try:
        code = child.wait(timeout=75)
    except subprocess.TimeoutExpired:
        # Never kill a possibly surviving guardian or release its lease.
        timed_out = True
        child.terminate()
        code = child.wait(timeout=10)
receipt = {"case": NAME, "code": code, "timeout": timed_out, "launcherPid": child.pid, "syscallBridge": TRACE,
           "elapsedSeconds": time.monotonic() - started, "entry": entry,
           "root": counters(ROOT), "owner": counters(ROOT / "owner"), "guardian": counters(ROOT / "guardian"),
           "rootPath": str(ROOT), "removed": False}
if NAME == "enospc" and code == 0:
    races = [json.loads(line)["a26RealReservationRace"] for line in (OUT / (NAME + "-command.txt")).read_text().splitlines()
             if line.startswith('{"a26RealReservationRace":')]
    receipt["reservationRaces"] = races
    assert len(races) == 1 and races[0]["targetResult"] == 28 and races[0]["competingResult"] == 0
    assert races[0]["afterBytes"] == 0 and races[0]["afterBlocks"] == 0 and races[0]["filesystemBytes"] == 4194304
if all(not counters(ROOT / n)["cgroup.procs"].strip() for n in ("owner", "guardian")) and not list(ROOT.glob("rahal-a24-*")):
    (ROOT / "owner").rmdir()
    (ROOT / "guardian").rmdir()
    ROOT.rmdir()
    receipt["removed"] = True
else:
    receipt["quarantined"] = "Native descendants or unresolved A24 groups retained; do not claim lease release"
(OUT / (NAME + "-outer.json")).write_text(json.dumps(receipt, indent=2) + "\n")
if private_tmp and receipt["removed"]:
    private_tmp.rmdir()
print(json.dumps({k: receipt[k] for k in ("case", "code", "timeout", "removed")}))
sys.exit(0 if code == 0 and receipt["removed"] and not timed_out else 1)
