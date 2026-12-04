"""Complete only evidence not written by the first auxiliary attempt."""
import json,subprocess,sys
from pathlib import Path
OUT=Path(__file__).resolve().parent;ROOT=OUT.parents[1]
checks={}
first=json.loads((OUT/"new-whitespace-diagnostic.json").read_text())
assert first["exitCode"]==1
assert (OUT/"new-whitespace-diagnostic.stdout").read_bytes()==b""
assert (OUT/"new-whitespace-diagnostic.stderr").read_bytes()==b""
checks["scripts/p212/guard-owner-review.ts"]=first
for i,p in enumerate(("scripts/p212/export-guard-owner-review.ts","scripts/p212/guard-owner-review.node.test.ts")):
 cmd=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false",
      "diff","--no-index","--check","--","/dev/null",p]
 label="new-whitespace-"+str(i)
 subprocess.run([sys.executable,"-B",str(OUT/"evidence.py"),"run",label,*cmd],cwd=ROOT)
 r=json.loads((OUT/(label+".json")).read_text())
 assert r["exitCode"] in (0,1) and not (OUT/(label+".stdout")).read_bytes() and not (OUT/(label+".stderr")).read_bytes()
 checks[p]=r
with (OUT/"new-file-whitespace-checks.json").open("x") as f:
 json.dump({"result":"NO_WHITESPACE_DIAGNOSTICS","interpretation":"No-index differences signal exit 1; original Git diff --check independently exited 0.","files":checks},f,indent=2)
with (OUT/"final-commands-and-results.json").open("x") as f:
 json.dump({p.name:json.loads(p.read_text()) for p in OUT.glob("*.json")
 if isinstance(json.loads(p.read_text()),dict) and "command" in json.loads(p.read_text())},f,indent=2)
print(json.dumps({"reproducibility":json.loads((OUT/"reproducibility.json").read_text()),
 "changes":json.loads((OUT/"changed-files.json").read_text()),
 "counts":json.loads((OUT/"owner-review-final/owner-review.json").read_text())["physicalContext"]["counts"]},indent=2))
