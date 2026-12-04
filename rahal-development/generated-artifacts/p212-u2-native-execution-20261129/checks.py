from pathlib import Path
import runpy,json
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
run("current-binding",["python3",str(out/"current-binding.py")])
run("typescript-1",["node",str(out/"compile.mjs"),"-1"])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(out/"current-source-catalog.h")+'"']
p="artifacts/rahal/lib/rawEvidence/persistence/"
cases=[
 ("reader",p+"catalogCombinedA28.node.c",["-fPIC","-shared","-Wl,-z,defs"],False),
 ("host",p+"connectionHostA29.node.c",["-fPIC","-shared"],False),
 ("guardian",p+"inspectionGuardianA27.node.c",["-Wl,-z,defs"],False),
 ("lease",p+"inspectionLeaseA27.node.c",["-fPIC","-shared"],False),
 ("reader-fixture","scripts/p212/reader-execution-fixture.c",["-fPIC","-shared","-Wl,-z,defs"],False),
 ("native-read","scripts/p212/native-read-references.test.c",["-ffunction-sections","-fdata-sections","-Wl,--gc-sections","-Wl,-z,defs"],True),
 ("session","scripts/p212/session-retirement.test.c",["-Wl,-z,defs"],True),
]
for name,source,flags,execute in cases:
 target=out/(name+(".so" if "-shared" in flags else ""))
 run("build-"+name+"-1",cc+[source,*flags,"-MD","-MF",str(out/(name+".d")),"-o",str(target)])
 if execute and not t["records"][-1]["exit"]:run(name+"-1",[str(target)])
run("owned-execution-1",["node","--experimental-strip-types","--test","scripts/p212/owned-execution-lifetimes.test.mjs"])
(out/"receipts-1.json").write_text(json.dumps(t["records"],indent=2))
raise SystemExit(any(r["exit"] for r in t["records"]))
