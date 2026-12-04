from pathlib import Path
import runpy,json,sys,hashlib,shlex
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT;records=t["records"]
suffix=sys.argv[1] if len(sys.argv)>1 else ""
header=OUT/("source-catalog"+suffix+".h")
script="""import fs from'node:fs';import{inventory402,bindingHeader402}from'./scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync(%s,bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""%json.dumps(str(header))
r=run("binding"+suffix,["node","--input-type=module","-e",script])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(header)+'"']
deps={}
if not r.returncode:
 for name,file in [
  ("guardian","artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"),
  ("provider-recovery","scripts/p212/provider-recovery-contract.test.c"),
  ("recovered-holders","scripts/p212/recovered-holder-obligations.test.c"),
  ("original-custody","scripts/p212/original-source-custody.test.c"),
  ("storage","scripts/p212/integrated-storage-metadata.test.c")]:
  d=run("deps-"+name+suffix,cc+["-MM","-MT",name,file])
  if not d.returncode:
   paths=shlex.split(d.stdout.decode().replace("\\\n"," ").split(":",1)[1])
   deps[name]={n:hashlib.sha256(Path(n).read_bytes()).hexdigest() for n in paths}
  target=OUT/(name+suffix)
  extra=["-Wl,-z,defs"] if name=="guardian" else ["-ffunction-sections","-fdata-sections","-Wl,--gc-sections"]
  b=run("build-"+name+suffix,cc+[file,*extra,"-o",str(target)])
  if not b.returncode and name!="guardian":run("predicates-"+name+suffix,[str(target)])
with (OUT/("native-inputs"+suffix+".json")).open("x") as f:json.dump(deps,f,indent=2)
run("diff-check"+suffix,["git","--no-optional-locks","-c","core.fsmonitor=false","diff","--check"])
with (OUT/("receipts"+suffix+".json")).open("x") as f:json.dump(records,f,indent=2)
raise SystemExit(any(x["exit"] for x in records))
