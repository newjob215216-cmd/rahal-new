"""Current-input local source checks. No approved runtime/actor/SQLite launch."""
import datetime
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]).resolve()
assert OUT.parent == ROOT / "generated-artifacts/p212-a422"
P = ROOT / "artifacts/rahal/lib/rawEvidence/persistence"
SDK = ROOT / "generated-artifacts/p212-a34/sqlite-sdk"
NAPI = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
RETAINED = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier"
TOOL = Path(shutil.which("node")).resolve()
BUILD = OUT / "build"
BUILD.mkdir(exist_ok=True)
ENV = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C"}
LOG = json.loads((OUT / "commands.json").read_text())
NODE_PIN = "adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0"
SUPPORT_PIN = "ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e62139"
ARCHIVE_PIN = "d28a96af6c38596f6d9d97c0ee531c13d238d757742387d1928de822d959e997"


def sha(p):
    return hashlib.file_digest(Path(p).open("rb"), "sha256").hexdigest()


def save(name, value):
    (OUT / name).write_text(json.dumps(value, indent=2) + "\n")


def run(name, command, inputs=(), outputs=()):
    command = list(map(str, command))
    identity = dict(name=name, command=command,
                    inputs={str(p): sha(p) for p in sorted(set(map(Path, inputs)))})
    for old in reversed(LOG):
        if all(old.get(k) == v for k, v in identity.items()) and old["exitCode"] == 0 and all(
                Path(p).is_file() and sha(p) == h for p, h in old["outputs"].items()):
            return Path(old["stdout"]).read_bytes()
    result = subprocess.run(command, cwd=ROOT, env=ENV, capture_output=True, timeout=240)
    stem = f"cmd-{len(LOG)+1:03}-{name}"
    stdout, stderr = OUT / (stem+".stdout"), OUT / (stem+".stderr")
    stdout.write_bytes(result.stdout)
    stderr.write_bytes(result.stderr)
    files = [stdout, stderr] + (list(map(Path, outputs)) if result.returncode == 0 else [])
    LOG.append(dict(identity, timestamp=datetime.datetime.now(datetime.timezone.utc).isoformat(),
                    exitCode=result.returncode, stdout=str(stdout), stderr=str(stderr),
                    outputs={str(p): sha(p) for p in files}))
    save("commands.json", LOG)
    assert result.returncode == 0, name + "\n" + result.stderr.decode(errors="replace")[-12000:]
    return result.stdout


def closure(p, seen=None):
    seen = set() if seen is None else seen
    p = Path(p).resolve()
    if p in seen:
        return seen
    seen.add(p)
    for n in re.findall(r'^\s*#\s*include\s*["<]([^">]+)[">]', p.read_text(), re.M):
        for folder in (p.parent, P, SDK, NAPI):
            f = folder / n
            if f.is_file():
                closure(f, seen)
                break
    return seen


result = dict(U1="CLOSED", U2="OPEN", U3="NOT_ACTIVATED", U4="NOT_ACTIVATED",
              sourceComplete=False, acceptanceExecuted=False, runtimeQualified=False,
              applicationStarted=False, SQLiteOpened=False, providerCalled=False)
try:
    # Separate the workspace compiler tool from the explicitly governed runtime.
    # Do not execute either retained candidate, even to query its version.
    tool = json.loads(run("static-tool-identity", [TOOL, "-e",
        "console.log(JSON.stringify({path:process.execPath,version:process.version,role:'STATIC_COMPILER_TOOL_NOT_QUALIFICATION_RUNTIME'}))"], [TOOL]))
    result["staticCompilerTool"] = tool
    audit = []
    for label, p, approved in (
        ("retained-executable", RETAINED / "runtime/node-v26.13.0-linux-x64/bin/node", NODE_PIN),
        ("retained-support", Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1"), SUPPORT_PIN),
        ("official-archive", RETAINED / "node-v26.13.0-linux-x64.tar.xz", ARCHIVE_PIN),
    ):
        actual = sha(p)
        assert actual == run("sha256-"+label, ["sha256sum", p], [p]).split()[0].decode()
        assert actual == run("openssl-"+label, ["openssl", "dgst", "-sha256", p], [p]).decode().split()[-1]
        run("file-"+label, ["file", "-L", p], [p])
        if label != "official-archive":
            run("ELF-"+label, ["readelf", "-h", "-l", "-d", p], [p])
        audit.append(dict(role=label, path=str(p), resolved=str(p.resolve()),
                          measuredSHA256=actual, approvedSHA256=approved,
                          matches=actual == approved, executed=False))
    archive = RETAINED / "node-v26.13.0-linux-x64.tar.xz"
    with tarfile.open(archive, "r:xz") as f:
        binary = f.extractfile("node-v26.13.0-linux-x64/bin/node")
        inside = hashlib.file_digest(binary, "sha256").hexdigest()
    audit.append(dict(role="signed-archive-executable-member", measuredSHA256=inside,
                      approvedSHA256=NODE_PIN, matches=inside == NODE_PIN, executed=False))
    # Verify retained signature entirely offline. No key download/import.
    if shutil.which("gpgv"):
        home = OUT / "gpgv-empty"
        home.mkdir(exist_ok=True)
        run("retained-archive-signature", ["gpgv", "--homedir", home,
            "--keyring", RETAINED / "release-key.gpg", RETAINED / "SHASUMS256.txt.sig",
            RETAINED / "SHASUMS256.txt"],
            [RETAINED / n for n in ("release-key.gpg", "SHASUMS256.txt.sig", "SHASUMS256.txt")])
    sums = (RETAINED / "SHASUMS256.txt").read_text()
    assert re.search(r"^"+ARCHIVE_PIN+r"\s+node-v26.13.0-linux-x64.tar.xz$", sums, re.M)
    save("runtime-identity-reconciliation.json", dict(OwnerPins=dict(
        executable=NODE_PIN, support=SUPPORT_PIN, archive=ARCHIVE_PIN), observations=audit,
        disposition="APPROVED_ARTIFACTS_NOT_FOUND_IN_RETAINED_APPROVED_LOCATIONS",
        runtimeDecisionPending=False, downloaded=False, substituted=False,
        qualificationExecuted=False))
    sources = [p for base in (P.parent, ROOT/"scripts/p212") for p in base.rglob("*")
               if p.is_file() and p.suffix in (".ts", ".mjs", ".c", ".h", ".py")
               and not any(x in p.parts for x in ("node_modules", "native-artifacts"))]
    inventory = """
import fs from 'node:fs';import path from 'node:path';
import {inventory402,bindingHeader402} from './scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402(),out=process.argv[1];if(r.errors.length)throw Error(JSON.stringify(r.errors));
fs.writeFileSync(path.join(out,'current-allocation-inventory.json'),JSON.stringify(r,null,2)+'\\n');
fs.writeFileSync(path.join(out,'source-bindings.h'),bindingHeader402(r)
.replace('r402_source_bindings[]=', 'r402_source_bindings[] __attribute__((unused))=')
.replace('r403_all_sources[]=', 'r403_all_sources[] __attribute__((unused))='));
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length,semanticReviewComplete:false}));
"""
    result["inventory"] = json.loads(run("current-source-discovery", [TOOL, "--input-type=module",
        "-e", inventory, OUT], sources, [OUT/"current-allocation-inventory.json", OUT/"source-bindings.h"]))
    run("compiler", ["cc", "--version"])
    flags = ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", "-mtls-dialect=gnu",
             "-fstack-usage", "-I", SDK, "-I", NAPI,
             '-DRAHAL_SOURCE_BINDING_HEADER="'+str(OUT/"source-bindings.h")+'"']
    for name, shared in (
        ("connectionHostA29.node.c", True), ("catalogReaderA28.node.c", True),
        ("catalogCombinedA28.node.c", True), ("inspectionGuardianA27.node.c", False),
        ("runtimeTraceA28.node.c", False),
    ):
        source = P / name
        target = BUILD / (source.stem+(".so" if shared else ".elf"))
        extra = ["-fPIC", "-shared"] if shared else []
        if name == "catalogCombinedA28.node.c":
            extra += ["-DRAHAL_A30_REGISTERED_CLEANUP"]
        run("compile-"+name, flags+extra+[source, "-o", target, "-ldl"],
            closure(source)|{OUT/"source-bindings.h"}, [target])
        undefined = run("undefined-"+name, ["nm", "-D", "--undefined-only", target], [target]).decode()
        assert not re.search(r"\bsqlite3_\w+", undefined), undefined
        if name == "inspectionGuardianA27.node.c":
            assembly = run("raw-launch-disassembly", ["objdump", "-d",
                "--disassemble=r416_clone_exec_raw", target], [target]).decode()
            assert "<r416_clone_exec_raw>:" in assembly and not re.search(r"\b(callq?|@plt)\b", assembly)
    # Before-images are evidence-only; never restore them over the live project.
    before = OUT / "entry-layout"
    before.mkdir(exist_ok=True)
    with zipfile.ZipFile(OUT/"entry-source.zip") as f:
        for n in f.namelist():
            if n.startswith("artifacts/rahal/lib/rawEvidence/") and n.endswith((".h", ".c", ".ts", ".mjs")):
                path = before/n
                path.parent.mkdir(parents=True, exist_ok=True)
                if not path.exists():
                    path.write_bytes(f.read(n))
    layout_script = """
#define main unused_layout_main
#include "inspectionGuardianA27.node.c"
#undef main
char a422_base[sizeof(R403NamespaceImage)];
char a422_base_hash[offsetof(R403NamespaceImage,sha)+1];
char a422_object[sizeof(R40LocalObject)];
char a422_refs[sizeof(R418ReferenceImage)];
char a422_refs_legacy[sizeof(R420LegacyReferenceImage)];
"""
    sizes = {}
    for label, folder in (("entry", before/str(P.relative_to(ROOT))), ("final", P)):
        projection = OUT/("layout-"+label+".c")
        projection.write_text(layout_script)
        target = BUILD/("layout-"+label+".o")
        run("layout-compile-"+label, flags+["-Wno-unused-function", "-I", folder,
            "-c", projection, "-o", target], closure(folder/"inspectionGuardianA27.node.c")|
            {projection, OUT/"source-bindings.h"}, [target])
        symbols = run("layout-symbols-"+label, ["nm", "-S", target], [target]).decode()
        sizes[label] = {m[2]:int(m[1],16) for m in re.finditer(
            r"^[0-9a-f]+ ([0-9a-f]+) [A-Za-z] (a422_\w+)$", symbols, re.M)}
    assert len(sizes["entry"]) == 5 and sizes["entry"] == sizes["final"], sizes
    result["frozenLayouts"] = sizes
    run("changed-TypeScript", [TOOL, "--experimental-vm-modules",
        ROOT/"scripts/p212/static-types-a422.mjs", OUT], sources+[OUT/"entry.json"],
        [OUT/"changed-typescript-semantic.json", OUT/"a30-worker-current.ts"])
    run("guard-candidate-generation", [TOOL, ROOT/"scripts/p212/guard-candidates-a422.mjs", OUT],
        sources, [OUT/"R3-guard-candidate-packet.json", OUT/"R3-guard-candidates.NOT-INSTALLABLE.sql"])
    focused = ROOT/"scripts/p212/focused-a422.c"
    target = BUILD/"focused-a422"
    run("compile-new-pure-source-regressions", flags+[focused,"-o",target,"-ldl"],
        closure(focused)|{OUT/"source-bindings.h"}, [target])
    run("new-pure-source-regressions", [target], [target])
    result["focusedPureSourceRegressions"] = True
    result["errors"] = None
except Exception as e:
    result["errors"] = str(e)
    raise
finally:
    save("build-results.json", result)
print(json.dumps(result))
