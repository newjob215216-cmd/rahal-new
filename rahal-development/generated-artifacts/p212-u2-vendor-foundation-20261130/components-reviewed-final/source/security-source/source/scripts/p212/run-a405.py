"""Changed-source A405 checks only. No services, configs, live DB or provider.
Each run retains its exact inputs, failed commands and before/after identities.
The device path is attempted only with explicit --device; not a syscall retry.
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
BASE = ROOT / "generated-artifacts/p212-a405"
OUT = BASE / ("focused-" + str(time.time_ns()))
NODE = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
HEADERS = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
SUPPORT = Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
ENV = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C",
       "GIT_PAGER": "cat", "PAGER": "cat", "GIT_OPTIONAL_LOCKS": "0", "TERM": "dumb"}
NENV = {**ENV, "LD_LIBRARY_PATH": str(SUPPORT.parent)}
OUT.mkdir(parents=True, exist_ok=False)
commands, pins = [], []

def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def run(name, cmd, env=None):
    start = time.time_ns()
    p = subprocess.run([str(v) for v in cmd], cwd=ROOT, env=env or ENV,
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=180)
    log = OUT / (name + ".log")
    log.write_bytes(p.stdout)
    commands.append({"name": name, "command": [str(v) for v in cmd], "startNS": start,
                     "endNS": time.time_ns(), "exitCode": p.returncode,
                     "log": str(log.relative_to(ROOT)), "logSHA256": sha(log)})
    print(name, p.returncode, p.stdout.decode(errors="replace")[-2200:], flush=True)
    if p.returncode:
        raise RuntimeError(name + "_FAILED")
    return p.stdout.decode()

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

source = after = None
error = None
try:
    verify("before")
    source = identity()
    with zipfile.ZipFile(OUT / "exact-source-inputs.zip", "x", compression=zipfile.ZIP_DEFLATED) as z:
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
    cc = ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", binding]
    sdk = "-Igenerated-artifacts/p212-a34/sqlite-sdk"
    if "--continued" not in sys.argv:
        run("build-device-helper", cc + ["-fPIC", "-c", P / "cowUffdDeviceA405.node.c", "-o", OUT / "device.o"])
        run("analyze-device-helper", cc + ["-fanalyzer", "-fPIC", "-c", P / "cowUffdDeviceA405.node.c", "-o", OUT / "device-analyzed.o"])
    run("build-guardian", cc + [P / "inspectionGuardianA27.node.c", "-o", OUT / "guardian"])
    run("build-runtime-actor", cc + ["-mtls-dialect=gnu", "-shared", "-fPIC", "-pthread",
        "-I" + str(HEADERS), P / "runtimeActorA40.node.c", P / "cowUffdDeviceA405.node.c",
        "-o", OUT / "runtime-actor.node"])
    run("build-lease", cc + ["-mtls-dialect=gnu", "-shared", "-fPIC",
        "-I" + str(HEADERS), P / "inspectionLeaseA27.node.c", "-ldl", "-o", OUT / "lease.node"])
    run("build-reader-vfs", cc + ["-shared", "-fPIC", sdk, P / "catalogReaderA28.node.c", "-o", OUT / "reader.so"])
    run("build-new-native-tests", cc + ["scripts/p212/regression-a405.c",
        P / "cowUffdDeviceA405.node.c", "-o", OUT / "native-tests"])
    run("build-new-vfs-tests", cc + [sdk, "scripts/p212/vfs-regression-a405.c", "-o", OUT / "vfs-tests"])
    fixture = OUT / "native-fixture"
    fixture.mkdir(mode=0o700)
    run("new-native-tests", [OUT / "native-tests", fixture])
    run("new-vfs-tests", [OUT / "vfs-tests"])
    if "--device" in sys.argv:
        run("new-device-route-once", [OUT / "native-tests", "--device"])
    run("real-node-addon-load", [NODE, "--input-type=module", "-e",
        "import{createRequire}from'node:module';"
        f"const a=createRequire(import.meta.url)({json.dumps(str(OUT / 'runtime-actor.node'))});"
        "if(typeof a.prepareCowObserver40!=='function')throw Error('MISSING_EXPORT');"
        "console.log(JSON.stringify({event:'a405-real-addon-load',node:process.version,uffdInvoked:false}));"], NENV)
    run("real-lease-addon-load", [NODE, "--input-type=module", "-e",
        "import{createRequire}from'node:module';"
        f"const a=createRequire(import.meta.url)({json.dumps(str(OUT / 'lease.node'))});"
        "if(typeof a.acquire!=='function')throw Error('MISSING_EXPORT');"
        "console.log(JSON.stringify({event:'a405-lease-load',acquireInvoked:false}));"], NENV)
    run("real-reader-vfs-load", [NODE, "scripts/p212/reader-regression-a405.mjs",
        OUT / "reader.so", OUT], NENV)
    run("reader-elf-sizes", ["nm", "-S", "--size-sort", OUT / "reader.so"])
    run("builder-syntax", [NODE, "--check", P / "inspectionBuildA27.node.mjs"], NENV)
    run("diff-check", ["git", "--no-pager", "diff", "--check"])
except Exception as e:
    error = repr(e)
finally:
    try:
        verify("after")
        after = identity()
    except Exception as e:
        error = (error or "") + ";AFTER:" + repr(e)
    receipt = {"source": source, "sourceAfter": after, "sourceStable": source is not None and source == after,
               "commands": commands, "runtimePins": pins, "error": error,
               "mandatoryIntegratedAcceptance": "NOT ACTIVATED",
               "reason": "U2 source incomplete, external provider UNKNOWN; no U3/U4 work",
               "deviceAttempted": any(c["name"] == "new-device-route-once" for c in commands),
               "gates": {"U1": "UNIT CLOSED", "U2": "OPEN", "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED",
                         "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
                         "capacityStatus": "NOT_RESERVED", "accounting.complete": False}}
    (OUT / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps({"output": str(OUT.relative_to(ROOT)), "error": error,
                      "sourceStable": receipt["sourceStable"]}), flush=True)
if error or not receipt["sourceStable"]:
    sys.exit(1)
