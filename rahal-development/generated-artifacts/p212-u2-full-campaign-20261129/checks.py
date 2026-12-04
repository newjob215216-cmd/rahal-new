from pathlib import Path
import runpy,json,sys,shlex,hashlib
OUT=Path(__file__).resolve().parent
old=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=old["run"];run.__globals__["OUT"]=OUT;records=old["records"]
P="artifacts/rahal/lib/rawEvidence/persistence/"
tag=sys.argv[1] if len(sys.argv)>1 else ""
files=["scripts/p212/observer-pre-effect-budget.test.mjs",
 "scripts/p212/runtime-semantic-inventory.test.mjs","scripts/p212/integrated-runtime-boundaries.test.mjs"]
assert all(Path(n).is_file() for n in files)
run("js"+tag,["node","--experimental-strip-types","--test",*files])
run("readiness"+tag,["node","--experimental-strip-types","--test",
 "--test-name-pattern=readiness",P+"resourceCatalogProofA34.node.test.ts"])
header=OUT/("source-catalog"+tag+".h")
js="""import fs from'node:fs';import{inventory402,bindingHeader402}from'./scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync(%s,bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""%json.dumps(str(header))
r=run("binding"+tag,["node","--input-type=module","-e",js])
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
  assert Path(path).is_file()
  d=run("deps-"+label+tag,cc+["-MM","-MT",label,path])
  if not d.returncode:
   names=shlex.split(d.stdout.decode().replace("\\\n"," ").split(":",1)[1])
   deps[label]={n:hashlib.sha256(Path(n).read_bytes()).hexdigest() for n in names}
  if label=="guardian":run("syntax-"+label+tag,cc+["-fsyntax-only",path])
  else:
   binary=OUT/(label+tag)
   b=run("build-"+label+tag,cc+["-ffunction-sections","-fdata-sections",path,"-Wl,--gc-sections","-o",str(binary)])
   if not b.returncode:run("predicates-"+label+tag,[str(binary)])
run("diff-check"+tag,["git","--no-optional-locks","-c","core.fsmonitor=false",
 "-c","core.untrackedCache=false","diff","--check"])
for n,value in [("native-inputs"+tag+".json",deps),("receipts"+tag+".json",records)]:
 with (OUT/n).open("x") as f:json.dump(value,f,indent=2)
raise SystemExit(any(x["exit"] for x in records))
