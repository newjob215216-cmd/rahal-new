from pathlib import Path
import runpy,json,sys
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
tag=sys.argv[1] if len(sys.argv)>1 else ""
p="artifacts/rahal/lib/rawEvidence/persistence/"
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"]
# Retained site table is an explicit compile input, not a regenerated inventory
# or current qualification receipt. Production policy still reports incomplete.
cc+=['-DRAHAL_SOURCE_BINDING_HEADER="'+str(Path("generated-artifacts/p212-u2-continuous-20261129/source-catalog-final.h").resolve())+'"']
for name,source,flags in [
 ("guardian","inspectionGuardianA27.node.c",["-Wl,-z,defs"]),
 ("reader","catalogCombinedA28.node.c",["-fPIC","-shared","-Wl,-z,defs"]),
 ("lease","inspectionLeaseA27.node.c",["-fPIC","-c"]),
 ("lease-shared","inspectionLeaseA27.node.c",["-fPIC","-shared"])]:
 if len(sys.argv)>2 and name!=sys.argv[2]:continue
 run("build-"+name+tag,cc+[p+source,*flags,"-MD","-MF",str(OUT/(name+tag+".d")),
  "-o",str(OUT/(name+tag+(".o" if name=="lease" else ".so" if name in ("reader","lease-shared") else "")))])
with (OUT/("build-receipts"+tag+".json")).open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
