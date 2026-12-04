"""Portable Ubuntu 24.04 VM preflight. No privilege or security-policy changes.
Run from the exported kit root. No full U2 suite exists in this preparation kit.
"""
import hashlib
import json
import os
import pathlib
import platform
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "generated-artifacts/p212-a33-external-preflight"
OUT.mkdir(parents=True, exist_ok=False)
manifest = json.loads((ROOT / "kit-manifest.json").read_text())
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
for path, expected in manifest["kitFiles"].items():
    if sha(ROOT / path) != expected:
        raise SystemExit("KIT_SOURCE_IDENTITY_MISMATCH: " + path)
if platform.system() != "Linux" or platform.machine() != "x86_64":
    raise SystemExit("LINUX_X64_REQUIRED")
env = {"PATH": os.environ["PATH"]}
commands = []
for name, command in [
    ("compiler", ["cc", "--version"]),
    ("build", ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror",
               str(ROOT / "scripts/p212/vm-preflight-a33.c"), "-o", str(OUT / "probe")]),
    ("capabilities", [str(OUT / "probe")]),
]:
    result = subprocess.run(command, cwd=ROOT, env=env, capture_output=True, text=True, timeout=20)
    (OUT / (name + ".stdout")).write_text(result.stdout)
    (OUT / (name + ".stderr")).write_text(result.stderr)
    commands.append({"command": command, "exitCode": result.returncode})
    if result.returncode:
        break
def read(path):
    try:
        return pathlib.Path(path).read_text()
    except OSError as error:
        return "UNAVAILABLE errno=" + str(error.errno)
record = {"environment": "EXTERNAL_VM_NOT_REPLIT", "kernel": platform.uname()._asdict(),
          "image": read("/etc/os-release"), "mountinfo": read("/proc/self/mountinfo"),
          "procStatus": {line.split(":")[0]: line.split(":",1)[1].strip()
                         for line in read("/proc/self/status").splitlines() if ":" in line and
                         line.split(":")[0] in ["Pid","PPid","Tgid","TracerPid","Uid","Gid","Seccomp","Seccomp_filters","CapEff"]},
          "yama": read("/proc/sys/kernel/yama/ptrace_scope"), "lsm": read("/sys/kernel/security/lsm"),
          "namespaces": {p.name: os.readlink(p) for p in pathlib.Path("/proc/self/ns").iterdir()},
          "kitManifestSHA256": sha(ROOT / "kit-manifest.json"), "commands": commands,
          "capabilityPreflight": "PASSED" if all(c["exitCode"] == 0 for c in commands) else "REFUSED",
          "U2": "OPEN", "fullQualification": "NOT_RUN",
          "missing": ["Owner resolution of official executable/A33 hash conflict", "complete R3/R4/R5 and physical catalog/lifecycle suite"]}
(OUT / "external-preflight.json").write_text(json.dumps(record, indent=2) + "\n")
print(json.dumps(record, indent=2))
sys.exit(0 if record["capabilityPreflight"] == "PASSED" else 77)
