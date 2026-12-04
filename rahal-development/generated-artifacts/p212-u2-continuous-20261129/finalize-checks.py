from pathlib import Path
import runpy,json
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
run("typescript-current",["node",str(OUT/"compile.mjs")])
run("diff-check-delivery",["git","--no-optional-locks","-c","core.fsmonitor=false","diff","--check"])
with (OUT/"final-static-receipts.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
