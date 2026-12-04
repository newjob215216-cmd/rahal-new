from pathlib import Path
import runpy,json
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
current=(out/"populated.mjs").read_text()
with (out/"populated-final.mjs").open("x") as f:
 f.write(current.replace("current-resource-and-catalog.json","current-resource-and-catalog-final.json"))
run("typescript-final",["node",str(out/"compile.mjs"),"final"])
run("populated-final",["node","--experimental-strip-types",str(out/"populated-final.mjs")])
run("mapping-corrected-only",["node","--experimental-strip-types","--test",
 "--test-name-pattern=A33 synthetic kernel mapping","artifacts/rahal/lib/rawEvidence/persistence/resourceProofA33.node.test.ts"])
run("diff-check-final",["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","diff","--check"])
with (out/"final-verification-receipts.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
