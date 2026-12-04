from pathlib import Path
import runpy,json,shutil
out=Path(__file__).resolve().parent;binding=out/"binding-stable"
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
def check(name,args):
 run(name,args)
 if t["records"][-1]["exit"]:
  (out/"receipts-current-failed.json").write_text(json.dumps(t["records"],indent=2))
  raise SystemExit("PREREQUISITE_FAILED:"+name)
check("typescript-current",["node",str(out/"compile.mjs"),"-current"])
check("semantic-current",["node","--experimental-strip-types",str(out/"static-review.mjs"),"static-current"])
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
 target=out/(name+("-current.so" if "-shared" in flags else "-current"))
 check("build-"+name+"-current",cc+[source,*flags,"-MD","-MF",str(out/(name+"-current.d")),"-o",str(target)])
 if execute:check(name+"-current",[str(target)])
# Retain the preceding exact test image. Only the corrected binding table
# changed since the 12 passing cases; this run binds them to the current image.
old=out/"attempt-2-inputs";old.mkdir(exist_ok=True)
shutil.copy2(out/"reader-fixture.so",old/"reader-fixture.so")
shutil.copy2(out/"reader-fixture-current.so",out/"reader-fixture.so")
check("owned-execution-current",["node","--experimental-strip-types","--test","scripts/p212/owned-execution-lifetimes.test.mjs"])
check("diff-check-current",["git","--no-optional-locks","diff","--check"])
(out/"receipts-current.json").write_text(json.dumps(t["records"],indent=2))
