"""Foreground real-kernel scoped-tracer regressions; never U2 admission."""
import ctypes
import hashlib
import json
import os
import pathlib
import signal
import subprocess
import sys
import time

P = pathlib.Path(__file__).resolve().parent
OUT = P / "native-artifacts/a30"
target = OUT / "scoped" / sys.argv[1]
target.mkdir(parents=True, mode=0o700, exist_ok=False)
assert ctypes.CDLL(None).prctl(36, 1, 0, 0, 0) == 0
m = json.loads((OUT / "build/manifest.json").read_text())
tracer = pathlib.Path(m["artifacts"]["tracer"]["path"])
fixture = pathlib.Path(m["artifacts"]["runtime-scope-fixture"]["path"])
unknown = pathlib.Path(m["artifacts"]["runtime-scope-unknown"]["path"])
sha = lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
for key in ("tracer", "runtime-scope-fixture", "runtime-scope-unknown"):
    assert sha(m["artifacts"][key]["path"]) == m["artifacts"][key]["sha256"]
assert sha(m["exactNode"]["path"]) == "adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0"
env = {"PATH": os.environ["PATH"]}
sources = {f.name: sha(f) for f in P.iterdir() if f.is_file()}
cases = ("independent-guardian", "shared-mm", "shared-fd", "independent", "unshare",
         "exec", "fork-vfork", "fd-reuse", "unknown", "no-restart")
results = []
for case in cases:
    dest = target / case
    dest.mkdir(mode=0o700)
    group = pathlib.Path("/sys/fs/cgroup/user.slice/shell.slice") / ("rahal-a30-scope-%d-%s" % (os.getpid(), case))
    group.mkdir()
    (group / "cgroup.subtree_control").write_text("+memory +pids")
    for name in ("owner", "trace"):
        leaf = group / name
        leaf.mkdir()
        (leaf / "memory.max").write_text("536870912")
        (leaf / "pids.max").write_text("64")
    if case == "unknown":
        command = [str(unknown), str(dest / "events.ndjson")]
    else:
        command = [str(tracer), str(dest), str(group / "owner"), str(fixture), sha(fixture),
                   m["exactNode"]["path"], case]
    def enter():
        (group / "trace/cgroup.procs").write_text("0")
    start = time.monotonic()
    with (dest / "stdout.log").open("xb") as stdout, (dest / "stderr.log").open("xb") as stderr:
        proc = subprocess.Popen(command, env=env, stdout=stdout, stderr=stderr,
                                preexec_fn=enter, start_new_session=True)
        try:
            code = proc.wait(timeout=65)
        except subprocess.TimeoutExpired:
            (group / "cgroup.kill").write_text("1")
            code = proc.wait(timeout=5)
    # Account for actual adopted children after negative/refused traces.
    (group / "cgroup.kill").write_text("1")
    until = time.monotonic() + 5
    while True:
        try:
            pid, status = os.waitpid(-1, os.WNOHANG)
            if pid:
                continue
        except ChildProcessError:
            break
        assert time.monotonic() < until, "unreaped scoped fixture actor"
        time.sleep(.005)
    raw_events = [json.loads(line) for line in (dest / "events.ndjson").read_text().splitlines()]
    events = []
    for event in raw_events:
        events.append(event)
        if event.get("stage") in ("stable-members", "unrelated-members"):
            for member in event["members"]:
                stage = "stable-stopped" if event["stage"] == "stable-members" else "left-running"
                events.append({"event": "freeze-scope", "scope": event["scope"], "stage": stage, **member})
                if member.get("stopRequested"):
                    events.append({"event": "freeze-scope", "scope": event["scope"], "stage": "stop-request", **member})
    failure = None
    try:
        if case == "unknown":
            assert code == 91
            assert events[-1].get("reason") == "FREEZE_SHARING_UNKNOWN"
            assert not any(e.get("stage") == "stable-stopped" for e in events)
        else:
            assert code == 0, "native trace/fixture must exit cleanly"
            assert events[-1].get("event") == "trace-ended" and events[-1]["rootExit"] == 0
            assert any(e.get("stage") == "stable-stopped" for e in events)
            if case in ("independent-guardian", "shared-mm", "shared-fd", "independent", "no-restart"):
                outputs = [json.loads(s) for s in (dest / "stdout.log").read_text().splitlines() if s.startswith("{")]
                result = next(e for e in outputs if e.get("event") == "scope-fixture-handshake")
                assert result["protocolCompleted"]
                guardian = result["guardian"]
                assert any(e.get("stage") == "left-running" and e["tid"] == guardian for e in events)
                assert not any(e.get("stage") == "stop-request" and e["tid"] == guardian
                               and next(b for b in events if b.get("scope") == e["scope"] and b.get("stage") == "begin")["caller"] != guardian
                               for e in events)
                assert not any(e.get("event") == "syscall-exit" and e["tid"] == guardian and e["nr"] == 47 and e["result"] == -512 for e in events)
                if case.startswith("shared-"):
                    reason = "same-memory-space" if case == "shared-mm" else "same-descriptor-table"
                    assert any(e.get("stage") == "stable-stopped" and e["tid"] == result["sharer"] and e["reason"] == reason for e in events)
                assert any(e.get("event") == "kernel-pin" and e.get("scopedResourceSetStopped") for e in events)
            if case == "unshare":
                assert any(e.get("event") == "fd-table-split" and e["reason"] == "CLOSE_RANGE_UNSHARE" for e in events)
            if case == "exec":
                assert any(e.get("event") == "exec-resource-lineage" and e["oldMM"] != e["mmspace"] and e["execGeneration"] >= 2 for e in events)
                assert any(e.get("event") == "exec-cloexec-close" for e in events)
                assert any(e.get("event") == "fd-table-split" and e["reason"] == "exec-private-files" for e in events)
            if case == "fork-vfork":
                assert any(e.get("event") == "mmspace-lineage" and e["kernelEvent"] == 1 and not e["sharedVM"] for e in events)
                assert any(e.get("event") == "mmspace-lineage" and e["kernelEvent"] == 2 and e["sharedVM"] for e in events)
            if case == "fd-reuse":
                seen = {}
                reuse = False
                for e in events:
                    if e.get("event") == "descriptor-generation":
                        key = (e["table"], e["fd"])
                        if key in seen:
                            assert seen[key] != e["generation"]
                            reuse = True
                        seen[key] = e["generation"]
                assert reuse
                output = [json.loads(s) for s in (dest / "stdout.log").read_text().splitlines() if s.startswith("{")]
                reused_fd = next(e["fd"] for e in output if e.get("event") == "fd-reuse-checked")
                pins = [e for e in events if e.get("event") == "kernel-pin" and e["fd"] == reused_fd and e["size"] == 4096]
                assert len(pins) == 2 and pins[0]["sha256"] != pins[1]["sha256"]
                generations = {e["id"]: e["generation"] for e in events if e.get("event") == "mapping-descriptor-lineage"}
                assert generations[pins[0]["id"]] != generations[pins[1]["id"]]
    except (AssertionError, StopIteration) as error:
        failure = str(error) or "required evidence missing"
    resources = {}
    for name in ("owner", "trace"):
        leaf = group / name
        resources[name] = {n: (leaf / n).read_text() for n in ("cgroup.procs", "memory.peak", "memory.events.local")}
        assert not resources[name]["cgroup.procs"].strip()
        leaf.rmdir()
    group.rmdir()
    receipt = {"case": case, "command": command, "exitStatus": code, "durationSeconds": time.monotonic()-start,
               "status": "FAILED" if failure else "PASSED", "failure": failure, "sourceHashes": sources,
               "nativeArtifacts": m["artifacts"], "resources": resources, "groupsRemoved": True,
               "stdoutSHA256": sha(dest / "stdout.log"), "stderrSHA256": sha(dest / "stderr.log"),
               "scope": "FOCUSED_TRACER_NOT_U2_ACCEPTANCE", "events": len(events)}
    (dest / "receipt.json").write_text(json.dumps(receipt, indent=2)+"\n")
    results.append(receipt)
    print(json.dumps({k: receipt[k] for k in ("case", "status", "exitStatus", "failure", "durationSeconds")}), flush=True)
receipt = {"selected": len(cases), "passed": sum(r["status"] == "PASSED" for r in results),
           "failed": sum(r["status"] == "FAILED" for r in results), "skipped": 0, "unexecuted": 0,
           "results": results, "U2": "OPEN", "nativeMaterialization": "REFUSED"}
(target / "receipt.json").write_text(json.dumps(receipt, indent=2)+"\n")
sys.exit(1 if receipt["failed"] else 0)
