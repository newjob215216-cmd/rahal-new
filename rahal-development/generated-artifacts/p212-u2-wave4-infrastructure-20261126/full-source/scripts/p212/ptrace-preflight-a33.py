"""One controlled feasibility experiment. Does not alter namespace/security policy."""
import hashlib
import json
import os
import pathlib
import platform
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / "generated-artifacts/p212-a33/ptrace"
if not OUT.is_relative_to(ROOT / "generated-artifacts"):
    raise ValueError("EVIDENCE_DESTINATION")
OUT.mkdir(parents=True, exist_ok=False)
SOURCE = ROOT / "scripts/p212/ptrace-preflight-a33.c"
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
source_sha = sha(SOURCE)
prior = []
for path in (ROOT / "generated-artifacts").rglob("ptrace-preflight.json"):
    record = json.loads(path.read_text())
    if record.get("sourceSHA256") == source_sha and record.get("experiment") == "TRUSTED_BOOTSTRAP_TRACEME_ONLY":
        prior.append(str(path.relative_to(ROOT)))
if prior:
    raise SystemExit("EXACT_EXPERIMENT_ALREADY_RECORDED: " + str(prior))
def read(path):
    try:
        return pathlib.Path(path).read_text().strip()
    except OSError:
        return None
env = {"PATH": os.environ["PATH"]}
receipt = {"environment": "REPLIT" if len(sys.argv) == 1 else "EXTERNAL_VM_CANDIDATE",
           "experiment": "TRUSTED_BOOTSTRAP_TRACEME_ONLY", "sourceSHA256": source_sha,
           "kernel": platform.uname()._asdict(), "uid": os.getuid(), "gid": os.getgid(),
           "procStatus": {line.split(":")[0]: line.split(":", 1)[1].strip()
                          for line in read("/proc/self/status").splitlines()
                          if line.split(":")[0] in ["Seccomp", "Seccomp_filters", "CapEff", "Uid", "Gid", "TracerPid", "Pid", "PPid", "Tgid"]},
           "yamaPtraceScope": read("/proc/sys/kernel/yama/ptrace_scope"),
           "lsm": read("/sys/kernel/security/lsm"),
           "namespaces": {path.name: os.readlink(path) for path in pathlib.Path("/proc/self/ns").iterdir()},
           "denialAttribution": "UNKNOWN: errno/status alone cannot distinguish seccomp, LSM, commoncap or namespace policy; no audit evidence available",
           "seize": "NOT_RETRIED; prior owned-child request PTRACE_SEIZE (0x4206) returned -1/EPERM (1)",
           "equivalence": False, "nativeTracing": "REFUSED", "U2": "OPEN", "commands": []}
for name, command in [
    ("build", ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", str(SOURCE), "-o", str(OUT / "preflight")]),
    ("experiment", [str(OUT / "preflight")]),
]:
    if name == "experiment" and receipt["commands"][0]["exitCode"]:
        break
    result = subprocess.run(command, env=env, capture_output=True, text=True, timeout=15)
    (OUT / (name + ".stdout")).write_text(result.stdout)
    (OUT / (name + ".stderr")).write_text(result.stderr)
    receipt["commands"].append({"command": command, "exitCode": result.returncode})
receipt["binarySHA256"] = sha(OUT / "preflight") if (OUT / "preflight").exists() else None
receipt["feasibility"] = "PASSED_BOOTSTRAP_ONLY" if receipt["commands"][-1]["exitCode"] == 0 else "BLOCKED"
(OUT / "ptrace-preflight.json").write_text(json.dumps(receipt, indent=2) + "\n")
print(json.dumps(receipt, indent=2))
