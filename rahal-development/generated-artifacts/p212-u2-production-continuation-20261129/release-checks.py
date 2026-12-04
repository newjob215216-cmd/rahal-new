"""Final changed fault-receipt run and regenerated compiler inputs, not acceptance."""
from pathlib import Path
import json
OUT=Path(__file__).resolve().parent
scope={"__file__":str(OUT/"checks.py")}
text=(OUT/"checks.py").read_text()
exec(compile(text[:text.index('run("focused"')],str(OUT/"checks.py"),"exec"),scope)
run=scope["run"]
faults="generated-artifacts/p212-u2-production-continuation-20261129/receipt-faults.jsonl"
assert not Path(faults).exists()
run("receipt-fault-evidence",["env","RAHAL_RECEIPT_FAULT_EVIDENCE="+faults,
 "node","--experimental-strip-types","--test","scripts/p212/receipt-custody.test.mjs"])
run("model-release",["node","--experimental-strip-types",str(OUT/"export-evidence.mjs"),
 "generated-artifacts/p212-u2-production-continuation-20261129/model-final/"])
node="""import fs from 'node:fs';import{inventory402,bindingHeader402}from './scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync('generated-artifacts/p212-u2-production-continuation-20261129/source-catalog-release.h',bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""
r=run("binding-release",["node","--input-type=module","-e",node])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu"]
inc=["-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(OUT/"source-catalog-release.h")+'"']
if not r.returncode:
 for name,file in [("guardian","inspectionGuardianA27.node.c"),("host","connectionHostA29.node.c")]:
  run("dependencies-"+name+"-release",cc+inc+["-MM","-MT",name,"artifacts/rahal/lib/rawEvidence/persistence/"+file])
  run("syntax-"+name+"-release",cc+inc+["-fsyntax-only","artifacts/rahal/lib/rawEvidence/persistence/"+file])
 r=run("native-group-release-build",cc+inc+["-ffunction-sections","-fdata-sections",
  "scripts/p212/integrated-storage-metadata.test.c","-Wl,--gc-sections","-o",str(OUT/"native-group-release")])
 if not r.returncode:run("native-group-release",[str(OUT/"native-group-release")])
run("diff-check-release",["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",
 "-c","diff.autoRefreshIndex=false","diff","--check"])
with (OUT/"release-command-receipts.json").open("x") as f:json.dump(scope["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in scope["records"]))
