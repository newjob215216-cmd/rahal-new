from pathlib import Path
import runpy,json,sys
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
tag=sys.argv[1] if len(sys.argv)>1 else "-1"
run("producer-scopes"+tag,["node","--test","--experimental-strip-types","scripts/p212/producer-resource-scopes.test.mjs"])
run("typescript"+tag,["node",str(OUT/"compile.mjs"),tag])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(Path("generated-artifacts/p212-u2-continuous-20261129/source-catalog-final.h").resolve())+'"']
p="artifacts/rahal/lib/rawEvidence/persistence/"
for name,source,flags in [
 ("guardian",p+"inspectionGuardianA27.node.c",["-Wl,-z,defs"]),
 ("reader",p+"catalogCombinedA28.node.c",["-fPIC","-shared","-Wl,-z,defs"]),
 ("lease",p+"inspectionLeaseA27.node.c",["-fPIC","-shared"]),
 ("producers","scripts/p212/producer-effects.test.c",["-Wl,-z,defs"])]:
 target=OUT/(name+tag+(".so" if name in ("reader","lease") else ""))
 run("build-"+name+tag,cc+[source,*flags,"-MD","-MF",str(OUT/(name+tag+".d")),"-o",str(target)])
 if name=="producers" and t["records"][-1]["exit"]==0:run("producer-effects"+tag,[str(target)])
(OUT/("receipts"+tag+".json")).write_text(json.dumps(t["records"],indent=2))
raise SystemExit(any(r["exit"] for r in t["records"]))
