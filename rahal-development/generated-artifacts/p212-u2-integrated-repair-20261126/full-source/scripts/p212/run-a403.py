"""Focused A403 changed-path checks. Never starts services or production actors.
Every attempt has a unique retained directory; existing receipts are immutable.
The full integrated acceptance suite is deliberately NOT invoked here.
"""
import ast
import hashlib
import json
import os
from pathlib import Path
import socket
import struct
import subprocess
import sys
import time
import zipfile

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "generated-artifacts/p212-a403"
NODE = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
SUPPORT = Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
HEADERS = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
P = ROOT / "artifacts/rahal/lib/rawEvidence/persistence"
ENV = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C",
       "GIT_PAGER": "cat", "PAGER": "cat", "GIT_OPTIONAL_LOCKS": "0", "TERM": "dumb"}
NENV = {**ENV, "LD_LIBRARY_PATH": str(SUPPORT.parent)}
OUT = BASE / ("focused-" + str(time.time_ns()))
OUT.mkdir(parents=True, exist_ok=False)
commands, pins = [], []

def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def verify(phase):
    for file, expected in [
        (NODE, "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
        (SUPPORT, "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"),
    ]:
        first = sha(file)
        second = subprocess.check_output(["sha256sum", str(file)], env=ENV, text=True).split()[0]
        elf = subprocess.check_output(["readelf", "-h", str(file)], env=ENV, text=True)
        assert first == second == expected and "ELF64" in elf and "Advanced Micro Devices X86-64" in elf
        st = file.stat()
        pins.append({"phase": phase, "path": str(file), "resolved": str(file.resolve()),
                     "pythonSHA256": first, "sha256sum": second, "elfHeader": elf,
                     "fileDevice": st.st_dev, "fileInode": st.st_ino})

def identity():
    return json.loads(subprocess.check_output([str(NODE), "--input-type=module", "-e",
        "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
        cwd=ROOT, env=NENV, text=True))

def run(name, command, env=None, expected=0):
    before = time.monotonic()
    p = subprocess.run(command, cwd=ROOT, env=env or ENV, text=True, stdout=subprocess.PIPE,
                       stderr=subprocess.STDOUT, timeout=180)
    log = OUT / (name + ".log")
    log.write_text(p.stdout)
    commands.append({"name": name, "command": [str(x) for x in command], "exitCode": p.returncode,
                     "expectedExitCode": expected, "seconds": round(time.monotonic()-before, 3),
                     "log": str(log.relative_to(ROOT)), "logSHA256": sha(log)})
    print(name, p.returncode, p.stdout[-1000:], flush=True)
    if p.returncode != expected:
        raise RuntimeError(name + "_FAILED")
    return p.stdout

def prelease(layout, kind):
    directory = OUT / ("source-control-" + kind)
    directory.mkdir(mode=0o700)
    left, right = socket.socketpair(socket.AF_UNIX, socket.SOCK_SEQPACKET)
    left.settimeout(25)
    command = [str(NODE), "scripts/p212/root-regression-a403.mjs", "lease",
               str(OUT / "lease.node"), str(directory)]
    started = time.monotonic()
    p = subprocess.Popen(command, cwd=ROOT, env={**NENV, "RAHAL_A27_SOCKET": str(right.fileno())},
                         pass_fds=(right.fileno(),), stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    right.close()
    output, frame, problem = b"", b"", None
    try:
        frame = left.recv(layout["frameBytes"] + 1)
        assert len(frame) == layout["frameBytes"]
        assert struct.unpack_from("<II", frame) == (layout["magic"], layout["preleaseType"])
        reply = bytearray(layout["frameBytes"])
        struct.pack_into("<II", reply, 0, layout["magic"],
                         layout["ackType"] if kind == "unauthenticated-ack" else layout["refusedType"])
        if kind != "unauthenticated-ack":
            message = b"A403_PRELEASE_SOURCE_CONTROL_UNRESERVED\0"
            reply[layout["phaseOffset"]:layout["phaseOffset"]+len(message)] = message
        left.sendall(reply)
        output, _ = p.communicate(timeout=25)
    except Exception as e:
        problem = repr(e)
    finally:
        left.close()
        if p.poll() is None:
            p.kill()
        if not output:
            output, _ = p.communicate(timeout=10)
    log = OUT / ("prelease-" + kind + ".log")
    log.write_bytes(output)
    commands.append({"name": "prelease-" + kind, "command": command, "exitCode": p.returncode,
                     "expectedExitCode": 0, "seconds": round(time.monotonic()-started, 3),
                     "log": str(log.relative_to(ROOT)), "logSHA256": sha(log),
                     "fixture": "private local socket reply; NOT a provider receipt",
                     "frameBytesReceived": len(frame), "error": problem,
                     "sourceEntriesAfter": list(directory.iterdir())})
    if problem or p.returncode or list(directory.iterdir()):
        raise RuntimeError("prelease-" + kind + ":" + str(problem) + ":" + output.decode()[-1600:])
    print("prelease-" + kind, p.returncode, output.decode()[-600:], flush=True)

source = after = None
error = None
try:
    verify("before")
    source = identity()
    with zipfile.ZipFile(OUT / "exact-source-inputs.zip", "x", compression=zipfile.ZIP_DEFLATED) as z:
        for name, expected in source["files"].items():
            assert sha(ROOT / name) == expected
            z.write(ROOT / name, name)
    run("a403-inventory", [str(NODE), "scripts/p212/inventory-a403.mjs",
        str((OUT / "inventory").relative_to(ROOT))], NENV)
    binding = '-DRAHAL_SOURCE_BINDING_HEADER="' + str(OUT / "inventory/source-bindings.h") + '"'
    cc = ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", binding]
    for file, output in [("inspectionGuardianA27.node.c", "guardian"),
                         ("runtimeTraceA28.node.c", "tracer")]:
        run("build-" + output, cc + [str(P / file), "-o", str(OUT / output)])
    for file, output, extra in [("inspectionLeaseA27.node.c", "lease.node", ["-ldl"]),
                                ("runtimeActorA40.node.c", "runtime-actor.node", ["-pthread"])]:
        tls = ["-mtls-dialect=gnu"] if output == "lease.node" else []
        run("build-" + output, cc + tls + [str(P / file), "-shared", "-fPIC", "-I" + str(HEADERS),
                                     "-o", str(OUT / output)] + extra)
    run("build-native-regression", cc + ["scripts/p212/regression-a403.c", "-o", str(OUT / "regression")])
    fixture = OUT / "native-fixture"
    fixture.mkdir(mode=0o700)
    native = run("native-changed-path-regression", [str(OUT / "regression"), str(fixture)])
    events = [json.loads(row) for row in native.splitlines() if row.startswith("{")]
    layout = next(row for row in events if row["event"] == "a403-layout")
    (OUT / "native-layout.json").write_text(json.dumps(layout, indent=2) + "\n")
    run("native-source-catalog", [str(NODE), "scripts/p212/root-regression-a403.mjs", "catalog",
        str(OUT / "runtime-actor.node"), str(fixture)], NENV)
    versions = run("lease-elf-versions", ["readelf", "--version-info", str(OUT / "lease.node")])
    assert "GLIBC_ABI_GNU2_TLS" not in versions
    prelease(layout, "refused")
    prelease(layout, "unauthenticated-ack")
    for file in ["artifacts/rahal/lib/rawEvidence/persistence/moduleBoundaryA40.node.mjs",
                 "scripts/p212/inventory-a403.mjs", "scripts/p212/root-regression-a403.mjs",
                 "scripts/p212/allocation-inventory-a402.mjs"]:
        run("syntax-" + Path(file).name, [str(NODE), "--check", file], NENV)
    for file in ["scripts/p212/run-a403.py", "scripts/p212/package-a403.py"]:
        ast.parse((ROOT / file).read_text(), filename=file)
    run("diff-check", ["git", "--no-pager", "diff", "--check"])
except Exception as e:
    error = repr(e)
finally:
    try:
        verify("after")
        after = identity()
    except Exception as e:
        error = (error or "") + ";AFTER:" + repr(e)
    stable = source is not None and source == after
    receipt = {"source": source, "sourceAfter": after, "sourceStable": stable,
               "commands": commands, "runtimePins": pins, "error": error,
               "allCommandsSucceeded": error is None and stable,
               "mandatoryIntegratedAcceptance": "NOT_RUN_SOURCE_INCOMPLETE",
               "sourceComplete": False, "semantic839ReviewComplete": False,
               "providerContract": "UNAVAILABLE_NOT_SUBMITTED_NO_AUTHENTICATED_RECEIPTS",
               "gates": {"U1": "CLOSED", "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED",
                         "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
                         "capacityStatus": "NOT_RESERVED", "accounting.complete": False}}
    (OUT / "receipt.json").write_text(json.dumps(receipt, indent=2, default=str) + "\n")
    print(json.dumps({"output": str(OUT.relative_to(ROOT)), "error": error, "sourceStable": stable}), flush=True)
if error or not stable:
    sys.exit(1)
