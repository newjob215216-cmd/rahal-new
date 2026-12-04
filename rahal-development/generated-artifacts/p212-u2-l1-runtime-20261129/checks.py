"""Only authorized pure changed-dependency regressions and scoped type checks."""
from pathlib import Path
import hashlib,json,subprocess,time
OUT=Path(__file__).resolve().parent
commands=[
 ("focused-current",["node","--experimental-strip-types","--test",
  "scripts/p212/runtime-allocation-effects.test.mjs",
  "scripts/p212/runtime-semantic-inventory.test.mjs",
  "artifacts/rahal/lib/rawEvidence/persistence/runtimeClosureA30.node.test.ts",
  "artifacts/rahal/lib/rawEvidence/persistence/resourceProofA33.node.test.ts"]),
 ("compile-only",["node",str(OUT/"compile-check.mjs")]),
 ("diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",
  "-c","diff.autoRefreshIndex=false","diff","--check"]),
]
records=[]
for name,command in commands:
 start=time.time()
 result=subprocess.run(command,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 for ext,b in [("stdout",result.stdout),("stderr",result.stderr)]:
  with (OUT/(name+"."+ext)).open("xb") as f:f.write(b)
 records.append({"name":name,"command":command,"cwd":str(Path.cwd()),"exit":result.returncode,
  "seconds":time.time()-start,"stdoutSHA256":hashlib.sha256(result.stdout).hexdigest(),
  "stderrSHA256":hashlib.sha256(result.stderr).hexdigest()})
 print(name,result.returncode,result.stdout[-500:].decode(errors="replace"))
with (OUT/"current-command-receipts.json").open("x") as f:json.dump(records,f,indent=2)
if any(r["exit"] for r in records):raise SystemExit(1)
