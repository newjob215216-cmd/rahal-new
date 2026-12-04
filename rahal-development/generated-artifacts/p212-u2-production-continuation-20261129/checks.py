"""One changed dependency group; immutable per-command raw receipts."""
from pathlib import Path
import subprocess,json,hashlib,time,shlex
OUT=Path(__file__).resolve().parent
P="artifacts/rahal/lib/rawEvidence/persistence/"
records=[]
def run(name,cmd):
 start=time.time()
 r=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 for ext,b in [("stdout",r.stdout),("stderr",r.stderr)]:
  with (OUT/(name+"."+ext)).open("xb") as f:f.write(b)
 receipt={"name":name,"command":cmd,"cwd":str(Path.cwd()),"exit":r.returncode,
  "seconds":time.time()-start,"stdoutSHA256":hashlib.sha256(r.stdout).hexdigest(),
  "stderrSHA256":hashlib.sha256(r.stderr).hexdigest()}
 with (OUT/(name+".receipt.json")).open("x") as f:json.dump(receipt,f,indent=2)
 records.append(receipt)
 print(name,r.returncode,r.stdout[-250:].decode(errors="replace"),flush=True)
 return r
run("focused",["node","--experimental-strip-types","--test",
 "scripts/p212/receipt-custody.test.mjs","scripts/p212/production-lifecycle-wiring.test.mjs",
 "scripts/p212/integrated-runtime-boundaries.test.mjs",
 "scripts/p212/runtime-allocation-effects.test.mjs","scripts/p212/runtime-semantic-inventory.test.mjs",
 P+"runtimeClosureA30.node.test.ts"])
run("compile-only",["node",str(OUT/"compile-check.mjs")])
binding="""import fs from 'node:fs';import{inventory402,bindingHeader402}from './scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync('generated-artifacts/p212-u2-production-continuation-20261129/source-catalog.h',bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""
r=run("source-binding",["node","--input-type=module","-e",binding])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu"]
inc=["-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(OUT/"source-catalog.h")+'"']
if not r.returncode:
 deps={}
 for name,file in [("guardian","inspectionGuardianA27.node.c"),("host","connectionHostA29.node.c")]:
  raw=run("dependencies-"+name,cc+inc+["-MM","-MT",name,P+file])
  if not raw.returncode:
   paths=shlex.split(raw.stdout.decode().replace("\\\n"," ").split(":",1)[1])
   deps[name]={p:hashlib.sha256(Path(p).read_bytes()).hexdigest() for p in paths}
  run("syntax-"+name,cc+inc+["-fsyntax-only",P+file])
 with (OUT/"native-input-bindings.json").open("x") as f:json.dump(deps,f,indent=2)
 r=run("native-group-build",cc+inc+["-ffunction-sections","-fdata-sections",
  "scripts/p212/integrated-storage-metadata.test.c","-Wl,--gc-sections","-o",str(OUT/"native-group")])
 if not r.returncode:run("native-group", [str(OUT/"native-group")])
run("source-check-a34",["node","--experimental-strip-types","scripts/p212/source-check-a34.ts"])
run("source-check-a35",["node","--experimental-strip-types","scripts/p212/source-check-a34.ts","--a35-only"])
run("diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",
 "-c","diff.autoRefreshIndex=false","diff","--check"])
with (OUT/"command-receipts.json").open("x") as f:json.dump(records,f,indent=2)
raise SystemExit(any(r["exit"] for r in records))
