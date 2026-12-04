"""Changed-source checks, not integrated U2 acceptance or a production launch.
Every executed child writes raw stdout/stderr, command and exit code.
The Owner's entry snapshot must already exist; never selects/restores source.
"""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]).resolve()
assert OUT.parent == ROOT / "generated-artifacts/p212-a411"
assert OUT.name.startswith("delivery-") and (OUT / "entry.json").is_file()
BUILD = OUT / "build"
BUILD.mkdir(exist_ok=True)
NODE = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
HEADERS = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
SUPPORT = Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
SDK = ROOT / "generated-artifacts/p212-a34/sqlite-sdk"
P = ROOT / "artifacts/rahal/lib/rawEvidence/persistence"
ENV = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C", "TERM": "dumb"}
NENV = dict(ENV, LD_LIBRARY_PATH=str(SUPPORT.parent))
GIT = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c",
       "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
attempt = len(list(OUT.glob("checks-*.json"))) + 1
commands = []
receipt = {"attempt": attempt, "integratedAcceptance": False, "commands": commands}


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def run(name, args, env=ENV):
    args = list(map(str, args))
    done = subprocess.run(args, cwd=ROOT, env=env, capture_output=True)
    stem = f"{attempt:02}-{name}"
    stdout, stderr = OUT / (stem + ".stdout"), OUT / (stem + ".stderr")
    stdout.write_bytes(done.stdout)
    stderr.write_bytes(done.stderr)
    commands.append({"name": name, "command": args, "cwd": str(ROOT),
                     "environment": "WORKSPACE_INHERITED_GIT_ONLY" if env is None else
                     "SANITIZED_COMMAND_SCOPED_SUPPORT" if env is NENV else "SANITIZED",
                     "stdout": stdout.name, "stderr": stderr.name,
                     "exitCode": done.returncode, "stdoutSHA256": sha(stdout), "stderrSHA256": sha(stderr)})
    (OUT / f"checks-{attempt}.json").write_text(json.dumps(receipt, indent=2) + "\n")
    if done.returncode:
        raise RuntimeError(f"{name}: {done.returncode}: {done.stderr.decode(errors='replace')[-4000:]}")
    return done.stdout.decode()


def identities(label):
    expected = {str(NODE): "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b",
                str(SUPPORT): "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"}
    result = {}
    for k, pin in expected.items():
        digest = sha(k)
        assert digest == pin, f"Identity mismatch before execution: {k}"
        independent = run(label + "-" + Path(k).name + "-sha256sum", ["sha256sum", k])
        assert independent.split()[0] == pin
        elf = run(label + "-" + Path(k).name + "-elf", ["file", "-L", k])
        assert "ELF 64-bit" in elf
        result[k] = {"sha256": digest, "resolved": str(Path(k).resolve()), "elf": elf.strip()}
    return result


try:
    receipt["runtimeBefore"] = identities("before")
    head = run("head", GIT + ["rev-parse", "HEAD"], env=None).strip()
    entry = json.loads((OUT / "entry.json").read_text())
    assert head == entry["head"]
    inputs = [P / "guardianVfsA405.node.h", P / "vfsAuthorityA408.node.h",
              P / "connectionHostA29.node.c", P / "authorityA28.node.h",
              P / "catalogReaderA28.node.c", P / "catalogCombinedA28.node.c",
              P / "catalogLimitsA38.node.h", ROOT / "scripts/p212/vfs-contract-a411.c",
              ROOT / "scripts/p212/vfs-lifecycle-a408.c", ROOT / "scripts/p212/host-arena-a411.mjs",
              ROOT / "scripts/p212/check-a411.py"]
    # The complete transitive native/JS source slice is also bound, not only
    # the direct command-line .c files.
    for folder in [P, ROOT / "scripts/p212", SDK, HEADERS]:
        inputs += [p for p in folder.rglob("*") if p.is_file() and
                   p.suffix in (".c", ".h", ".mjs", ".ts", ".py") and
                   "native-artifacts" not in p.parts]
    receipt["sourceBefore"] = {str(p.relative_to(ROOT)): sha(p) for p in sorted(set(inputs))}
    flags = ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", "-fstack-usage",
             "-mtls-dialect=gnu", "-I", SDK]
    run("compiler", ["cc", "--version"])
    run("linker", ["ld", "--version"])
    run("kernel", ["uname", "-a"])
    run("mountinfo", ["cat", "/proc/self/mountinfo"])
    run("cgroup", ["cat", "/proc/self/cgroup"])
    run("compile-changed-vfs", flags + [ROOT / "scripts/p212/vfs-contract-a411.c", "-o", BUILD / "vfs-contract"])
    run("changed-vfs-contract", [BUILD / "vfs-contract"])
    for source, target in [("catalogReaderA28.node.c", "reader.so"), ("catalogCombinedA28.node.c", "combined.so")]:
        run("compile-" + target, flags + ["-DRAHAL_A30_REGISTERED_CLEANUP", "-fPIC", "-shared",
                                         P / source, "-o", BUILD / target])
    run("compile-host", flags + ["-fPIC", "-shared", "-I", HEADERS,
                                P / "connectionHostA29.node.c", "-o", BUILD / "connection-host.node"])
    run("host-elf-size", ["size", BUILD / "connection-host.node"])
    run("changed-host-arena", [NODE, "--expose-gc", ROOT / "scripts/p212/host-arena-a411.mjs",
                               BUILD / "connection-host.node"], env=NENV)
    run("diff-check", GIT + ["diff", "--no-ext-diff", "--no-textconv", "--check"], env=None)
    receipt["runtimeAfter"] = identities("after")
    receipt["sourceAfter"] = {k: sha(ROOT / k) for k in receipt["sourceBefore"]}
    assert receipt["sourceBefore"] == receipt["sourceAfter"]
    receipt["artifacts"] = {str(p.relative_to(OUT)): sha(p) for p in BUILD.iterdir() if p.is_file()}
    receipt["SOURCE_COMPLETE"] = False
    receipt["BUILD_VERIFIED"] = "CHANGED_PATHS_ONLY"
    receipt["TEST_VERIFIED"] = "CHANGED_PATHS_ONLY"
    receipt["UNIT_CLOSED"] = False
    receipt["error"] = None
except Exception as error:
    receipt["error"] = str(error)
    raise
finally:
    (OUT / f"checks-{attempt}.json").write_text(json.dumps(receipt, indent=2) + "\n")
print(json.dumps({"receipt": str(OUT / f"checks-{attempt}.json"), "commands": len(commands),
                  "error": receipt["error"], "integratedAcceptance": False}))
