from pathlib import Path
import runpy,json,hashlib
OUT=Path(__file__).resolve().parent
tools=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=tools["run"];run.__globals__["OUT"]=OUT;records=tools["records"]
P="artifacts/rahal/lib/rawEvidence/persistence/"
run("readiness-current",["node","--experimental-strip-types","--test",
 "--test-name-pattern=[Rr]eadiness",P+"resourceCatalogProofA34.node.test.ts"])
header=OUT/"source-catalog-current.h"
script="""import fs from'node:fs';import{inventory402,bindingHeader402}from'./scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync(%s,bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""%json.dumps(str(header))
r=run("binding-current",["node","--input-type=module","-e",script])
if not r.returncode:
 cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(header)+'"']
 run("link-guardian-current",cc+[P+"inspectionGuardianA27.node.c","-Wl,-z,defs","-o",str(OUT/"guardian-current-unqualified")])
run("model-export-current",["node","--experimental-strip-types",str(OUT/"export.mjs"),str(OUT/"model-current")+"/"])
run("diff-check-current",["git","--no-optional-locks","-c","core.fsmonitor=false",
 "-c","core.untrackedCache=false","diff","--check"])
for n,entries in json.loads((OUT/"native-inputs-final.json").read_text()).items():
 for file,h in entries.items():
  assert hashlib.sha256(Path(file).read_bytes()).hexdigest()==h,(n,file)
with (OUT/"seal-receipts.json").open("x") as f:json.dump(records,f,indent=2)
raise SystemExit(any(x["exit"] for x in records))
