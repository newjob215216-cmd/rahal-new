"""Affected-source builds and bounded disposable U2 regression checks only."""
import datetime
import hashlib
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import time

ROOT = pathlib.Path(__file__).resolve().parents[2]
os.chdir(ROOT)
name = sys.argv[1] if len(sys.argv) == 2 else ""
assert re.fullmatch(r"round-[a-z0-9-]+", name), "FRESH_ROUND_REQUIRED"
OUT = ROOT / "generated-artifacts/p212-a37" / name
OUT.mkdir(exist_ok=False)
ENV = {"PATH": os.environ["PATH"], "HOME": "/tmp", "TMPDIR": "/tmp", "GIT_OPTIONAL_LOCKS": "0"}
sha = lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
identity_args = ["node", "--input-type=module", "-e",
    "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"]
identity = lambda: json.loads(subprocess.check_output(identity_args, env=ENV, text=True))
source = identity()
records = []


def run(label, args, env=None, expected=(0,), discover=True):
    args = [str(a) for a in args]
    inputs = {p for p in args if pathlib.Path(p).is_file()}
    if discover and args[0] == "cc" and any(a.endswith(".c") for a in args):
        code, text = run(label + "-inputs", ["cc", *[a for a in args if a.startswith(("-I", "-D"))],
            "-M", next(a for a in args if a.endswith(".c"))], discover=False)
        if code:
            return code, text
        inputs.update(text.replace("\\\n", " ").split(":", 1)[1].split())
    if discover and label == "storage-types":
        code, text = run(label + "-inputs", [*args, "--listFilesOnly"], discover=False)
        if code:
            return code, text
        inputs.update(p for p in text.splitlines() if pathlib.Path(p).is_file())
    hashes = {p: sha(p) for p in sorted(inputs)}
    tool = shutil.which(args[0], path=ENV["PATH"])
    start = time.monotonic()
    timestamp = datetime.datetime.now(datetime.timezone.utc).isoformat()
    try:
        p = subprocess.run(args, env=env or ENV, capture_output=True, timeout=180)
        code, stdout, stderr = p.returncode, p.stdout, p.stderr
    except (OSError, subprocess.TimeoutExpired) as error:
        code, stdout, stderr = 124, b"", str(error).encode()
    paths = {}
    for suffix, data in [("stdout", stdout), ("stderr", stderr)]:
        path = OUT / (label + "." + suffix)
        with path.open("xb") as f:
            f.write(data)
        paths[suffix] = {"path": str(path.relative_to(ROOT)), "sha256": sha(path)}
    artifact = args[args.index("-o") + 1] if "-o" in args else None
    records.append({"label": label, "command": args, "timestamp": timestamp,
        "elapsedSeconds": time.monotonic() - start, "exitCode": code,
        "expectedExitCodes": list(expected), "asExpected": code in expected,
        "cwd": str(ROOT), "environment": env or ENV, "environmentSHA256": hashlib.sha256(
            json.dumps(env or ENV, sort_keys=True).encode()).hexdigest(),
        "sourceIdentity": source["sha256"], "inputs": hashes,
        "inputsStable": all(sha(p) == h for p, h in hashes.items()),
        "tool": {"path": str(pathlib.Path(tool).resolve()), "sha256": sha(tool)} if tool else None,
        "artifact": {"path": artifact, "sha256": sha(artifact)} if artifact and pathlib.Path(artifact).is_file() else None,
        **paths})
    print(label, code, flush=True)
    return code, stdout.decode(errors="replace")


node = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
support = pathlib.Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
pins = [(node, "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
        (support, "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]
runtime = {}


def verify_runtime(stage):
    result = []
    for number, (p, expected) in enumerate(pins):
        code, text = run(stage + "-runtime-" + str(number), ["sha256sum", str(p)])
        assert not code and text.split()[0] == sha(p) == expected
        result.append({"path": str(p), "resolved": str(p.resolve()), "sha256": expected})
    runtime[stage] = result


try:
    verify_runtime("before")
    for label, args in [("compiler", ["cc", "--version"]), ("linker", ["ld", "--version"]),
                         ("node-elf", ["readelf", "-h", "-n", str(node)]),
                         ("support-elf", ["readelf", "-h", "-n", str(support)])]:
        run(label, args)
    flags = ["-std=c11", "-O2", "-Wall", "-Wextra", "-Werror"]
    native = "artifacts/rahal/lib/rawEvidence/persistence/"
    specs = [
        ("guardian", native + "inspectionGuardianA27.node.c", ["-ldl"]),
        ("tracer", native + "runtimeTraceA28.node.c", []),
        ("registry-io", "scripts/p212/registry-io-a37.c",
         ["-Wl,--wrap=pwrite", "-Wl,--wrap=pread", "-Wl,--wrap=fsync", "-Wl,--wrap=close", "-ldl"]),
        ("uncertain-close", "scripts/p212/close-uncertainty-a37.c", ["-Wl,--wrap=close", "-ldl"]),
        ("unlink", "scripts/p212/unlink-lifecycle-a361.c", ["-Wl,--wrap=fsync", "-Wl,--wrap=close", "-ldl"]),
        ("progress", "scripts/p212/progress-boundaries-a37.c", []),
        ("emitter", "scripts/p212/trace-events-a361.c", []),
        ("paths", "scripts/p212/path-preflight-a37.c", []),
        ("capabilities", "scripts/p212/capabilities-a361.c", []),
        ("layout", "scripts/p212/resource-layout-a361.c", []),
        ("guardian-layout", "scripts/p212/native-layout-a34.c", ["-ldl"]),
    ]
    built = {}
    for label, path, extra in specs:
        built[label] = run(label + "-build", ["cc", *flags, path, "-o", str(OUT / label), *extra])[0] == 0
    for label, count in [("registry-io", 18), ("unlink", 5)]:
        if built[label]:
            for case in range(count):
                run(label + "-" + str(case), [OUT / label, str(case)])
    for label in ["uncertain-close", "progress", "emitter", "layout", "guardian-layout"]:
        if built[label]:
            run(label + "-check", [OUT / label])
    if built["paths"]:
        run("path-metadata", [OUT / "paths", ROOT, "/tmp"])
    if built["capabilities"]:
        run("owned-child-capabilities", [OUT / "capabilities"], expected=(0, 77))
    includes = "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
    run("lease-build", ["cc", *flags, "-fPIC", "-shared", "-I" + includes,
        native + "inspectionLeaseA27.node.c", "-o", str(OUT / "lease.node"), "-ldl", "-pthread"])
    reader = OUT / "catalog-reader.so"
    code, _ = run("reader-build", ["cc", *flags, "-fPIC", "-shared",
        "-Igenerated-artifacts/p212-a34/sqlite-sdk", native + "catalogReaderA28.node.c", "-o", str(reader)])
    if not code:
        reader.chmod(0o444)
        if built["paths"]:
            run("runtime-path-metadata", [OUT / "paths", node, support.resolve(), reader])
    run("storage-types", ["pnpm", "exec", "tsc", "--strict", "--noEmit", "--allowImportingTsExtensions",
        "--moduleResolution", "bundler", "--module", "esnext", "--target", "es2022",
        "--skipLibCheck", "--esModuleInterop", "--typeRoots", "artifacts/rahal/node_modules/@types",
        "--types", "node", "--lib", "es2022", native + "storeOwnership.node.ts",
        "scripts/p212/reader-boundaries-a37.ts", "scripts/p212/catalog-qualification-a361.ts",
        "scripts/p212/export-a37.ts"])
    if not code:
        scoped = {**ENV, "LD_LIBRARY_PATH": str(support.parent), "RAHAL_P212_READER_PATH": str(reader),
                  "RAHAL_P212_READER_SHA256": sha(reader)}
        for label, script in [("physical-catalog", "catalog-qualification-a361.ts"),
                              ("reader-boundaries", "reader-boundaries-a37.ts")]:
            fixture = pathlib.Path(tempfile.mkdtemp(prefix="rahal-p212-a37-"))
            with (OUT / (label + "-fixture.json")).open("x") as f:
                json.dump({"path": str(fixture), "dev": fixture.stat().st_dev,
                           "ino": fixture.stat().st_ino, "retained": True, "mode": oct(fixture.stat().st_mode)}, f)
            run(label, [str(node), "--experimental-strip-types", "scripts/p212/" + script],
                {**scoped, "RAHAL_P212_TEST_ROOT": str(fixture)})
        run("matrices", [str(node), "--experimental-strip-types", "scripts/p212/export-a37.ts",
            str(OUT.relative_to(ROOT))], {**ENV, "LD_LIBRARY_PATH": str(support.parent)})
    for path in ["checkpoint-a37.py", "run-a37.py", "package-a37.py"]:
        if pathlib.Path("scripts/p212", path).exists():
            run("parse-" + path, ["python3", "-c", "import ast,sys;ast.parse(open(sys.argv[1]).read())",
                "scripts/p212/" + path])
    run("diff-check", ["git", "diff", "--check"])
except Exception as error:
    import traceback
    records.append({"label": "runner-error", "asExpected": False, "error": repr(error),
                    "traceback": traceback.format_exc()})
finally:
    verify_runtime("after")
    final = identity()
    ok = final == source and all(r["asExpected"] and r.get("inputsStable", True) for r in records)
    with (OUT / "receipt.json").open("x") as f:
        json.dump({"source": source, "sourceStable": final == source, "runtime": runtime, "records": records,
                   "focusedCommandsAsExpected": ok, "fullMandatoryAcceptance": False,
                   "environment": "REPLIT_HOST_NOT_GUEST", "actualAllActorLifecycle": False,
                   "U1": "CLOSED", "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED",
                   "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
                   "capacityStatus": "NOT_RESERVED", "accounting.complete": False}, f, indent=2)
sys.exit(0 if ok else 1)
