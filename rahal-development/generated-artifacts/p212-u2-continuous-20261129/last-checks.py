from pathlib import Path
import runpy,json,shlex,hashlib,sys
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
tag=sys.argv[1] if len(sys.argv)>1 else ""
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(OUT/"source-catalog-final.h")+'"']
source="scripts/p212/cold-provider-integration.test.c"
d=run("deps-cold-provider-corrected"+tag,cc+["-MM","-MT","cold-provider",source])
if not d.returncode:
 files=shlex.split(d.stdout.decode().replace("\\\n"," ").split(":",1)[1])
 with (OUT/("cold-provider-inputs"+tag+".json")).open("x") as f:json.dump({n:hashlib.sha256(Path(n).read_bytes()).hexdigest() for n in files},f,indent=2)
b=run("build-cold-provider-corrected"+tag,cc+[source,"-ffunction-sections","-fdata-sections","-Wl,--gc-sections","-o",str(OUT/("cold-provider-corrected"+tag))])
if not b.returncode:run("test-cold-provider-corrected"+tag,[str(OUT/("cold-provider-corrected"+tag)),str(OUT)])
if not tag:run("model-final",["node","--experimental-strip-types","generated-artifacts/p212-u2-full-campaign-20261129/export.mjs",str(OUT/"model-final")])
with (OUT/("last-receipts"+tag+".json")).open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
