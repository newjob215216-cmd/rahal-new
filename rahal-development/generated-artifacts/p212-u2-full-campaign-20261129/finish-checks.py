from pathlib import Path
import runpy,json,hashlib,shlex
OUT=Path(__file__).resolve().parent
tools=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=tools["run"];run.__globals__["OUT"]=OUT;records=tools["records"]
P="artifacts/rahal/lib/rawEvidence/persistence/"
run("readiness-preservation",["node","--experimental-strip-types","--test",
 "--test-name-pattern=preserves all accepted Reader",P+"resourceCatalogProofA34.node.test.ts"])
header=OUT/"source-catalog-final.h"
js="""import fs from'node:fs';import{inventory402,bindingHeader402}from'./scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync(%s,bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""%json.dumps(str(header))
r=run("binding-final",["node","--input-type=module","-e",js])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(header)+'"']
deps={}
if not r.returncode:
 for label,path in [("guardian",P+"inspectionGuardianA27.node.c"),
  ("provider","scripts/p212/provider-lifecycle-contract.test.c"),
  ("holders","scripts/p212/guardian-holder-retainers.test.c"),
  ("storage","scripts/p212/integrated-storage-metadata.test.c")]:
  d=run("deps-"+label+"-final",cc+["-MM","-MT",label,path])
  if not d.returncode:
   names=shlex.split(d.stdout.decode().replace("\\\n"," ").split(":",1)[1])
   deps[label]={n:hashlib.sha256(Path(n).read_bytes()).hexdigest() for n in names}
  if label=="guardian":
   run("link-guardian-final",cc+[path,"-Wl,-z,defs","-o",str(OUT/"guardian-unqualified")])
  else:
   binary=OUT/(label+"-final")
   b=run("build-"+label+"-final",cc+["-ffunction-sections","-fdata-sections",path,
    "-Wl,--gc-sections","-o",str(binary)])
   if not b.returncode:run("predicates-"+label+"-final",[str(binary)])
run("diff-check-final",["git","--no-optional-locks","-c","core.fsmonitor=false",
 "-c","core.untrackedCache=false","diff","--check"])
for n,v in [("native-inputs-final.json",deps),("finish-receipts.json",records)]:
 with (OUT/n).open("x") as f:json.dump(v,f,indent=2)
raise SystemExit(any(x["exit"] for x in records))
