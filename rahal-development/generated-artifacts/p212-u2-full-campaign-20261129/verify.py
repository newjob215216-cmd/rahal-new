from pathlib import Path
import runpy,json,hashlib,subprocess
OUT=Path(__file__).resolve().parent
tools=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=tools["run"];run.__globals__["OUT"]=OUT;records=tools["records"]
P="artifacts/rahal/lib/rawEvidence/persistence/"
files=["scripts/p212/observer-pre-effect-budget.test.mjs",
 "scripts/p212/runtime-semantic-inventory.test.mjs","scripts/p212/integrated-runtime-boundaries.test.mjs"]
assert all(Path(n).is_file() for n in files)
run("js-repaired",["node","--experimental-strip-types","--test",*files])
run("readiness-repaired",["node","--experimental-strip-types","--test",
 "--test-name-pattern=[Rr]eadiness",P+"resourceCatalogProofA34.node.test.ts"])
run("compile",["node",str(OUT/"compile.mjs")])
with (OUT/"repair-receipts.json").open("x") as f:json.dump(records,f,indent=2)
raise SystemExit(any(x["exit"] for x in records))
