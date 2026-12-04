"""One changed-source build pass and new mechanism regressions only.
Not final mandatory acceptance. Explicit secret-free child environments.
No service, configuration, installation, migration, Git mutation or live DB."""
import datetime
import hashlib
import json
import os
import pathlib
import resource
import shutil
import subprocess
import sys
import tempfile
import time

ROOT=pathlib.Path(__file__).resolve().parents[2];os.chdir(ROOT)
OUT=ROOT/"generated-artifacts/p212-a40/build"
OUT.mkdir(exist_ok=False)
ENV={"PATH":os.environ["PATH"],"HOME":"/tmp","TMPDIR":"/tmp","GIT_OPTIONAL_LOCKS":"0"}
sha=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
def identity():
    return json.loads(subprocess.check_output(["node","--input-type=module","-e",
      "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
      env=ENV,text=True))
SOURCE=identity();records=[]
def limits():
    resource.setrlimit(resource.RLIMIT_CPU,(60,60))
    resource.setrlimit(resource.RLIMIT_FSIZE,(16777216,16777216))
    resource.setrlimit(resource.RLIMIT_NOFILE,(256,256))
    resource.setrlimit(resource.RLIMIT_CORE,(0,0))
def run(label,args,env=None,inputs=(),discover=False):
    args=list(map(str,args));paths={str(p) for p in inputs}
    paths.update(a for a in args if pathlib.Path(a).is_file())
    if discover:
        code,text=run(label+"-inputs",["cc",*[a for a in args if a.startswith(("-I","-D"))],
          "-M",next(a for a in args if a.endswith(".c"))])
        if code:return code,text
        paths.update(text.replace("\\\n"," ").split(":",1)[1].split())
    hashes={p:sha(p) for p in sorted(paths)}
    tool=shutil.which(args[0],path=ENV["PATH"]);start=time.monotonic()
    try:
        p=subprocess.run(args,env=env or ENV,capture_output=True,timeout=120,preexec_fn=limits)
        code,stdout,stderr=p.returncode,p.stdout,p.stderr
    except (subprocess.TimeoutExpired,OSError) as e:code,stdout,stderr=124,b"",str(e).encode()
    outputs={}
    for suffix,data in [("stdout",stdout),("stderr",stderr)]:
        path=OUT/(label+"."+suffix);path.write_bytes(data)
        outputs[suffix]={"path":str(path.relative_to(ROOT)),"sha256":sha(path)}
    dest=args[args.index("-o")+1] if "-o" in args else None
    records.append({"label":label,"command":args,"exitCode":code,"inputs":hashes,
      "inputsStable":all(sha(p)==h for p,h in hashes.items()),"sourceSHA256":SOURCE["sha256"],
      "tool":{"path":str(pathlib.Path(tool).resolve()),"sha256":sha(tool)} if tool else None,
      "environment":env or ENV,"started":datetime.datetime.now(datetime.timezone.utc).isoformat(),
      "elapsedSeconds":time.monotonic()-start,
      "artifact":{"path":dest,"sha256":sha(dest)} if dest and pathlib.Path(dest).is_file() else None,**outputs})
    print(label,code,flush=True)
    return code,stdout.decode(errors="replace")
native="artifacts/rahal/lib/rawEvidence/persistence/"
headers=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
node=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
support=pathlib.Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
pins=[(node,"0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
      (support,"39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]
PIN_RESULTS={}
def verify_pins(stage):
    rows=[]
    for i,(path,expected) in enumerate(pins):
        assert sha(path)==expected
        code,text=run(stage+"-hash-"+str(i),["sha256sum",path])
        assert code==0 and text.split()[0]==expected
        code,text=run(stage+"-elf-"+str(i),["readelf","-h",path]);assert code==0 and "ELF64" in text and "X86-64" in text.upper()
        rows.append({"path":str(path),"resolved":str(path.resolve()),"sha256":expected})
    PIN_RESULTS[stage]=rows
try:
    verify_pins("before")
    built={}
    for label,file,flags,dest in [
      ("guardian",native+"inspectionGuardianA27.node.c",[],OUT/"guardian"),
      ("tracer",native+"runtimeTraceA28.node.c",[],OUT/"tracer"),
      ("lease",native+"inspectionLeaseA27.node.c",["-shared","-fPIC","-I"+str(headers),"-ldl"],OUT/"lease.node"),
      ("runtime-actor",native+"runtimeActorA40.node.c",["-shared","-fPIC","-pthread","-I"+str(headers)],OUT/"runtime-actor.node"),
      ("source-policy","scripts/p212/policy-a40.c",[],OUT/"source-policy"),
      ("new-mechanisms","scripts/p212/mechanisms-a40.c",[],OUT/"new-mechanisms")]:
        code,_=run("build-"+label,["cc","-std=c11","-O2","-Wall","-Wextra","-Werror",*flags,file,"-o",dest],discover=True)
        built[label]=code==0
    if built["new-mechanisms"]:
        fixture=pathlib.Path(tempfile.mkdtemp(prefix="rahal-p212-a40-"))
        (OUT/"native-fixture.json").write_text(json.dumps({"path":str(fixture),"mode":oct(fixture.stat().st_mode),
          "dev":fixture.stat().st_dev,"ino":fixture.stat().st_ino,"retained":True})+"\n")
        run("new-mechanisms",[OUT/"new-mechanisms",fixture])
    if built["source-policy"]:
        fixture=pathlib.Path(tempfile.mkdtemp(prefix="rahal-p212-a40-"))
        (OUT/"policy-fixture.json").write_text(json.dumps({"path":str(fixture),"retained":True})+"\n")
        run("source-policy",[OUT/"source-policy",fixture])
    if built["runtime-actor"]:
        fixture=pathlib.Path(tempfile.mkdtemp(prefix="rahal-p212-a40-"))
        (fixture/"value.mjs").write_text("export const value=42;\n")
        (fixture/"unmanifested.mjs").write_text("throw Error('MUST_NOT_EXECUTE');\n")
        (fixture/"entry.mjs").write_text(
          "import{value}from'./value.mjs';if(value!==42)throw Error('VALUE');\n"
          "let refused=false;try{await import('./unmanifested.mjs')}catch(e){refused=e.message==='A40_SOURCE_UNMANIFESTED'}\n"
          "if(!refused)throw Error('UNMANIFESTED_EXECUTED');console.log(JSON.stringify({event:'a40-loader-fixture',value,unmanifestedRefused:refused,allWorkerCoverage:false}));\n")
        (OUT/"loader-fixture.json").write_text(json.dumps({"path":str(fixture),"mode":oct(fixture.stat().st_mode),
          "files":{p.name:sha(p) for p in fixture.iterdir()},"retained":True},indent=2)+"\n")
        env={**ENV,"LD_LIBRARY_PATH":str(support.parent),"RAHAL_A40_FIXTURE":str(fixture),
          "RAHAL_A40_ACTOR":str(OUT/"runtime-actor.node"),"RAHAL_A40_ACTOR_SHA256":sha(OUT/"runtime-actor.node")}
        run("new-node-loader",[node,"--import",str(ROOT/"scripts/p212/loader-a40.mjs"),fixture/"entry.mjs"],
          env=env,inputs=[*SOURCE["files"],*fixture.iterdir(),support])
    types=["pnpm","exec","tsc","--noEmit","--skipLibCheck","--strict","--target","ES2022",
      "--module","esnext","--moduleResolution","bundler","--allowImportingTsExtensions",
      "--esModuleInterop","--typeRoots","artifacts/rahal/node_modules/@types","--types","node","--lib","es2022",
      native+"runtimeClosureA28.node.ts",native+"runtimeEvidenceA40.node.ts"]
    run("changed-storage-types",types,inputs=[p for p in SOURCE["files"] if p.endswith(".ts")])
    run("diff-check",["git","diff","--check"])
    verify_pins("after")
finally:
    current=identity()
    result={"source":SOURCE,"sourceAfter":current,"sourceStable":current==SOURCE,
      "commands":records,"runtimePins":PIN_RESULTS,"allCommandsSucceeded":all(r["exitCode"]==0 for r in records),
      "mandatoryAcceptance":"NOT_RUN_SOURCE_INCOMPLETE","wholeEngineR3":"UNPROVED","fullLocalR5":"UNPROVED",
      "OUTER_PROVIDER_RESERVATION":"UNKNOWN","gates":{"U1":"CLOSED","U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED",
        "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacityStatus":"NOT_RESERVED","accounting.complete":False}}
    (OUT/"receipt.json").write_text(json.dumps(result,indent=2)+"\n")
