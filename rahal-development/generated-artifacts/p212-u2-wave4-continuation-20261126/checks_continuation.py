"""Only pure, static, relevant TS and affected native compile-only commands."""
from evidence_continuation import R,O,W4,prior,sha,js
from pathlib import Path
import sys
attempt=sys.argv[1] if len(sys.argv)>1 else "checks-attempt1"
assert attempt.startswith("checks-attempt") and attempt[14:].isdigit()
inputs={}
for prefix in ("artifacts/rahal/lib/rawEvidence","scripts/p212"):
 for p in sorted((R/prefix).rglob("*")):
  if p.is_file() and p.suffix in (".ts",".mjs",".c",".h"):
   inputs[str(p.relative_to(R))]=sha(p.read_bytes())
js(attempt+"-all-inputs.json",inputs)
source=(R/"generated-artifacts/p212-u2-wave3-20261126/checks_wave3.py").read_text()
source=source.replace("from evidence_wave3 import R,O,W2,run,js,sha,save,previous",
 "from evidence_continuation import R,O,run,js,sha,save,prior\nW2=prior.old.W2\nprevious=prior.old.previous")
source=source.replace("generated-artifacts/p212-u2-wave3-20261126/",
 "generated-artifacts/p212-u2-wave4-continuation-20261126/")
source=source.replace('str(P/"metadataLifecycleWave2.node.test.c")','str(P/"lifecycleWave4.node.test.c")')
sys.argv=[__file__,attempt]
exec(compile(source,__file__+"::scoped","exec"),{"__name__":"scoped","__file__":__file__})
assert all(sha((R/p).read_bytes())==h for p,h in inputs.items())
js(attempt+"-inputs-unchanged.json",{"all_inputs_match":True,"count":len(inputs)})
