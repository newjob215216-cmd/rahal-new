"""Only affected TS/tests/diff; reuse unchanged native build, never actors/DB."""
from pathlib import Path
from datetime import datetime,timezone
import hashlib,json,os,shutil,subprocess,tempfile,time
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent;CHECKS=OUT/"checks"
CHECKS.mkdir(exist_ok=False)
PRIOR=ROOT/"generated-artifacts/p212-u2-r4-trusted-session-20261128"
NODE=ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
LIB=Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
sha=lambda data:hashlib.sha256(data).hexdigest()
env={k:os.environ[k]for k in ["PATH","HOME","LANG","LC_ALL","TZ"]if k in os.environ}
env.update(NODE_ENV="test",CI="true")
def put(name,data):
 with(CHECKS/name).open("xb")as f:f.write(data)
def save(name,data):put(name,(json.dumps(data,indent=2)+"\n").encode())
def run(name,args,child_env=env):
 start=time.time();p=subprocess.run(args,cwd=ROOT,env=child_env,capture_output=True)
 put(name+".stdout",p.stdout);put(name+".stderr",p.stderr)
 save(name+".receipt.json",{"command":list(map(str,args)),"UTC":datetime.now(timezone.utc).isoformat(),
  "cwd":str(ROOT),"exitCode":p.returncode,"elapsedSeconds":time.time()-start,
  "stdoutSHA256":sha(p.stdout),"stderrSHA256":sha(p.stderr),
  "environment":"ordinary read-only workspace Git"if child_env is None else"nonsecret test/tool allowlist",
  "NativeQualification":False})
 print(name,p.returncode,flush=True)
 if p.returncode:print(p.stdout.decode()+p.stderr.decode(),flush=True)
 assert p.returncode==0,"Preserve first failure; classify before repair/retry: "+name
 return p
before=json.loads((OUT/"before-source-manifest.json").read_text())["files"]
native=PRIOR/"checks-attempt1/lease.node"
native_binding=json.loads((PRIOR/"BUILD_ARTIFACTS.json").read_text())["checks-attempt1/lease.node"]
assert sha(native.read_bytes())==native_binding["sha256"]
prior_inputs=json.loads((PRIOR/"checks-attempt1/current-inputs.json").read_text())
native_inputs={n:h for n,h in prior_inputs.items()if n.endswith((".c",".h"))}
assert all(sha((ROOT/n).read_bytes())==h for n,h in native_inputs.items())
header_bindings=json.loads((PRIOR/"BUILD_HEADER_BINDINGS.json").read_text())
assert all(sha((ROOT/n).read_bytes())==h for n,h in header_bindings.items())
save("reused-native.json",{"originalArtifact":str(native),"artifact":native_binding,
 "unchangedNativeSourceAndHeaders":native_inputs,"unchangedNodeHeaders":header_bindings,
 "previousLeaseBuildReceipt":json.loads((PRIOR/"checks-attempt1/lease-build.receipt.json").read_text()),
 "leaseRecompiled":False,"GuardianBuiltOrRun":False,"unaffectedProtocolTestRerun":False,
 "priorGuardianCompile":"historical only, not asserted current TS-binding/qualification"})
run("types",[shutil.which("node"),str(OUT/"check.mjs")])
def identity(label):
 result=[]
 for name,path,expected in [("node",NODE,"0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"),
  ("support",LIB,"39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")]:
  h=sha(path.read_bytes())
  assert run(label+"-"+name+"-sha256sum",["sha256sum",str(path)]).stdout.decode().split()[0]==h==expected
  run(label+"-"+name+"-elf",["readelf","-h",str(path)])
  s=path.resolve().stat()
  result.append({"path":str(path),"resolved":str(path.resolve()),"sha256":h,"bytes":s.st_size,"dev":s.st_dev,"ino":s.st_ino})
 save(label+"-runtime.json",result)
identity("before")
scoped=dict(env,LD_LIBRARY_PATH=str(LIB.parent))
probe="""const fs=require('node:fs'),c=require('node:crypto');
const paths=[...new Set(fs.readFileSync('/proc/self/maps','utf8').split('\\n').filter(x=>x.includes('libatomic.so')).map(x=>x.trim().split(/\\s+/).slice(5).join(' ')))];
if(process.versions.node!=='26.13.0'||paths.length!==1)throw Error('UNAPPROVED_RUNTIME');
console.log(JSON.stringify({node:process.version,executable:fs.realpathSync(process.execPath),
loadedSupport:paths.map(path=>({path,resolved:fs.realpathSync(path),sha256:c.createHash('sha256').update(fs.readFileSync(path)).digest('hex')})),
sqliteOpened:false,exactKernelMappingBackingIdentityClaimed:false}));"""
try:
 actual=json.loads(run("loaded-runtime",[str(NODE),"-e",probe],scoped).stdout)
 assert actual["loadedSupport"][0]["resolved"]==str(LIB.resolve())
 assert actual["loadedSupport"][0]["sha256"]=="39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"
 root=Path(tempfile.mkdtemp(prefix="rahal-p212-r4-a22-"))
 assert root.resolve()==root and root.stat().st_mode&0o777==0o700
 child=dict(scoped,RAHAL_P212_TEST_ROOT=str(root),RAHAL_R4_TEST_ADDON=str(native))
 save("environment-policy.json",{"privateRoot":str(root),"mode":"0700","keys":list(child),
  "secretsOrDatabaseCredentialsPassed":False,"LD_LIBRARY_PATH":"command scoped",
  "expectedSQLiteConnections":0,"expectedGuardianOwnerLaunches":0})
 run("focused",[str(NODE),"--import","./scripts/p212/sqlite-isolation.mjs","--test",
  "artifacts/rahal/lib/rawEvidence/persistence/productionInspectionSession.node.test.ts"],child)
 remaining=sorted(str(p.relative_to(root))for p in root.rglob("*"))
 save("cleanup.json",{"root":str(root),"remaining":remaining,"SQLiteConnectionAudit":(root/"sqlite-targets.jsonl").exists(),
  "unknownObjectsDeleted":False})
 assert not remaining,"Retain unknown objects, never recursive cleanup"
 root.rmdir()
 save("cleanup-confirmed.json",{"privateRootRemoved":not root.exists(),"registeredSQLiteConnections":0,
  "productionLeaseCreated":False,"GuardianOwnerLaunches":0,"positiveAuthenticatedSession":"NOT_RUN"})
finally:identity("after")
run("diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",
 "-c","diff.autoRefreshIndex=false","diff","--check"],None)
print((CHECKS/"focused.stdout").read_text()+(CHECKS/"focused.stderr").read_text())
