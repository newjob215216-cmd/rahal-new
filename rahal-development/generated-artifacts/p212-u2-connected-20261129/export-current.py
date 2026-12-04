from pathlib import Path
import runpy,json
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
run("export-current",["node","--experimental-strip-types",
 "generated-artifacts/p212-u2-full-campaign-20261129/export.mjs",str(OUT/"model-current")])
raise SystemExit(any(r["exit"] for r in t["records"]))
