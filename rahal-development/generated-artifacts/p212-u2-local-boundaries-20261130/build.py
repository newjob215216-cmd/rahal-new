from pathlib import Path
import runpy,json,sys
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
suffix=sys.argv[1];binding=out/("binding-"+suffix);binding.mkdir()
code=(out/"current-binding.py").read_text()
exec(compile(code,"retained-current-binding.py","exec"),{"__file__":str(binding/"current-binding.py")})
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(binding/"current-source-catalog.h")+'"']
for name,source,flags in [
 ("guardian","artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c",["-Wl,-z,defs"]),
 ("reader","artifacts/rahal/lib/rawEvidence/persistence/catalogCombinedA28.node.c",["-fPIC","-shared","-Wl,-z,defs"]),
 ("host","artifacts/rahal/lib/rawEvidence/persistence/connectionHostA29.node.c",["-fPIC","-shared"])]:
 if len(sys.argv)>2 and name not in sys.argv[2:]:continue
 run(name+"-build-"+suffix,cc+[source,*flags,"-MD","-MF",str(out/(name+"-"+suffix+".d")),
  "-o",str(out/(name+"-"+suffix+(".so" if "-shared" in flags else "")))])
with (out/("build-receipts-"+suffix+".json")).open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
