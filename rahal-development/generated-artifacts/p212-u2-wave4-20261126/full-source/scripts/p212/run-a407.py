"""Only A407 changed-source checks. Never runs historical batches, a workflow,
live DB, migration, provider request or integrated acceptance.
--usermode-once claims a durable attempt marker BEFORE invoking that new route.
"""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import zipfile

ROOT = Path(__file__).resolve().parents[2]
P = ROOT / "artifacts/rahal/lib/rawEvidence/persistence"
BASE = ROOT / "generated-artifacts/p212-a407"
OUT = BASE / ("focused-" + str(time.time_ns()))
NODE = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
HEADERS = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
SUPPORT = Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
ENV = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C",
       "GIT_PAGER": "cat", "PAGER": "cat", "GIT_OPTIONAL_LOCKS": "0", "TERM": "dumb"}
NENV = {**ENV, "LD_LIBRARY_PATH": str(SUPPORT.parent)}
OUT.mkdir(parents=True, exist_ok=False)
commands, pins = [], []
source = after = error = None

def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def run(name, cmd, env=None):
    start = time.time_ns()
    try:
        p = subprocess.run([str(v) for v in cmd], cwd=ROOT, env=env or ENV,
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=180)
        content, code = p.stdout, p.returncode
    except subprocess.TimeoutExpired as ex:
        content, code = (ex.stdout or b"") + b"\nCHECK_TIMEOUT\n", 124
    log = OUT / (name + ".log")
    log.write_bytes(content)
    commands.append({"name": name, "command": [str(v) for v in cmd], "startNS": start,
                     "endNS": time.time_ns(), "exitCode": code,
                     "log": str(log.relative_to(ROOT)), "logSHA256": sha(log)})
    print(name, code, content.decode(errors="replace")[-3000:], flush=True)
    if code:
        raise RuntimeError(name + "_FAILED")
    return content.decode()

def verify(phase):
    for p, expected in [(NODE, "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
                        (SUPPORT, "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]:
        one = sha(p)
        two = subprocess.check_output(["sha256sum", str(p)], env=ENV, text=True).split()[0]
        elf = subprocess.check_output(["readelf", "-h", str(p)], env=ENV, text=True)
        assert one == two == expected and "ELF64" in elf and "Advanced Micro Devices X86-64" in elf
        pins.append({"phase": phase, "path": str(p), "resolved": str(p.resolve()),
                     "pythonSHA256": one, "sha256sum": two, "elf": elf})

def identity():
    return json.loads(subprocess.check_output([str(NODE), "--input-type=module", "-e",
        "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
        cwd=ROOT, env=NENV, text=True))

try:
    verify("before")
    source = identity()
    with zipfile.ZipFile(OUT / "exact-source-inputs.zip", "x", zipfile.ZIP_DEFLATED) as z:
        for name, expected in source["files"].items():
            assert sha(ROOT / name) == expected
            z.write(ROOT / name, name)
    inventory = OUT / "inventory"
    inventory.mkdir()
    run("source-bindings", [NODE, "--input-type=module", "-e",
        "import{inventory402,bindingHeader402}from'./scripts/p212/allocation-inventory-a402.mjs';"
        "import{writeFileSync}from'node:fs';const i=inventory402();"
        f"writeFileSync({json.dumps(str(inventory / 'source-bindings.h'))},bindingHeader402(i),{{flag:'wx'}});"
        f"writeFileSync({json.dumps(str(inventory / 'inventory.json'))},JSON.stringify(i,null,2),{{flag:'wx'}});"
        "console.log(JSON.stringify({sites:i.sites.length,source:i.sourceSHA256,inventoryComplete:i.inventoryComplete}))"], NENV)
    binding = '-DRAHAL_SOURCE_BINDING_HEADER="' + str(inventory / "source-bindings.h") + '"'
    cc = ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", "-fstack-usage", binding]
    sdk = "-Igenerated-artifacts/p212-a34/sqlite-sdk"
    run("build-changed-runtime", cc + ["-mtls-dialect=gnu", "-shared", "-fPIC", "-pthread",
        "-I" + str(HEADERS), P / "runtimeActorA40.node.c", P / "cowUffdDeviceA405.node.c",
        "-o", OUT / "runtime-actor.node"])
    run("build-changed-reader", cc + ["-shared", "-fPIC", sdk,
        P / "catalogReaderA28.node.c", "-o", OUT / "reader.so"])
    run("build-changed-combined", cc + ["-shared", "-fPIC", "-DRAHAL_A30_REGISTERED_CLEANUP", sdk,
        P / "catalogCombinedA28.node.c", "-o", OUT / "combined.so"])
    run("build-api-identity-check", cc + [sdk, "scripts/p212/engine-identity-a407.c",
        "-o", OUT / "engine-tests"])
    run("build-new-vfs-checks", cc + [sdk, "scripts/p212/vfs-regression-a407.c",
        "-o", OUT / "vfs-tests"])
    run("new-vfs-checks", [OUT / "vfs-tests"])
    run("new-api-identity-check", [OUT / "engine-tests"])
    vfs_fixture = OUT / "vfs-fixture"
    vfs_fixture.mkdir(mode=0o700)
    run("build-real-vfs-exercise", cc + ["-shared", "-fPIC", sdk,
        '-DRAHAL_A407_TEST_ROOT="' + str(vfs_fixture) + '"',
        "scripts/p212/vfs-engine-a407.c", "-o", OUT / "test-vfs.so"])
    real_vfs = run("real-file-backed-wal-wrapper", [NODE, "scripts/p212/vfs-engine-a407.mjs",
        OUT / "test-vfs.so", vfs_fixture], NENV)
    if '"event":"a407-real-wal-wrapper"' not in real_vfs or "EXERCISE_FAILED" in real_vfs:
        raise RuntimeError("REAL_VFS_SUCCESS_MARKER_MISSING")
    run("real-native-reader-preflight", [NODE, "scripts/p212/reader-regression-a407.mjs",
        OUT / "reader.so", OUT], NENV)
    combined = OUT / "combined-fixture"
    combined.mkdir(mode=0o700)
    run("real-combined-preflight-and-retention", [NODE, "scripts/p212/reader-regression-a407.mjs",
        OUT / "combined.so", combined, "sqlite3_catalog28_init"], NENV)
    run("changed-builder-syntax", [NODE, "--check", P / "inspectionBuildA27.node.mjs"], NENV)
    for name in ("buildA28.node.mjs", "buildA29.node.mjs"):
        run(name + "-syntax", [NODE, "--check", P / name], NENV)
    if "--usermode-once" in sys.argv:
        marker = BASE / "user-mode-attempt.json"
        with marker.open("x") as f:
            json.dump({"sourceSHA256": source["sha256"], "output": str(OUT.relative_to(ROOT)),
                       "route": "userfaultfd UFFD_USER_MODE_ONLY", "deviceRetry": False}, f)
        run("one-distinct-user-mode-route", [NODE, "scripts/p212/runtime-regression-a407.mjs",
            OUT / "runtime-actor.node", OUT], NENV)
    run("diff-check", ["git", "--no-pager", "diff", "--check"])
except Exception as ex:
    error = repr(ex)
finally:
    try:
        verify("after")
        after = identity()
    except Exception as ex:
        error = (error or "") + ";AFTER:" + repr(ex)
    receipt = {"source": source, "sourceAfter": after, "sourceStable": source is not None and source == after,
               "commands": commands, "runtimePins": pins, "error": error,
               "mandatoryIntegratedAcceptance": "NOT RUN: U2 source incomplete",
               "gates": {"U1": "UNIT CLOSED", "U2": "OPEN", "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED",
                         "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
                         "capacityStatus": "NOT_RESERVED", "accounting.complete": False}}
    (OUT / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps({"output": str(OUT.relative_to(ROOT)), "error": error,
                      "sourceStable": receipt["sourceStable"]}), flush=True)
if error or not receipt["sourceStable"]:
    sys.exit(1)
