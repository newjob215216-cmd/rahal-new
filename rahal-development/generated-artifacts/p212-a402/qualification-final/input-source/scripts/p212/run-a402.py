"""Affected-source builds and NEW targeted regressions, not mandatory U2 acceptance.
Explicit child environments; no installs, services, live data, UFFD retry or Git mutation.
Every result is bound to the exact current source, including this runner."""
import hashlib
import json
import os
import pathlib
import subprocess
import time

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "generated-artifacts/p212-a402/qualification-final"
OUT.mkdir(parents=True, exist_ok=False)
ENV = {"PATH": os.environ["PATH"], "HOME": "/tmp", "TMPDIR": "/tmp", "LANG": "C", "LC_ALL": "C"}
NATIVE = ROOT / "artifacts/rahal/lib/rawEvidence/persistence"
NODE = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
SUPPORT = pathlib.Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
HEADERS = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
records, pins = [], []
def sha(path):
    return hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest()
def identity():
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
        "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
        cwd=ROOT, env=ENV, text=True))
def run(name, args, env=None):
    command = [str(x) for x in args]
    before = time.monotonic()
    p = subprocess.run(command, cwd=ROOT, env=ENV if env is None else env, text=True,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=180)
    log = OUT / (name + ".log")
    log.write_text(p.stdout)
    row = {"name": name, "command": command, "exitCode": p.returncode,
        "seconds": round(time.monotonic()-before, 3), "log": str(log.relative_to(ROOT)),
        "logSHA256": sha(log)}
    records.append(row)
    print(name, p.returncode, p.stdout[-2200:], flush=True)
    if p.returncode:
        raise RuntimeError(name + "_FAILED")
    return p.stdout
def verify(phase):
    for path, expected in [(NODE, "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
        (SUPPORT, "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]:
        first = sha(path)
        second = subprocess.check_output(["sha256sum", str(path)], env=ENV, text=True).split()[0]
        elf = subprocess.check_output(["readelf", "-h", str(path)], env=ENV, text=True)
        assert first == second == expected and "ELF64" in elf and "Advanced Micro Devices X86-64" in elf
        pins.append({"phase": phase, "path": str(path), "resolved": str(path.resolve()),
            "pythonSHA256": first, "sha256sum": second, "elfHeader": elf})
source = identity()
error = None
try:
    verify("before")
    run("inventory", ["node", "scripts/p212/allocation-inventory-a402.mjs",
        "generated-artifacts/p212-a402/qualification/inventory"])
    binding = OUT / "inventory/source-bindings.h"
    flags = ["-std=c11", "-O2", "-Wall", "-Wextra", "-Werror"]
    bound = [*flags, '-DRAHAL_SOURCE_BINDING_HEADER="' + str(binding) + '"']
    for name, file, extra in [
        ("guardian", "inspectionGuardianA27.node.c", []),
        ("tracer", "runtimeTraceA28.node.c", []),
        ("lease.node", "inspectionLeaseA27.node.c", ["-shared", "-fPIC", "-I"+str(HEADERS), "-ldl"]),
        ("runtime-actor.node", "runtimeActorA40.node.c", ["-shared", "-fPIC", "-pthread", "-I"+str(HEADERS)])]:
        run("build-"+name, ["cc", *bound, str(NATIVE/file), *extra, "-o", OUT/name])
    run("native-symbol-layout", ["readelf", "--wide", "--symbols", OUT/"runtime-actor.node"])
    run("build-exit", ["cc", *flags, "-fno-stack-protector", "-nostdlib", "-static", "-no-pie",
        "-Wl,--build-id=none", "-Wl,-e,_start", "scripts/p212/exit-a402.c", "-o", OUT/"exit-image"])
    run("build-regression", ["cc", *bound, "scripts/p212/regression-a402.c", "-o", OUT/"regression"])
    fixture = OUT / "native-fixture"
    fixture.mkdir(mode=0o700)
    run("native-regression", [OUT/"regression", fixture, OUT/"exit-image"])
    node_fixture = OUT / "node-fixture"
    node_fixture.mkdir(mode=0o700)
    env = {**ENV, "LD_LIBRARY_PATH": str(SUPPORT.parent),
        "RAHAL_A402_FIXTURE": str(node_fixture), "RAHAL_A402_ADDON": str(OUT/"runtime-actor.node"),
        "RAHAL_A402_ADDON_SHA256": sha(OUT/"runtime-actor.node")}
    run("node-root-regression", [NODE, "--import", ROOT/"scripts/p212/root-regression-a402.mjs", "-e", ""], env)
    run("changed-storage-typecheck", ["pnpm", "exec", "tsc", "--noEmit", "--skipLibCheck", "--strict",
        "--target", "ES2022", "--module", "esnext", "--moduleResolution", "bundler",
        "--allowImportingTsExtensions", "--esModuleInterop", "--typeRoots",
        "artifacts/rahal/node_modules/@types", "--types", "node", "--lib", "es2022",
        str(NATIVE/"runtimeClosureA28.node.ts"), str(NATIVE/"runtimeEvidenceA40.node.ts")])
    for file in ["scripts/p212/allocation-inventory-a402.mjs", "scripts/p212/allocation-review-a402.mjs",
        str(NATIVE/"inspectionBuildA27.node.mjs"), str(NATIVE/"moduleBoundaryA40.node.mjs")]:
        run("syntax-"+pathlib.Path(file).name, ["node", "--check", file])
    run("python-syntax", ["python", "-c",
        "import ast,pathlib;[ast.parse(pathlib.Path(p).read_text()) for p in "
        "['scripts/p212/run-a402.py','scripts/p212/package-a402.py',"
        "'artifacts/rahal/lib/rawEvidence/persistence/inspectionRunA27.node.py']]"])
    run("diff-check", ["git", "diff", "--check"])
    verify("after")
except Exception as e:
    error = str(e)
    raise
finally:
    after = identity()
    products = {str(p.relative_to(ROOT)): {"sha256": sha(p), "bytes": p.stat().st_size}
        for p in OUT.iterdir() if p.is_file()}
    receipt = {"source": source, "sourceAfter": after, "sourceStable": source == after,
        "commands": records, "runtimePins": pins, "error": error, "products": products,
        "allCommandsSucceeded": error is None and bool(records) and all(r["exitCode"] == 0 for r in records),
        "mandatoryAcceptance": "NOT_RUN_SOURCE_INCOMPLETE", "fullA402Completion": False,
        "gates": {"U1": "CLOSED", "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED",
            "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
            "capacityStatus": "NOT_RESERVED", "accounting.complete": False}}
    (OUT/"receipt.json").write_text(json.dumps(receipt, indent=2)+"\n")
