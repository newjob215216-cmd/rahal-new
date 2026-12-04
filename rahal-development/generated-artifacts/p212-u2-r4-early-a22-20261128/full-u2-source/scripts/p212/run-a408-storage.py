"""Only the second A40.8 native storage/pinned-root batch. Retain earlier VFS
checks when their exact source closure is unchanged. No unit acceptance."""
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
OUT = ROOT / "generated-artifacts/p212-a408" / ("storage-" + str(time.time_ns()))
NODE = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
SUPPORT = Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
ENV = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C",
       "GIT_OPTIONAL_LOCKS": "0", "GIT_PAGER": "cat", "TERM": "dumb"}
NENV = {**ENV, "LD_LIBRARY_PATH": str(SUPPORT.parent)}
OUT.mkdir(parents=True, exist_ok=False)
commands, pins = [], []
source = after = error = None
def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, env=ENV, text=True).strip()
def run(name, args, env=ENV, marker=None):
    p = subprocess.run(list(map(str,args)), cwd=ROOT, env=env, capture_output=True, timeout=180)
    log = OUT / (name + ".log")
    log.write_bytes(p.stdout + p.stderr)
    found = marker is None or marker in p.stdout.decode(errors="replace")
    commands.append({"name": name, "command": list(map(str,args)), "exitCode": p.returncode,
                     "requiredMarkerFound": found, "log": str(log.relative_to(ROOT)), "logSHA256": sha(log)})
    print(name, p.returncode, (p.stdout+p.stderr).decode(errors="replace")[-2200:], flush=True)
    if p.returncode or not found:
        raise RuntimeError(name + "_FAILED")
def identity():
    return json.loads(subprocess.check_output([str(NODE),"--input-type=module","-e",
        "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
        cwd=ROOT,env=NENV,text=True))
def verify(phase):
    for p, expected in [(NODE,"0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
                        (SUPPORT,"39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]:
        two=subprocess.check_output(["sha256sum",str(p)],env=ENV,text=True).split()[0]
        elf=subprocess.check_output(["readelf","-h",str(p)],env=ENV,text=True)
        assert sha(p)==two==expected and "ELF64" in elf and "Advanced Micro Devices X86-64" in elf
        pins.append({"phase":phase,"path":str(p),"resolved":str(p.resolve()),"sha256":two,"elf":elf})
head, branch = git("rev-parse","HEAD"),git("branch","--show-current")
retained = None
try:
    verify("before");source=identity()
    old_path=ROOT/"generated-artifacts/p212-a408/focused-1795328373808921439/receipt.json"
    old=json.loads(old_path.read_text())
    assert old["error"] is None and old["sourceStable"] and head==old["head"] and branch==old["branch"]
    closure=["guardianVfsA405.node.h","vfsAuthorityA408.node.h"]
    closure=[str((P/n).relative_to(ROOT)) for n in closure]+[
        "scripts/p212/vfs-engine-a407.c","scripts/p212/vfs-engine-a408.mjs",
        "scripts/p212/vfs-regression-a407.c","scripts/p212/vfs-lifecycle-a408.c"]
    assert all(source["files"][n]==old["source"]["files"][n] for n in closure)
    for c in old["commands"]:
        assert c["exitCode"]==0 and c["requiredMarkerFound"] and sha(ROOT/c["log"])==c["logSHA256"]
    retained={"receipt":str(old_path.relative_to(ROOT)),"sha256":sha(old_path),
              "unchangedVfsSourceClosure":closure,"scope":"retained focused WAL/lifecycle checks only"}
    with zipfile.ZipFile(OUT/"exact-source-inputs.zip","x",zipfile.ZIP_DEFLATED) as z:
        for n,h in source["files"].items():
            assert sha(ROOT/n)==h
            z.write(ROOT/n,n)
    binding=OUT/"source-bindings.h"
    run("current-source-binding",[NODE,"--input-type=module","-e",
        "import{inventory402,bindingHeader402}from'./scripts/p212/allocation-inventory-a402.mjs';"
        "import{writeFileSync}from'node:fs';const i=inventory402();"
        f"writeFileSync({json.dumps(str(binding))},bindingHeader402(i),{{flag:'wx'}});"
        f"writeFileSync({json.dumps(str(OUT/'inventory.json'))},JSON.stringify(i,null,2),{{flag:'wx'}});"
        "console.log(JSON.stringify({scanned:i.sites.length,semanticReviewComplete:false}))"],NENV)
    cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-fstack-usage",
        '-DRAHAL_SOURCE_BINDING_HEADER="'+str(binding)+'"']
    fixture=OUT/"native-slot-fixture";fixture.mkdir(mode=0o700)
    run("build-native-slot-regression",cc+['-DRAHAL_A408_TEST_ROOT="'+str(fixture)+'"',
        "scripts/p212/storage-slots-a408.c","-o",OUT/"slots"])
    run("native-slot-regression",[OUT/"slots"],marker='"unreleasedChargesRetained":true')
    path=OUT/"path-fixture";path.mkdir(mode=0o700)
    run("build-changed-path-regression",cc+['-DRAHAL_A408_TEST_ROOT="'+str(path)+'"',
        "scripts/p212/path-identity-a408.c","-o",OUT/"paths"])
    run("changed-path-regression",[OUT/"paths"],marker='"cases":7')
    run("build-current-guardian",cc+["-pthread",P/"inspectionGuardianA27.node.c","-o",OUT/"guardian"])
    run("changed-manifest-builder-syntax",[NODE,"--check",P/"inspectionBuildA27.node.mjs"],NENV)
    run("diff-check",["git","diff","--check"])
except Exception as ex:
    error=repr(ex)
finally:
    try:
        verify("after");after=identity()
        assert git("rev-parse","HEAD")==head and git("branch","--show-current")==branch
        assert not git("diff","--cached","--name-only")
    except Exception as ex:
        error=(error or "")+";AFTER:"+repr(ex)
    receipt={"head":head,"branch":branch,"source":source,"sourceAfter":after,
             "sourceStable":source is not None and source==after,"commands":commands,
             "retained":retained,"runtimePins":pins,"error":error,
             "providerAuthority":"UNKNOWN","localMetadataAuthority":"UNKNOWN",
             "productionDynamicCallerCoverage":False,"mandatoryIntegratedAcceptance":"NOT RUN: U2 incomplete",
             "gates":{"U1":"UNIT CLOSED","U2":"OPEN","U3":"NOT ACTIVATED","U4":"NOT ACTIVATED",
                      "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED",
                      "capacityStatus":"NOT_RESERVED","accounting.complete":False}}
    (OUT/"receipt.json").write_text(json.dumps(receipt,indent=2)+"\n")
    print(json.dumps({"output":str(OUT.relative_to(ROOT)),"error":error,"sourceStable":receipt["sourceStable"]}))
if error or not receipt["sourceStable"]:
    sys.exit(1)
