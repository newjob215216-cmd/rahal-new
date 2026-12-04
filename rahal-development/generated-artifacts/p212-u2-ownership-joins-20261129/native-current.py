from pathlib import Path
import runpy,json,sys
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
n=sys.argv[1]
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(out/"current-source-catalog.h")+'"']
target=str(out/("ownership-joins-"+n))
run("new-native-build-"+n,cc+["scripts/p212/ownership-joins.test.c","-Wl,-z,defs",
 "-MD","-MF",str(out/("ownership-joins-"+n+".d")),"-o",target])
if not t["records"][-1]["exit"]:run("new-native-cases-"+n,[target])
with (out/("receipts-native-"+n+".json")).open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
