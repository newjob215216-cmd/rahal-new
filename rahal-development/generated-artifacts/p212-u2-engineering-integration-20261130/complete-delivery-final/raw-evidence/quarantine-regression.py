from pathlib import Path
import runpy,sys,json
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
tag=sys.argv[1]
for name,file in [("core","local-core-boundary.test.c"),("resource","resource-callback-custody.test.c")]:
 target=out/(name+"-"+tag)
 run(name+"-compile-"+tag,["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
  "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
  "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
  "-ffunction-sections","-fdata-sections","-Wl,--gc-sections",
  "scripts/p212/"+file,"-MD","-MF",str(target)+".d","-o",str(target)])
 if t["records"][-1]["exit"]==0:run(name+"-run-"+tag,[str(target)])
with (out/("quarantine-"+tag+".json")).open("x") as f:json.dump(t["records"],f,indent=2)
