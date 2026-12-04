"""A417 changed-component build and focused checks. No service or DB startup."""
import datetime,hashlib,json,os,re,subprocess,sys,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=Path(sys.argv[1]).resolve()
assert OUT.parent==ROOT/"generated-artifacts/p212-a417" and (OUT/"entry.json").is_file()
P=ROOT/"artifacts/rahal/lib/rawEvidence/persistence";BUILD=OUT/"build";BUILD.mkdir(exist_ok=True)
SDK=ROOT/"generated-artifacts/p212-a34/sqlite-sdk"
NAPI=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
NODE=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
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
def run(name,cmd,inputs=(),native=False,fresh=False):
 cmd=list(map(str,cmd));inputs=sorted(set(map(Path,inputs)))
 ident={"name":name,"command":cmd,"inputs":{str(p):sha(p) for p in inputs},"native":native}
 for old in reversed([] if fresh else LOG):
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
 if result.returncode:raise RuntimeError(name+"\n"+result.stderr.decode(errors="replace")[-12000:])
 return result.stdout
def pins(label):
 result={}
 for p,h in [(NODE,"0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
  (SUPPORT,"39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]:
  assert sha(p)==h and run(label+"-hash-"+p.name,["sha256sum",p],fresh=True).split()[0].decode()==h
  result[str(p)]={"sha256":h,"resolved":str(p.resolve()),"ELF":run(label+"-ELF-"+p.name,["file","-L",p],fresh=True).decode()}
 return result
receipt={"U2":"OPEN","integratedAcceptanceRun":False,"productionStartup":False}
try:
 receipt["before"]=pins("before")
 for n,c in [("compiler",["cc","--version"]),("kernel",["uname","-a"])]:run(n,c)
 sourceInputs=[p for folder in [P.parent,ROOT/"scripts/p212"] for p in folder.rglob("*")
  if p.is_file() and p.suffix in (".ts",".mjs",".c",".h",".py") and
  not any(x in p.parts for x in ("node_modules","native-artifacts"))]
 sourceInputs += [ROOT/n for n in ["package.json","pnpm-lock.yaml","pnpm-workspace.yaml",
  "artifacts/rahal/package.json","artifacts/api-server/package.json",
  "scripts/post-merge.sh","scripts/post-merge.test.mjs"]]
 inventoryCode="""import fs from 'node:fs';import path from 'node:path';
 import {inventory402,bindingHeader402} from './scripts/p212/allocation-inventory-a402.mjs';
 const r=inventory402(),out=process.argv[1];
 if(r.errors.length)throw Error(JSON.stringify(r.errors));
 fs.writeFileSync(path.join(out,'current-allocation-inventory.json'),JSON.stringify(r,null,2)+'\\n');
 fs.writeFileSync(path.join(out,'source-bindings.h'),bindingHeader402(r)
 .replace('r402_source_bindings[]=', 'r402_source_bindings[] __attribute__((unused))=')
 .replace('r403_all_sources[]=', 'r403_all_sources[] __attribute__((unused))='));
 const owner=r.bindings.find(x=>x.id==='Owner');
 if(owner?.function!=='openStoreConnection29'||!owner.path.endsWith('/privateConnectionA29.node.ts'))
 throw Error('WRONG_PRODUCTION_OWNER_BINDING');
 console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length,owner,
 semanticReviewComplete:false,inventoryComplete:r.inventoryComplete}));
 """
 receipt["inventory"]=json.loads(run("current-source-discovery",
  [NODE,"--input-type=module","-e",inventoryCode,OUT],sourceInputs+[NODE,SUPPORT],True))
 flags=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-fstack-usage",
  "-mtls-dialect=gnu","-I",SDK,"-I",NAPI,
  '-DRAHAL_SOURCE_BINDING_HEADER="'+str(OUT/"source-bindings.h")+'"']
 for source,target,extra in [
  (P/"catalogReaderA28.node.c","reader.so",["-fPIC","-shared"]),
  (P/"catalogCombinedA28.node.c","combined.so",["-fPIC","-shared","-DRAHAL_A30_REGISTERED_CLEANUP"]),
  (P/"inspectionGuardianA27.node.c","guardian",[]),
  (ROOT/"scripts/p212/focused-a417.c","focused",[])]:
  run("compile-"+target,flags+extra+[source,"-o",BUILD/target,"-ldl"],
   closure(source)|{OUT/"source-bindings.h"})
  run("dynamic-"+target,["readelf","-d",BUILD/target],[BUILD/target])
 receipt["focused"]=json.loads(run("new-identity-transport",[BUILD/"focused",OUT],[BUILD/"focused"]))
 code="""const fs=require('node:fs');console.log(JSON.stringify({runtime:process.version,
 supportMaps:fs.readFileSync('/proc/self/maps','utf8').split('\\n').filter(x=>x.includes('libatomic.so'))}));"""
 receipt["runtime"]=json.loads(run("runtime-support-identity",[NODE,"-e",code],[NODE,SUPPORT],True))
 assert receipt["runtime"]["runtime"]=="v26.13.0" and receipt["runtime"]["supportMaps"]
 assert all(str(SUPPORT.resolve()) in line for line in receipt["runtime"]["supportMaps"])
 receipt["after"]=pins("after");assert receipt["before"]==receipt["after"]
 receipt["errors"]=None
except Exception as error:
 receipt["errors"]=str(error);raise
finally:save("build-results.json",receipt)
print(json.dumps({"result":"CHANGED_COMPONENTS_ONLY","commands":len(LOG),"U2":"OPEN"}))
