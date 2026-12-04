"""Source-bound Ubuntu 24.04 VM build/preflight runner, not a gate closer.
Requires the final A35 source-manifest.json in the exported kit. Fails BEFORE
build/qualification on hash, OS, architecture, ptrace or pidfd_getfd failure.
Run only on the separately prepared external VM, never as a Replit workaround.
"""
import hashlib
import json
import os
import pathlib
import platform
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "generated-artifacts/p212-a35-external"
OUT.mkdir(parents=True, exist_ok=False)
env = {"PATH": os.environ["PATH"], "HOME": os.environ.get("HOME", "/tmp"), "TMPDIR": "/tmp"}
receipt = {"qualification": "NOT_STARTED", "U2": "OPEN", "applicationAdmission": "CLOSED",
           "nativeMaterialization": "REFUSED", "capacityStatus": "NOT_RESERVED", "accounting": {"complete": False}}
try:
    manifest = json.loads((ROOT / "generated-artifacts/p212-a35/final/source-manifest.json").read_text())
    for name, expected in manifest["files"].items():
        if hashlib.sha256((ROOT / name).read_bytes()).hexdigest() != expected:
            raise RuntimeError("SOURCE_IDENTITY_MISMATCH:" + name)
    identity_input = "".join(name + "\0" + digest + "\n" for name, digest in sorted(manifest["files"].items()))
    if hashlib.sha256(identity_input.encode()).hexdigest() != manifest["sha256"]:
        raise RuntimeError("SOURCE_MANIFEST_DIGEST_MISMATCH")
    receipt["sourceIdentity"] = manifest["sha256"]
    os_release = dict(line.split("=", 1) for line in pathlib.Path("/etc/os-release").read_text().splitlines() if "=" in line)
    receipt["osRelease"] = os_release
    receipt["kernel"] = platform.release()
    if os_release.get("ID", "").strip('"') != "ubuntu" or os_release.get("VERSION_ID", "").strip('"') != "24.04" or platform.machine() != "x86_64":
        raise RuntimeError("EXTERNAL_UBUNTU_2404_X64_REQUIRED")
    virt = subprocess.run(["systemd-detect-virt", "--vm"], capture_output=True, text=True, env=env, timeout=5)
    receipt["vmEvidence"] = {"result": virt.returncode, "type": virt.stdout.strip()}
    if virt.returncode:
        raise RuntimeError("REAL_VM_IDENTITY_UNPROVED")
    source = ROOT / "scripts/p212/capabilities-a34.c"
    subprocess.run(["cc", "-std=c11", "-O2", "-Wall", "-Wextra", source, "-o", OUT / "capabilities"], env=env, check=True, timeout=60)
    checked = subprocess.run([OUT / "capabilities"], env=env, capture_output=True, text=True, timeout=10)
    receipt["capabilities"] = json.loads(checked.stdout)
    if checked.returncode:
        raise RuntimeError("REQUIRED_NATIVE_CAPABILITY_UNAVAILABLE")
    receipt["preflight"] = "SUBSET_AVAILABLE_NOT_FULL_TRACING_QUALIFICATION"
    node = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
    support = pathlib.Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
    receipt["approvedRuntimeBefore"] = {}
    for label, path, expected in [
        ("node", node, "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
        ("support", support, "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")
    ]:
        actual = hashlib.sha256(path.read_bytes()).hexdigest()
        other = subprocess.run(["sha256sum", str(path)], env=env, check=True, capture_output=True, text=True).stdout.split()[0]
        if actual != expected or other != expected:
            raise RuntimeError("APPROVED_RUNTIME_IDENTITY_MISMATCH:" + label)
        receipt["approvedRuntimeBefore"][label] = {"path": str(path), "resolved": str(path.resolve()), "sha256": actual, "sha256sum": other}
    build = subprocess.run([node, ROOT / "scripts/p212/build-check-a34.mjs"], cwd=ROOT,
                           env={**env, "LD_LIBRARY_PATH": str(support.parent)}, capture_output=True, text=True, timeout=300)
    (OUT / "build.stdout").write_text(build.stdout); (OUT / "build.stderr").write_text(build.stderr)
    built = json.loads((ROOT / "generated-artifacts/p212-a35/build-final/receipt.json").read_text())
    receipt["build"] = built
    if build.returncode or any(r.get("exitCode") != 0 for r in built["records"]):
        raise RuntimeError("EXTERNAL_BUILD_FAILED_OR_INCOMPLETE")
    receipt["approvedRuntimeAfter"] = {}
    for label, path in [("node", node), ("support", support)]:
        actual = hashlib.sha256(path.read_bytes()).hexdigest()
        other = subprocess.run(["sha256sum", str(path)], env=env, check=True, capture_output=True, text=True).stdout.split()[0]
        if actual != other or actual != receipt["approvedRuntimeBefore"][label]["sha256"]:
            raise RuntimeError("APPROVED_RUNTIME_CHANGED_DURING_BUILD")
        receipt["approvedRuntimeAfter"][label] = {"sha256": actual, "sha256sum": other}
    receipt["nextBoundary"] = "Integrated qualification remains deferred; subset preflight is not proof of all tracing requirements"
    # No production startup, no qualification command and no current Replit
    # compiler/runtime substitution. A34 defers integrated qualification.
except Exception as error:
    receipt["refusal"] = type(error).__name__ + ": " + str(error)
finally:
    (OUT / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps(receipt, indent=2))
sys.exit(1 if "refusal" in receipt else 0)
