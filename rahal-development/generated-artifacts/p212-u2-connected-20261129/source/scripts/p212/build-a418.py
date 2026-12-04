"""A418 local compilation/source analysis ONLY. Never execute built programs.

No network, SQLite connection, actor launch, provider call, service startup,
acceptance, runtime qualification or historical focused-test execution.
"""
import datetime
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]).resolve()
assert OUT.parent in (ROOT / "generated-artifacts/p212-a418",
                     ROOT / "generated-artifacts/p212-a419",
                     ROOT / "generated-artifacts/p212-a420",
                     ROOT / "generated-artifacts/p212-a421")
assert (OUT / "entry.json").is_file()
P = ROOT / "artifacts/rahal/lib/rawEvidence/persistence"
SDK = ROOT / "generated-artifacts/p212-a34/sqlite-sdk"
NAPI = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
NODE = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
SUPPORT = Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
BUILD = OUT / "build"
BUILD.mkdir(exist_ok=True)
ENV = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C"}
LOG = json.loads((OUT / "commands.json").read_text())


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def save(n, value):
    (OUT / n).write_text(json.dumps(value, indent=2) + "\n")


def closure(p, seen=None):
    seen = set() if seen is None else seen
    p = Path(p).resolve()
    if p in seen:
        return seen
    seen.add(p)
    for name in re.findall(r'^\s*#\s*include\s*["<]([^">]+)[">]', p.read_text(), re.M):
        for folder in (p.parent, P, SDK, NAPI):
            f = folder / name
            if f.is_file():
                closure(f, seen)
                break
    return seen


def run(name, command, inputs=(), node=False):
    command = list(map(str, command))
    identity = dict(name=name, command=command,
                    inputs={str(p): sha(p) for p in sorted(set(map(Path, inputs)))})
    for old in reversed(LOG):
        if all(old.get(k) == v for k, v in identity.items()) and old["exitCode"] == 0 and all(
                Path(p).is_file() and sha(p) == h for p, h in old["outputs"].items()):
            return Path(old["stdout"]).read_bytes()
    env = dict(ENV)
    if node:
        env["LD_LIBRARY_PATH"] = str(SUPPORT.parent)
    start = datetime.datetime.now(datetime.timezone.utc).isoformat()
    clock = time.monotonic()
    r = subprocess.run(command, cwd=ROOT, env=env, capture_output=True, timeout=240)
    stem = f"cmd-{len(LOG)+1:03}-{name}"
    stdout, stderr = OUT / (stem + ".stdout"), OUT / (stem + ".stderr")
    stdout.write_bytes(r.stdout)
    stderr.write_bytes(r.stderr)
    outputs = {str(stdout): sha(stdout), str(stderr): sha(stderr)}
    if "-o" in command and r.returncode == 0:
        target = Path(command[command.index("-o") + 1])
        outputs[str(target)] = sha(target)
    if name == "source-discovery-static" and r.returncode == 0:
        for n in ("current-allocation-inventory.json", "source-bindings.h"):
            outputs[str(OUT / n)] = sha(OUT / n)
    LOG.append(dict(identity, started=start, elapsedSeconds=time.monotonic() - clock,
                    exitCode=r.returncode, stdout=str(stdout), stderr=str(stderr), outputs=outputs))
    save("commands.json", LOG)
    if r.returncode:
        raise RuntimeError(name + "\n" + r.stderr.decode(errors="replace")[-16000:])
    return r.stdout


result = dict(scope="LOCAL_COMPILATION_AND_STATIC_ANALYSIS_ONLY",
              sourceComplete=False, acceptanceExecuted=False, testsExecuted=False,
              applicationStartup=False, U2="OPEN", U3="NOT_ACTIVATED", U4="NOT_ACTIVATED")
try:
    for p, h in (
        (NODE, "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
        (SUPPORT, "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"),
    ):
        assert sha(p) == h
        assert run("pin-" + p.name, ["sha256sum", p], [p]).split()[0].decode() == h
        run("ELF-" + p.name, ["file", "-L", p], [p])
    run("compiler", ["cc", "--version"])
    source_inputs = [
        p for folder in (P.parent, ROOT / "scripts/p212") for p in folder.rglob("*")
        if p.is_file() and p.suffix in (".ts", ".mjs", ".c", ".h", ".py")
        and not any(x in p.parts for x in ("node_modules", "native-artifacts"))
    ]
    source_inputs += [ROOT / n for n in (
        "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
        "artifacts/rahal/package.json", "artifacts/api-server/package.json",
        "scripts/post-merge.sh", "scripts/post-merge.test.mjs")]
    code = """
import fs from 'node:fs';import path from 'node:path';
import {inventory402,bindingHeader402} from './scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402(),out=process.argv[1];
if(r.errors.length)throw Error(JSON.stringify(r.errors));
fs.writeFileSync(path.join(out,'current-allocation-inventory.json'),JSON.stringify(r,null,2)+'\\n');
fs.writeFileSync(path.join(out,'source-bindings.h'),bindingHeader402(r)
.replace('r402_source_bindings[]=', 'r402_source_bindings[] __attribute__((unused))=')
.replace('r403_all_sources[]=', 'r403_all_sources[] __attribute__((unused))='));
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length,
semanticReviewComplete:false,inventoryComplete:r.inventoryComplete}));
"""
    result["inventory"] = json.loads(run("source-discovery-static",
        [NODE, "--input-type=module", "-e", code, OUT], source_inputs + [NODE, SUPPORT], node=True))
    if OUT.parent.name in ("p212-a419", "p212-a420", "p212-a421"):
        changed_ts = [P / n for n in (
            ("pinnedImageA415.node.ts", "storeOwnership.node.ts", "inspectionActualA27.node.ts")
            if OUT.parent.name == "p212-a419" else
            ("catalogAcquireA28.node.ts",) if OUT.parent.name == "p212-a421" else
            ("privateConnectionA29.node.ts",))]
        syntax = """
import fs from 'node:fs';import vm from 'node:vm';import {stripTypeScriptTypes} from 'node:module';
for(const p of process.argv.slice(1)){
 const source=stripTypeScriptTypes(fs.readFileSync(p,'utf8'),{mode:'strip'});
 new vm.SourceTextModule(source,{identifier:p});
 console.log('PARSED_NOT_LINKED_OR_EXECUTED '+p);
}
"""
        run("changed-TypeScript-syntax", [NODE, "--experimental-vm-modules", "--input-type=module",
            "-e", syntax, *changed_ts], changed_ts + [NODE, SUPPORT], node=True)
    if OUT.parent.name == "p212-a421":
        # The directive's new qualification pin differs from the prior
        # Owner-approved retained executable. This binary is used ONLY for
        # static build tooling below, never as qualification/admission proof.
        result["qualificationRuntime"] = dict(
            directiveSHA256="adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0",
            retainedSHA256=sha(NODE), matches=False,
            disposition="QUALIFICATION_BLOCKED_IDENTITY_CONFLICT",
            usage="PRIOR_APPROVED_STATIC_BUILD_TOOL_ONLY")
    flags = ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", "-fstack-usage",
             "-mtls-dialect=gnu", "-I", SDK, "-I", NAPI,
             '-DRAHAL_SOURCE_BINDING_HEADER="' + str(OUT / "source-bindings.h") + '"']
    for name, extra in (
        ("connectionHostA29.node.c", ["-fPIC", "-shared"]),
        ("catalogReaderA28.node.c", ["-fPIC", "-shared"]),
        ("catalogCombinedA28.node.c", ["-fPIC", "-shared", "-DRAHAL_A30_REGISTERED_CLEANUP"]),
        ("inspectionGuardianA27.node.c", []),
    ):
        source = P / name
        target = BUILD / (source.stem + (".so" if extra else ".elf"))
        run("compile-" + name, flags + extra + [source, "-o", target, "-ldl"],
            closure(source) | {OUT / "source-bindings.h"})
        run("ELF-dynamic-" + name, ["readelf", "-d", target], [target])
        if OUT.parent.name == "p212-a421":
            undefined = run("ELF-undefined-" + name,
                            ["nm", "-D", "--undefined-only", target], [target]).decode()
            assert not re.search(r"\bsqlite3_\w+", undefined), (
                "Same-engine extension must use sqlite3_api_routines, not "
                "unresolved host/second-engine SQLite symbols:\n" + undefined)
        if name == "inspectionGuardianA27.node.c":
            assembly = run("launcher-disassembly", ["objdump", "-d",
                "--disassemble=r416_clone_exec_raw", target], [target]).decode()
            assert "<r416_clone_exec_raw>:" in assembly
            assert not re.search(r"\b(callq?|@plt)\b", assembly), "raw supervisor must not call C/PLT"
    run("frozen-node-ELF-dependencies", ["readelf", "-l", "-d", NODE], [NODE])
    if OUT.parent.name == "p212-a421":
        worker_static = """
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {integratedWorkerSource29} from './artifacts/rahal/lib/rawEvidence/persistence/workerTransformA29.node.mjs';
const [out,pin]=process.argv.slice(1),root=path.resolve('artifacts/rahal/lib/rawEvidence/persistence');
for(const version of ['a29','a30']){
 const source=integratedWorkerSource29(root,version,pin),file=path.join(out,version+'-worker-current.ts');
 fs.writeFileSync(file,source);
 new vm.SourceTextModule(stripTypeScriptTypes(source,{mode:'strip'}),{identifier:file});
 if(source.includes('ATTACH DATABASE')||source.includes("c.scratch+'-shm'"))
   throw Error('LEGACY_WORKER_ROUTE');
 console.log('GENERATED_AND_PARSED_NOT_LINKED_OR_EXECUTED '+version);
}
"""
        run("changed-worker-construction-and-syntax",
            [NODE, "--experimental-vm-modules", "--input-type=module", "-e",
             worker_static, OUT, sha(BUILD / "catalogCombinedA28.node.so")],
            source_inputs + [NODE, SUPPORT, BUILD / "catalogCombinedA28.node.so"], node=True)
    # Compile (never run) both entry and final layout projections. Frozen v2
    # ABI equality includes actual compiler sizeof/offsetof, not just names.
    before = OUT / "entry-layout"
    with zipfile.ZipFile(OUT / "entry-source.zip") as z:
        for n in z.namelist():
            if n.startswith("artifacts/rahal/lib/rawEvidence/") and n.endswith((".c", ".h", ".ts", ".mjs")):
                f = before / n
                f.parent.mkdir(parents=True, exist_ok=True)
                f.write_bytes(z.read(n))
    layouts = {}
    for label, folder in (("entry", before / P.relative_to(ROOT)), ("final", P)):
        projection = BUILD / ("layout-" + label + ".c")
        projection.write_text(
            '#define main rahal_layout_only_main418\n#include "' +
            str(folder / "inspectionGuardianA27.node.c") + '"\n' +
            'unsigned char r418_layout_namespace[sizeof(R403NamespaceImage)];\n' +
            'unsigned char r418_layout_hash_offset[offsetof(R403NamespaceImage,sha)+1];\n' +
            'unsigned char r418_layout_object[sizeof(R40LocalObject)];\n' +
            'unsigned char r418_layout_legacy[sizeof(R416LegacyBootstrap)];\n' +
            'unsigned char r418_layout_reference[sizeof(R418ReferenceImage)];\n' +
            'unsigned char r418_layout_observation[sizeof(R418ObservationRecord)];\n' +
            '#ifdef R420_SHARED_OBJECTS\n' +
            'unsigned char r418_layout_legacy_reference[sizeof(R420LegacyReferenceImage)];\n' +
            '#else\nunsigned char r418_layout_legacy_reference[sizeof(R418ReferenceImage)];\n#endif\n')
        obj = BUILD / ("layout-" + label + ".o")
        run("layout-compile-" + label, flags + ["-c", projection, "-o", obj],
            closure(projection) | {OUT / "source-bindings.h"})
        symbols = run("layout-symbols-" + label, ["nm", "-S", obj], [obj]).decode()
        layouts[label] = {
            m.group(2): int(m.group(1), 16)
            for m in re.finditer(r"^[0-9a-f]+ ([0-9a-f]+) [A-Za-z] (r418_layout_\w+)$", symbols, re.M)
        }
        assert len(layouts[label]) == 7
    frozen = {k: v for k, v in layouts["entry"].items() if k != "r418_layout_reference"}
    assert all(layouts["final"][k] == v for k, v in frozen.items()), layouts
    result["v2LayoutCompilerEquality"] = frozen
    result["referenceSidebandSizeEvolution"] = {
        "entry": layouts["entry"]["r418_layout_reference"],
        "final": layouts["final"]["r418_layout_reference"],
        "retainedLegacy": layouts["final"]["r418_layout_legacy_reference"]}
    if OUT.parent.name == "p212-a421":
        static = ROOT / "scripts/p212/static-types-a421.mjs"
        run("changed-TypeScript-semantic", [NODE, static, OUT],
            source_inputs + [NODE, SUPPORT, OUT / "a30-worker-current.ts"], node=True)
        reconcile = ROOT / "scripts/p212/reconcile-resources-a421.py"
        run("historical-resource-reconciliation", ["python3", reconcile, OUT],
            [reconcile, OUT / "current-allocation-inventory.json",
             ROOT / "attached_assets/RAHAL_P2.12_A40.19_SOURCE_AND_CHANGE_PACKAGE_1795395051350.zip",
             ROOT / "generated-artifacts/p212-a420/continuation-1795396869778965904/RAHAL_P2.12_A40.20_SOURCE_AND_CHANGE_PACKAGE.zip"])
        # These executables exercise changed pure validation/query code.
        # They NEVER initialize an engine, open SQLite, run Guardian's main,
        # start an actor, create backing or install a resource authority.
        focused = ROOT / "scripts/p212/focused-a421.c"
        for label, extra in (("reader", []), ("guardian", ["-DR421_CHECK_GUARDIAN"])):
            target = BUILD / ("focused-" + label)
            run("compile-focused-source-" + label, flags + extra + [
                focused, "-o", target, "-ldl"], closure(focused) | {OUT / "source-bindings.h"})
            run("focused-source-regression-" + label, [target], [target])
        result["testsExecuted"] = True
        result["focusedSourceTestsExecuted"] = True
        result["SQLiteOpened"] = False
        result["runtimeQualified"] = False
    # Python syntax check uses compile(), not py_compile (no source-tree cache).
    for source in (Path(__file__), ROOT / "scripts/p212/package-a418.py",
                   ROOT / "scripts/p212/package-a419.py",
                   ROOT / "scripts/p212/package-a420.py", P / "inspectionRunA27.node.py"):
        if source.is_file():
            compile(source.read_bytes(), str(source), "exec")
    result["errors"] = None
except Exception as error:
    result["errors"] = str(error)
    raise
finally:
    for p, h in (
        (NODE, "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
        (SUPPORT, "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"),
    ):
        assert sha(p) == h
    save("build-results.json", result)
print(json.dumps(result))
