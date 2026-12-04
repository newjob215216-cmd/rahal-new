from pathlib import Path
import runpy,json
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(out/"current-source-catalog.h")+'"']
run("new-native-build-2",cc+["scripts/p212/ownership-joins.test.c","-Wl,-z,defs",
 "-MD","-MF",str(out/"ownership-joins-2.d"),"-o",str(out/"ownership-joins-2")])
if not t["records"][-1]["exit"]:
 run("new-native-cases-2",[str(out/"ownership-joins-2")])
# Keep the six already-passing new mapping controls; rerun ONLY corrected
# source-loader path. Neither production Mapping nor its tests 1-6 changed.
run("new-resource-cases-2",["node","--experimental-strip-types","--test",
 "--test-name-pattern=new populated","scripts/p212/mapping-ownership-joins.test.mjs"])
with (out/"receipts-focused-2.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
