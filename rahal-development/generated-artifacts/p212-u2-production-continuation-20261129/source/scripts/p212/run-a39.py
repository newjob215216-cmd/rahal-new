"""Changed-source verification only. No old capability/acceptance reruns.
Every child gets a secret-free explicit environment; fixtures are disposable
and isolated. No service, live DB, network or configuration operation.
"""
import datetime
import hashlib
import json
import os
import pathlib
import re
import resource
import shutil
import subprocess
import sys
import tempfile
import time

ROOT=pathlib.Path(__file__).resolve().parents[2]
os.chdir(ROOT)
name=sys.argv[1] if len(sys.argv) in [2,3] else ""
assert re.fullmatch(r"round-[a-z0-9-]+",name)
OUT=ROOT/"generated-artifacts/p212-a39"/name
OUT.mkdir(exist_ok=False)
ENV={"PATH":os.environ["PATH"],"HOME":"/tmp","TMPDIR":"/tmp","GIT_OPTIONAL_LOCKS":"0"}
sha=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
def identity():
    return json.loads(subprocess.check_output(["node","--input-type=module","-e",
        "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
        env=ENV,text=True))
SOURCE=identity()
records=[]
previous=None
if len(sys.argv)==3:
    assert re.fullmatch(r"round-[a-z0-9-]+",sys.argv[2])
    previous=json.loads((OUT.parent/sys.argv[2]/"receipt.json").read_text())
def limits():
    resource.setrlimit(resource.RLIMIT_CPU,(60,60))
    resource.setrlimit(resource.RLIMIT_FSIZE,(16777216,16777216))
    resource.setrlimit(resource.RLIMIT_NOFILE,(256,256))
    resource.setrlimit(resource.RLIMIT_CORE,(0,0))
def run(label,args,env=None,expected=(0,),discover=True):
    args=[str(a) for a in args]
    inputs={a for a in args if pathlib.Path(a).is_file()}
    if discover and args[0]=="cc":
        cfile=next(a for a in args if a.endswith(".c"))
        code,text=run(label+"-inputs",["cc",*[a for a in args if a.startswith(("-I","-D"))],"-M",cfile],discover=False)
        if code:return code,text
        inputs.update(text.replace("\\\n"," ").split(":",1)[1].split())
    hashes={p:sha(p) for p in sorted(inputs)}
    tool=shutil.which(args[0],path=ENV["PATH"])
    if previous and args[0]!="sha256sum" and label not in ["diff-check"]:
        old=next((r for r in previous["commands"] if r["label"]==label),None)
        olddir=str(OUT.parent/sys.argv[2])
        normalized=lambda values:[s.replace(olddir,str(OUT)) for s in values]
        if old and old["asExpected"] and normalized(old["command"])==args and old["tool"] and tool and \
            old["tool"]["sha256"]==sha(tool) and old["environment"]==(env or ENV) and \
            all(pathlib.Path(p).is_file() and sha(p)==h for p,h in old["inputs"].items()) and \
            (not old["artifact"] or sha(old["artifact"]["path"])==old["artifact"]["sha256"]):
            reused=dict(old);reused["reusedExactInputsFrom"]=str(OUT.parent/sys.argv[2]/"receipt.json")
            if old["artifact"]:
                dest=args[args.index("-o")+1];shutil.copy2(old["artifact"]["path"],dest)
                reused["artifact"]={"path":dest,"sha256":sha(dest)}
            records.append(reused)
            for suffix in ["stdout","stderr"]:shutil.copyfile(old[suffix]["path"],OUT/(label+"."+suffix))
            print(label,"RETAINED_UNCHANGED_INPUTS",flush=True)
            return old["exitCode"],pathlib.Path(old["stdout"]["path"]).read_text()
    if args[0]=="pnpm" or (args[0]==str(node) and any(a.endswith(".ts") for a in args)):
        hashes.update({p:h for p,h in SOURCE["files"].items() if p.endswith(".ts")})
    start=time.monotonic()
    try:
        p=subprocess.run(args,env=env or ENV,capture_output=True,timeout=120,preexec_fn=limits)
        code,stdout,stderr=p.returncode,p.stdout,p.stderr
    except (OSError,subprocess.TimeoutExpired) as e:
        code,stdout,stderr=124,b"",str(e).encode()
    paths={}
    for suffix,data in [("stdout",stdout),("stderr",stderr)]:
        target=OUT/(label+"."+suffix);target.write_bytes(data)
        paths[suffix]={"path":str(target.relative_to(ROOT)),"sha256":sha(target)}
    output=args[args.index("-o")+1] if "-o" in args else None
    records.append({"label":label,"command":args,"sourceSHA256":SOURCE["sha256"],
        "timestamp":datetime.datetime.now(datetime.timezone.utc).isoformat(),"elapsedSeconds":time.monotonic()-start,
        "exitCode":code,"asExpected":code in expected,"expected":list(expected),"inputs":hashes,
        "inputsStable":all(sha(p)==h for p,h in hashes.items()),
        "tool":{"path":str(pathlib.Path(tool).resolve()),"sha256":sha(tool)} if tool else None,
        "environment":env or ENV,"cwd":str(ROOT),"limits":{"cpuSeconds":60,"fileBytes":16777216,"fd":256,
            "wholeEngineMemoryEnforced":False},
        "artifact":{"path":output,"sha256":sha(output)} if output and pathlib.Path(output).exists() else None,**paths})
    print(label,code,flush=True)
    return code,stdout.decode(errors="replace")
def fixture(label):
    p=pathlib.Path(tempfile.mkdtemp(prefix="rahal-p212-a39-"))
    (OUT/(label+"-fixture.json")).write_text(json.dumps({"path":str(p),"dev":p.stat().st_dev,"ino":p.stat().st_ino,
        "mode":oct(p.stat().st_mode),"retained":True,"liveDatabase":False},indent=2)+"\n")
    return p
node=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
support=pathlib.Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
runtime={}
def pins(stage):
    runtime[stage]=[]
    for i,(p,h) in enumerate([(node,"0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
        (support,"39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]):
        code,out=run(stage+"-pin-"+str(i),["sha256sum",p])
        assert code==0 and sha(p)==h==out.split()[0]
        assert p.read_bytes()[:4]==b"\x7fELF"
        runtime[stage].append({"path":str(p),"resolved":str(p.resolve()),"sha256":h,"twoMethods":True})
    assert support.resolve().name=="libatomic.so.1.2.0"
try:
    pins("before")
    for label,p in [("node",node),("support",support.resolve())]:run(label+"-elf",["readelf","-h","-n",p])
    native="artifacts/rahal/lib/rawEvidence/persistence/"
    flags=["-std=c11","-O2","-Wall","-Wextra","-Werror"]
    headers="generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
    specs=[
        ("guardian",native+"inspectionGuardianA27.node.c",["-ldl"]),
        ("tracer",native+"runtimeTraceA28.node.c",[]),
        ("lease",native+"inspectionLeaseA27.node.c",["-fPIC","-shared","-I"+headers,"-ldl","-pthread"]),
        ("catalog-reader",native+"catalogReaderA28.node.c",["-fPIC","-shared","-Igenerated-artifacts/p212-a34/sqlite-sdk"]),
        ("reader-limits","scripts/p212/reader-limits-a38.c",["-fPIC","-shared","-Igenerated-artifacts/p212-a34/sqlite-sdk"]),
        ("resources","scripts/p212/resources-a39.c",[]),
        ("transport","scripts/p212/transport-a39.c",[]),
        ("guardian-refusal","scripts/p212/guardian-refusal-a39.c",["-ldl"])]
    built={}
    for label,source,extra in specs:
        suffix=".so" if label in ["catalog-reader","reader-limits"] else ".node" if label=="lease" else ""
        target=OUT/(label+suffix)
        code,_=run(label+"-build",["cc",*flags,source,*extra,"-o",target]);built[label]=not code
        if not code and suffix:target.chmod(0o444)
    for label in ["resources","guardian-refusal"]:
        if built[label]:run(label+"-check",[OUT/label,fixture(label)])
    if built["transport"]:
        for mode in range(4):run("transport-"+str(mode),[OUT/"transport",str(mode)],expected=(0,) if mode in [0,2] else (-9,91))
    types=["pnpm","exec","tsc","--strict","--noEmit","--allowImportingTsExtensions","--moduleResolution","bundler",
        "--module","esnext","--target","es2022","--skipLibCheck","--esModuleInterop","--typeRoots",
        "artifacts/rahal/node_modules/@types","--types","node","--lib","es2022",
        native+"storeOwnership.node.ts","scripts/p212/receipt-catalog-a39.ts"]
    code,_=run("storage-types",types)
    if not code and all(built[k] for k in ["catalog-reader","reader-limits","transport"]):
        env={**ENV,"LD_LIBRARY_PATH":str(support.parent),"RAHAL_P212_TEST_ROOT":str(fixture("catalog")),
            "RAHAL_P212_READER_PATH":str(OUT/"catalog-reader.so"),"RAHAL_P212_READER_SHA256":sha(OUT/"catalog-reader.so"),
            "RAHAL_P212_LIMITS_PATH":str(OUT/"reader-limits.so"),"RAHAL_P212_LIMITS_SHA256":sha(OUT/"reader-limits.so"),
            "RAHAL_P212_TRANSPORT_RECEIPT":str((OUT/"transport-0.stdout").relative_to(ROOT))}
        run("new-receipt-catalog-check",[node,"--experimental-strip-types","scripts/p212/receipt-catalog-a39.ts"],env=env)
    run("diff-check",["git","diff","--check"])
    pins("after")
finally:
    for meta in OUT.glob("*-fixture.json"):
        f=json.loads(meta.read_text());p=pathlib.Path(f["path"]);dest=OUT/(meta.stem+"-contents")
        assert p.is_dir() and p.stat().st_dev==f["dev"] and p.stat().st_ino==f["ino"]
        dest.mkdir()
        for child in p.iterdir():
            assert child.is_file() and not child.is_symlink()
            shutil.copyfile(child,dest/child.name)
    receipt={"source":SOURCE,"sourceStable":identity()==SOURCE,"commands":records,"runtime":runtime,
        "focusedCommandsAsExpected":all(r["asExpected"] and r["inputsStable"] for r in records),
        "mandatoryUnitAcceptance":"NOT_RUN_SOURCE_INCOMPLETE","U1":"CLOSED","U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED"}
    (OUT/"receipt.json").write_text(json.dumps(receipt,indent=2)+"\n")
    print(json.dumps({k:v for k,v in receipt.items() if k not in ["source","commands","runtime"]},indent=2))
