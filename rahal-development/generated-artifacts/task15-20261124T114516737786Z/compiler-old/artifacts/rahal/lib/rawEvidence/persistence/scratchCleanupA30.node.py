"""Focused real-kernel controller tests, NOT retained-Owner qualification.
All refusal fixtures and quarantine records are retained; no recursive cleanup.
"""
import hashlib
import ctypes
import json
import os
import pathlib
import subprocess
import sys
import time
import resource

P = pathlib.Path(__file__).resolve().parent
assert ctypes.CDLL(None).prctl(36, 1, 0, 0, 0) == 0
OUT = P / "native-artifacts/a30"
attempt = sys.argv[1]
target = OUT / "cleanup" / attempt
target.mkdir(parents=True, exist_ok=False, mode=0o700)
m = json.loads((OUT / "build/manifest.json").read_text())
node = pathlib.Path(m["exactNode"]["path"])
sha = lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
assert sha(node) == "adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0"
support = pathlib.Path(m["exactSupport"]["path"])
assert sha(support) == "ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e62139"
env = {"PATH": os.environ["PATH"], "LD_LIBRARY_PATH": str(support.parent)}
template = target / "template.db"
subprocess.run([str(node), "-e", "const {Database}=require('node:sqlite');const db=new Database(process.argv[1]);db.exec('CREATE TABLE cleanup_fixture(id INTEGER)');db.close();", str(template)],
               env=env, check=True, capture_output=True)
cases = ("normal", "main-only", "main-wal", "unknown-file", "unknown-empty", "nested-directory", "symlink", "hardlink",
         "same-byte-replacement", "different-replacement", "registered-missing", "before-cleanup",
         "during-enumeration", "after-enumeration", "root-replaced", "parent-replaced",
         "interrupted-unlink", "controller-loss-before", "controller-loss-during",
         "worker-alive", "open-sqlite", "open-descriptor", "final-not-empty", "explicit-recovery")
results = []
binary = OUT / "build/scratch-cleanup-test"
sources = {f.name: sha(f) for f in P.iterdir() if f.is_file()}
for case in cases:
    dest = target / case
    dest.mkdir(mode=0o700)
    stage = dest / "stage"
    stage.mkdir(mode=0o700)
    group = pathlib.Path("/sys/fs/cgroup/user.slice/shell.slice") / ("rahal-a30-cleanup-%s-%s" % (os.getpid(), case))
    group.mkdir()
    (group / "cgroup.subtree_control").write_text("+memory +pids")
    work = group / "rahal-a24-cleanup"
    work.mkdir()
    (work / "cgroup.subtree_control").write_text("+memory +pids")
    leaves = (group / "broker", group / "owner", group / "guardian", work / "worker", work / "supervisor")
    for child in leaves:
        child.mkdir()
        (child / "memory.max").write_text("536870912")
        (child / "pids.max").write_text("16")
    command = [str(binary), case, str(stage), str(group), str(template), str(node)]
    start = time.monotonic()
    def enter_broker():
        (group / "broker/cgroup.procs").write_text("0")
        resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    with (dest / "stdout.log").open("xb") as stdout, (dest / "stderr.log").open("xb") as stderr:
        proc = subprocess.run(command, env=env, stdout=stdout, stderr=stderr, timeout=25, preexec_fn=enter_broker)
    events = []
    for line in (dest / "stdout.log").read_text().splitlines():
        try:
            events.append(json.loads(line))
        except json.JSONDecodeError:
            pass
    terminal = [e for e in events if e.get("event") == "controller-test-result"]
    result = {"case": case, "command": command, "exitStatus": proc.returncode,
              "durationSeconds": time.monotonic()-start, "sourceHashes": sources,
              "nativeBinary": {"path": str(binary), "sha256": sha(binary)},
              "approvedNode": m["exactNode"], "terminal": terminal,
              "status": "PASSED" if proc.returncode == 0 and len(terminal) == 1 else "FAILED",
              "classification": "NATIVE_CONTROLLER_ONLY_NOT_OWNER_INSPECTION"}
    groups = {}
    if proc.returncode:
        # Test failure is retained, never a successful native recovery.
        (group / "cgroup.kill").write_text("1")
        for _ in range(100):
            try:
                while os.waitpid(-1, os.WNOHANG)[0]:
                    pass
            except ChildProcessError:
                break
            time.sleep(.01)
    for child in leaves:
        groups[str(child)] = (child / "cgroup.procs").read_text()
        assert not groups[str(child)].strip(), "preserve unexpected active processes"
        child.rmdir()
    assert not (work / "cgroup.procs").read_text().strip()
    work.rmdir()
    assert not (group / "cgroup.procs").read_text().strip()
    group.rmdir()
    result["groupsRemoved"] = True
    (dest / "receipt.json").write_text(json.dumps(result, indent=2)+"\n")
    results.append(result)
    print(json.dumps({"case": case, "status": result["status"], "exitStatus": proc.returncode}), flush=True)
receipt = {"selected": len(cases), "passed": sum(r["status"] == "PASSED" for r in results),
           "failed": sum(r["status"] == "FAILED" for r in results), "skipped": 0,
           "unexecutedOwnerCases": ["guardian-loss-before-cleanup", "guardian-loss-during-cleanup", "retained-owner-positive"],
           "results": results, "unitClosed": False, "nativeMaterialization": "REFUSED"}
(target / "receipt.json").write_text(json.dumps(receipt, indent=2)+"\n")
sys.exit(0 if receipt["passed"] == len(cases) else 1)
