from pathlib import Path
import runpy,json,sys,subprocess,os
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
suffix=sys.argv[1]
commands={
 "terminal":[str(out/"terminal-control-first")],
 "resource":[str(out/"resource-control-first")],
 "resource-corrected":[str(out/"resource-control-corrected")],
 "core":[str(out/"core-control-complete")],
 "storage":[str(out/"storage-control-repaired"),str(out)],
 "js":["node","--experimental-strip-types","--test","scripts/p212/supported-lifecycle.test.mjs"],
}
os.environ["RAHAL_SUPPORTED_LIFECYCLE_EXTENSION"]=str(out/("sqlite-fixture-final.so" if suffix=="final" else "sqlite-fixture-first.so"))
if suffix=="final":os.environ["RAHAL_EVIDENCE_RECEIPT_SUFFIX"]=".final"
for name in sys.argv[2:]:run(name+"-check-"+suffix,commands[name])
with (out/("focused-receipts-"+suffix+".json")).open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
