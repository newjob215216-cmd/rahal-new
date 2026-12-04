"""Changed-path builds only; no service startup or unit acceptance.
All subprocess output is retained. Valid unchanged successful commands are
reused only with exact command/input hashes, not blindly rerun.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[2]
OUT=Path(sys.argv[1]).resolve()
assert OUT.parent==ROOT/"generated-artifacts/p212-a413"
ENTRY=json.loads((OUT/"entry.json").read_text())
BUILD=OUT/"build";BUILD.mkdir(exist_ok=True)
P=ROOT/"artifacts/rahal/lib/rawEvidence/persistence"
SDK=ROOT/"generated-artifacts/p212-a34/sqlite-sdk"
NODE=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
SUPPORT=Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
ENV={"PATH":os.environ["PATH"],"HOME":str(ROOT),"LANG":"C","LC_ALL":"C"}
logfile=OUT/"build-commands.json"
LOG=json.loads(logfile.read_text()) if logfile.exists() else []
CACHE=json.loads((OUT/"successful-commands.json").read_text()) if (OUT/"successful-commands.json").exists() else {}

def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def save(name,value):
    (OUT/name).write_text(json.dumps(value,indent=2)+"\n")

def run(name,args,inputs=(),native=False,cache=False):
    args=list(map(str,args))
    identity={"command":args,"inputs":{str(p):sha(p) for p in sorted(set(map(Path,inputs)))},
              "native":native}
    key=hashlib.sha256(json.dumps(identity,sort_keys=True).encode()).hexdigest()
    if cache and key in CACHE:
        old=CACHE[key]
        if all((OUT/k).is_file() and sha(OUT/k)==v for k,v in old["outputs"].items()):
            return (OUT/old["stdout"]).read_bytes()
    env=dict(ENV)
    if native:env["LD_LIBRARY_PATH"]=str(SUPPORT.parent)
    done=subprocess.run(args,cwd=ROOT,env=env,capture_output=True,timeout=120)
    stem=f"build-{len(LOG)+1:03}-{name}"
    (OUT/(stem+".stdout")).write_bytes(done.stdout)
    (OUT/(stem+".stderr")).write_bytes(done.stderr)
    item=dict(identity,name=name,exitCode=done.returncode,stdout=stem+".stdout",stderr=stem+".stderr",
              stdoutSHA256=sha(OUT/(stem+".stdout")),stderrSHA256=sha(OUT/(stem+".stderr")))
    LOG.append(item);save("build-commands.json",LOG)
    if done.returncode:
        raise RuntimeError(name+": "+done.stderr.decode(errors="replace")[-5000:])
    outputs={stem+".stdout":sha(OUT/(stem+".stdout")),stem+".stderr":sha(OUT/(stem+".stderr"))}
    if "-o" in args:
        target=Path(args[args.index("-o")+1]);outputs[str(target.relative_to(OUT))]=sha(target)
    CACHE[key]=dict(item,outputs=outputs)
    save("successful-commands.json",CACHE)
    return done.stdout

def closure(path,seen=None):
    seen=set() if seen is None else seen
    path=Path(path)
    if path in seen:return seen
    seen.add(path)
    for name in re.findall(r'^\s*#\s*include\s*["<]([^">]+)[">]',path.read_text(),re.M):
        for folder in (path.parent,P,SDK):
            target=folder/name
            if target.is_file():
                closure(target,seen);break
    return seen

def pins(label):
    result={}
    for p,expected in [(NODE,"0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
                       (SUPPORT,"39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]:
        assert sha(p)==expected
        assert run(label+"-hash-"+p.name,["sha256sum",p]).split()[0].decode()==expected
        elf=run(label+"-elf-"+p.name,["file","-L",p]).decode()
        assert "ELF 64-bit" in elf
        result[str(p)]={"resolved":str(p.resolve()),"sha256":expected,"ELF":elf}
    return result

receipt={"SOURCE_COMPLETE":False,"UNIT_CLOSED":False,"integratedAcceptanceRun":False}
try:
    receipt["runtimeBefore"]=pins("before")
    flags=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-fstack-usage","-mtls-dialect=gnu","-I",SDK]
    run("compiler",["cc","--version"])
    run("linker",["ld","--version"])
    run("kernel",["uname","-a"])
    for source,target in [("catalogReaderA28.node.c","reader.so"),("catalogCombinedA28.node.c","combined.so"),
                          ("inspectionGuardianA27.node.c","guardian")]:
        extra=["-DRAHAL_A30_REGISTERED_CLEANUP","-fPIC","-shared"] if target.endswith(".so") else []
        args=flags+extra+[P/source,"-o",BUILD/target,"-ldl"]
        run("compile-"+target,args,closure(P/source),cache=True)
    run("reader-needed",["readelf","-d",BUILD/"reader.so"],[BUILD/"reader.so"],cache=True)
    run("native-sizes",["size",BUILD/"reader.so",BUILD/"combined.so",BUILD/"guardian"],
        [BUILD/"reader.so",BUILD/"combined.so",BUILD/"guardian"],cache=True)
    ts=[ROOT/k for k in ["artifacts/rahal/lib/rawEvidence/persistence/guardianSqliteUriA413.node.ts",
       "artifacts/rahal/lib/rawEvidence/persistence/guardianAnchorA413.node.ts",
       "artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts",
       "artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts",
       "artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts"]]
    run("typescript-syntax",[NODE,"-e","""
const ts=require('./node_modules/typescript'),fs=require('node:fs');
let failed=false;
for(const file of process.argv.slice(1)){
 const r=ts.transpileModule(fs.readFileSync(file,'utf8'),{
  fileName:file,reportDiagnostics:true,
  compilerOptions:{target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext}
 });
 const errors=(r.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error);
 for(const d of errors)console.error(file,ts.flattenDiagnosticMessageText(d.messageText,'\\n'));
 failed||=errors.length>0;
 console.log(JSON.stringify({file,syntaxErrors:errors.length,compiler:ts.version,types:'NOT_CHECKED'}));
}
if(failed)process.exitCode=1;
"""]+ts,ts+[NODE,SUPPORT,ROOT/"node_modules/typescript/lib/typescript.js"],native=True,cache=True)
    test=ROOT/"scripts/p212/guardian-route-a413.mjs"
    output=run("changed-routing",[NODE,"--experimental-strip-types",test,BUILD/"reader.so"],
        ts+[test,BUILD/"reader.so",NODE,SUPPORT],native=True,cache=True)
    receipt["targeted"]=json.loads(output)
    receipt["runtimeAfter"]=pins("after")
    assert receipt["runtimeBefore"]==receipt["runtimeAfter"]
    receipt.update(BUILD_VERIFIED="CHANGED_NATIVE_TRANSLATION_UNITS",
                   TEST_VERIFIED="URI_AND_REAL_MISSING_TRANSPORT_ANCHOR_REFUSAL_ONLY",
                   errors=None)
except Exception as error:
    receipt["errors"]=str(error)
    raise
finally:
    save("build-results.json",receipt)
print(json.dumps({"receipt":str((OUT/"build-results.json").relative_to(ROOT)),
                  "commands":len(LOG),"status":receipt.get("errors")}))
