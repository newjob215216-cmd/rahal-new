from pathlib import Path
import runpy,json
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
binding=out/"binding-stable";binding.mkdir()
g=Path("generated-artifacts/p212-u2-native-execution-20261129/current-binding.py").read_text()
exec(compile(g,"retained-current-binding.py","exec"),{"__file__":str(binding/"current-binding.py")})
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(binding/"current-source-catalog.h")+'"']
for name,source,flags in [
 ("guardian","artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c",["-Wl,-z,defs"]),
 ("reader","artifacts/rahal/lib/rawEvidence/persistence/catalogCombinedA28.node.c",["-fPIC","-shared","-Wl,-z,defs"]),
 ("host","artifacts/rahal/lib/rawEvidence/persistence/connectionHostA29.node.c",["-fPIC","-shared"]),
 ("native-mutation","scripts/p212/native-mutation-retirement.test.c",["-Wl,-z,defs"])]:
 target=out/(name+"-stable"+(".so" if "-shared" in flags else ""))
 run(name+"-build-stable",cc+[source,*flags,"-MD","-MF",str(out/(name+"-stable.d")),"-o",str(target)])
 if name=="native-mutation" and not t["records"][-1]["exit"]:
  run("native-mutation-new-cases",[str(target)])
run("typescript-stable",["node",str(out/"compile.mjs"),"-stable"])
run("static-stable",["node","--experimental-strip-types",str(out/"static.mjs"),"-stable"])
run("diff-check-stable",["git","--no-optional-locks","diff","--check"])
with (out/"receipts-stable.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
