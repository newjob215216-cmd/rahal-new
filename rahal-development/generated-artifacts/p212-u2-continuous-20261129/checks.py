from pathlib import Path
import runpy,json,shlex,hashlib,sys
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
tag=sys.argv[1] if len(sys.argv)>1 else ""
P="artifacts/rahal/lib/rawEvidence/persistence/"
header=OUT/("source-catalog"+tag+".h")
run("binding"+tag,["node","--input-type=module","-e",
 "import fs from'node:fs';import{inventory402,bindingHeader402}from'./scripts/p212/allocation-inventory-a402.mjs';const r=inventory402();fs.writeFileSync("+json.dumps(str(header))+",bindingHeader402(r),{flag:'wx'});console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(header)+'"']
deps={}
for name,path in [("guardian",P+"inspectionGuardianA27.node.c"),
 ("reader",P+"catalogCombinedA28.node.c"),
 ("cold-resource","scripts/p212/cold-start-resource.test.c"),
 ("cold-provider","scripts/p212/cold-provider-integration.test.c"),
 ("provider-files","scripts/p212/provider-file-journal.test.c"),
 ("source-custody","scripts/p212/original-source-custody.test.c"),
 ("backup","scripts/p212/production-backup-lifecycle.test.c")]:
 d=run("deps-"+name+tag,cc+["-MM","-MT",name,path])
 if not d.returncode:
  files=shlex.split(d.stdout.decode().replace("\\\n"," ").split(":",1)[1])
  deps[name]={n:hashlib.sha256(Path(n).read_bytes()).hexdigest() for n in files}
 if tag and name in ["reader","backup"]:
  prior=json.loads((OUT/"native-inputs.json").read_text())
  if deps.get(name)==prior.get(name):
   with (OUT/(name+"-reuse"+tag+".json")).open("x") as f:
    json.dump({"actualDependencySHA256":deps[name],"priorBuildReceipt":"build-"+name+".receipt.json",
     "priorTestReceipt":"test-"+name+".receipt.json" if name=="backup" else None,
     "unchanged":True,"rerun":False},f,indent=2)
   continue
 flags=["-fPIC","-shared","-Wl,-z,defs"] if name=="reader" else ["-Wl,-z,defs"] if name=="guardian" else ["-ffunction-sections","-fdata-sections","-Wl,--gc-sections"]
 target=OUT/(name+tag+(".so" if name=="reader" else ""))
 b=run("build-"+name+tag,cc+[path,*flags,"-o",str(target)])
 if not b.returncode and name not in ["guardian","reader"]:
  run("test-"+name+tag,[str(target),str(OUT)] if name in ["provider-files","cold-provider"] else [str(target)])
run("backup-wiring"+tag,["node","--experimental-strip-types","--test","scripts/p212/production-backup-wiring.test.mjs"])
run("diff-check"+tag,["git","--no-optional-locks","-c","core.fsmonitor=false","diff","--check"])
with (OUT/("native-inputs"+tag+".json")).open("x") as f:json.dump(deps,f,indent=2)
with (OUT/("receipts"+tag+".json")).open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
