from pathlib import Path
import runpy,json,os,sys
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
tag=sys.argv[1] if len(sys.argv)>1 else ""
run("new-fixture-build"+tag,["cc","-std=c11","-O2","-Wall","-Wextra","-Werror",
 "-mtls-dialect=gnu","-fPIC","-shared","-Wl,-z,defs",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "scripts/p212/original-main-file-fixture.c","-o",str(OUT/("original-main-fixture"+tag+".so"))])
if t["records"][-1]["exit"]==0:
 run("new-file-vfs-tests"+tag,["env","RAHAL_A436_FIXTURE="+str(OUT/("original-main-fixture"+tag+".so")),
  "node","--test","--experimental-strip-types","scripts/p212/original-main-file.node.test.ts"])
(OUT/("new-focused-receipts"+tag+".json")).write_text(json.dumps(t["records"],indent=2))
raise SystemExit(any(r["exit"] for r in t["records"]))
