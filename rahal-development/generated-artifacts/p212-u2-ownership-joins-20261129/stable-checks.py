from pathlib import Path
import runpy,json
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
binding=out/"binding-stable";binding.mkdir(exist_ok=True)
g=Path("generated-artifacts/p212-u2-native-execution-20261129/current-binding.py").read_text()
exec(compile(g,"retained-current-binding.py","exec"),{"__file__":str(binding/"current-binding.py")})
run("typescript-stable",["node",str(out/"compile.mjs"),"-stable"])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(binding/"current-source-catalog.h")+'"']
for name,source in [("guardian-stable","artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"),
                    ("ownership-stable","scripts/p212/ownership-joins.test.c")]:
 target=str(out/name)
 run(name+"-build",cc+[source,"-Wl,-z,defs","-fstack-usage","-MD","-MF",str(out/(name+".d")),"-o",target])
 if name=="ownership-stable" and not t["records"][-1]["exit"]:run("ownership-stable-cases",[target])
run("resource-stable-cases",["node","--experimental-strip-types","--test","--test-name-pattern=new populated",
 "scripts/p212/mapping-ownership-joins.test.mjs"])
run("diff-check-stable",["git","--no-optional-locks","diff","--check"])
with (out/"receipts-stable.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
