"""Cold finite launch and external fault observer, never a source copier.
Only disposable factory-issued source paths under this case's private stage.
"""
import ctypes
import fcntl
import hashlib
import json
import os
import pathlib
import resource
import selectors
import shutil
import signal
import socket
import subprocess
import sys
import time

P = pathlib.Path(__file__).resolve().parent
OUT = pathlib.Path(os.environ.get("RAHAL_A27_OUT", str(P / "native-artifacts/a29/run"))).resolve()
NAME = sys.argv[1] if len(sys.argv) > 1 else "normal"
ALLOWED = ["normal", "oom", "supervisor-oom", "nonzero", "timeout","missing-sidecars","missing-shm","missing-sidecars-owner-loss","cleanup-refusal"]
ALLOWED += ["owner-" + p for p in ("ready", "pinned", "before-reserve", "main-copy", "wal-copy", "after-copy", "late-cleanup", "pre-final-verify")]
ALLOWED += ["guardian-main-copy", "guardian-late-cleanup", "guardian-cleanup-unlink-before-commit", "guardian-cleanup-after-unlink", "both-pinned"]
ALLOWED += ["checkpoint", "reader-after-copy", "writer-after-copy", "owner-worker", "work-aggregate"]
ALLOWED += ["owner-stale-after-copy", "source-main-replacement", "source-wal-replacement", "source-shm-replacement", "source-main-symlink", "source-journal"]
ALLOWED += ["catalog-" + c for c in ("missing-object", "extra-trigger", "unexpected-view", "wrong-metadata",
    "altered-check", "altered-generated", "wrong-fk-timing", "wrong-index-order", "wrong-index-predicate",
    "missing-check","altered-ddl","wrong-fk-action","wrong-types","v1","incompatible","duplicate-object")]
assert NAME in ALLOWED
SOURCE_FAULT = NAME.startswith("source-")
CLEANUP_FAULT = NAME == "cleanup-refusal"
UNCERTAIN_FAULT = SOURCE_FAULT or CLEANUP_FAULT
OWNER_LOSS = NAME.startswith("owner-") or NAME == "missing-sidecars-owner-loss"
TRACE28 = os.environ.get("RAHAL_A28_TRACER")
M = json.loads((OUT / "build/manifest.json").read_text())
assert "a29" in M, "A29_INTEGRATED_MANIFEST_REQUIRED_NO_UNTRACED_FALLBACK"
if "a29" in M:
    # Mandatory observer for this integrated build, not an opt-in demo.
    required = M["a29"]["tracer"]["path"]
    assert TRACE28 is None or TRACE28 == required
    TRACE28 = required
    if NAME not in ("normal", "checkpoint", "reader-after-copy", "writer-after-copy","oom","supervisor-oom","work-aggregate","owner-after-copy","owner-worker","guardian-main-copy","missing-sidecars","missing-shm","missing-sidecars-owner-loss") and not NAME.startswith(("catalog-","guardian-")) and not UNCERTAIN_FAULT:
        raise RuntimeError("A29_TRACED_FAULT_DRIVER_NEEDS_ACTOR_AWARE_GROUP_STOP_AND_RECONCILIATION")
NODE = pathlib.Path(M["artifacts"]["runtime"]["path"])
assert M["artifacts"]["runtime"]["sha256"] == "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"
assert M["artifacts"]["atomic"]["sha256"] == "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"
assert hashlib.sha256(pathlib.Path(M["artifacts"]["atomic"]["path"]).read_bytes()).hexdigest() == M["artifacts"]["atomic"]["sha256"]
assert hashlib.sha256(NODE.read_bytes()).hexdigest() == M["artifacts"]["runtime"]["sha256"]
BROKER = pathlib.Path(M["a27"]["broker"]["path"])
DATA = BROKER.read_bytes()
assert hashlib.sha256(DATA).hexdigest() == M["a27"]["broker"]["sha256"]
# The actual native bootstrap takes the exact pair consumed by the Owner,
# before creating case directories/cgroups or launching any actor. Older
# manifests are not silently treated as an image/loader authorization.
IMAGES = M.get("a415", {}).get("nativeImages")
assert isinstance(IMAGES, dict) and set(IMAGES) == {"host", "extension", "ownerSupport"}, "A416_NATIVE_IMAGE_CONTRACT_REQUIRED"
assert IMAGES["host"] == M["a29"]["host"], "A415_NATIVE_HOST_PAIR_MISMATCH"
assert IMAGES["ownerSupport"] == M["a27"]["ownerSupport"], "A416_OWNER_SUPPORT_IMAGE_MISMATCH"
for image in IMAGES.values():
    assert isinstance(image, dict) and set(image) == {"path", "sha256"}
    assert pathlib.Path(image["path"]).is_absolute() and len(image["sha256"]) == 64
    assert all(c in "0123456789abcdef" for c in image["sha256"])
# Parent openat2 + streaming hash + seals, not this manifest, confer pin proof.
ROOT = pathlib.Path("/sys/fs/cgroup/user.slice/shell.slice") / ("rahal-a27-%d-%s" % (os.getpid(), NAME))
CASE = OUT / "runs" / NAME
CASE.mkdir(parents=True, mode=0o700)
STAGE = CASE / "stage"
STAGE.mkdir(mode=0o700)
assert ctypes.CDLL(None).prctl(36, 1, 0, 0, 0) == 0  # observer is final orphan reaper after simultaneous loss


def write(group, name, value):
    (group / name).write_text(str(value))
    if name not in ("cgroup.procs", "cgroup.subtree_control", "cgroup.kill"):
        assert (group / name).read_text().strip() == str(value)


def make(group, memory, pids):
    group.mkdir()
    for key, val in (("memory.max", memory), ("memory.swap.max", 0), ("pids.max", pids), ("memory.oom.group", 0)):
        write(group, key, val)


make(ROOT, 805306368 + 536870912 + 33554432 + 2 * 67108864 + 134217728 + 16777216, 96)
write(ROOT, "cgroup.subtree_control", "+memory +pids")
make(ROOT / "owner", 536870912, 16)
make(ROOT / "broker", 67108864, 4)
make(ROOT / "guardian", 33554432, 4)
make(ROOT / "recovery", 67108864, 4)
make(ROOT / "probe", 134217728, 16)
if TRACE28:
    # Optional build-wave observer; default A27 path is unchanged.
    # It must never share the cold broker leaf or precede first image charge.
    tracer_manifest = json.loads((pathlib.Path(TRACE28).parent / "manifest.json").read_text())
    trace_artifact = tracer_manifest["artifacts"]["tracer"]
    assert str(pathlib.Path(TRACE28).resolve()) == trace_artifact["path"]
    assert hashlib.sha256(pathlib.Path(TRACE28).read_bytes()).hexdigest() == trace_artifact["sha256"]
    make(ROOT / "trace", 536870912, 4)
    write(ROOT, "memory.max", int((ROOT / "memory.max").read_text()) + 536870912)
    (CASE / "trace28").mkdir(mode=0o700)


def counts(group):
    return {n: (group / n).read_text() for n in ("memory.max", "memory.current", "memory.peak", "memory.stat", "memory.events.local", "cgroup.procs", "pids.max", "memory.swap.max")}


control, child_control = socket.socketpair(socket.AF_UNIX, socket.SOCK_SEQPACKET)
empty = os.memfd_create("rahal-a27-cold-guardian", os.MFD_ALLOW_SEALING)
os.dup2(empty, 10)
if empty != 10:
    os.close(empty)


def cold():
    write(ROOT / "broker", "cgroup.procs", 0)
    resource.setrlimit(resource.RLIMIT_AS, (16 * 1024**3, 16 * 1024**3))
    resource.setrlimit(resource.RLIMIT_STACK, (8388608, 8388608))
    resource.setrlimit(resource.RLIMIT_NOFILE, (96, 96))
    # First writes to this exact executable backing happen in broker leaf.
    at = 0
    while at < len(DATA):
        at += os.write(10, DATA[at:at + 65536])
    os.fchmod(10, 0o500)
    fcntl.fcntl(10, fcntl.F_ADD_SEALS, 15)
    assert fcntl.fcntl(10, fcntl.F_GET_SEALS) == 15
    record = {"event": "launcher-pre-exec", "pid": os.getpid(), "membership": (ROOT / "broker/cgroup.procs").read_text(),
              "controls": counts(ROOT / "broker"), "selfFd": 10, "selfSeals": 15, "asSoft": 16 * 1024**3, "asHard": 16 * 1024**3}
    os.write(1, (json.dumps(record) + "\n").encode())
    if TRACE28:
        write(ROOT / "trace", "cgroup.procs", 0)


env = {"LD_LIBRARY_PATH": str(NODE.parent), "PATH": os.environ["PATH"], "RAHAL_A27_OUT": str(OUT)}
command = ["/proc/self/fd/10", "--bootstrap", str(ROOT), str(STAGE), str(NODE), str(P / "inspectionActualA27.node.ts"),
           M["artifacts"]["lease"]["path"], NAME, str(child_control.fileno()),
           IMAGES["host"]["path"], IMAGES["host"]["sha256"],
           IMAGES["extension"]["path"], IMAGES["extension"]["sha256"],
           IMAGES["ownerSupport"]["path"], IMAGES["ownerSupport"]["sha256"],
           M["artifacts"]["lease"]["sha256"], str(OUT)]
if TRACE28:
    command = [TRACE28, str(CASE / "trace28"), str(ROOT / "broker"), "clean:fd:10",
               M["a27"]["broker"]["sha256"], str(NODE), *command[1:]]
child = subprocess.Popen(command, env=env, preexec_fn=cold, pass_fds=(10, child_control.fileno()),
                         stdout=subprocess.PIPE, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL)
os.close(10)
child_control.close()
assert child.stdout
selector = selectors.DefaultSelector()
selector.register(child.stdout, selectors.EVENT_READ)
events, probes, reaps = [], [], []
actual_broker_pid = None
guardian_loss_owner = None
guardian_dependents_stopped = False
owner = None
source = None
killed = False
injected = False
contention = []
source_fault = None
source_fault_stopped = False
recovered = False
start = time.monotonic()
pending = b""


def probe(helper, mode="exclusive"):
    assert source
    def finite_probe():
        write(ROOT / "probe", "cgroup.procs", 0)
        resource.setrlimit(resource.RLIMIT_AS, (16 * 1024**3, 16 * 1024**3))
        resource.setrlimit(resource.RLIMIT_STACK, (8388608, 8388608))
        resource.setrlimit(resource.RLIMIT_NOFILE, (96, 96))
    process = subprocess.run([str(NODE), "--experimental-strip-types", str(P / "inspectionActualA27.node.ts"), "--probe", str(source), helper, mode],
                             env=env, capture_output=True, text=True, timeout=8, preexec_fn=finite_probe)
    result = {"helper": helper, "mode": mode, "code": process.returncode, "stdout": process.stdout, "stderr": process.stderr}
    probes.append(result)
    (CASE / "probes.json").write_text(json.dumps(probes, indent=2) + "\n")
    return process.stdout


def native_recover():
    def finite_recovery():
        write(ROOT / "recovery", "cgroup.procs", 0)
        resource.setrlimit(resource.RLIMIT_AS, (16 * 1024**3, 16 * 1024**3))
        resource.setrlimit(resource.RLIMIT_STACK, (8388608, 8388608))
        resource.setrlimit(resource.RLIMIT_NOFILE, (96, 96))
    r = subprocess.run([str(BROKER), "--recover", str(source)], env=env, preexec_fn=finite_recovery,
                       capture_output=True, text=True, timeout=10)
    (CASE / "explicit-recovery.json").write_text(json.dumps({"code": r.returncode, "stdout": r.stdout, "stderr": r.stderr}, indent=2) + "\n")
    assert r.returncode == 0, r.stderr


with (CASE / "command.txt").open("wb") as log:
    while time.monotonic() - start < 65:
        ready = selector.select(0.002 if NAME in ("owner-worker", "work-aggregate") else 0.1)
        for key, _ in ready:
            data = os.read(key.fd, 65536)
            if not data:
                selector.unregister(key.fileobj)
                continue
            log.write(data)
            log.flush()
            pending += data
            while b"\n" in pending:
                line, pending = pending.split(b"\n", 1)
                try:
                    event = json.loads(line)
                except (json.JSONDecodeError, UnicodeDecodeError):
                    continue
                if not isinstance(event, dict):
                    continue
                events.append(event)
                if TRACE28 and event.get("event") == "guardian-control" and actual_broker_pid is None:
                    actual_broker_pid = event["pid"]
                with (CASE / "observer-events.ndjson").open("a") as parsed:
                    parsed.write(json.dumps(event) + "\n")
                if event.get("event") == "checkpoint-held":
                    source = pathlib.Path(event["sourceRoot"])
                    files = [source / ("catalog.sqlite" + suffix) for suffix in ("", "-wal", "-shm")]
                    before = [hashlib.sha256(f.read_bytes()).hexdigest() for f in files]
                    assert "LEASE_TIMEOUT" in probe(M["a27"]["retainedLease"]["path"], "shared")
                    after = [hashlib.sha256(f.read_bytes()).hexdigest() for f in files]
                    assert before == after
                    contention.append({"event": "checkpoint-exclusive-held", "sourceBefore": before, "sourceAfterFailedSharedProbe": after,
                                       "actualCheckpoint": "subsequent retained checkpoint command; see Owner result"})
                if event.get("event") == "fixture-ready":
                    source = pathlib.Path(event["sourceRoot"])
                    owner = event["pid"]
                if CLEANUP_FAULT and event.get("event") == "phase" and event["detail"] == "after-copy" and source_fault is None:
                    assert source and source.parent == STAGE
                    scratch_roots = [p for p in STAGE.iterdir() if p != source and p.is_dir() and not p.is_symlink()]
                    assert len(scratch_roots) == 1
                    scratch_root = scratch_roots[0]
                    assert scratch_root.stat().st_uid == os.geteuid() and (scratch_root.stat().st_mode & 0o777) == 0o700
                    foreign = scratch_root / "a30-unregistered-scratch"
                    with foreign.open("xb") as f:
                        os.chmod(foreign,0o600);f.write(b"A30 unregistered private Scratch refusal fixture\n");f.flush();os.fsync(f.fileno())
                    source_fault = {"kind":NAME,"foreignFile":str(foreign),"foreignSHA256":hashlib.sha256(foreign.read_bytes()).hexdigest(),
                        "sourceBefore":[hashlib.sha256((source/("catalog.sqlite"+s)).read_bytes()).hexdigest() for s in ("","-wal","-shm")],
                        "scope":"NEGATIVE_CLEANUP_NOT_ACCEPTED_INSPECTION"}
                    control.send(b"C")
                if SOURCE_FAULT and event.get("event") == "phase" and event["detail"] == "pinned" and source_fault is None:
                    assert source and source.parent == STAGE
                    original_files = [source / ("catalog.sqlite" + suffix) for suffix in ("", "-wal", "-shm")]
                    before = [{"name": f.name, "inode": f.stat().st_ino, "sha256": hashlib.sha256(f.read_bytes()).hexdigest()} for f in original_files]
                    target_index = 1 if "-wal-" in NAME else 2 if "-shm-" in NAME else 0
                    target = original_files[target_index]
                    if NAME == "source-journal":
                        journal = source / "catalog.sqlite-journal"
                        with journal.open("xb") as f:
                            os.chmod(journal, 0o600)
                            f.write(b"A27 disposable journal-injection refusal fixture\n")
                            f.flush()
                            os.fsync(f.fileno())
                    else:
                        retained = source / (target.name + ".a27-original")
                        target.rename(retained)
                        if NAME.endswith("-symlink"):
                            target.symlink_to(retained.name)
                        else:
                            with target.open("xb") as f:
                                os.chmod(target, 0o600)
                                f.write(retained.read_bytes())
                                f.flush()
                                os.fsync(f.fileno())
                    fd = os.open(source, os.O_RDONLY | os.O_DIRECTORY)
                    os.fsync(fd)
                    os.close(fd)
                    source_fault = {"kind": NAME, "sourceBefore": before, "target": target.name,
                                    "deliberateMutation": True, "sqliteOpenedAfterFault": False}
                    control.send(b"C")
                if UNCERTAIN_FAULT and event.get("event") == "quarantine" and (
                    event.get("detail") == "uncertain-native-proof-marker-and-lease-retained" or event.get("sourceVerified") is False
                    or CLEANUP_FAULT and event.get("leaseHeld") is True
                ):
                    assert source_fault and source and owner
                    assert "A27_QUARANTINED" in probe(M["artifacts"]["lease"]["path"])
                    assert "LEASE_TIMEOUT" in probe(M["a27"]["retainedLease"]["path"])
                    if SOURCE_FAULT:
                        assert not list(ROOT.glob("rahal-a24-*")), "source fault must precede Work launch"
                    else:
                        assert event.get("noChildren") is True
                        assert any(e.get("event")=="scratch-delete-refused" for e in events)
                    already_reaped = [e for e in events if e.get("event") == "owner-reaped" and e.get("pid") == owner]
                    if already_reaped:
                        assert already_reaped[-1]["waitStatus"] != 0
                        source_fault["ownerReapedByGuardian"] = already_reaped[-1]
                    else:
                        os.kill(owner, signal.SIGKILL)
                    assert actual_broker_pid, "ACTUAL_GUARDIAN_PID_NOT_OBSERVED"
                    os.kill(actual_broker_pid if TRACE28 else child.pid, signal.SIGKILL)
                    killed = True
                    source_fault_stopped = True
                if event.get("event") == "phase" and NAME in ("reader-after-copy", "writer-after-copy") and event["detail"] == "after-copy":
                    (CASE / "contention-gate-entered.json").write_text(json.dumps(event) + "\n")
                    for _ in range(200):
                        if (ROOT / "owner/cgroup.procs").read_text().strip() == str(owner):
                            break
                        time.sleep(0.005)
                    assert (ROOT / "owner/cgroup.procs").read_text().strip() == str(owner)
                    assert "A27_QUARANTINED" in probe(M["artifacts"]["lease"]["path"], "shared")
                    assert "LEASE_TIMEOUT" in probe(M["a27"]["retainedLease"]["path"], "shared")
                    control.send(b"C")
                if event.get("event") == "phase" and (OWNER_LOSS or NAME.startswith(("guardian-", "both-"))) and not killed:
                    target = "after-copy" if NAME in ("owner-stale-after-copy","missing-sidecars-owner-loss") else NAME.split("-", 1)[1]
                    if event["detail"] == target:
                        assert owner == event["owner"] and source
                        assert (source / ".a27-inspection.quarantine").is_file()
                        (CASE / "marker-before-loss.bin").write_bytes((source / ".a27-inspection.quarantine").read_bytes())
                        if OWNER_LOSS:
                            if NAME == "owner-stale-after-copy":
                                os.kill(child.pid, signal.SIGSTOP)
                                stopped_pid, stopped_status = os.waitpid(child.pid, os.WUNTRACED)
                                assert stopped_pid == child.pid and os.WIFSTOPPED(stopped_status)
                                control.send(b"C")
                                contention.append({"event": "queued-stale-continuation", "guardianStopStatus": stopped_status})
                            os.kill(owner, signal.SIGKILL)
                            if NAME == "owner-stale-after-copy":
                                for _ in range(200):
                                    if not (ROOT / "owner/cgroup.procs").read_text().strip():
                                        break
                                    time.sleep(0.005)
                                assert not (ROOT / "owner/cgroup.procs").read_text().strip()
                                os.kill(child.pid, signal.SIGCONT)
                        elif NAME.startswith("both-"):
                            os.kill(owner, signal.SIGKILL)
                            os.kill(child.pid, signal.SIGKILL)
                        else:
                            assert actual_broker_pid, "ACTUAL_GUARDIAN_PID_NOT_OBSERVED"
                            guardian_loss_owner = owner
                            os.kill(actual_broker_pid if TRACE28 else child.pid, signal.SIGKILL)
                        killed = True
                if event.get("event") == "quarantine" and event.get("leaseHeld") and (OWNER_LOSS or NAME in ("reader-after-copy", "writer-after-copy")):
                    assert event["sourceVerified"] and event["noChildren"]
                    assert "A27_QUARANTINED" in probe(M["artifacts"]["lease"]["path"])
                    assert "LEASE_TIMEOUT" in probe(M["a27"]["retainedLease"]["path"])
                    control.send(b"R")
                    recovered = True
                if event.get("event") == "owner-quarantine" and (NAME.startswith("guardian-") or CLEANUP_FAULT):
                    assert "A27_QUARANTINED" in probe(M["artifacts"]["lease"]["path"])
                    assert "LEASE_TIMEOUT" in probe(M["a27"]["retainedLease"]["path"])
                    os.kill(owner, signal.SIGKILL)
        if NAME in ("owner-worker", "work-aggregate") and not injected and owner:
            for group in ROOT.glob("rahal-a24-*"):
                try:
                    pids = (group / "worker/cgroup.procs").read_text().split()
                    if not pids:
                        continue
                    worker = int(pids[0])
                    # Observe the actual approved-sized Node executable, not
                    # merely the native launcher entering Worker membership.
                    if pathlib.Path("/proc/%d/exe" % worker).stat().st_size != M["artifacts"]["runtime"]["bytes"]:
                        continue
                    detail = {"event": "external-active-worker", "worker": worker, "owner": owner,
                              "workerStat": pathlib.Path("/proc/%d/stat" % worker).read_text(),
                              "workerExecutableBytes": M["artifacts"]["runtime"]["bytes"],
                              "phase": "retained timeout fixture before SQLite open", "workBefore": counts(group)}
                    if NAME == "owner-worker":
                        os.kill(owner, signal.SIGKILL)
                        killed = True
                    else:
                        write(group, "memory.max", 32768)
                        detail["injectedAggregateCeiling"] = 32768
                    contention.append(detail)
                    injected = True
                    break
                except FileNotFoundError:
                    continue
        if not selector.get_map() and child.poll() is not None:
            break
        if NAME.startswith("guardian-") and killed and not guardian_dependents_stopped and owner:
            # Once the real early Guardian is dead, late-path Owner/auxiliary
            # quarantine can intentionally wait forever. The external fault
            # owner must terminate those actors, not wait for a success reply
            # or let the 65-second watchdog masquerade as a recovery result.
            if not (ROOT / "broker/cgroup.procs").read_text().strip():
                assert source and (source / ".a27-inspection.quarantine").is_file()
                assert "A27_QUARANTINED" in probe(M["artifacts"]["lease"]["path"])
                assert "LEASE_TIMEOUT" in probe(M["a27"]["retainedLease"]["path"])
                os.kill(owner, signal.SIGKILL)
                write(ROOT / "guardian", "cgroup.kill", 1)
                contention.append({"event":"external-guardian-loss-dependent-stop",
                    "guardian":actual_broker_pid,"owner":owner,"leaseBlockedBeforeStop":True,
                    "scratchDeletedByObserver":False,"inspectionAccepted":False})
                guardian_dependents_stopped = True
        if child.poll() is not None and NAME.startswith(("guardian-", "both-")):
            if owner:
                try:
                    pid, status = os.waitpid(owner, os.WNOHANG)
                    if pid:
                        reaps.append({"pid": pid, "waitStatus": status})
                        owner = None
                except ChildProcessError:
                    owner = None
            if owner is None and not selector.get_map():
                break
    else:
        raise RuntimeError("A27 timeout: retain quarantined source/process state; do not force-release")
code = child.wait(timeout=5)
integrated_runtime_receipt = None
if "a29" in M and code == 0:
    integrated_runtime_receipt = CASE / "integrated-runtime.json"
    owner_input = OUT / (NAME + "-owner.json")
    receipt_kind = "INSPECTION"
    if NAME in ("owner-after-copy", "owner-worker","missing-sidecars-owner-loss"):
        assert killed and recovered and owner
        assert any(e.get("event") == "owner-reaped" and e.get("pid") == owner
                   and e.get("waitStatus") == 9 for e in events)
        # Corroborate the Guardian report with the observer's actual kernel
        # wait status, never synthesize a successful dead Owner result/history.
        owner_kernel_exit = False
        with (CASE / "trace28/events.ndjson").open() as stream:
            for line in stream:
                e = json.loads(line)
                owner_kernel_exit |= e.get("event") == "task-exit" and e.get("tid") == owner and e.get("waitStatus") == 9
        assert owner_kernel_exit
        owner_input = CASE / "owner-death-evidence.json"
        with owner_input.open("x") as stream:
            json.dump({"kind":"OBSERVED_OWNER_DEATH","ownerPid":owner,"ownerWaitStatus":9,
                       "inspectionAccepted":False,"independentRecovery":True},stream)
        receipt_kind = "OWNER_DEATH_RECOVERY"
    def receipt_group():
        write(ROOT / "probe", "cgroup.procs", 0)
    runtime_result = subprocess.run([str(NODE), "--experimental-strip-types", str(P / "runtimeReceiptA29.node.ts"),
        str(CASE / "trace28/events.ndjson"), str(owner_input), str(integrated_runtime_receipt), receipt_kind],
        env=env, preexec_fn=receipt_group, capture_output=True, timeout=30)
    (CASE / "runtime-collector.log").write_bytes(runtime_result.stdout + runtime_result.stderr)
    assert runtime_result.returncode == 0, "A29_CURRENT_RUNTIME_RECEIPT_REFUSED"
if UNCERTAIN_FAULT:
    assert killed and source_fault_stopped and source_fault and source and owner
    if TRACE28:
        assert code == 128 + signal.SIGKILL and actual_broker_pid
        kernel_exits = {}
        with (CASE / "trace28/events.ndjson").open() as stream:
            for line in stream:
                e = json.loads(line)
                if e.get("event") == "task-exit":
                    kernel_exits[e["tid"]] = e["waitStatus"]
        assert kernel_exits.get(actual_broker_pid) == 9 and kernel_exits.get(owner, 0) != 0
        for dead in (actual_broker_pid, owner):
            try:
                pid, status = os.waitpid(dead, os.WNOHANG)
                assert pid == dead and status == kernel_exits[dead]
                reaps.append({"pid":pid,"waitStatus":status,"source":"ACTUAL_ADOPTED_CHILD_REAP"})
            except ChildProcessError:
                assert not pathlib.Path("/proc/%d" % dead).exists()
        source_fault["actualKernelExitStatuses"] = {str(p):kernel_exits[p] for p in (actual_broker_pid,owner)}
    elif "ownerReapedByGuardian" not in source_fault:
        pid, status = os.waitpid(owner, 0)
        reaps.append({"pid": pid, "waitStatus": status})
        assert status == 9
    assert code == (137 if TRACE28 else -9) and not any(e.get("event") == "owner-result" for e in events)
    marker = source / ".a27-inspection.quarantine"
    marker_before = hashlib.sha256(marker.read_bytes()).hexdigest()
    assert "A27_QUARANTINED" in probe(M["artifacts"]["lease"]["path"])
    assert "ACQUIRED_AND_RELEASED" in probe(M["a27"]["retainedLease"]["path"])
    def finite_refused_recovery():
        write(ROOT / "recovery", "cgroup.procs", 0)
        resource.setrlimit(resource.RLIMIT_AS, (16 * 1024**3, 16 * 1024**3))
        resource.setrlimit(resource.RLIMIT_STACK, (8388608, 8388608))
        resource.setrlimit(resource.RLIMIT_NOFILE, (96, 96))
    recovery = subprocess.Popen([str(BROKER), "--recover", str(source)], env=env,
                                preexec_fn=finite_refused_recovery, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    try:
        stdout, stderr = recovery.communicate(timeout=2)
        raise AssertionError("uncertain source recovery must remain quarantined, not exit successfully")
    except subprocess.TimeoutExpired:
        recovery.kill()
        stdout, stderr = recovery.communicate(timeout=5)
    (CASE / "refused-recovery.json").write_text(json.dumps({
        "exit": recovery.returncode, "stdout": stdout, "stderr": stderr,
        "scope": "negative recovery; never successful inspection or approved release"
    }, indent=2) + "\n")
    if CLEANUP_FAULT:
        foreign=pathlib.Path(source_fault["foreignFile"])
        assert foreign.is_file() and hashlib.sha256(foreign.read_bytes()).hexdigest()==source_fault["foreignSHA256"]
        after=[hashlib.sha256((source/("catalog.sqlite"+s)).read_bytes()).hexdigest() for s in ("","-wal","-shm")]
        assert after==source_fault["sourceBefore"]
        assert '"sourceIntact":true' in stdout and "explicit-recovery-verification" in stderr
        source_fault.update(sourceAfter=after,sourceUnchanged=True,foreignFileRetained=True)
    elif NAME == "source-main-symlink":
        assert "A27_NATIVE_REFUSED:recovery-source-pin:40" in stderr
    else:
        assert '"sourceIntact":false' in stdout and "explicit-recovery-verification" in stderr
    assert marker.exists() and hashlib.sha256(marker.read_bytes()).hexdigest() == marker_before
    assert "A27_QUARANTINED" in probe(M["artifacts"]["lease"]["path"])
    source_fault.update(markerSHA256=marker_before, markerRetained=True, kernelFlockAutoReleased=True,
                        supportedOpenerRefused=True, explicitRecoveryAccepted=False,
                        recoveryExit=recovery.returncode, recoveryStdout=stdout, recoveryStderr=stderr)
    contention.append(source_fault)
elif NAME.startswith(("guardian-", "both-")):
    assert killed and source
    # Any inherited pipes are closed only after actual Owner reaping.
    if TRACE28 and NAME.startswith("guardian-"):
        assert code == 128 + signal.SIGKILL and guardian_loss_owner and actual_broker_pid
        kernel_exits = {}
        with (CASE / "trace28/events.ndjson").open() as stream:
            for line in stream:
                event = json.loads(line)
                if event.get("event") == "task-exit":
                    kernel_exits[event["tid"]] = event["waitStatus"]
        assert kernel_exits.get(actual_broker_pid) == 9 and kernel_exits.get(guardian_loss_owner) == 9
        reaps.extend({"pid": pid, "waitStatus": 9, "source": "CURRENT_PTRACE_KERNEL_WAIT"}
                     for pid in (actual_broker_pid, guardian_loss_owner))
        # Ptrace death notification and the real parent's orphan wait are
        # different kernel obligations. The observer is a subreaper; drain
        # adopted zombies before the native recovery checks PID/start identity.
        # Do not weaken recovery to treat an unreaped identity as absent.
        for dead in (actual_broker_pid, guardian_loss_owner):
            try:
                pid, status = os.waitpid(dead, os.WNOHANG)
                assert pid == dead and status == 9
                reaps.append({"pid":pid,"waitStatus":status,"source":"ACTUAL_ADOPTED_CHILD_REAP"})
            except ChildProcessError:
                assert not pathlib.Path("/proc/%d" % dead).exists()
    elif owner:
        pid, status = os.waitpid(owner, 0)
        reaps.append({"pid": pid, "waitStatus": status})
    assert "A27_QUARANTINED" in probe(M["artifacts"]["lease"]["path"])
    if NAME.startswith("guardian-"):
        assert not any(e.get("event") == "independent-release" for e in events)
        assert (source / ".a27-inspection.quarantine").read_bytes() == (CASE / "marker-before-loss.bin").read_bytes()
        assert (source / ".a30-scratch-registry").is_file()
    native_recover()
    recovered = True
elif OWNER_LOSS:
    assert killed and recovered and code == 0
    if NAME == "owner-stale-after-copy":
        assert any(e.get("event") == "stale-test-continuation" for e in events)
else:
    assert code == 0
if OWNER_LOSS or NAME.startswith(("guardian-", "both-")):
    assert source and recovered
    assert not (source / ".a27-inspection.quarantine").exists()
    assert "ACQUIRED_AND_RELEASED" in probe(M["artifacts"]["lease"]["path"])
assert any(e.get("event") == "independent-release" for e in events) or NAME.startswith(("guardian-", "both-")) or UNCERTAIN_FAULT
assert not any(e.get("event") == "owner-result" for e in events) or NAME in ("normal", "checkpoint", "reader-after-copy", "writer-after-copy", "work-aggregate", "oom", "supervisor-oom", "nonzero", "timeout","missing-sidecars","missing-shm") or NAME.startswith("catalog-")
if NAME in ("missing-sidecars","missing-shm","missing-sidecars-owner-loss"):
    for index in ((1,2) if NAME != "missing-shm" else (2,)):
        assert any(e.get("event") == "source-initial" and e.get("index")==index and e.get("present") is False for e in events)
        assert any(e.get("event") == "source-final" and e.get("index")==index and e.get("present") is False for e in events)
if NAME.startswith("catalog-"):
    assert any(e.get("event") == "catalog-adversary-installed" and e.get("case") == NAME[8:] for e in events)
    assert any(e.get("event") == "catalog-refusal-confirmed" and e.get("case") == NAME[8:]
               and e.get("reachedPhysicalSQLite") is True and e.get("leaseReleasedAfterCleanup") is True
               and (e.get("refusalBoundary") == "SQLITE_SCHEMA_ADMISSION"
                     if NAME in ("catalog-extra-trigger", "catalog-unexpected-view","catalog-duplicate-object")
                    else e.get("refusalBoundary") == "NATIVE_ROW_READER") for e in events)
receipt = {"case": NAME, "brokerPid": actual_broker_pid if TRACE28 else child.pid,
           "observerPid": child.pid if TRACE28 else None, "brokerExit": code, "events": events, "probes": probes,
           "observerReaps": reaps, "explicitRecovery": recovered, "extraEvidence": contention, "groups": {}, "fullA27Acceptance": "NOT_COMPLETE",
           "R4": "REFUSED", "applicationAdmission": "CLOSED"}
if UNCERTAIN_FAULT:
    qualified = source_fault_stopped and source_fault["markerRetained"] and not source_fault["explicitRecoveryAccepted"]
elif OWNER_LOSS:
    qualified = killed and recovered and any(e.get("event") == "owner-reaped" and e.get("waitStatus") == 9 for e in events)
elif NAME.startswith(("guardian-", "both-")):
    qualified = killed and recovered and code == (128 + signal.SIGKILL if TRACE28 else -signal.SIGKILL) and any(r["waitStatus"] == 9 for r in reaps)
else:
    # Recovery alone is NOT successful execution of a normal, contention,
    # checkpoint or expected-refusal body. Require actual Owner completion.
    qualified = code == 0 and any(e.get("event") == "owner-result" for e in events) and any(
        e.get("event") == "owner-reaped" and e.get("waitStatus") == 0 for e in events)
receipt["qualificationPassed"] = bool(qualified)
if integrated_runtime_receipt:
    receipt["integratedRuntime"] = {"file": str(integrated_runtime_receipt),
        "sha256": hashlib.sha256(integrated_runtime_receipt.read_bytes()).hexdigest(),
        "closureComplete": False}
# Empty work directories left by a killed late auxiliary are removed only
# after native recovery proved process absence; no process is killed here.
for group in ROOT.glob("rahal-a24-*"):
    for name in ("supervisor", "worker"):
        assert not (group / name / "cgroup.procs").read_text().strip()
        (group / name).rmdir()
    group.rmdir()
for name in ("owner", "broker", "guardian", "recovery", "probe"):
    receipt["groups"][name] = counts(ROOT / name)
    assert not receipt["groups"][name]["cgroup.procs"].strip()
    (ROOT / name).rmdir()
if TRACE28:
    receipt["groups"]["trace"] = counts(ROOT / "trace")
    assert not receipt["groups"]["trace"]["cgroup.procs"].strip()
    (ROOT / "trace").rmdir()
receipt["root"] = counts(ROOT)
ROOT.rmdir()
receipt["groupsRemoved"] = True
if source and source.exists() and not UNCERTAIN_FAULT:
    assert recovered and not (source / ".a27-inspection.quarantine").exists()
    assert [item for item in STAGE.iterdir() if item != source] == [], "native recovery must remove Scratch before source fixture disposal"
    shutil.rmtree(source)
if UNCERTAIN_FAULT:
    assert source and source.is_dir()
    if SOURCE_FAULT:
        assert list(STAGE.iterdir()) == [source]
    else:
        assert pathlib.Path(source_fault["foreignFile"]).is_file()
    receipt["quarantineRetained"] = True
    receipt["sourceFixtureRetained"] = str(source)
else:
    assert not list(STAGE.iterdir())
    STAGE.rmdir()
(CASE / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
print(json.dumps({"case": NAME, "brokerExit": code, "groupsRemoved": True, "explicitRecovery": recovered, "qualificationPassed": bool(qualified), "R4": "REFUSED"}))
sys.exit(0 if qualified else 1)
