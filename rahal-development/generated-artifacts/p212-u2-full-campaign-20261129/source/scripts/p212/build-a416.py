"""Only changed A416 components. No Guardian launch or unit acceptance."""
import datetime,hashlib,json,os,re,subprocess,sys,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=Path(sys.argv[1]).resolve()
assert OUT.parent==ROOT/"generated-artifacts/p212-a416" and (OUT/"entry.json").is_file()
P=ROOT/"artifacts/rahal/lib/rawEvidence/persistence";BUILD=OUT/"build";BUILD.mkdir(exist_ok=True)
SDK=ROOT/"generated-artifacts/p212-a34/sqlite-sdk"
NODE=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
NAPI=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
SUPPORT=Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
ENV={"PATH":os.environ["PATH"],"HOME":str(ROOT),"LANG":"C","LC_ALL":"C"}
LOG=json.loads((OUT/"commands.json").read_text())
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(n,v):(OUT/n).write_text(json.dumps(v,indent=2)+"\n")
def closure(p,seen=None):
 seen=set() if seen is None else seen;p=Path(p).resolve()
 if p in seen:return seen
 seen.add(p)
 for name in re.findall(r'^\s*#\s*include\s*["<]([^">]+)[">]',p.read_text(),re.M):
  for folder in [p.parent,P,SDK,NAPI]:
   f=folder/name
   if f.is_file():closure(f,seen);break
 return seen
def run(name,cmd,inputs=(),native=False):
 cmd=list(map(str,cmd));inputs=sorted(set(map(Path,inputs)))
 ident={"name":name,"command":cmd,"inputs":{str(p):sha(p) for p in inputs},"native":native}
 # Reuse only an exact matching successful command and exact output bytes.
 for old in reversed(LOG):
  if all(old.get(k)==v for k,v in ident.items()) and old["exitCode"]==0 and all(
    (OUT/n).is_file() and sha(OUT/n)==h for n,h in old["outputs"].items()):
   return (OUT/old["stdout"]).read_bytes()
 env=dict(ENV)
 if native:env["LD_LIBRARY_PATH"]=str(SUPPORT.parent)
 start=datetime.datetime.now(datetime.timezone.utc).isoformat();clock=time.monotonic()
 result=subprocess.run(cmd,cwd=ROOT,env=env,capture_output=True,timeout=240)
 stem=f"cmd-{len(LOG)+1:03}-{name}"
 for ext,data in [("stdout",result.stdout),("stderr",result.stderr)]:(OUT/(stem+"."+ext)).write_bytes(data)
 outputs={stem+"."+ext:sha(OUT/(stem+"."+ext)) for ext in ("stdout","stderr")}
 if "-o" in cmd and result.returncode==0:
  target=Path(cmd[cmd.index("-o")+1]);outputs[str(target.relative_to(OUT))]=sha(target)
 row=dict(ident,exitCode=result.returncode,stdout=stem+".stdout",stderr=stem+".stderr",
  started=start,ended=datetime.datetime.now(datetime.timezone.utc).isoformat(),
  elapsedSeconds=time.monotonic()-clock,outputs=outputs)
 LOG.append(row);save("commands.json",LOG)
 if result.returncode:raise RuntimeError(name+"\n"+result.stderr.decode(errors="replace")[-10000:])
 return result.stdout
def pins(label):
 identity={}
 for p,h in [(NODE,"0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
  (SUPPORT,"39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]:
  assert sha(p)==h and run(label+"-sha-"+p.name,["sha256sum",p]).split()[0].decode()==h
  identity[str(p)]={"sha256":h,"resolved":str(p.resolve()),"ELF":run(label+"-elf-"+p.name,["file","-L",p]).decode()}
 return identity
receipt={"sourceComplete":False,"integratedAcceptanceRun":False,"unitClosed":False}
try:
 receipt["before"]=pins("before")
 for name,cmd in [("compiler",["cc","--version"]),("linker",["ld","--version"]),("kernel",["uname","-a"])]:
  run(name,cmd)
 run("process-kernel-cgroup",["python","-c",
  "from pathlib import Path;print(Path('/proc/self/status').read_text());print(Path('/proc/self/cgroup').read_text());print(Path('/proc/self/mountinfo').read_text())"])
 flags=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-fstack-usage",
  "-mtls-dialect=gnu","-I",SDK,"-I",NAPI]
 for source,target,extra in [
  (P/"catalogReaderA28.node.c","reader.so",["-fPIC","-shared"]),
  (P/"catalogCombinedA28.node.c","combined.so",["-fPIC","-shared","-DRAHAL_A30_REGISTERED_CLEANUP"]),
  (P/"inspectionGuardianA27.node.c","guardian",[]),
  (P/"inspectionOwnerA26.node.c","owner-support.node",["-fPIC","-shared"]),
  (ROOT/"scripts/p212/support-run-a416.c","support-run",[]),
  (ROOT/"scripts/p212/focused-a416.c","focused",[])]:
  run("compile-"+target,flags+extra+[source,"-o",BUILD/target,"-ldl"],closure(source))
  if target!="focused":run("needed-"+target,["readelf","-d",BUILD/target],[BUILD/target])
 trampoline=run("trampoline-disassembly",["objdump","-d","--disassemble=r416_clone_exec_raw",BUILD/"guardian"],
  [BUILD/"guardian"])
 assert b"syscall" in trampoline and not re.search(rb"\bcall[q]?\s",trampoline)
 receipt["focused"]=json.loads(run("changed-behavior",[BUILD/"focused",OUT],[BUILD/"focused"]))
 supportScript=ROOT/"scripts/p212/support-a416.mjs"
 receipt["ownerSupport"]=json.loads(run("sealed-owner-support",
  [BUILD/"support-run",NODE,supportScript,BUILD/"owner-support.node",sha(BUILD/"owner-support.node")],
  [BUILD/"support-run",BUILD/"owner-support.node",supportScript,P/"pinnedImageA415.node.ts",NODE,SUPPORT],True))
 # Reuse unchanged Host only if every retained native build input and output
 # is still exact. This is reuse evidence, not a repeat compile/test batch.
 prior=ROOT/"generated-artifacts/p212-a415/delivery-1795366507185859112"
 old=[r for r in json.loads((prior/"commands.json").read_text())
  if r["name"]=="compile-host.node" and r["exitCode"]==0][-1]
 assert all(Path(n).is_file() and sha(n)==h for n,h in old["inputs"].items())
 host=prior/"build/host.node"
 oldCache=json.loads((prior/"cache.json").read_text())
 matching=[r for r in oldCache.values() if r["name"]=="compile-host.node" and r["inputs"]==old["inputs"]]
 assert any(r["outputs"].get("build/host.node")==sha(host) for r in matching)
 receipt["retainedHost"]={"path":str(host),"sha256":sha(host),"sourceInputs":old["inputs"],
  "historicalCommandRecord":old,"historicalReceiptRoot":str(prior),
  "sourceUnchanged":True,"recompiled":False}
 save("native-image-contract.json",{"a415":{"nativeImages":{
  "host":{"path":str(host),"sha256":sha(host)},
  "extension":{"path":str(BUILD/"reader.so"),"sha256":sha(BUILD/"reader.so")},
  "ownerSupport":{"path":str(BUILD/"owner-support.node"),"sha256":sha(BUILD/"owner-support.node")}}},
  "scope":"THREE_IMAGES_ONLY_NOT_COMPLETE_STARTUP_RESOURCE_OR_CAPACITY_MANIFEST"})
 types=ROOT/"scripts/p212/types-a416.cjs"
 paths=[P/n for n in ["pinnedImageA415.node.ts","guardianAnchorA413.node.ts",
  "privateConnectionA29.node.ts","inspectionActualA27.node.ts"]]
 # Node --check does not strip TS in the frozen executable. Use the frozen
 # runtime's own stripTypeScriptTypes + actual V8 ESM parser, never main().
 parse="""const fs=require('node:fs'),m=require('node:module'),vm=require('node:vm');
 const text=m.stripTypeScriptTypes(fs.readFileSync(process.argv[1],'utf8'),{mode:'strip'});
 new vm.SourceTextModule(text,{identifier:process.argv[1]});
 console.log(JSON.stringify({parsed:true,executed:false,format:'ESM',runtime:process.version}));"""
 for path in paths:
  run("native-syntax-"+path.name,[NODE,"--experimental-vm-modules","-e",parse,path],[path,NODE,SUPPORT],True)
 receipt["types"]=json.loads(run("changed-types",[NODE,types],
  paths+[types,ROOT/"node_modules/typescript/lib/typescript.js",NODE,SUPPORT],True))
 code="""const s=require('node:sqlite');if(s.DatabaseSync!==s.Database)throw Error('alias mismatch');
 console.log(JSON.stringify({runtime:process.version,aliasSame:s.DatabaseSync===s.Database,
 fileDatabasesOpened:0,supportMaps:require('node:fs').readFileSync('/proc/self/maps','utf8').split('\\n').filter(l=>l.includes('libatomic.so'))}));"""
 receipt["alias"]=json.loads(run("runtime-alias",[NODE,"-e",code],[NODE,SUPPORT],True))
 # Isolate Node's native .ts module detection, not a replacement application.
 module=OUT/"module-format.ts"
 module.write_text("import assert from 'node:assert/strict';assert.equal(typeof import.meta.url,'string');console.log(JSON.stringify({module:'ESM',nativeTypeStripping:true}));\n")
 receipt["moduleFormat"]=json.loads(run("native-module-format",[NODE,"--experimental-strip-types",module],[module,NODE,SUPPORT],True))
 receipt["after"]=pins("after");assert receipt["before"]==receipt["after"]
 receipt["errors"]=None
except Exception as error:
 receipt["errors"]=str(error);raise
finally:save("build-results.json",receipt)
print(json.dumps({"result":"CHANGED_COMPONENTS_ONLY","commands":len(LOG),"U2":"OPEN"}))
