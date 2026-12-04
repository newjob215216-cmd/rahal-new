"""Execute bounded, single-threaded native mmap controls with raw receipts."""
import hashlib
import json
import os
import pathlib
import resource
import subprocess
import sys

P = pathlib.Path(__file__).resolve().parent
O = P / "native-artifacts/a27/mapping"
O.mkdir(mode=0o700)
WORKSPACE = O / "workspace"
TMPFS = O / "tmpfs"
WORKSPACE.mkdir(mode=0o700)
TMPFS.mkdir(mode=0o700)
ROOT = pathlib.Path("/sys/fs/cgroup/user.slice/shell.slice") / ("rahal-a27-mapping-%d" % os.getpid())
ROOT.mkdir()
for name, value in (("memory.max", 134217728), ("memory.swap.max", 0), ("pids.max", 8), ("memory.oom.group", 0)):
    (ROOT / name).write_text(str(value))
    assert (ROOT / name).read_text().strip() == str(value)
M = json.loads((P / "native-artifacts/a26/build/manifest.json").read_text())
runtime = next(v["path"] for v in M["resolvedDependencyFiles"] if v["path"].startswith("/nix/") and v["path"].endswith("/libc.so.6"))
fixture = P / "native-artifacts/a27/build/mapping"
isolate = P / "native-artifacts/a26/build/isolate"
trace = P / "native-artifacts/a26/build/trace"
command = [str(trace), str(O / "syscalls.ndjson"), "-", str(isolate), str(TMPFS),
           str(fixture), str(WORKSPACE), str(TMPFS), "/usr/lib/x86_64-linux-gnu/libc.so.6", runtime]


def finite():
    (ROOT / "cgroup.procs").write_text("0")
    resource.setrlimit(resource.RLIMIT_AS, (268435456, 268435456))
    resource.setrlimit(resource.RLIMIT_STACK, (8388608, 8388608))
    resource.setrlimit(resource.RLIMIT_NOFILE, (96, 96))


with (O / "command.txt").open("w") as log:
    r = subprocess.run(command, preexec_fn=finite, stdout=log, stderr=subprocess.STDOUT, timeout=30)
receipt = {"command": command, "exit": r.returncode, "outerMountNamespace": os.readlink("/proc/self/ns/mnt"),
           "controls": {n: (ROOT / n).read_text() for n in ("memory.max", "memory.swap.max", "pids.max", "memory.current", "memory.peak", "memory.stat", "memory.events.local", "cgroup.procs")},
           "products": {str(path): hashlib.sha256(path.read_bytes()).hexdigest() for path in (fixture, isolate, trace)},
           "actualNodeMultithreadedAttribution": "NOT_COMPLETE", "R4": "REFUSED"}
assert not receipt["controls"]["cgroup.procs"].strip()
ROOT.rmdir()
receipt["groupRemoved"] = True
(O / "outer.json").write_text(json.dumps(receipt, indent=2) + "\n")
print(json.dumps({"exit": r.returncode, "groupRemoved": True, "R4": "REFUSED"}))
sys.exit(r.returncode)
