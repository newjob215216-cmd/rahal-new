"""Only changed receipt dependencies plus compiler/diff after O_CLOEXEC fix."""
from pathlib import Path
import json,subprocess,hashlib,time
OUT=Path(__file__).resolve().parent
commands=[
 ("receipt-dependencies-corrected",["node","--experimental-strip-types","--test",
   "scripts/p212/integrated-runtime-boundaries.test.mjs","scripts/p212/runtime-semantic-inventory.test.mjs"]),
 ("compile-corrected",["node",str(OUT/"compile-check.mjs"),"-corrected"]),
 ("diff-check-corrected",["git","--no-optional-locks","-c","core.fsmonitor=false",
  "-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false","diff","--check"])]
records=[]
for name,command in commands:
 start=time.time();r=subprocess.run(command,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 for ext,b in [("stdout",r.stdout),("stderr",r.stderr)]:
  with (OUT/(name+"."+ext)).open("xb") as f:f.write(b)
 records.append({"name":name,"command":command,"exit":r.returncode,"cwd":str(Path.cwd()),
  "seconds":time.time()-start,"stdoutSHA256":hashlib.sha256(r.stdout).hexdigest(),
  "stderrSHA256":hashlib.sha256(r.stderr).hexdigest()})
 print(name,r.returncode,r.stdout[-360:].decode(errors="replace"),flush=True)
with (OUT/"correction-command-receipts.json").open("x") as f:json.dump(records,f,indent=2)
if any(r["exit"] for r in records):raise SystemExit(1)
