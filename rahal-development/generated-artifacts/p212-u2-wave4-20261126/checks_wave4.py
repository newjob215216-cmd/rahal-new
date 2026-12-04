"""Fresh focused Wave4 checks; predecessor receipts are immutable inputs."""
from evidence_wave4 import R,O,old,sha,js
import sys,hashlib
from pathlib import Path
attempt=sys.argv[1] if len(sys.argv)>1 else "checks-attempt1"
assert attempt.startswith("checks-attempt") and attempt[14:].isdigit()
inputs={}
for prefix in ("artifacts/rahal/lib/rawEvidence","scripts/p212"):
 for p in sorted((R/prefix).rglob("*")):
  if p.is_file() and p.suffix in (".ts",".mjs",".c",".h"):
   inputs[str(p.relative_to(R))]=sha(p.read_bytes())
js(attempt+"-all-inputs.json",inputs)
# Reuse the established commands, not their old results. Toolchain is tooling,
# not the frozen qualification runtime. No Guardian/Owner entrypoint executes.
source=(old.W3/"checks_wave3.py").read_text() if hasattr(old,"W3") else (R/"generated-artifacts/p212-u2-wave3-20261126/checks_wave3.py").read_text()
source=source.replace("from evidence_wave3 import R,O,W2,run,js,sha,save,previous",
 "from evidence_wave4 import R,O,run,js,sha,save,old\nW2=old.W2\nprevious=old.previous")
source=source.replace("generated-artifacts/p212-u2-wave3-20261126/","generated-artifacts/p212-u2-wave4-20261126/")
source=source.replace('str(P/"metadataLifecycleWave2.node.test.c")','str(P/"lifecycleWave4.node.test.c")')
sys.argv=[__file__,attempt]
exec(compile(source,str(__file__)+"::reused-scoped-commands","exec"),
 {"__name__":"wave4_scoped_commands","__file__":__file__})
assert all(sha((R/p).read_bytes())==h for p,h in inputs.items())
js(attempt+"-inputs-unchanged.json",{"all_inputs_match":True,"count":len(inputs),
 "source_inputs_sha256":sha(__import__("json").dumps(inputs,sort_keys=True,separators=(",",":")).encode())})
