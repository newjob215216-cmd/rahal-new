from pathlib import Path
import runpy,json,sys
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
run("populated-complete",["node","--experimental-strip-types",str(out/"populated.mjs")])
run("typescript-complete",["node",str(out/"compile.mjs"),"complete"])
run("diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","diff","--check"])
for name,binary in [("guardian","guardian-final2"),("reader","reader-final2.so"),("host","host-final.so")]:
 run("undefined-"+name,["nm","-u",str(out/binary)])
 run("native-footprint-"+name,["nm","-S","--size-sort",str(out/binary)])
(out/"verification-receipts.json").write_text(json.dumps(t["records"],indent=2))
raise SystemExit(any(r["exit"] for r in t["records"]))
