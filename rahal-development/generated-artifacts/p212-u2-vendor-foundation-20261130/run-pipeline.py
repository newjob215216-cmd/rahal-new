from pathlib import Path
import concurrent.futures,json,subprocess,sys
sys.path.insert(0,str(Path.cwd()))
from scripts.p212.verification.run import GROUPS,aggregate
root=Path.cwd();out=Path(__file__).resolve().parent
label=sys.argv[1] if len(sys.argv)>1 else "components-final"
base=out/label;base.mkdir(exist_ok=False)
def run(group):
    command=[sys.executable,"-B","-m","scripts.p212.verification.run",group,
      "--out",str(base/group),
      "--node",str(root/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"),
      "--sdk",str(root/"generated-artifacts/p212-a34/sqlite-sdk"),
      "--napi",str(root/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node")]
    result=subprocess.run(command,capture_output=True)
    for name,payload in (("stdout",result.stdout),("stderr",result.stderr)):
        with (out/(label+"-"+group+"-driver."+name)).open("xb") as f:f.write(payload)
    record={"group":group,"command":command,"exitCode":result.returncode}
    print(json.dumps(record),flush=True);return record
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    records=list(pool.map(run,GROUPS))
(out/(label+"-drivers.json")).write_text(json.dumps(records,indent=2))
sys.exit(aggregate(base,out/(label+"-aggregate.json")))
