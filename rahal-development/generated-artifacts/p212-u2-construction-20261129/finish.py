from pathlib import Path
import runpy,json,hashlib,subprocess
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT;records=t["records"]
def sha(n):return hashlib.sha256(Path(n).read_bytes()).hexdigest()
prior=Path("generated-artifacts/p212-u2-full-campaign-20261129")
ts=json.loads((prior/"compile.json").read_text())
assert ts["diagnostics"]==[]
assert all(sha(n)==h for n,h in ts["sources"].items())
assert sha("node_modules/typescript/lib/typescript.js")==ts["compilerSHA256"]
assert sha(ts["executable"])==ts["executableSHA256"]
with (OUT/"typescript-receipt-reuse.json").open("x") as f:
 json.dump({"prior":str(prior/"compile.json"),"priorSHA256":sha(prior/"compile.json"),
  "allSourceCompilerAndExecutableInputsExact":True,"rerun":False,"receipt":ts},f,indent=2)
# Capture the actual pre-edit close-error counterexample without actor/SQLite
# execution. Only the one reviewed statement is evaluated with an inert close.
run("before-close-counterexample",["node","--input-type=module","-e",r"""
import fs from'node:fs';import crypto from'node:crypto';
const p='generated-artifacts/p212-u2-construction-20261129/before-images/artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c';
const bytes=fs.readFileSync(p),text=bytes.toString();
const line='close(source[m.index]);source[m.index]=fds[0];source_count++;source_mask|=1U<<m.index;';
if(!text.includes(line))throw Error('BEFORE_STATEMENT_NOT_BOUND');
const apply=new Function('close','source','fds','m','source_count','source_mask',
line+';return {source,source_count,source_mask};');
let attempts=0;const result=apply(()=>{attempts++;return -1;},[17],[18],{index:0},0,0);
if(attempts!==1||result.source[0]!==18||result.source_count!==1||result.source_mask!==1)
 throw Error('BEFORE_FAILURE_NOT_REPRODUCED');
console.log(JSON.stringify({classification:'INERT_BEFORE_IMAGE_COUNTEREXAMPLE',
 sourceSHA256:crypto.createHash('sha256').update(bytes).digest('hex'),
 exactStatement:line,closeReturn:-1,result,actualActorOrSQLiteExecution:false}));
"""])
run("semantic-current",["node","--experimental-strip-types","--test","scripts/p212/runtime-semantic-inventory.test.mjs"])
header=OUT/"source-catalog-current.h"
script="""import fs from'node:fs';import{inventory402,bindingHeader402}from'./scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync(%s,bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""%json.dumps(str(header))
run("binding-current",["node","--input-type=module","-e",script])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(header)+'"']
for name,file in [
 ("guardian-current","artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"),
 ("holder-counted","scripts/p212/recovered-holder-obligations.test.c"),
 ("source-counted","scripts/p212/original-source-custody.test.c")]:
 target=OUT/name
 extra=["-Wl,-z,defs"] if name=="guardian-current" else ["-ffunction-sections","-fdata-sections","-Wl,--gc-sections"]
 b=run("build-"+name,cc+[file,*extra,"-o",str(target)])
 if not b.returncode and name!="guardian-current":run("predicates-"+name,[str(target)])
run("model-current",["node","--experimental-strip-types",
 str(prior/"export.mjs"),str(OUT/"model-current")+"/"])
run("diff-check-current",["git","--no-optional-locks","-c","core.fsmonitor=false","diff","--check"])
# No unchanged provider/storage predicate rerun after test-only counter edits.
for label,entries in json.loads((OUT/"native-inputs.json").read_text()).items():
 for file,h in entries.items():
  if file in ["scripts/p212/recovered-holder-obligations.test.c",
    "scripts/p212/original-source-custody.test.c"]:continue
  assert sha(file)==h,(label,file)
with (OUT/"finish-receipts.json").open("x") as f:json.dump(records,f,indent=2)
raise SystemExit(any(r["exit"] for r in records))
