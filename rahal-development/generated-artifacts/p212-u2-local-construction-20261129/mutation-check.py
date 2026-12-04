from pathlib import Path
import runpy,json,hashlib
out=Path(__file__).resolve().parent
source=Path("scripts/p212/native-read-references.test.c")
data=source.read_bytes().split(b"static napi_value call438(",1)[0]
prefix=out/"native-reference-prefix.h"
with prefix.open("xb") as f:f.write(data)
with (out/"native-reference-prefix-receipt.json").open("x") as f:
 json.dump({"source":str(source),"sourceSHA256":hashlib.sha256(source.read_bytes()).hexdigest(),
 "prefixBytes":len(data),"prefixSHA256":hashlib.sha256(data).hexdigest(),
 "byteExactPrefix":source.read_bytes().startswith(data),"acceptedMainIncluded":False,
 "priorFailedBuild":"native-mutation-build-stable.stderr",
 "failureClass":"TEST_FIXTURE_CONSTRUCTION: renaming C main removed its implicit zero return; production compilation passed",
 "warningSuppressionOrRequirementChange":False},f,indent=2)
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
run("native-mutation-build-corrected",["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_REFERENCE_FIXTURE="'+str(prefix)+'"',
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(out/"binding-stable/current-source-catalog.h")+'"',
 "scripts/p212/native-mutation-retirement.test.c","-Wl,-z,defs","-MD","-MF",str(out/"native-mutation-corrected.d"),
 "-o",str(out/"native-mutation-corrected")])
if not t["records"][-1]["exit"]:run("native-mutation-corrected-cases",[str(out/"native-mutation-corrected")])
with (out/"receipts-corrected.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
