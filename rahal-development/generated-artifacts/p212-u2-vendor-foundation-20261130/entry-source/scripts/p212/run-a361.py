"""U2 bounded changed-source checkpoint runner. No API, git mutation, live DB,
installation, preload/interposer execution or broad acceptance suite.
All subprocess environments are constructed, never inherited wholesale.
"""
import hashlib
import json
import os
import pathlib
import platform
import re
import shutil
import subprocess
import sys
import tempfile
import time

ROOT = pathlib.Path(__file__).resolve().parents[2]
os.chdir(ROOT)
round_name = sys.argv[1] if len(sys.argv) == 2 else ""
if not re.fullmatch(r"round-[a-z0-9-]+", round_name):
    raise RuntimeError("UNIQUE_A361_ROUND_REQUIRED")
OUT = ROOT / "generated-artifacts/p212-a361" / round_name
OUT.mkdir(exist_ok=False)
env = {"PATH": os.environ["PATH"], "HOME": os.environ.get("HOME", "/tmp"),
       "TMPDIR": "/tmp", "GIT_OPTIONAL_LOCKS": "0"}
sha = lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
identity_command = ["node", "--input-type=module", "-e",
    "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"]
source = json.loads(subprocess.check_output(identity_command, env=env, text=True))
records = []


def run(label, args, scoped=None, expected=(0,), inputs=()):
    deps = set(str(p) for p in inputs)
    deps.update(str(p) for p in args if pathlib.Path(str(p)).is_file())
    dependencies = None
    if args[0] == "cc" and any(str(p).endswith(".c") for p in args):
        dep_command = ["cc", *[str(p) for p in args if str(p).startswith(("-I", "-D"))],
                       "-M", next(str(p) for p in args if str(p).endswith(".c"))]
        p = subprocess.run(dep_command, env=env, capture_output=True, text=True, timeout=60)
        (OUT / (label + ".dependencies.stdout")).write_text(p.stdout)
        (OUT / (label + ".dependencies.stderr")).write_text(p.stderr)
        dependencies = {"command": dep_command, "exitCode": p.returncode}
        if p.returncode:
            raise RuntimeError("C_INPUT_DISCOVERY_FAILED:" + label)
        deps.update(p.stdout.replace("\\\n", " ").split(":", 1)[1].split())
    if label == "changed-source-types":
        p = subprocess.run([*args, "--listFilesOnly"], env=env, capture_output=True, text=True, timeout=120)
        (OUT / (label + ".dependencies.stdout")).write_text(p.stdout)
        (OUT / (label + ".dependencies.stderr")).write_text(p.stderr)
        dependencies = {"command": [*args, "--listFilesOnly"], "exitCode": p.returncode}
        deps.update(line for line in p.stdout.splitlines() if pathlib.Path(line).is_file())
    input_hashes = {p: sha(p) for p in sorted(deps)}
    started = time.monotonic()
    try:
        p = subprocess.run(args, cwd=ROOT, env=scoped or env, capture_output=True, text=True, timeout=150)
        code, stdout, stderr = p.returncode, p.stdout, p.stderr
    except subprocess.TimeoutExpired as error:
        code, stdout, stderr = 124, str(error.stdout or ""), str(error.stderr or "") + "\nTIMEOUT"
    (OUT / (label + ".stdout")).write_text(stdout)
    (OUT / (label + ".stderr")).write_text(stderr)
    artifact = args[args.index("-o") + 1] if "-o" in args else None
    executable = shutil.which(str(args[0]), path=env["PATH"])
    record = {"label": label, "command": [str(a) for a in args], "cwd": str(ROOT),
        "environmentAllowlist": scoped or env, "exitCode": code, "expectedExitCodes": list(expected),
        "commandResultAsExpected": code in expected, "elapsedSeconds": time.monotonic() - started,
        "inputHashes": input_hashes, "dependencyDiscovery": dependencies,
        "sourceIdentity": source["sha256"],
        "tool": {"path": executable, "resolved": str(pathlib.Path(executable).resolve()), "sha256": sha(executable)} if executable else None,
        "inputsUnchanged": all(sha(p) == h for p, h in input_hashes.items()),
        "stdoutSHA256": sha(OUT / (label + ".stdout")), "stderrSHA256": sha(OUT / (label + ".stderr")),
        "warnings": [line for line in stderr.splitlines() if "warning" in line.lower()],
        "artifact": {"path": str(artifact), "sha256": sha(artifact)} if artifact and pathlib.Path(artifact).is_file() else None}
    records.append(record)
    print(label, code, flush=True)
    return code, stdout


node = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
support = pathlib.Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
runtime = {}


def verify_runtime(stage):
    values = {}
    for label, path, expected in [
        ("node", node, "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
        ("support", support, "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")
    ]:
        code, output = run(stage + "-" + label + "-sha256sum", ["sha256sum", str(path)])
        actual = sha(path)
        if code or output.split()[0] != expected or actual != expected:
            raise RuntimeError("QUALIFICATION_RUNTIME_IDENTITY_REFUSED:" + label)
        values[label] = {"path": str(path), "resolved": str(path.resolve()), "sha256": actual,
                         "sha256sum": output.split()[0]}
    runtime[stage] = values


try:
    run("compiler", ["cc", "--version"])
    run("linker", ["ld", "--version"])
    run("python", ["python", "--version"])
    verify_runtime("before")
    for label, path in [("node", node), ("support", support)]:
        run(label + "-elf", ["readelf", "-h", "-n", str(path)])
    scoped = {**env, "LD_LIBRARY_PATH": str(support.parent)}
    native = "artifacts/rahal/lib/rawEvidence/persistence/"
    flags = ["-std=c11", "-O2", "-Wall", "-Wextra", "-Werror"]
    if run("tracer", ["cc", *flags, native + "runtimeTraceA28.node.c", "-o", str(OUT / "tracer")])[0]:
        raise RuntimeError("CHANGED_TRACER_BUILD_FAILED")
    if not run("emitter-build", ["cc", *flags, "scripts/p212/trace-events-a361.c", "-o", str(OUT / "trace-events")])[0]:
        run("emitter-unit", [str(OUT / "trace-events")])
    if not run("capability-build", ["cc", *flags, "scripts/p212/capabilities-a361.c", "-o", str(OUT / "capabilities")])[0]:
        # Do not repeat an unchanged denied capability probe for activity.
        # Retain its ORIGINAL source/environment identity, never recast it as
        # a new-source acceptance receipt.
        prior_path = ROOT / "generated-artifacts/p212-a361/round-integration/receipt.json"
        reused = False
        if prior_path.is_file() and prior_path.parent != OUT:
            prior = json.loads(prior_path.read_text())
            old_build = next((r for r in prior["records"] if r["label"] == "capability-build"), None)
            old_probe = next((r for r in prior["records"] if r["label"] == "capability-preflight"), None)
            if old_build and old_probe and old_probe["exitCode"] in [0, 77] and all(
                pathlib.Path(p).is_file() and sha(p) == h for p, h in old_build["inputHashes"].items()
            ) and prior["environment"]["bootID"] == pathlib.Path("/proc/sys/kernel/random/boot_id").read_text():
                records.append({"label": "capability-preflight-reused", "commandResultAsExpected": True,
                    "originalReceipt": str(prior_path), "originalReceiptSHA256": sha(prior_path),
                    "originalSourceIdentity": prior["sourceIdentity"], "originalCommand": old_probe["command"],
                    "originalExitCode": old_probe["exitCode"], "notNewAcceptanceEvidence": True,
                    "reason": "Exact unchanged probe inputs and boot; original errno evidence retained, not upgraded to capability success"})
                reused = True
        if not reused:
            run("capability-preflight", [str(OUT / "capabilities")], expected=(0, 77))
    if not run("tracer-layout-build", ["cc", *flags, "-DA34_TRACE", "scripts/p212/native-layout-a34.c", "-o", str(OUT / "tracer-layout")])[0]:
        run("tracer-layout", [str(OUT / "tracer-layout")])
    if not run("resource-layout-build", ["cc", *flags, "scripts/p212/resource-layout-a361.c", "-o", str(OUT / "resource-layout")])[0]:
        run("resource-layout", [str(OUT / "resource-layout")])
    if not run("guardian", ["cc", *flags, native + "inspectionGuardianA27.node.c", "-o", str(OUT / "guardian"), "-ldl"])[0]:
        run("guardian-layout-build", ["cc", *flags, "scripts/p212/native-layout-a34.c", "-o", str(OUT / "guardian-layout"), "-ldl"])
        if (OUT / "guardian-layout").is_file():
            run("guardian-layout", [str(OUT / "guardian-layout")])
    if not run("unlink-helper-build", ["cc", *flags, "scripts/p212/unlink-lifecycle-a361.c",
            "-Wl,--wrap=fsync", "-Wl,--wrap=close", "-o", str(OUT / "unlink-lifecycle"), "-ldl"])[0]:
        for case in range(5):
            run("unlink-lifecycle-" + str(case), [str(OUT / "unlink-lifecycle"), str(case)])
    sdk = "generated-artifacts/p212-a34/sqlite-sdk"
    includes = "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
    run("lease-build", ["cc", *flags, "-fPIC", "-shared", "-I" + includes,
        native + "inspectionLeaseA27.node.c", "-o", str(OUT / "lease.node"), "-ldl", "-pthread"])
    reader = OUT / "catalog-reader.so"
    reader_built = not run("catalog-reader-build", ["cc", *flags, "-fPIC", "-shared", "-I" + sdk,
        native + "catalogReaderA28.node.c", "-o", str(reader)])[0]
    if reader_built:
        reader.chmod(0o444)
    types = ["pnpm", "exec", "tsc", "--strict", "--noEmit", "--allowImportingTsExtensions",
             "--moduleResolution", "bundler", "--module", "esnext", "--target", "es2022",
             "--skipLibCheck", "--esModuleInterop", "--typeRoots", "artifacts/rahal/node_modules/@types",
             "--types", "node", "--lib", "es2022",
             native + "catalogManifestA36.node.ts", "scripts/p212/catalog-qualification-a361.ts",
             "scripts/p212/export-a361.ts"]
    run("changed-source-types", types)
    # Private fixtures are retained on failure/uncertain ownership. No recursive
    # cleanup of unknown files, no arbitrary path option, no live DB environment.
    fixture = pathlib.Path(tempfile.mkdtemp(prefix="rahal-p212-a361-"))
    fixture.chmod(0o700)
    fixture_evidence = {"path": str(fixture), "dev": fixture.stat().st_dev, "ino": fixture.stat().st_ino,
                        "mode": oct(fixture.stat().st_mode & 0o777), "retained": True}
    fd = os.open(fixture, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        st, fs = os.fstat(fd), os.fstatvfs(fd)
        fixture_evidence["pinnedDirectory"] = {"dev": st.st_dev, "ino": st.st_ino, "mode": st.st_mode}
        fixture_evidence["statvfs"] = {k: getattr(fs, k) for k in
            ["f_bsize", "f_frsize", "f_blocks", "f_bfree", "f_bavail", "f_files", "f_ffree", "f_flag"]}
        fixture_evidence["reservationProved"] = False
        fixture_evidence["quotaCowMetadataGuarantees"] = None
        mounts = pathlib.Path("/proc/self/mountinfo").read_text()
        fixture_evidence["mountinfo"] = mounts
        matches = []
        for line in mounts.splitlines():
            fields = line.split(" - ")[0].split()
            point = re.sub(r"\\([0-7]{3})", lambda m: chr(int(m[1], 8)), fields[4])
            if str(fixture) == point or str(fixture).startswith(point.rstrip("/") + "/"):
                matches.append((len(point), line))
        fixture_evidence["actualMount"] = max(matches)[1] if matches else None
    finally:
        os.close(fd)
    (OUT / "fixture-root.json").write_text(json.dumps(fixture_evidence, indent=2) + "\n")
    if reader_built:
        catalog_code, _ = run("physical-catalog-backup", [str(node), "--experimental-strip-types", "scripts/p212/catalog-qualification-a361.ts"],
            {**scoped, "RAHAL_P212_TEST_ROOT": str(fixture), "RAHAL_P212_READER_PATH": str(reader),
             "RAHAL_P212_READER_SHA256": sha(reader)}, inputs=source["files"].keys())
        if not catalog_code:
            run("export-matrices", [str(node), "--experimental-strip-types", "scripts/p212/export-a361.ts",
                str(OUT.relative_to(ROOT))], scoped, inputs=source["files"].keys())
    else:
        records.append({"label": "physical-catalog-backup", "commandResultAsExpected": False,
                        "reason": "READER_BUILD_REFUSED_NO_FIXTURE_EXECUTION"})
    verify_runtime("after")
    run("diff-check", ["git", "diff", "--check"])
    for name in ["run-a361.py", "external-runner-a361.py", "package-a361.py"]:
        if (ROOT / "scripts/p212" / name).is_file():
            run("parse-" + name, ["python", "-c",
                "import ast,pathlib,sys;p=pathlib.Path(sys.argv[1]);ast.parse(p.read_text());print(p)",
                "scripts/p212/" + name])
except Exception as error:
    records.append({"label": "runner-refusal", "error": str(error), "commandResultAsExpected": False})
finally:
    final = json.loads(subprocess.check_output(identity_command, env=env, text=True))
    metadata = {}
    for name, path in {
        "kernelVersion": "/proc/version", "bootID": "/proc/sys/kernel/random/boot_id",
        "selfStatus": "/proc/self/status", "yama": "/proc/sys/kernel/yama/ptrace_scope",
        "mountinfo": "/proc/self/mountinfo", "osRelease": "/etc/os-release", "cgroup": "/proc/self/cgroup"
    }.items():
        try:
            text = pathlib.Path(path).read_text()
            if name == "selfStatus":
                text = "\n".join(line for line in text.splitlines() if line.split(":", 1)[0] in
                    ["Name", "Pid", "PPid", "TracerPid", "NSpid", "NoNewPrivs", "Seccomp", "Seccomp_filters", "CapEff"])
            metadata[name] = text
        except OSError as error:
            metadata[name] = {"errno": error.errno}
    metadata["namespaces"] = {name: os.readlink("/proc/self/ns/" + name) for name in ["user", "pid", "mnt"]}
    metadata["kernel"] = platform.uname()._asdict()
    note = pathlib.Path("/sys/kernel/notes")
    metadata["kernelNotesSHA256"] = sha(note) if note.is_file() else None
    metadata["matchingKernelSource"] = pathlib.Path("/lib/modules/" + platform.release() + "/build").exists()
    (OUT / "source-manifest.json").write_text(json.dumps(final, indent=2) + "\n")
    (OUT / "receipt.json").write_text(json.dumps({
        "sourceIdentity": final["sha256"], "sourceStable": final == source, "records": records,
        "runtime": runtime, "environment": metadata, "fullAcceptance": False,
        "actualOwnerGuardianLifecycle": False, "runtimeClosureComplete": False,
        "U1": "CLOSED", "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED",
        "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
        "capacityStatus": "NOT_RESERVED", "accounting": {"complete": False}
    }, indent=2) + "\n")
sys.exit(0 if final == source and all(r["commandResultAsExpected"] and r.get("inputsUnchanged", True) for r in records) else 1)
