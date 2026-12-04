from pathlib import Path
import runpy,json,shutil
out=Path(__file__).resolve().parent
if (out/"reader-fixture.so").exists():
 shutil.copy2(out/"reader-fixture.so",out/"attempt-1-inputs"/"reader-fixture.so")
for p in out.glob("current-*"):
 if p.is_file():shutil.copy2(p,out/"attempt-1-inputs"/p.name)
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
run("current-binding-final",["python3",str(out/"current-binding.py")])
run("typescript-final",["node",str(out/"compile.mjs"),"-final"])
run("semantic-final",["node","--experimental-strip-types",str(out/"static-review.mjs")])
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
 ("session","scripts/p212/session-retirement.test.c",["-Wl,-z,defs"],True),
]
for name,source,flags,execute in cases:
 target=out/(name+("-final.so" if "-shared" in flags else "-final"))
 if name=="reader-fixture":target=out/"reader-fixture.so"
 run("build-"+name+"-final",cc+[source,*flags,"-MD","-MF",str(out/(name+"-final.d")),"-o",str(target)])
 if execute and not t["records"][-1]["exit"]:run(name+"-final",[str(target)])
run("owned-execution-final",["node","--experimental-strip-types","--test","scripts/p212/owned-execution-lifetimes.test.mjs"])
run("diff-check-final",["git","--no-optional-locks","diff","--check"])
(out/"receipts-final.json").write_text(json.dumps(t["records"],indent=2))
raise SystemExit(any(r["exit"] for r in t["records"]))
