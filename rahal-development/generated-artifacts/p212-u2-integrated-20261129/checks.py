"""One stabilized focused group; every raw attempt remains immutable."""
from pathlib import Path
import hashlib,json,subprocess,time
OUT=Path(__file__).resolve().parent
P="artifacts/rahal/lib/rawEvidence/persistence/"
include=["-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(OUT/"source-catalog-current.h")+'"']
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu"]
commands=[
 ("focused-current",["node","--experimental-strip-types","--test",
  "scripts/p212/integrated-runtime-boundaries.test.mjs",
  "scripts/p212/runtime-allocation-effects.test.mjs",
  "scripts/p212/runtime-semantic-inventory.test.mjs",
  P+"runtimeClosureA30.node.test.ts",P+"resourceProofA33.node.test.ts"]),
 ("source-check-a34-current",["node","--experimental-strip-types","scripts/p212/source-check-a34.ts"]),
 ("compile-only",["node",str(OUT/"compile-check.mjs")]),
 ("native-build-current",cc+["-ffunction-sections","-fdata-sections"]+include+
  ["scripts/p212/integrated-storage-metadata.test.c","-Wl,--gc-sections","-o",str(OUT/"storage-metadata-current")]),
 ("native-predicates-current",[str(OUT/"storage-metadata-current")]),
 ("syntax-guardian-current",cc+["-fsyntax-only"]+include+[P+"inspectionGuardianA27.node.c"]),
 ("syntax-host-current",cc+["-fsyntax-only"]+include+[P+"connectionHostA29.node.c"]),
 ("storage-policy-build-current",cc+include+["scripts/p212/storage-site-policy.test.c","-o",str(OUT/"storage-policy-current")]),
 ("storage-policy-current",[str(OUT/"storage-policy-current")]),
 ("diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",
  "-c","diff.autoRefreshIndex=false","diff","--check"]),
]
records=[]
for name,command in commands:
 start=time.time()
 try:result=subprocess.run(command,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 except OSError as e:
  result=subprocess.CompletedProcess(command,127,b"",str(e).encode())
 for ext,b in [("stdout",result.stdout),("stderr",result.stderr)]:
  with (OUT/(name+"."+ext)).open("xb") as f:f.write(b)
 records.append({"name":name,"command":command,"cwd":str(Path.cwd()),"exit":result.returncode,
  "seconds":time.time()-start,"stdoutSHA256":hashlib.sha256(result.stdout).hexdigest(),
  "stderrSHA256":hashlib.sha256(result.stderr).hexdigest()})
 print(name,result.returncode,result.stdout[-260:].decode(errors="replace"),flush=True)
with (OUT/"current-command-receipts.json").open("x") as f:json.dump(records,f,indent=2)
if any(r["exit"] for r in records):raise SystemExit(1)
