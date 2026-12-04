"""Final generated binding is a CHANGED compiler input after receipt repair.
No application/Guardian entrypoint or SQLite open is executed."""
from pathlib import Path
import subprocess,json,hashlib,shlex,os
OUT=Path(__file__).resolve().parent
P="artifacts/rahal/lib/rawEvidence/persistence/"
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
node="""import fs from 'node:fs';import {inventory402,bindingHeader402} from './scripts/p212/allocation-inventory-a402.mjs';
const r=inventory402();fs.writeFileSync('generated-artifacts/p212-u2-integrated-20261129/source-catalog-final.h',bindingHeader402(r),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:r.sourceSHA256,sites:r.sites.length}));"""
records=[]
def run(name,command):
 r=subprocess.run(command,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 for ext,b in [("stdout",r.stdout),("stderr",r.stderr)]:
  with (OUT/(name+"."+ext)).open("xb") as f:f.write(b)
 records.append({"name":name,"command":command,"exit":r.returncode,"cwd":str(Path.cwd()),
  "stdoutSHA256":hashlib.sha256(r.stdout).hexdigest(),"stderrSHA256":hashlib.sha256(r.stderr).hexdigest()})
 print(name,r.returncode,flush=True)
 if r.returncode:raise RuntimeError(name)
 return r.stdout
run("binding-final",["node","--input-type=module","-e",node])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu"]
inc=["-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(OUT/"source-catalog-final.h")+'"']
deps={}
for label,file in [("guardian","inspectionGuardianA27.node.c"),("host","connectionHostA29.node.c")]:
 raw=run("dependencies-"+label+"-final",cc+inc+["-MM","-MT",label,P+file]).decode().replace("\\\n"," ")
 paths=shlex.split(raw.split(":",1)[1])
 deps[label]={p:{"sha256":sha(p),"bytes":Path(p).stat().st_size} for p in paths}
 run("syntax-"+label+"-final",cc+inc+["-fsyntax-only",P+file])
run("native-build-final",cc+inc+["-ffunction-sections","-fdata-sections",
 "scripts/p212/integrated-storage-metadata.test.c","-Wl,--gc-sections","-o",str(OUT/"storage-metadata-final")])
run("native-predicates-final",[str(OUT/"storage-metadata-final")])
run("storage-policy-build-final",cc+inc+["scripts/p212/storage-site-policy.test.c","-o",str(OUT/"storage-policy-final")])
run("storage-policy-final",[str(OUT/"storage-policy-final")])
node26=Path("generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node")
support=Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
identities=[]
for name,p,expected in [
 ("APPROVED_EXECUTABLE_NOT_EXECUTED",node26,"0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
 ("RETAINED_SUPPORT_NOT_LOADED",support,"39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]:
 one=run(name+"-sha256sum",["sha256sum",str(p)]).decode().split()[0]
 two=run(name+"-openssl",["openssl","dgst","-sha256",str(p)]).decode().strip().split()[-1]
 assert one==two==sha(p)==expected,name
 st=p.stat()
 identities.append({"role":name,"path":str(p),"realPath":str(p.resolve()),"sha256":one,
  "bytes":st.st_size,"device":st.st_dev,"inode":st.st_ino,"loadedOrExecuted":False})
headers=Path("generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node")
sqlite=Path("generated-artifacts/p212-a34/sqlite-sdk/sqlite3.h")
report={"nativeCurrentDependencies":deps,"bindingHeader":{"path":str(OUT/"source-catalog-final.h"),
 "sha256":sha(OUT/"source-catalog-final.h")},"identityChecksOnly":identities,
 "nodeApiHeader":{"path":str(headers/"node_api.h"),"sha256":sha(headers/"node_api.h")},
 "sqliteHeader":{"path":str(sqlite),"sha256":sha(sqlite)},
 "toolingRuntime":"Node22; not approved Node26 qualification","actualLoadedSupportObserved":False,
 "SQLiteOpened":False,"NapiLoaded":False,"GuardianOrOwnerLaunched":False}
with (OUT/"runtime-and-build-input-identities.json").open("x") as f:json.dump(report,f,indent=2)
with (OUT/"final-native-command-receipts.json").open("x") as f:json.dump(records,f,indent=2)
