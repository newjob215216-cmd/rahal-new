"""Changed connected group only. No production launch/SQLite/provider/CI."""
from pathlib import Path
import subprocess,json,hashlib,time,shlex,sys
OUT=Path(__file__).resolve().parent;P="artifacts/rahal/lib/rawEvidence/persistence/"
records=[]
def run(name,cmd):
 start=time.time();r=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 for ext,b in [("stdout",r.stdout),("stderr",r.stderr)]:
  with (OUT/(name+"."+ext)).open("xb") as f:f.write(b)
 record={"name":name,"command":cmd,"exit":r.returncode,"cwd":str(Path.cwd()),
  "seconds":time.time()-start,"stdoutSHA256":hashlib.sha256(r.stdout).hexdigest(),
  "stderrSHA256":hashlib.sha256(r.stderr).hexdigest()}
 with (OUT/(name+".receipt.json")).open("x") as f:json.dump(record,f,indent=2)
 records.append(record);print(name,r.returncode,r.stdout[-330:].decode(errors="replace"),flush=True)
 return r
if __name__=="__main__":
 suffix=sys.argv[1] if len(sys.argv)>1 else ""
 run("changed-js"+suffix,["node","--experimental-strip-types","--test",
  "scripts/p212/integrated-construction.test.mjs","scripts/p212/receipt-custody.test.mjs",
  "scripts/p212/runtime-semantic-inventory.test.mjs","scripts/p212/production-lifecycle-wiring.test.mjs",
  "scripts/p212/runtime-allocation-effects.test.mjs","scripts/p212/integrated-runtime-boundaries.test.mjs",
  P+"runtimeClosureA30.node.test.ts"])
 run("compile"+suffix,["node",str(OUT/"compile.mjs"),suffix])
 header=OUT/("source-catalog"+suffix+".h")
 binding="""import fs from 'node:fs';import{inventory402,bindingHeader402}from './scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync(%s,bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""%json.dumps(str(header))
 r=run("binding"+suffix,["node","--input-type=module","-e",binding])
 cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu"]
 inc=["-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
  "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
  '-DRAHAL_SOURCE_BINDING_HEADER="'+str(header)+'"']
 deps={}
 if not r.returncode:
  for label,file in [("guardian","inspectionGuardianA27.node.c"),("reader","catalogCombinedA28.node.c")]:
   r=run("deps-"+label+suffix,cc+inc+["-MM","-MT",label,P+file])
   if not r.returncode:
    names=shlex.split(r.stdout.decode().replace("\\\n"," ").split(":",1)[1])
    deps[label]={n:hashlib.sha256(Path(n).read_bytes()).hexdigest() for n in names}
   run("syntax-"+label+suffix,cc+inc+["-fsyntax-only",P+file])
  for label,file in [("l2-l4","integrated-storage-metadata.test.c"),("l5","inspector-authority-construction.test.c")]:
   binary=OUT/(label+suffix)
   r=run("build-"+label+suffix,cc+inc+["-ffunction-sections","-fdata-sections","scripts/p212/"+file,
    "-Wl,--gc-sections","-o",str(binary)])
   if not r.returncode:run("predicates-"+label+suffix,[str(binary)])
 with (OUT/("native-inputs"+suffix+".json")).open("x") as f:json.dump(deps,f,indent=2)
 run("diff-check"+suffix,["git","--no-optional-locks","-c","core.fsmonitor=false",
  "-c","core.untrackedCache=false","diff","--check"])
 with (OUT/("receipts"+suffix+".json")).open("x") as f:json.dump(records,f,indent=2)
 raise SystemExit(any(r["exit"] for r in records))
