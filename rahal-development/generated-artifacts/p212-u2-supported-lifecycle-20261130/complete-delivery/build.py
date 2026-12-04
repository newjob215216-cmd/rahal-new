"""Only changed components. Guardian/Owner candidates are NEVER launched."""
from pathlib import Path
import runpy,sys,json,hashlib,shutil
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
suffix=sys.argv[1];selected=set(sys.argv[2:])
binding=out/("binding-"+suffix);binding.mkdir()
retained=Path("generated-artifacts/p212-u2-local-boundaries-20261130/current-binding.py")
code=retained.read_text().replace("assert len(rows)==43","assert len(rows)==45")
exec(compile(code,str(retained),"exec"),{"__file__":str(binding/"current-binding.py")})
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu","-fstack-usage",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(binding/"current-source-catalog.h")+'"']
p="artifacts/rahal/lib/rawEvidence/persistence/"
gc=["-ffunction-sections","-fdata-sections","-Wl,--gc-sections"]
for name,source,flags in [
 ("guardian",p+"inspectionGuardianA27.node.c",["-Wl,-z,defs"]),
 ("reader",p+"catalogCombinedA28.node.c",["-fPIC","-shared","-Wl,-z,defs"]),
 ("host",p+"connectionHostA29.node.c",["-fPIC","-shared"]),
 ("core-control","scripts/p212/local-core-boundary.test.c",gc),
 ("terminal-control","scripts/p212/local-terminal-boundary.test.c",gc),
 ("resource-control","scripts/p212/resource-callback-custody.test.c",gc),
 ("storage-control","scripts/p212/storage-authority-continuity.test.c",gc),
 ("sqlite-fixture","scripts/p212/supported-sqlite-lifecycle.fixture.c",["-fPIC","-shared","-Wl,-z,defs"]),
]:
 if selected and name not in selected:continue
 dest=out/(name+"-"+suffix+(".so" if "-shared" in flags else ""))
 assert not dest.exists()
 run(name+"-build-"+suffix,cc+[source,*flags,"-MD","-MF",str(out/(name+"-"+suffix+".d")),"-o",str(dest)])
if not selected or "abi" in selected:
 run("supplier-abi-build-"+suffix,["c++","-std=c++20","-O2","-Wall","-Wextra","-Werror","-c",
  "-I","generated-artifacts/p212-a34/sqlite-sdk",
  "scripts/p212/supplier-contract-link.test.cpp","-MD","-MF",str(out/("supplier-abi-"+suffix+".d")),
  "-o",str(out/("supplier-abi-"+suffix+".o"))])
with (out/("build-receipts-"+suffix+".json")).open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
