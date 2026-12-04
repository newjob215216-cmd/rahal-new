"""U2 external FULL-VM checkpoint runner, not a deployment/provisioner.
Refuses containers, unbound source/runtime, or missing causal primitives. An
external run must be supplied on an already provisioned isolated Ubuntu VM;
this tool never obtains credentials, changes policy or installs packages.
"""
import hashlib
import json
import os
import pathlib
import platform
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
os.chdir(ROOT)
ENV = {"PATH": os.environ["PATH"], "HOME": os.environ.get("HOME", "/tmp"),
       "TMPDIR": "/tmp", "GIT_OPTIONAL_LOCKS": "0"}
OUT = ROOT / "generated-artifacts/p212-a361-external"
OUT.mkdir(exist_ok=False)
receipt = {"U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED",
           "runtimeClosureComplete": False, "applicationAdmission": "CLOSED",
           "nativeMaterialization": "REFUSED", "capacityStatus": "NOT_RESERVED", "accounting": {"complete": False}}
sha = lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
try:
    m = json.loads((ROOT / "generated-artifacts/p212-a361/final/source-manifest.json").read_text())
    actual = {p: sha(ROOT / p) for p in m["files"]}
    identity = hashlib.sha256("".join(p + "\0" + h + "\n" for p, h in sorted(actual.items())).encode()).hexdigest()
    if actual != m["files"] or identity != m["sha256"]:
        raise RuntimeError("EXTERNAL_SOURCE_BINDING_REFUSED")
    receipt["sourceIdentity"] = identity
    release = dict(line.split("=", 1) for line in pathlib.Path("/etc/os-release").read_text().splitlines() if "=" in line)
    receipt["osRelease"] = release
    receipt["kernel"] = platform.uname()._asdict()
    if release.get("ID", "").strip('"') != "ubuntu" or release.get("VERSION_ID", "").strip('"') != "24.04" or platform.machine() != "x86_64":
        raise RuntimeError("UBUNTU_2404_X64_FULL_VM_REQUIRED")
    for kind in ["--container", "--vm"]:
        p = subprocess.run(["systemd-detect-virt", kind], env=ENV, text=True, capture_output=True, timeout=10)
        receipt[kind] = {"exitCode": p.returncode, "stdout": p.stdout, "stderr": p.stderr}
        if (kind == "--container" and p.returncode == 0) or (kind == "--vm" and p.returncode != 0):
            raise RuntimeError("CONTAINER_OR_VM_IDENTITY_UNPROVED")
    # Exact runtime/support artifacts must already be provisioned at their
    # recorded paths. No fallback to a system Node, SQLite or alternate DSO.
    for path, expected in [
        (ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node",
         "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
        (pathlib.Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1"),
         "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")
    ]:
        if sha(path) != expected:
            raise RuntimeError("EXTERNAL_RUNTIME_PREREQUISITE_REFUSED")
    command = ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror",
               "scripts/p212/capabilities-a361.c", "-o", str(OUT / "capabilities")]
    p = subprocess.run(command, env=ENV, text=True, capture_output=True, timeout=60)
    receipt["build"] = {"command": command, "exitCode": p.returncode, "stdout": p.stdout, "stderr": p.stderr}
    if p.returncode:
        raise RuntimeError("EXTERNAL_PREFLIGHT_BUILD_FAILED")
    p = subprocess.run([str(OUT / "capabilities")], env=ENV, text=True, capture_output=True, timeout=15)
    receipt["capabilities"] = {"exitCode": p.returncode, "stdout": p.stdout, "stderr": p.stderr,
                               "artifactSHA256": sha(OUT / "capabilities")}
    if p.returncode:
        raise RuntimeError("EXTERNAL_CAUSAL_CAPABILITIES_UNAVAILABLE")
    command = ["python", "scripts/p212/run-a361.py", "round-external"]
    p = subprocess.run(command, env=ENV, text=True, capture_output=True, timeout=300)
    receipt["focusedCheckpoint"] = {"command": command, "exitCode": p.returncode,
                                   "stdout": p.stdout, "stderr": p.stderr}
    if p.returncode:
        raise RuntimeError("EXTERNAL_FOCUSED_CHECKPOINT_FAILED")
    receipt["remainingBoundary"] = "Full retained-actor tracing/lifecycle/ENOSPC suite not implemented by this focused runner; not U2 closure"
except Exception as error:
    receipt["refusal"] = str(error)
finally:
    (OUT / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps(receipt, indent=2))
sys.exit(1 if "refusal" in receipt else 0)
