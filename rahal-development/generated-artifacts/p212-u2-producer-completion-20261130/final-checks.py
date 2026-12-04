from pathlib import Path
import runpy,json
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
binding=out/"binding-final";binding.mkdir()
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
 ("remaining-napi","scripts/p212/remaining-napi-return.test.c",["-ffunction-sections","-fdata-sections","-Wl,--gc-sections","-Wl,-z,defs"])]:
 target=out/(name+"-final"+(".so" if "-shared" in flags else ""))
 run(name+"-build-final",cc+[source,*flags,"-MD","-MF",str(out/(name+"-final.d")),"-o",str(target)])
 if name=="remaining-napi" and not t["records"][-1]["exit"]:
  run("remaining-napi-cases-final",[str(target)])
run("typescript-final",["node",str(out/"compile.mjs"),"-final"])
run("static-final",["node","--experimental-strip-types",str(out/"static.mjs"),"-final"])
run("diff-check-final",["git","--no-optional-locks","-c","core.fsmonitor=false",
 "-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false","diff","--check"])
with (out/"receipts-final.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
