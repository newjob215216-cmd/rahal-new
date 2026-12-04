"""Only the second changed dependency cohort and current compiler bindings."""
from pathlib import Path
import runpy,json
OUT=Path(__file__).resolve().parent
# Load function definitions without executing the initial check group.
source=(OUT/"checks.py").read_text()
scope={}
exec(compile(source[:source.index('run("focused"')],str(OUT/"checks.py"),"exec"),
     {"__file__":str(OUT/"checks.py")},scope)
# Functions retain their defining globals, not exec's separate locals.
run=scope["run"];run.__globals__.update(scope)
run("final-receipt-loader-semantic",["node","--experimental-strip-types","--test",
 "scripts/p212/receipt-custody.test.mjs","scripts/p212/native-loader-failure.test.mjs",
 "scripts/p212/runtime-semantic-inventory.test.mjs"])
run("compile-final",["node",str(OUT/"compile-check.mjs"),"-final"])
run("export-final",["node","--experimental-strip-types",str(OUT/"export-evidence.mjs")])
binding="""import fs from 'node:fs';import{inventory402,bindingHeader402}from './scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync('generated-artifacts/p212-u2-production-continuation-20261129/source-catalog-final.h',bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""
r=run("binding-final",["node","--input-type=module","-e",binding])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu"]
inc=["-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(OUT/"source-catalog-final.h")+'"']
if not r.returncode:
 for name,file in [("guardian","inspectionGuardianA27.node.c"),("host","connectionHostA29.node.c")]:
  run("syntax-"+name+"-final",cc+inc+["-fsyntax-only","artifacts/rahal/lib/rawEvidence/persistence/"+file])
 r=run("native-group-final-build",cc+inc+["-ffunction-sections","-fdata-sections",
  "scripts/p212/integrated-storage-metadata.test.c","-Wl,--gc-sections","-o",str(OUT/"native-group-final")])
 if not r.returncode:run("native-group-final",[str(OUT/"native-group-final")])
run("diff-check-final",["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",
 "-c","diff.autoRefreshIndex=false","diff","--check"])
records=run.__globals__["records"]
with (OUT/"final-command-receipts.json").open("x") as f:json.dump(records,f,indent=2)
raise SystemExit(any(r["exit"] for r in records))
