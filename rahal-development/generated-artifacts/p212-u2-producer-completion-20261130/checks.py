from pathlib import Path
import runpy,json,sys,hashlib
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
n=sys.argv[1];binding=out/("binding-"+n);binding.mkdir()
g=Path("generated-artifacts/p212-u2-native-execution-20261129/current-binding.py").read_text()
exec(compile(g,"retained-current-binding.py","exec"),{"__file__":str(binding/"current-binding.py")})
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(binding/"current-source-catalog.h")+'"']
cases=[
 ("guardian","artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c",["-Wl,-z,defs"],False),
 ("reader","artifacts/rahal/lib/rawEvidence/persistence/catalogCombinedA28.node.c",["-fPIC","-shared","-Wl,-z,defs"],False),
 ("host","artifacts/rahal/lib/rawEvidence/persistence/connectionHostA29.node.c",["-fPIC","-shared"],False),
 ("remaining-backup","scripts/p212/remaining-backup-fixture.c",["-fPIC","-shared","-Wl,-z,defs"],False),
 ("remaining-native","scripts/p212/remaining-native-connections.test.c",["-Wl,-z,defs"],True),
 ("remaining-r39","scripts/p212/remaining-r39-connections.test.c",["-Wl,-z,defs"],True),
 ("remaining-provider","scripts/p212/remaining-provider-connections.test.c",["-Wl,-z,defs"],True),
 ("remaining-storage","scripts/p212/remaining-storage-connections.test.c",["-Wl,-z,defs"],True)]
for name,source,flags,execute in cases:
 target=out/(name+(".so" if "-shared" in flags else "-"+n))
 run(name+"-build-"+n,cc+[source,*flags,"-MD","-MF",str(out/(name+"-"+n+".d")),"-o",str(target)])
 if execute and not t["records"][-1]["exit"]:
  args=[str(out)] if name in ["remaining-provider","remaining-storage"] else []
  run(name+"-cases-"+n,[str(target),*args])
reuse=Path("generated-artifacts/p212-u2-local-construction-20261129/owned-sqlite-scope.so")
with (out/("reused-statement-extension-"+n+".json")).open("x") as f:
 json.dump({"path":str(reuse),"sha256":hashlib.sha256(reuse.read_bytes()).hexdigest(),
  "buildReceipt":json.loads(Path("generated-artifacts/p212-u2-local-construction-20261129/owned-sqlite-scope-build-first.receipt.json").read_text()),
  "sourceUnchanged":True,"historicalTestsRerun":False},f,indent=2)
run("typescript-"+n,["node",str(out/"compile.mjs"),"-"+n])
run("new-connections-"+n,["node","--experimental-strip-types","--test","scripts/p212/remaining-producer-connections.test.mjs"])
run("static-"+n,["node","--experimental-strip-types",str(out/"static.mjs"),"-"+n])
run("diff-check-"+n,["git","--no-optional-locks","-c","core.fsmonitor=false",
 "-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false","diff","--check"])
with (out/("receipts-"+n+".json")).open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
