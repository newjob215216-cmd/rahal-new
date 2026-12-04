"""Only the changed operation-context component and its current source consumers."""
from pathlib import Path
import runpy,json
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
with (out/"populated-closure.mjs").open("x") as f:
 f.write((out/"populated.mjs").read_text().replace("current-resource-and-catalog.json","current-resource-and-catalog-closure.json"))
run("storage-check-closure",[str(out/"storage-control-closure")])
run("typescript-closure",["node",str(out/"compile.mjs"),"closure"])
run("populated-closure",["node","--experimental-strip-types",str(out/"populated-closure.mjs")])
run("diff-check-closure",["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","diff","--check"])
with (out/"closure-verification-receipts.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
