"""Repair only changed inputs; exact-hash reuse of unchanged Reader checks."""
from pathlib import Path
import runpy,json,hashlib
OUT=Path(__file__).resolve().parent
t=runpy.run_path(str(OUT/"checks.py"));run=t["run"];P=t["P"]
run("changed-js-repair",["node","--experimental-strip-types","--test",
 "scripts/p212/integrated-construction.test.mjs","scripts/p212/receipt-custody.test.mjs",
 "scripts/p212/runtime-semantic-inventory.test.mjs","scripts/p212/production-lifecycle-wiring.test.mjs",
 "scripts/p212/runtime-allocation-effects.test.mjs","scripts/p212/integrated-runtime-boundaries.test.mjs",
 P+"runtimeClosureA30.node.test.ts"])
run("compile-repair",["node",str(OUT/"compile.mjs"),"-repair"])
header=OUT/"source-catalog-repair.h"
js="""import fs from 'node:fs';import{inventory402,bindingHeader402}from './scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync(%s,bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""%json.dumps(str(header))
r=run("binding-repair",["node","--input-type=module","-e",js])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu"]
inc=["-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(header)+'"']
if not r.returncode:
 run("syntax-guardian-repair",cc+inc+["-fsyntax-only",P+"inspectionGuardianA27.node.c"])
 r=run("build-l2-l4-repair",cc+inc+["-ffunction-sections","-fdata-sections",
  "scripts/p212/integrated-storage-metadata.test.c","-Wl,--gc-sections","-o",str(OUT/"l2-l4-repair")])
 if not r.returncode:run("predicates-l2-l4-repair",[str(OUT/"l2-l4-repair")])
reader=json.loads((OUT/"native-inputs.json").read_text())["reader"]
assert all(hashlib.sha256(Path(p).read_bytes()).hexdigest()==h for p,h in reader.items())
# The initial source catalog independently retained the test file digest.
test="scripts/p212/inspector-authority-construction.test.c"
testhash=hashlib.sha256(Path(test).read_bytes()).hexdigest()
assert testhash in (OUT/"source-catalog.h").read_text()
with (OUT/"reader-reused-exact-inputs.json").open("x") as f:
 json.dump({"productionDependencies":reader,"test":test,"testSHA256":testhash,
 "receipts":["syntax-reader.receipt.json","build-l5.receipt.json","predicates-l5.receipt.json"],
 "verification":"Every dependency and fixture hash unchanged; no repeated Reader batch"},f,indent=2)
with (OUT/"receipts-repair.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
