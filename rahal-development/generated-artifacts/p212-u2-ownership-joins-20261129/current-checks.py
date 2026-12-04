from pathlib import Path
import runpy,json
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
binding=out/"binding-current";binding.mkdir(exist_ok=True)
g=Path("generated-artifacts/p212-u2-native-execution-20261129/current-binding.py").read_text()
exec(compile(g,"retained-current-binding.py","exec"),{"__file__":str(binding/"current-binding.py")})
run("typescript-current",["node",str(out/"compile.mjs"),"-current"])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(binding/"current-source-catalog.h")+'"']
for name,source in [("guardian-current","artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"),
                    ("ownership-current","scripts/p212/ownership-joins.test.c")]:
 target=str(out/name)
 run(name+"-build",cc+[source,"-Wl,-z,defs","-fstack-usage","-MD","-MF",str(out/(name+".d")),"-o",target])
 if name=="ownership-current" and not t["records"][-1]["exit"]:run("ownership-current-cases",[target])
# Reuse six unchanged mapping controls from receipt 1; all source-role
# dependencies changed, so rerun just that dependent populated consumer.
run("resource-current-cases",["node","--experimental-strip-types","--test","--test-name-pattern=new populated",
 "scripts/p212/mapping-ownership-joins.test.mjs"])
run("diff-check-current",["git","--no-optional-locks","diff","--check"])
with (out/"receipts-current.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
