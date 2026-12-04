"""One final integrated changed-group check; NOT U2 acceptance."""
from pathlib import Path
import runpy,json
OUT=Path(__file__).resolve().parent
t=runpy.run_path(str(OUT/"checks.py"));run=t["run"];P=t["P"]
run("integrated-js",["node","--experimental-strip-types","--test",
 "scripts/p212/integrated-construction.test.mjs","scripts/p212/receipt-custody.test.mjs",
 "scripts/p212/runtime-semantic-inventory.test.mjs","scripts/p212/production-lifecycle-wiring.test.mjs",
 "scripts/p212/runtime-allocation-effects.test.mjs","scripts/p212/integrated-runtime-boundaries.test.mjs",
 P+"runtimeClosureA30.node.test.ts"])
run("integrated-compile",["node",str(OUT/"compile.mjs"),"-integrated"])
header=OUT/"source-catalog-integrated.h"
js="""import fs from 'node:fs';import{inventory402,bindingHeader402}from './scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync(%s,bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""%json.dumps(str(header))
r=run("integrated-binding",["node","--input-type=module","-e",js])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(header)+'"']
if not r.returncode:
 run("integrated-guardian-syntax",cc+["-fsyntax-only",P+"inspectionGuardianA27.node.c"])
 r=run("integrated-native-build",cc+["-ffunction-sections","-fdata-sections",
  "scripts/p212/integrated-storage-metadata.test.c","-Wl,--gc-sections","-o",str(OUT/"integrated-native")])
 if not r.returncode:run("integrated-native",[str(OUT/"integrated-native")])
run("integrated-diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false",
 "-c","core.untrackedCache=false","diff","--check"])
with (OUT/"integrated-receipts.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
