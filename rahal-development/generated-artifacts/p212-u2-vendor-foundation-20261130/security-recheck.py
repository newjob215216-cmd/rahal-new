from pathlib import Path
import sys,subprocess,json,shutil
sys.path.insert(0,str(Path.cwd()))
from scripts.p212.verification.engine import Evidence
from scripts.p212.verification.run import GROUPS,aggregate
root=Path.cwd();out=Path(__file__).resolve().parent
node=root/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
e=Evidence(out/"security-regressions-final",node)
e.run("secret-policy-regressions",[node,"--test","scripts/security/security.test.mjs"],
      [*root.glob("scripts/security/*")],reuse=False,timeout=240)
e.finish("security-policy",[])
command=[sys.executable,"-B","-m","scripts.p212.verification.run","source","--out",str(out/"source-repaired-final"),
 "--node",str(node),"--sdk",str(root/"generated-artifacts/p212-a34/sqlite-sdk"),
 "--napi",str(root/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node")]
r=subprocess.run(command,capture_output=True)
for name,value in (("stdout",r.stdout),("stderr",r.stderr)):
 (out/("source-repaired-driver."+name)).write_bytes(value)
(out/"source-repaired-driver.json").write_text(json.dumps({"command":command,"exitCode":r.returncode},indent=2))
selected=out/"selected-components";selected.mkdir()
origins={}
for group in GROUPS:
 origin=out/"source-repaired-final" if group=="source" else out/"components-final"/group
 target=selected/group;target.mkdir()
 for p in origin.iterdir():
  if p.is_file() and p.suffix in {".json",".stdout",".stderr"}:shutil.copyfile(p,target/p.name)
 origins[group]=str(origin.relative_to(out))
(out/"SELECTED_COMPONENT_ORIGINS.json").write_text(json.dumps(origins,indent=2))
sys.exit(aggregate(selected,out/"CURRENT_COMPONENT_AGGREGATE.json") or
         (0 if all(x.get("disposition")=="PASSED" for x in e.records) else 1))
