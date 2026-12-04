from pathlib import Path
from datetime import datetime,timezone
import hashlib,json,os,stat,subprocess,tempfile,time
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
CHECKS=OUT/'attempt1';CHECKS.mkdir(exist_ok=False)
AUDIT=CHECKS/'audit';AUDIT.mkdir(mode=0o700)
NODE=ROOT/'generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node'
LIB=Path('/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1')
sha=lambda b:hashlib.sha256(b).hexdigest()
def save(name,data):
 with (CHECKS/name).open('x')as f:json.dump(data,f,indent=2);f.write('\n')
env={k:os.environ[k]for k in ['PATH','HOME','LANG','LC_ALL','TZ']if k in os.environ}
env.update(CI='true',NODE_ENV='test')
def run(name,args,child_env=env):
 started=time.time();p=subprocess.run(list(map(str,args)),cwd=ROOT,env=child_env,capture_output=True,timeout=240)
 (CHECKS/(name+'.stdout')).write_bytes(p.stdout);(CHECKS/(name+'.stderr')).write_bytes(p.stderr)
 save(name+'.json',{'command':list(map(str,args)),'cwd':str(ROOT),'UTC':datetime.now(timezone.utc).isoformat(),
  'exitCode':p.returncode,'elapsedSeconds':time.time()-started,
  'stdoutSHA256':sha(p.stdout),'stderrSHA256':sha(p.stderr),
  'inputManifestSHA256':sha((OUT/'before-source-manifest.json').read_bytes()),
  'observerSHA256':sha((OUT/'observe.mjs').read_bytes())})
 print(name,p.returncode,flush=True)
 return p
pins=[('node',NODE,'0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b'),
 ('support',LIB,'39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621')]
def identities(label):
 rows=[]
 for name,path,expected in pins:
  digest=sha(path.read_bytes())
  a=run(label+'-'+name+'-sha256sum',['sha256sum',path])
  b=run(label+'-'+name+'-openssl',['openssl','dgst','-sha256',path])
  assert a.returncode==b.returncode==0 and a.stdout.decode().split()[0]==b.stdout.decode().split()[-1]==digest==expected
  assert run(label+'-'+name+'-elf',['readelf','-h',path]).returncode==0
  s=path.stat();rows.append({'path':str(path),'resolved':str(path.resolve()),'sha256':digest,
   'bytes':s.st_size,'device':s.st_dev,'inode':s.st_ino})
 save(label+'-runtime-identities.json',rows)
identities('before')
private=Path(tempfile.mkdtemp(prefix='rahal-p212-r5-full-'))
s=private.lstat()
assert private.resolve()==private and stat.S_ISDIR(s.st_mode) and s.st_uid==os.getuid() and stat.S_IMODE(s.st_mode)==0o700
save('private-root.json',{'path':str(private),'realpath':str(private.resolve()),'uid':s.st_uid,
 'runnerUID':os.getuid(),'mode':oct(stat.S_IMODE(s.st_mode)),'device':s.st_dev,'inode':s.st_ino})
child=dict(env,LD_LIBRARY_PATH=str(LIB.parent),RAHAL_P212_TEST_ROOT=str(private),RAHAL_R5_AUDIT_DIR=str(AUDIT))
assert 'DATABASE_URL'not in child and 'MIGRATION_DATABASE_URL'not in child
save('environment-policy.json',{'keys':sorted(child),'DATABASE_URL':'ABSENT','MIGRATION_DATABASE_URL':'ABSENT',
 'otherInheritedCredentials':'NONE; environment allowlist','LD_LIBRARY_PATH':'COMMAND_SCOPED',
 'productionStore':False,'GuardianOwnerLaunch':False,'A22Bypass':False})
preloads=[NODE,'--import','./scripts/p212/sqlite-isolation.mjs','--import',str(OUT/'observe.mjs')]
identity=run('sqlite-runtime-identity',[*preloads,str(OUT/'identity.mjs')],child)
assert identity.returncode==0,identity.stderr.decode()
result=run('full-r5-fixture',[*preloads,'--test','--test-reporter=tap',
 'artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts'],child)
# Never erase first failures or unknown disposable objects.
targets=private/'sqlite-targets.jsonl'
if targets.exists():
 t=targets.lstat();assert stat.S_ISREG(t.st_mode)and t.st_nlink==1
 (CHECKS/'sqlite-targets.jsonl').write_bytes(targets.read_bytes())
 targets.unlink()
remaining=[]
for p in sorted(private.rglob('*')):
 s=p.lstat();remaining.append({'path':str(p),'relative':str(p.relative_to(private)),
  'mode':oct(stat.S_IMODE(s.st_mode)),'uid':s.st_uid,'device':s.st_dev,'inode':s.st_ino,
  'bytes':s.st_size,'symlink':stat.S_ISLNK(s.st_mode)})
save('remaining-files.json',{'root':str(private),'remaining':remaining,'unknownObjectsDeleted':False})
if not remaining:private.rmdir()
save('cleanup.json',{'privateRootRemoved':not private.exists(),'remainingCount':len(remaining),
 'sqlitePathAuditPreserved':targets.name,'auditLogsOutsideDisposableRoot':True})
identities('after')
print(result.stdout.decode()[-6000:]+result.stderr.decode(),flush=True)
assert result.returncode==0,'Preserved first suite failure; diagnose from raw stdout/stderr before repair.'
assert not remaining,'Preserve unknown fixture objects; do not recursively delete.'
