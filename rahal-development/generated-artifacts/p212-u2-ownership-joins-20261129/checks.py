from pathlib import Path
import runpy,json,sys
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
label=sys.argv[1]
if label=="binding":
 # Reuse the retained row identities and generator, but write NEW outputs.
 g=Path("generated-artifacts/p212-u2-native-execution-20261129/current-binding.py").read_text()
 exec(compile(g,"retained-current-binding.py","exec"),{"__file__":str(out/"current-binding.py")})
elif label=="compile":
 run("typescript-1",["node",str(out/"compile.mjs"),"-1"])
 cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
  "-I","generated-artifacts/p212-a34/sqlite-sdk",
  "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
  '-DRAHAL_SOURCE_BINDING_HEADER="'+str(out/"current-source-catalog.h")+'"']
 run("guardian-build-1",cc+["artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c",
  "-Wl,-z,defs","-MD","-MF",str(out/"guardian.d"),"-o",str(out/"guardian")])
else:raise ValueError(label)
with (out/("receipts-"+label+"-1.json")).open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
