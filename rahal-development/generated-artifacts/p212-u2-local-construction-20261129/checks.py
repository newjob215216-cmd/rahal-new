from pathlib import Path
import runpy,json,sys
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
n=sys.argv[1];binding=out/("binding-"+n);binding.mkdir(exist_ok=True)
g=Path("generated-artifacts/p212-u2-native-execution-20261129/current-binding.py").read_text()
exec(compile(g,"retained-current-binding.py","exec"),{"__file__":str(binding/"current-binding.py")})
run("typescript-"+n,["node",str(out/"compile.mjs"),"-"+n])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(binding/"current-source-catalog.h")+'"']
cases=[
 ("guardian","artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c",["-Wl,-z,defs"],False),
 ("reader","artifacts/rahal/lib/rawEvidence/persistence/catalogCombinedA28.node.c",["-fPIC","-shared","-Wl,-z,defs"],False),
 ("local-shm","scripts/p212/local-shm-retirement.test.c",["-Wl,-z,defs"],True),
 ("provider-pins","scripts/p212/provider-descriptor-custody.test.c",["-Wl,-z,defs"],True),
 ("owned-sqlite-scope","scripts/p212/owned-sqlite-scope-fixture.c",["-fPIC","-shared","-Wl,-z,defs"],False)]
for name,source,flags,execute in cases:
 target=out/(name+(".so" if "-shared" in flags else "-"+n))
 run(name+"-build-"+n,cc+[source,*flags,"-MD","-MF",str(out/(name+"-"+n+".d")),"-o",str(target)])
 if execute and not t["records"][-1]["exit"]:run(name+"-cases-"+n,[str(target)])
run("new-local-cases-"+n,["node","--experimental-strip-types","--test","scripts/p212/local-construction.test.mjs"])
run("static-"+n,["node","--experimental-strip-types",str(out/"static.mjs")])
run("diff-check-"+n,["git","--no-optional-locks","diff","--check"])
with (out/("receipts-"+n+".json")).open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
