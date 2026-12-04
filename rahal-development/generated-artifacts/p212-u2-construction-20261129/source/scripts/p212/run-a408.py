"""Changed A40.8 native paths only. No old aggregate runner, UFFD attempt,
service, app DB, external reservation, migration or integrated acceptance."""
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
BASE = ROOT / "generated-artifacts/p212-a408"
OUT = BASE / ("focused-" + str(time.time_ns()))
NODE = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
SUPPORT = Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
ENV = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C",
       "GIT_PAGER": "cat", "GIT_OPTIONAL_LOCKS": "0", "TERM": "dumb"}
NENV = {**ENV, "LD_LIBRARY_PATH": str(SUPPORT.parent)}
OUT.mkdir(parents=True, exist_ok=False)
commands, pins = [], []
retained = []
source = after = error = None

def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def run(name, cmd, env=ENV, marker=None):
    start = time.time_ns()
    try:
        p = subprocess.run(list(map(str, cmd)), cwd=ROOT, env=env,
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=180)
        content, code = p.stdout, p.returncode
    except subprocess.TimeoutExpired as ex:
        content, code = (ex.stdout or b"") + b"\nCHECK_TIMEOUT\n", 124
    log = OUT / (name + ".log")
    log.write_bytes(content)
    semantic = marker is None or marker in content.decode(errors="replace")
    commands.append({"name": name, "command": list(map(str, cmd)), "startNS": start,
                     "endNS": time.time_ns(), "exitCode": code, "requiredMarkerFound": semantic,
                     "log": str(log.relative_to(ROOT)), "logSHA256": sha(log)})
    print(name, code, content.decode(errors="replace")[-2200:], flush=True)
    if code or not semantic:
        raise RuntimeError(name + "_FAILED")
    return content.decode()

def identity():
    return json.loads(subprocess.check_output([str(NODE), "--input-type=module", "-e",
        "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
        cwd=ROOT, env=NENV, text=True))

def verify(phase):
    for p, expected in [(NODE, "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
                        (SUPPORT, "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]:
        one = sha(p)
        two = subprocess.check_output(["sha256sum", str(p)], env=ENV, text=True).split()[0]
        elf = subprocess.check_output(["readelf", "-h", str(p)], env=ENV, text=True)
        assert one == two == expected and "ELF64" in elf and "Advanced Micro Devices X86-64" in elf
        pins.append({"phase": phase, "path": str(p), "resolved": str(p.resolve()),
                     "pythonSHA256": one, "sha256sum": two, "elf": elf})

head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, env=ENV, text=True).strip()
branch = subprocess.check_output(["git", "branch", "--show-current"], cwd=ROOT, env=ENV, text=True).strip()
try:
    assert branch == "chore/dev-workspace-auth-hardening"
    subprocess.run(["git", "merge-base", "--is-ancestor",
                    "30711add363297fd1da7f76860d9a716ce73d331", head], cwd=ROOT, env=ENV, check=True)
    assert not subprocess.check_output(["git", "diff", "--cached", "--name-only"], cwd=ROOT, env=ENV)
    verify("before")
    source = identity()
    with zipfile.ZipFile(OUT / "exact-source-inputs.zip", "x", zipfile.ZIP_DEFLATED) as z:
        for name, expected in source["files"].items():
            assert sha(ROOT / name) == expected
            z.write(ROOT / name, name)
    sdk = "-Igenerated-artifacts/p212-a34/sqlite-sdk"
    bindings = OUT / "source-bindings.h"
    run("generate-current-source-bindings", [NODE, "--input-type=module", "-e",
        "import{inventory402,bindingHeader402}from'./scripts/p212/allocation-inventory-a402.mjs';"
        "import{writeFileSync}from'node:fs';const i=inventory402();"
        f"writeFileSync({json.dumps(str(bindings))},bindingHeader402(i),{{flag:'wx'}});"
        f"writeFileSync({json.dumps(str(OUT / 'allocation-inventory.json'))},JSON.stringify(i,null,2),{{flag:'wx'}});"
        "console.log(JSON.stringify({source:i.sourceSHA256,scannedSites:i.sites.length,semanticReviewComplete:false}))"],
        env=NENV)
    cc = ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", "-fstack-usage",
          '-DRAHAL_SOURCE_BINDING_HEADER="' + str(bindings) + '"']
    if "--retain-components" in sys.argv:
        old_path = Path(sys.argv[sys.argv.index("--retain-components") + 1]).resolve()
        assert old_path.is_relative_to(BASE) and old_path.name == "receipt.json"
        old = json.loads(old_path.read_text())
        closure = ["scripts/p212/vfs-lifecycle-a408.c", "scripts/p212/path-identity-a408.c",
                   str((P / "guardianVfsA405.node.h").relative_to(ROOT)),
                   str((P / "vfsAuthorityA408.node.h").relative_to(ROOT)),
                   str((P / "inspectionPathA408.node.h").relative_to(ROOT))]
        for name in closure:
            assert old["source"]["files"][name] == source["files"][name]
        expected = ["build-typed-lifecycle-checks", "typed-lifecycle-regressions",
                    "build-pinned-path-checks", "pinned-path-regressions"]
        for c in old["commands"][:4]:
            assert c["name"] == expected.pop(0) and c["exitCode"] == 0 and c["requiredMarkerFound"]
            assert sha(ROOT / c["log"]) == c["logSHA256"]
        assert not expected
        retained.append({"receipt": str(old_path.relative_to(ROOT)), "sha256": sha(old_path),
                         "checks": old["commands"][:4], "unchangedSourceClosure": closure,
                         "scope": "retained focused components, NOT integrated acceptance"})
    else:
        run("build-typed-lifecycle-checks", cc + [sdk, "scripts/p212/vfs-lifecycle-a408.c",
            "-o", OUT / "lifecycle"])
        run("typed-lifecycle-regressions", [OUT / "lifecycle"], marker='"cases":12')
        path_fixture = OUT / "path-fixture"
        path_fixture.mkdir(mode=0o700)
        run("build-pinned-path-checks", cc + ['-DRAHAL_A408_TEST_ROOT="' + str(path_fixture) + '"',
            "scripts/p212/path-identity-a408.c", "-o", OUT / "path-check"])
        run("pinned-path-regressions", [OUT / "path-check"], marker='"replacementDetected":true')
    run("build-updated-wrapper-compatibility", cc + [sdk, "scripts/p212/vfs-regression-a407.c",
        "-o", OUT / "wrapper-compatibility"])
    run("updated-wrapper-compatibility", [OUT / "wrapper-compatibility"], marker='"result":"CHECKED"')
    run("build-guardian", cc + ["-pthread", P / "inspectionGuardianA27.node.c", "-o", OUT / "guardian"])
    run("build-reader-with-typed-host", cc + [sdk, "-shared", "-fPIC",
        P / "catalogReaderA28.node.c", "-o", OUT / "reader.so"])
    run("build-combined-with-typed-host", cc + [sdk, "-shared", "-fPIC",
        "-DRAHAL_A30_REGISTERED_CLEANUP", P / "catalogCombinedA28.node.c", "-o", OUT / "combined.so"])
    # Only the changed WAL wrapper/host ABI is re-exercised. No old reader,
    # engine-identity, runtime/UFFD or allocation aggregate batch is repeated.
    wal = OUT / "wal-fixture"
    wal.mkdir(mode=0o700)
    run("build-real-typed-wal-exercise", cc + [sdk, "-shared", "-fPIC",
        '-DRAHAL_A407_TEST_ROOT="' + str(wal) + '"', "scripts/p212/vfs-engine-a407.c",
        "-o", OUT / "test-vfs.so"])
    # Driver has a literal isolated-fixture path allowlist. Use the new driver,
    # never loosen the historical driver's isolation check.
    run("real-wal-typed-settlement", [NODE, "scripts/p212/vfs-engine-a408.mjs",
        OUT / "test-vfs.so", wal], env=NENV, marker='"event":"a407-real-wal-wrapper"')
    for name in ("buildA28.node.mjs", "buildA29.node.mjs", "inspectionBuildA27.node.mjs"):
        run(name + "-syntax", [NODE, "--check", P / name], env=NENV)
    run("diff-check", ["git", "diff", "--check"])
except Exception as ex:
    error = repr(ex)
finally:
    try:
        verify("after")
        after = identity()
        assert head == subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, env=ENV, text=True).strip()
        assert branch == subprocess.check_output(["git", "branch", "--show-current"], cwd=ROOT, env=ENV, text=True).strip()
    except Exception as ex:
        error = (error or "") + ";AFTER:" + repr(ex)
    receipt = {"head": head, "branch": branch, "source": source, "sourceAfter": after,
               "sourceStable": source is not None and source == after,
               "commands": commands, "retainedFocusedComponents": retained, "runtimePins": pins, "error": error,
               "authority": "SYNTHETIC_WAL_CALLBACKS_ONLY; production transport NOT INSTALLED",
               "mandatoryIntegratedAcceptance": "NOT RUN: U2 source incomplete",
               "gates": {"U1": "UNIT CLOSED", "U2": "OPEN", "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED",
                         "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
                         "capacityStatus": "NOT_RESERVED", "accounting.complete": False}}
    (OUT / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps({"output": str(OUT.relative_to(ROOT)), "error": error,
                      "sourceStable": receipt["sourceStable"]}), flush=True)
if error or not receipt["sourceStable"]:
    sys.exit(1)
