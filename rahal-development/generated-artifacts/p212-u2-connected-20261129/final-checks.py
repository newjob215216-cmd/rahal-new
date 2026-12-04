from pathlib import Path
import runpy,sys,json,shlex,hashlib
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT;records=t["records"]
tag=sys.argv[1] if len(sys.argv)>1 else "-current"
P="artifacts/rahal/lib/rawEvidence/persistence/"
if not (OUT/"compile.json").exists():
 run("typescript",["node",str(OUT/"compile.mjs")])
run("model-tests"+tag,["node","--experimental-strip-types","--test",
 "scripts/p212/provider-resource-lifetimes.test.mjs",
 "scripts/p212/runtime-semantic-inventory.test.mjs"])
# Owner/Reader translation units have not changed since their successful
# compile/link. Reuse only after every compiler-reported actual source input
# is checked, including their support/protocol headers.
old=json.loads((OUT/"native-inputs.json").read_text())
reuse={}
for key in ["owner","reader","provider-recovery"]:
 mismatches=[n for n,h in old[key].items() if hashlib.sha256(Path(n).read_bytes()).hexdigest()!=h]
 assert not mismatches,(key,mismatches)
 binary=OUT/(key+(".node" if key=="owner" else ".so" if key=="reader" else ""))
 reuse[key]={"unchangedActualDependencyInputs":old[key],"binarySHA256":hashlib.sha256(binary.read_bytes()).hexdigest(),
  "receipt":"build-"+key+".receipt.json","rerun":False}
if not (OUT/"unchanged-build-reuse.json").exists():
 with (OUT/"unchanged-build-reuse.json").open("x") as f:json.dump(reuse,f,indent=2)
header=OUT/("source-catalog"+tag+".h")
code="""import fs from'node:fs';import{inventory402,bindingHeader402}from'./scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync(%s,bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""%json.dumps(str(header))
r=run("binding"+tag,["node","--input-type=module","-e",code])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(header)+'"']
deps={}
if not r.returncode:
 for name,path in [
  ("guardian",P+"inspectionGuardianA27.node.c"),
  ("provider-files","scripts/p212/provider-file-journal.test.c"),
  ("original-custody","scripts/p212/original-source-custody.test.c"),
  ("recovered-holders","scripts/p212/recovered-holder-obligations.test.c"),
  ("storage-metadata","scripts/p212/integrated-storage-metadata.test.c")]:
  d=run("deps-"+name+tag,cc+["-MM","-MT",name,path])
  if not d.returncode:
   files=shlex.split(d.stdout.decode().replace("\\\n"," ").split(":",1)[1])
   deps[name]={n:hashlib.sha256(Path(n).read_bytes()).hexdigest() for n in files}
  target=OUT/(name+tag)
  flags=["-Wl,-z,defs"] if name=="guardian" else ["-ffunction-sections","-fdata-sections","-Wl,--gc-sections"]
  b=run("build-"+name+tag,cc+[path,*flags,"-o",str(target)])
  if not b.returncode and name!="guardian":
   run("test-"+name+tag,[str(target),str(OUT)] if name=="provider-files" else [str(target)])
run("diff-check"+tag,["git","--no-optional-locks","-c","core.fsmonitor=false","diff","--check"])
with (OUT/("native-inputs"+tag+".json")).open("x") as f:json.dump(deps,f,indent=2)
with (OUT/("final-receipts"+tag+".json")).open("x") as f:json.dump(records,f,indent=2)
raise SystemExit(any(r["exit"] for r in records))
