"""Record one authorized engineering command without serializing environment."""
import hashlib,json,subprocess,sys,time
from pathlib import Path
out=Path(__file__).resolve().parent
name,*command=sys.argv[1:]
if not name or not command:raise ValueError("command required")
target=out/name
target.mkdir(exist_ok=False)
def inputs():
 return {str(p):hashlib.sha256(p.read_bytes()).hexdigest()
         for p in [Path("pnpm-workspace.yaml"),Path("pnpm-lock.yaml"),
                   *sorted(Path(".").glob("artifacts/*/package.json")),
                   *sorted(Path(".").glob("lib/*/package.json"))] if p.is_file()}
before=inputs();started=time.time_ns()
with (target/"stdout").open("xb") as stdout,(target/"stderr").open("xb") as stderr:
 r=subprocess.run(command,stdout=stdout,stderr=stderr)
record={"command":command,"exitCode":r.returncode,"started":started,
 "finished":time.time_ns(),"inputsBefore":before,"inputsAfter":inputs(),
 "stdoutSHA256":hashlib.sha256((target/"stdout").read_bytes()).hexdigest(),
 "stderrSHA256":hashlib.sha256((target/"stderr").read_bytes()).hexdigest(),
 "scope":"AUTHORIZED_ENGINEERING_NOT_QUALIFICATION"}
(target/"receipt.json").write_text(json.dumps(record,indent=2))
print(json.dumps({"command":command,"exitCode":r.returncode,"evidence":str(target)}))
sys.exit(r.returncode)
