from pathlib import Path
import runpy,json
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
prior=Path("generated-artifacts/p212-u2-native-execution-20261129/build-native-read-payload.receipt.json")
cmd=json.loads(prior.read_text())["command"]
cmd=[str(x).replace("scripts/p212/native-read-references.test.c","scripts/p212/native-mutation-retirement.test.c") for x in cmd]
for i,x in enumerate(cmd):
 if str(x).startswith("-DRAHAL_SOURCE_BINDING_HEADER="):
  cmd[i]='-DRAHAL_SOURCE_BINDING_HEADER="'+str(out/"binding-stable/current-source-catalog.h")+'"'
cmd[cmd.index("-MF")+1]=str(out/"native-mutation-final.d")
cmd[cmd.index("-o")+1]=str(out/"native-mutation-final")
cmd.insert(1,'-DRAHAL_REFERENCE_FIXTURE="'+str(out/"native-reference-prefix.h")+'"')
assert (out/"native-reference-prefix.h").read_bytes()==Path("scripts/p212/native-read-references.test.c").read_bytes().split(b"static napi_value call438(",1)[0]
run("native-mutation-build-final",cmd)
if not t["records"][-1]["exit"]:run("native-mutation-final-cases",[str(out/"native-mutation-final")])
with (out/"receipts-mutation-final.json").open("x") as f:json.dump(t["records"],f,indent=2)
with (out/"mutation-link-context.json").open("x") as f:json.dump({
 "retainedContext":str(prior),"sameWarningsAndStrictUndefinedReferences":True,
 "linkDeadSectionsDiscarded":True,"acceptedTestsRun":False,
 "priorFailureClass":"TEST_FIXTURE_LINK_CONTEXT: omitted accepted function/data section flags retained unrelated unprovided N-API entry points",
 "diagnosticSuppression":False},f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
