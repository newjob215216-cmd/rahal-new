"""Changed TypeScript source-proof repair; reuse exact unchanged native inputs."""
from pathlib import Path
import runpy,json,hashlib
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
files=["scripts/p212/production-backup-wiring.test.mjs","scripts/p212/runtime-semantic-inventory.test.mjs",
 "scripts/p212/production-lifecycle-wiring.test.mjs","scripts/p212/integrated-construction.test.mjs"]
assert all(Path(n).is_file() for n in files)
run("current-js",["node","--experimental-strip-types","--test",*files])
run("current-compile",["node",str(OUT/"compile.mjs"),"-current"])
header=OUT/"source-catalog-current.h"
js="""import fs from'node:fs';import{inventory402,bindingHeader402}from'./scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync(%s,bindingHeader402(r),{flag:'wx'});console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""%json.dumps(str(header))
run("current-binding",["node","--input-type=module","-e",js])
deps=json.loads((OUT/"native-inputs.json").read_text())
for group,entries in deps.items():
 for name,digest in entries.items():
  assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==digest,(group,name)
with (OUT/"native-reuse.json").open("x") as f:json.dump({
 "method":"All actual compiler dependency files/SDKs/fixtures rehashed; TypeScript proof repair did not change native inputs",
 "dependencies":deps,"receipts":["syntax-reader.receipt.json","predicates-l6.receipt.json","predicates-inspector.receipt.json"]},f,indent=2)
run("current-diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","diff","--check"])
with (OUT/"current-receipts.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(x["exit"] for x in t["records"]))
