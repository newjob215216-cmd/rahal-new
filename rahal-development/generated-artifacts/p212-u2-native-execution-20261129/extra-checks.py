from pathlib import Path
import runpy,json,hashlib,subprocess,platform,shutil
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(out/"binding-stable/current-source-catalog.h")+'"']
def check(name,args):
 run(name,args)
 if t["records"][-1]["exit"]:raise SystemExit("PREREQUISITE_FAILED:"+name)
old=out/"attempt-3-inputs";old.mkdir(exist_ok=True)
shutil.copy2(out/"reader-fixture.so",old/"reader-fixture.so")
for name,file,flags in [
 ("reader-fixture-physical","scripts/p212/reader-execution-fixture.c",["-fPIC","-shared","-Wl,-z,defs"]),
 ("native-read-payload","scripts/p212/native-read-references.test.c",["-ffunction-sections","-fdata-sections","-Wl,--gc-sections","-Wl,-z,defs"]),
 ("session-identities","scripts/p212/session-retirement.test.c",["-Wl,-z,defs"]),
]:
 target=out/(name+(".so" if "-shared" in flags else ""))
 check("build-"+name,cc+[file,*flags,"-MD","-MF",str(out/(name+".d")),"-o",str(target)])
 if "-shared" not in flags:check(name,[str(target)])
shutil.copy2(out/"reader-fixture-physical.so",out/"reader-fixture.so")
check("physical-86-current",["node","--experimental-strip-types","--test","--test-name-pattern","all 86","scripts/p212/owned-execution-lifetimes.test.mjs"])
check("diff-check-delivery",["git","--no-optional-locks","diff","--check"])
check("node-runtime-identity",["node","-p","JSON.stringify({execPath:process.execPath,version:process.version,versions:process.versions,arch:process.arch,platform:process.platform})"])
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
runtime=json.loads((out/"node-runtime-identity.stdout").read_text())
runtime["sha256"]=sha(runtime["execPath"])
runtime["compiler"]={"path":str(Path(shutil.which("cc")).resolve()),"sha256":sha(Path(shutil.which("cc")).resolve()),
 "version":subprocess.check_output(["cc","--version"],text=True)}
runtime["kernel"]=platform.uname()._asdict()
runtime["qualification"]=False
(out/"RUNTIME_IDENTITIES.json").write_text(json.dumps(runtime,indent=2))
(out/"receipts-extra.json").write_text(json.dumps(t["records"],indent=2))
