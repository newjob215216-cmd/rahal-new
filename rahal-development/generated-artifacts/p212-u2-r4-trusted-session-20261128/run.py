"""Changed-path checks; never launches the Guardian or any SQLite connection."""
from pathlib import Path
from datetime import datetime,timezone
import hashlib,json,os,shutil,subprocess,tempfile,time
ROOT=Path.cwd()
BASE=Path(__file__).resolve().parent
OUT=BASE/"checks-attempt1"
OUT.mkdir(exist_ok=False)
SOURCE=ROOT/"artifacts/rahal/lib/rawEvidence/persistence"
NODE=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
LIB=Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
sha=lambda data:hashlib.sha256(data).hexdigest()
env={k:os.environ[k]for k in ["PATH","HOME","LANG","LC_ALL","TZ"]if k in os.environ}
env.update(NODE_ENV="test",CI="true")
def put(name,data):
 with (OUT/name).open("xb")as f:f.write(data)
def save(name,value):put(name,(json.dumps(value,indent=2)+"\n").encode())
def run(name,args,child_env=env):
 start=time.time()
 result=subprocess.run(args,env=child_env,cwd=ROOT,capture_output=True)
 put(name+".stdout",result.stdout);put(name+".stderr",result.stderr)
 save(name+".receipt.json",{"command":list(map(str,args)),"utc":datetime.now(timezone.utc).isoformat(),
  "cwd":str(ROOT),"exit_code":result.returncode,"elapsed_seconds":time.time()-start,
  "stdoutSHA256":sha(result.stdout),"stderrSHA256":sha(result.stderr),
  "environment":"nonsecret explicit allowlist, no live DB/provider credentials","nativeQualification":False})
 print(name,result.returncode,flush=True)
 if result.returncode:print(result.stdout.decode()+result.stderr.decode(),flush=True)
 return result
def require(name,args,child_env=env):
 result=run(name,args,child_env)
 assert result.returncode==0,name
 return result
def identity(label):
 identities=[]
 for name,path,expected in [("node",NODE,"0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
  ("support",LIB,"39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]:
  h=sha(path.read_bytes());tool=require(label+"-"+name+"-sha",["sha256sum",str(path)])
  assert tool.stdout.decode().split()[0]==h==expected
  require(label+"-"+name+"-elf",["readelf","-h",str(path)])
  s=path.resolve().stat()
  identities.append({"path":str(path),"resolved":str(path.resolve()),"sha256":h,"bytes":s.st_size,"dev":s.st_dev,"ino":s.st_ino})
 save(label+"-runtime-identities.json",identities)
bindings={str(p.relative_to(ROOT)):sha(p.read_bytes())for prefix in ["artifacts/rahal/lib/rawEvidence","scripts/p212","docs/authority"]
 for p in sorted((ROOT/prefix).rglob("*"))if p.is_file()}
save("current-inputs.json",bindings)
require("types",[shutil.which("node"),str(BASE/"check.mjs")])
require("compiler",["cc","--version"])
headers=NODE.parent.parent/"include/node"
flags=["-std=c11","-O2","-Wall","-Wextra","-Werror"]
require("lease-build",["cc",*flags,"-mtls-dialect=gnu","-fPIC","-shared","-I",str(headers),
 str(SOURCE/"inspectionLeaseA27.node.c"),"-ldl","-o",str(OUT/"lease.node")])
generator="""import fs from 'node:fs';import{inventory402,bindingHeader402}from './scripts/p212/allocation-inventory-a402.mjs';
const data=inventory402();fs.writeFileSync(process.argv[1],bindingHeader402(data),{flag:'wx'});
fs.writeFileSync(process.argv[2],JSON.stringify(data,null,2)+'\\n',{flag:'wx'});"""
require("source-bindings",[shutil.which("node"),"--input-type=module","-e",generator,
 str(OUT/"source-bindings.h"),str(OUT/"allocation-inventory.json")])
require("guardian-build",["cc",*flags,'-DRAHAL_SOURCE_BINDING_HEADER="'+str(OUT/"source-bindings.h")+'"',
 str(SOURCE/"inspectionGuardianA27.node.c"),"-o",str(OUT/"guardian-not-executed")])
require("protocol-build",["cc",*flags,str(SOURCE/"productionInspectionProtocol.node.test.c"),
 "-o",str(OUT/"protocol-test")])
require("protocol",[str(OUT/"protocol-test")])
require("diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",
 "-c","diff.autoRefreshIndex=false","diff","--check"])
identity("before")
scoped=dict(env,LD_LIBRARY_PATH=str(LIB.parent))
probe="""const fs=require('node:fs'),c=require('node:crypto');
const loaded=[...new Set(fs.readFileSync('/proc/self/maps','utf8').split('\\n').filter(x=>x.includes('libatomic.so')).map(x=>x.trim().split(/\\s+/).slice(5).join(' ')))];
if(process.versions.node!=='26.13.0'||loaded.length!==1)throw Error('UNAPPROVED_RUNTIME');
console.log(JSON.stringify({node:process.version,executable:fs.realpathSync(process.execPath),
support:loaded.map(path=>({path,resolved:fs.realpathSync(path),sha256:c.createHash('sha256').update(fs.readFileSync(path)).digest('hex')})),
sqliteOpened:false,exactMappingBackingIdentityClaimed:false}));"""
try:
 loaded=json.loads(require("loaded-runtime",[str(NODE),"-e",probe],scoped).stdout)
 assert loaded["support"][0]["resolved"]==str(LIB.resolve())
 assert loaded["support"][0]["sha256"]=="39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"
 root=Path(tempfile.mkdtemp(prefix="rahal-p212-r4-"))
 assert root.resolve()==root and root.stat().st_mode&0o777==0o700
 child=dict(scoped,RAHAL_P212_TEST_ROOT=str(root),RAHAL_R4_TEST_ADDON=str(OUT/"lease.node"))
 save("environment-policy.json",{"root":str(root),"mode":"0700","keys":list(child),"credentialValuesIncluded":False,
  "LD_LIBRARY_PATH":"command scoped","SQLiteConnectionsExpected":0,"GuardianAndOwnerLaunchesExpected":0})
 result=run("focused",[str(NODE),"--import","./scripts/p212/sqlite-isolation.mjs","--test",
  str(SOURCE/"productionInspectionSession.node.test.ts")],child)
 remaining=sorted(str(p.relative_to(root))for p in root.rglob("*"))
 save("fixture-root-results.json",{"remaining":remaining,"SQLiteAuditPresent":(root/"sqlite-targets.jsonl").exists(),
  "registeredSQLiteConnections":0 if not(root/"sqlite-targets.jsonl").exists()else"UNEXPECTED",
  "unknownObjectsDeleted":False})
 assert not remaining,"Never delete unexpected objects"
 root.rmdir()
 save("fixture-cleanup.json",{"root":str(root),"removed":not root.exists()})
 print(result.stdout.decode()+result.stderr.decode())
 assert result.returncode==0,"Retain and classify before any changed-input retry"
finally:identity("after")
