from pathlib import Path
import runpy,json,shutil
out=Path(__file__).resolve().parent
binding=out/"binding-stable";binding.mkdir(exist_ok=True)
shutil.copy2(out/"current-binding.py",binding/"current-binding.py")
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
def check(name,args):
 run(name,args)
 if t["records"][-1]["exit"]:
  (out/"receipts-stable-failed.json").write_text(json.dumps(t["records"],indent=2))
  raise SystemExit("PREREQUISITE_FAILED:"+name)
check("current-binding-stable",["python3",str(binding/"current-binding.py")])
check("typescript-stable",["node",str(out/"compile.mjs"),"-stable"])
check("semantic-stable",["node","--experimental-strip-types",str(out/"static-review.mjs"),"static-stable"])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(binding/"current-source-catalog.h")+'"']
p="artifacts/rahal/lib/rawEvidence/persistence/"
for name,source,flags,execute in [
 ("reader",p+"catalogCombinedA28.node.c",["-fPIC","-shared","-Wl,-z,defs"],False),
 ("host",p+"connectionHostA29.node.c",["-fPIC","-shared"],False),
 ("guardian",p+"inspectionGuardianA27.node.c",["-Wl,-z,defs"],False),
 ("lease",p+"inspectionLeaseA27.node.c",["-fPIC","-shared"],False),
 ("reader-fixture","scripts/p212/reader-execution-fixture.c",["-fPIC","-shared","-Wl,-z,defs"],False),
 ("session","scripts/p212/session-retirement.test.c",["-Wl,-z,defs"],True),
]:
 target=out/(name+("-stable.so" if "-shared" in flags else "-stable"))
 check("build-"+name+"-stable",cc+[source,*flags,"-MD","-MF",str(out/(name+"-stable.d")),"-o",str(target)])
 if execute:check(name+"-stable",[str(target)])
check("diff-check-stable",["git","--no-optional-locks","diff","--check"])
(out/"receipts-stable.json").write_text(json.dumps(t["records"],indent=2))
