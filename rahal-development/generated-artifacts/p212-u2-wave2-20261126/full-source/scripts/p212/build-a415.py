"""Changed-source qualification only. Never launches Guardian/API/acceptance."""
import hashlib,json,os,re,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
OUT=Path(sys.argv[1]).resolve()
assert OUT.parent==ROOT/"generated-artifacts/p212-a415"
P=ROOT/"artifacts/rahal/lib/rawEvidence/persistence"
SDK=ROOT/"generated-artifacts/p212-a34/sqlite-sdk"
NODE=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
NAPI=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
SUPPORT=Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
BUILD=OUT/"build";BUILD.mkdir(exist_ok=True)
ENV={"PATH":os.environ["PATH"],"HOME":str(ROOT),"LANG":"C","LC_ALL":"C"}
LOG=json.loads((OUT/"commands.json").read_text()) if (OUT/"commands.json").exists() else []
CACHE=json.loads((OUT/"cache.json").read_text()) if (OUT/"cache.json").exists() else {}
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(n,v):(OUT/n).write_text(json.dumps(v,indent=2)+"\n")
def closure(p,seen=None):
 seen=set() if seen is None else seen;p=Path(p).resolve()
 if p in seen:return seen
 seen.add(p)
 for n in re.findall(r'^\s*#\s*include\s*["<]([^">]+)[">]',p.read_text(),re.M):
  for folder in [p.parent,P,SDK,NAPI]:
   f=folder/n
   if f.is_file():closure(f,seen);break
 return seen
def run(name,cmd,inputs=(),native=False,cache=False):
 cmd=list(map(str,cmd));identity={"name":name,"command":cmd,
  "inputs":{str(p):sha(p) for p in sorted(set(map(Path,inputs)))}, "native":native}
 key=hashlib.sha256(json.dumps(identity,sort_keys=True).encode()).hexdigest()
 if cache and key in CACHE:
  old=CACHE[key]
  if all((OUT/k).is_file() and sha(OUT/k)==v for k,v in old["outputs"].items()):
   return (OUT/old["stdout"]).read_bytes()
 env=dict(ENV)
 if native:env["LD_LIBRARY_PATH"]=str(SUPPORT.parent)
 r=subprocess.run(cmd,cwd=ROOT,env=env,capture_output=True,timeout=180)
 stem=f"cmd-{len(LOG)+1:03}-{name}"
 (OUT/(stem+".stdout")).write_bytes(r.stdout);(OUT/(stem+".stderr")).write_bytes(r.stderr)
 record=dict(identity,exitCode=r.returncode,stdout=stem+".stdout",stderr=stem+".stderr")
 LOG.append(record);save("commands.json",LOG)
 if r.returncode:raise RuntimeError(name+": "+r.stderr.decode(errors="replace")[-7000:])
 outputs={stem+".stdout":sha(OUT/(stem+".stdout")),stem+".stderr":sha(OUT/(stem+".stderr"))}
 if "-o" in cmd:
  target=Path(cmd[cmd.index("-o")+1]);outputs[str(target.relative_to(OUT))]=sha(target)
 CACHE[key]=dict(record,outputs=outputs);save("cache.json",CACHE)
 return r.stdout
def pins(label):
 out={}
 for p,h in [(NODE,"0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
             (SUPPORT,"39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]:
  assert sha(p)==h
  assert run(label+"-sha-"+p.name,["sha256sum",p]).split()[0].decode()==h
  out[str(p)]={"sha256":h,"resolved":str(p.resolve()),
   "ELF":run(label+"-elf-"+p.name,["file","-L",p]).decode()}
 return out
receipt={"SOURCE_COMPLETE":False,"UNIT_CLOSED":False,"acceptanceRun":False}
try:
 receipt["before"]=pins("before")
 for name,cmd in [("compiler",["cc","--version"]),("linker",["ld","--version"]),
   ("kernel",["uname","-a"]),("libc",["ldd","--version"])]:run(name,cmd)
 flags=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-fstack-usage",
        "-mtls-dialect=gnu","-I",SDK,"-I",NAPI]
 for source,target,extra in [
  (P/"catalogReaderA28.node.c","reader.so",["-fPIC","-shared"]),
  (P/"catalogCombinedA28.node.c","combined.so",["-fPIC","-shared","-DRAHAL_A30_REGISTERED_CLEANUP"]),
  (P/"connectionHostA29.node.c","host.node",["-fPIC","-shared"]),
  (P/"inspectionGuardianA27.node.c","guardian",[]),
  (ROOT/"scripts/p212/wire-a415.c","wire",[]),
  (ROOT/"scripts/p212/sealed-run-a415.c","sealed-run",[])]:
  run("compile-"+target,flags+extra+[source,"-o",BUILD/target,"-ldl"],closure(source),cache=True)
 for target in ["reader.so","combined.so","host.node","guardian"]:
  output=run("needed-"+target,["readelf","-d",BUILD/target],[BUILD/target],cache=True)
  assert b"libsqlite" not in output.lower()
 images={"host":{"path":str(BUILD/"host.node"),"sha256":sha(BUILD/"host.node")},
         "extension":{"path":str(BUILD/"reader.so"),"sha256":sha(BUILD/"reader.so")}}
 save("native-image-contract.json",{"a415":{"nativeImages":images},
  "scope":"IMAGE_PAIR_ONLY_NOT_A_RUNTIME_OR_CAPACITY_MANIFEST","productionAuthority":False})
 symbols=run("supplier",["readelf","-Ws",BUILD/"reader.so"],[BUILD/"reader.so"],cache=True)
 assert any(b"rahal_guardian_transport_bind413" in line and b"UND" not in line and b"WEAK" not in line
            for line in symbols.splitlines())
 receipt["wire"]=json.loads(run("wire",[BUILD/"wire"],[BUILD/"wire"],cache=True))
 paths=[P/"pinnedImageA415.node.ts",P/"guardianAnchorA413.node.ts",P/"privateConnectionA29.node.ts",
        P/"inspectionActualA27.node.ts"]
 syntax="""const ts=require('./node_modules/typescript'),fs=require('node:fs');let bad=false;
for(const p of process.argv.slice(1)){const r=ts.transpileModule(fs.readFileSync(p,'utf8'),{
 fileName:p,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext}});
 const errors=(r.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error);
 for(const d of errors)console.error(ts.flattenDiagnosticMessageText(d.messageText,'\\n'));
 console.log(JSON.stringify({file:p,syntaxErrors:errors.length,types:'NOT_CHECKED'}));bad||=errors.length>0;
}if(bad)process.exitCode=1;"""
 run("typescript-syntax",[NODE,"-e",syntax]+paths,
     paths+[NODE,SUPPORT,ROOT/"node_modules/typescript/lib/typescript.js"],native=True,cache=True)
 receipt["types"]=json.loads(run("changed-types",[NODE,ROOT/"scripts/p212/types-a415.cjs",OUT/"entry.json"],
  paths+[ROOT/"scripts/p212/types-a415.cjs",OUT/"entry.json",
  ROOT/"node_modules/typescript/lib/typescript.js",NODE,SUPPORT],native=True,cache=True))
 py=ROOT/"artifacts/rahal/lib/rawEvidence/persistence/inspectionRunA27.node.py"
 run("python-syntax",["python","-c",
  "import ast,sys;[ast.parse(open(p).read(),filename=p) for p in sys.argv[1:]];print('syntax only; nothing executed')",
  py,ROOT/"scripts/p212/build-a415.py"],[py,ROOT/"scripts/p212/build-a415.py"],cache=True)
 negative=ROOT/"scripts/p212/pins-negative-a415.mjs"
 receipt["negativePins"]=json.loads(run("negative-pins",[NODE,"--experimental-strip-types",negative,
  OUT,BUILD/"reader.so"],paths+[negative,BUILD/"reader.so",NODE,SUPPORT],native=True,cache=True))
 script=ROOT/"scripts/p212/images-a415.mjs"
 receipt["images"]=json.loads(run("sealed-images",[BUILD/"sealed-run",NODE,script,
  BUILD/"host.node",sha(BUILD/"host.node"),BUILD/"reader.so",sha(BUILD/"reader.so"),
  OUT,"a415000000000001"],paths+[script,BUILD/"sealed-run",BUILD/"host.node",BUILD/"reader.so",NODE,SUPPORT],
  native=True,cache=True))
 receipt["after"]=pins("after");assert receipt["before"]==receipt["after"]
 receipt["build"]="CHANGED_NATIVE_COMPONENTS_ONLY";receipt["errors"]=None
except Exception as e:
 receipt["errors"]=str(e);raise
finally:save("build-results.json",receipt)
print(json.dumps({"commands":len(LOG),"result":"CHANGED_PATHS_VERIFIED","U2":"OPEN"}))
