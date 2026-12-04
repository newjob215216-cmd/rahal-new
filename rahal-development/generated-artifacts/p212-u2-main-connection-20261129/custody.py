from pathlib import Path
import runpy,json,sys
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
tag=sys.argv[1] if len(sys.argv)>1 else ""
run("new-custody-build"+tag,["cc","-std=c11","-O2","-Wall","-Wextra","-Werror",
 "-mtls-dialect=gnu","-Wl,-z,defs","-I","generated-artifacts/p212-a34/sqlite-sdk",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(Path("generated-artifacts/p212-u2-continuous-20261129/source-catalog-final.h").resolve())+'"',
 "scripts/p212/original-wrapper-custody.test.c","-o",str(OUT/("new-custody"+tag))])
if t["records"][-1]["exit"]==0:run("new-custody-tests"+tag,[str(OUT/("new-custody"+tag))])
(OUT/("new-custody-receipts"+tag+".json")).write_text(json.dumps(t["records"],indent=2))
raise SystemExit(any(r["exit"] for r in t["records"]))
