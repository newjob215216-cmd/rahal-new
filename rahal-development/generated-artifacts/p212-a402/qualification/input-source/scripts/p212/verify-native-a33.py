"""Focused compile/primitive checks; never executes the mismatched Node image."""
import hashlib
import json
import os
import pathlib
import shutil
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "generated-artifacts/p212-a33/native"
OUT.mkdir(parents=True, exist_ok=False)
TEMP = pathlib.Path(tempfile.mkdtemp(prefix="rahal-p212-"))
assert TEMP.resolve() == TEMP and TEMP.parent == pathlib.Path("/tmp")
ENV = {"PATH": os.environ["PATH"], "TMPDIR": str(TEMP), "RAHAL_P212_TEST_ROOT": str(TEMP)}
P = ROOT / "artifacts/rahal/lib/rawEvidence/persistence"
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
recovery = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier"
receipt = {"scope": "FOCUSED_BUILD_AND_PRIMITIVE_NOT_APPROVED_RUNTIME_LOAD",
           "approvedRuntimeLoad": "REFUSED_EXECUTABLE_DIGEST_CONFLICT", "U2": "OPEN",
           "headersArchiveSHA256": sha(recovery / "node-v26.13.0-headers.tar.xz"),
           "runtimeRecoveryReceiptSHA256": sha(recovery / "recovery.json"), "commands": []}


def run(command, name):
    result = subprocess.run(list(map(str, command)), env=ENV, capture_output=True, text=True, timeout=90)
    (OUT / (name + ".stdout")).write_text(result.stdout)
    (OUT / (name + ".stderr")).write_text(result.stderr)
    receipt["commands"].append({"name": name, "command": list(map(str, command)), "exitCode": result.returncode})
    return result


headers = recovery / "headers/node-v26.13.0/include/node"
receipt["headers"] = {str(p.relative_to(headers)): sha(p) for p in sorted(headers.glob("*.h"))}
receipt["headerPath"] = str(headers.relative_to(ROOT))
receipt["compiler"] = {"path": str(pathlib.Path(shutil.which("cc")).resolve()),
                       "identity": run(["cc", "--version"], "compiler").stdout}
addon = OUT / "address.node"
source = P / "inspectionAddressSpace.node.c"
receipt["sourceSHA256"] = sha(source)
build = run(["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror",
             "-fPIC", "-shared", "-I", headers, source, "-o", addon], "build-address")
if build.returncode == 0:
    receipt["binarySHA256"] = sha(addon)
    node = pathlib.Path(shutil.which("node")).resolve()
    receipt["focusedRuntime"] = {"path": str(node), "sha256": sha(node),
                                 "version": run([node, "--version"], "focused-node-version").stdout.strip(),
                                 "approvedOwner": False}
    run([node, ROOT / "scripts/p212/reservation-a33.mjs", addon, TEMP], "primitive")
(OUT / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
print(json.dumps({k: v for k, v in receipt.items() if k != "headers"}, indent=2))
raise SystemExit(int(any(c["exitCode"] for c in receipt["commands"])))
