from pathlib import Path
import runpy,sys
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
suffix=sys.argv[1] if len(sys.argv)>1 else ""
source="scripts/p212/provider-file-journal.test.c"
binary=OUT/("provider-file-journal"+suffix)
r=run("build-file-journal"+suffix,["cc","-std=c11","-O2","-Wall","-Wextra","-Werror",
 source,"-o",str(binary)])
if not r.returncode:r=run("file-journal"+suffix,[str(binary),str(OUT)])
raise SystemExit(r.returncode)
