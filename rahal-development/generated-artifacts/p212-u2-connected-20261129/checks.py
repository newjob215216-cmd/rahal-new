from pathlib import Path
import runpy,sys,shlex,hashlib,json
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT;records=t["records"]
tag=sys.argv[1] if len(sys.argv)>1 else ""
P="artifacts/rahal/lib/rawEvidence/persistence/"
run("changed-js"+tag,["node","--experimental-strip-types","--test",
 "scripts/p212/runtime-semantic-inventory.test.mjs",
 "scripts/p212/production-lifecycle-wiring.test.mjs",
 "scripts/p212/integrated-runtime-boundaries.test.mjs"])
header=OUT/("source-catalog"+tag+".h")
code="""import fs from'node:fs';import{inventory402,bindingHeader402}from'./scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync(%s,bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""%json.dumps(str(header))
bound=run("binding"+tag,["node","--input-type=module","-e",code])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(header)+'"']
deps={}
if not bound.returncode:
 for name,path in [
  ("guardian",P+"inspectionGuardianA27.node.c"),
  ("owner",P+"inspectionLeaseA27.node.c"),
  ("reader",P+"catalogCombinedA28.node.c"),
  ("provider-recovery","scripts/p212/provider-recovery-contract.test.c"),
  ("provider-files","scripts/p212/provider-file-journal.test.c"),
  ("original-custody","scripts/p212/original-source-custody.test.c"),
  ("recovered-holders","scripts/p212/recovered-holder-obligations.test.c"),
  ("storage-metadata","scripts/p212/integrated-storage-metadata.test.c")]:
  d=run("deps-"+name+tag,cc+["-MM","-MT",name,path])
  if not d.returncode:
   files=shlex.split(d.stdout.decode().replace("\\\n"," ").split(":",1)[1])
   deps[name]={n:hashlib.sha256(Path(n).read_bytes()).hexdigest() for n in files}
  target=OUT/(name+tag+(".node" if name=="owner" else ".so" if name=="reader" else ""))
  if name in ["owner","reader"]:
   flags=["-shared","-fPIC"]+(["-Wl,-z,defs"] if name=="reader" else [])
  elif name=="guardian":flags=["-Wl,-z,defs"]
  else:flags=["-ffunction-sections","-fdata-sections","-Wl,--gc-sections"]
  c=run("build-"+name+tag,cc+[path,*flags,"-o",str(target)])
  if not c.returncode:
   if name in ["guardian","owner","reader"]:
    run("dynamic-"+name+tag,["readelf","-d",str(target)])
   else:run("test-"+name+tag,[str(target),str(OUT)] if name=="provider-files" else [str(target)])
run("diff-check"+tag,["git","--no-optional-locks","-c","core.fsmonitor=false","diff","--check"])
with (OUT/("native-inputs"+tag+".json")).open("x") as f:json.dump(deps,f,indent=2)
with (OUT/("changed-group-receipts"+tag+".json")).open("x") as f:json.dump(records,f,indent=2)
raise SystemExit(any(r["exit"] for r in records))
