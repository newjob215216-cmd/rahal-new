from pathlib import Path
import runpy,json,sys
out=Path(__file__).resolve().parent;suffix=sys.argv[1]
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(out/"binding-final2/current-source-catalog.h")+'"']
for name,source,flags,execute in [
 ("core","scripts/p212/local-core-boundary.test.c",["-ffunction-sections","-fdata-sections","-Wl,--gc-sections","-Wl,-z,defs"],True),
 ("terminal","scripts/p212/local-terminal-boundary.test.c",["-Wl,-z,defs"],True),
 ("resource-fixture","scripts/p212/local-resource-boundary-fixture.c",["-fPIC","-shared","-Wl,-z,defs"],False),
 ("category-root","scripts/p212/local-category-root.test.c",["-Wl,-z,defs"],True)]:
 target=out/(name+"-"+suffix+(".so" if not execute else ""))
 run(name+"-build-"+suffix,cc+[source,*flags,"-MD","-MF",str(out/(name+"-"+suffix+".d")),"-o",str(target)])
 if execute and t["records"][-1]["exit"]==0:
  run(name+"-cases-"+suffix,[str(target),*([str(out)] if name=="category-root" else [])])
run("local-boundaries-"+suffix,["env","RAHAL_LOCAL_BOUNDARY_EXTENSION="+str(out/("resource-fixture-"+suffix+".so")),
 "node","--experimental-strip-types","--test",*(["--test-name-pattern=actual same-engine"] if suffix!="first" else []),
 "scripts/p212/local-boundaries.test.mjs"])
with (out/("check-receipts-"+suffix+".json")).open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
