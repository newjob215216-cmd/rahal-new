"""Read-only inspection; writes only fresh, ignored investigation evidence."""
from pathlib import Path
import hashlib,json,subprocess,tarfile,zipfile,os,stat
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
G=['git','--no-optional-locks','-c','core.fsmonitor=false','-c',
   'core.untrackedCache=false','-c','diff.autoRefreshIndex=false']
H='965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5'
CANON='0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b'
OLD='adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0'
RET=ROOT/'generated-artifacts/p212-a33/runtime-recovery-public-verifier'
NODE=RET/'runtime/node-v26.13.0-linux-x64/bin/node'
LIB=Path('/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1')
def sha(p):
 with Path(p).open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
def save(n,v):
 with(OUT/n).open('x')as f:json.dump(v,f,indent=2);f.write('\n')
commands=[]
def run(name,args):
 p=subprocess.run(list(map(str,args)),cwd=ROOT,capture_output=True,timeout=180)
 for ext,data in [('stdout',p.stdout),('stderr',p.stderr)]:
  with(OUT/(name+'.'+ext)).open('xb')as f:f.write(data)
 commands.append({'name':name,'command':list(map(str,args)),'exitCode':p.returncode,
  'stdoutSHA256':hashlib.sha256(p.stdout).hexdigest(),'stderrSHA256':hashlib.sha256(p.stderr).hexdigest()})
 assert p.returncode==0,(name,p.returncode)
 return p.stdout
before=sha('.git/index')
identity=run('local-identity',G+['show','-s','--format=%H%n%T%n%P','HEAD']).decode().splitlines()
assert identity[0]==H
branch=run('branch',G+['symbolic-ref','--short','HEAD']).decode().strip()
assert branch=='chore/dev-workspace-auth-hardening'
assert run('status-before',G+['status','--porcelain=v1'])==b''
assert run('staged-before',G+['diff','--cached','--binary'])==b''
assert run('working-before',G+['diff','--binary'])==b''
save('baseline.json',dict(HEAD=identity[0],tree=identity[1],parent=identity[2],branch=branch,indexSHA256=before))
refs=run('current-remote-refs',G+['ls-remote','--symref','origin','HEAD',
 'refs/heads/main','refs/heads/chore/dev-workspace-auth-hardening']).decode()
assert H+'\trefs/heads/chore/dev-workspace-auth-hardening'in refs
assert 'f53eabb3c6a552b603d9d169a146281a765d2f86\trefs/heads/main'in refs
observed=[]
for label,p in [('node',NODE),('support',LIB)]:
 expected=CANON if label=='node'else'39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621'
 h=sha(p);a=run(label+'-sha256sum',['sha256sum',p]).decode().split()[0]
 b=run(label+'-openssl',['openssl','dgst','-sha256',p]).decode().split()[-1]
 assert h==a==b==expected
 run(label+'-file',['file','-L',p])
 run(label+'-elf',['readelf','-h','-l','-d','-n',p])
 s=p.stat();observed.append(dict(role=label,path=str(p),resolved=str(p.resolve()),
  SHA256=h,bytes=s.st_size,mode=oct(stat.S_IMODE(s.st_mode)),device=s.st_dev,inode=s.st_ino,
  executed=False,currentHashMatchesOwnerCorrection=True))
save('actual-files.json',observed)
chain={}
for name in ['SHASUMS256.txt','SHASUMS256.txt.sig','release-key.gpg','release-key.asc',
 'upstream-README.md','node-v26.13.0-linux-x64.tar.xz','node-v26.13.0-headers.tar.xz']:
 chain[name]={'bytes':(RET/name).stat().st_size,'SHA256':sha(RET/name)}
assert chain['node-v26.13.0-linux-x64.tar.xz']['SHA256']=='d28a96af6c38596f6d9d97c0ee531c13d238d757742387d1928de822d959e997'
home=OUT/'gpgv-empty';home.mkdir(mode=0o700,exist_ok=False)
signature=run('offline-signature',['gpgv','--homedir',home,'--keyring',RET/'release-key.gpg',
 '--status-fd=1',RET/'SHASUMS256.txt.sig',RET/'SHASUMS256.txt']).decode()
assert 'VALIDSIG C82FA3AE1CBEDC6BE46B9360C43CEC45C17AB93C 'in signature
with tarfile.open(RET/'node-v26.13.0-linux-x64.tar.xz','r:xz')as t:
 m=t.getmember('node-v26.13.0-linux-x64/bin/node')
 with t.extractfile(m)as f:h=hashlib.file_digest(f,'sha256').hexdigest()
 assert h==CANON
 chain['nodeArchiveMember']={'path':m.name,'bytes':m.size,'SHA256':h,'extracted':False}
sums=(RET/'SHASUMS256.txt').read_text()
for name in ['node-v26.13.0-linux-x64.tar.xz','node-v26.13.0-headers.tar.xz']:
 assert chain[name]['SHA256']+'  '+name in sums
save('archive-provenance.json',chain)
references=run('tracked-fingerprint-references',G+['grep','-n','-E',CANON+'|'+OLD,'HEAD','--',':!pnpm-lock.yaml']).decode()
rows=[]
for line in references.splitlines():
 _,path,number,text=line.split(':',3)
 rows.append(dict(path=path,line=int(number),value=CANON if CANON in text else OLD,text=text))
save('fingerprint-references.json',rows)
run('pin-regression-history',G+['show','--format=fuller','569e978c1369299d9a5b89c9e07e8ee00b0126fb','--',
 'artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts',
 'artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c'])
run('ci-inventory-introduction',G+['show','--format=fuller','6de302dafe3882e29c2c60bd48b659d00cd3b58e','--','scripts/ci/commands.json'])
run('pin-history',G+['log','--all','--format=%H %ad %s','--date=iso-strict',
 '-S',CANON,'--','scripts/p212/recover-runtime-a33.py','scripts/p212/README-a33.md',
 'artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts',
 'artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c'])
# Inventory named runtime candidates without executing them or traversing secrets.
candidates=[];roots=['/home/runner/workspace','/home/runner/.local','/home/runner/.cache',
 '/tmp','/opt','/usr/local/bin','/usr/bin']
for base in roots:
 for parent,dirs,files in os.walk(base,followlinks=False):
  dirs[:]=[n for n in dirs if n not in ['node_modules','.git','secrets','credentials']]
  for n in files:
   if n=='node'or n.startswith('node-v26')or n.startswith('node26'):
    p=Path(parent)/n
    try:
     if p.is_file():
      with p.open('rb')as f:magic=f.read(4)
      candidates.append({'path':str(p),'bytes':p.stat().st_size,'isELF':magic==b'\x7fELF',
       'SHA256':sha(p),'resolved':str(p.resolve())})
    except (OSError,PermissionError):pass
nix=run('nix-store-runtime-search',['find','/nix/store','-maxdepth','3','-path','*26.13*','-name','node','-print']).decode()
save('runtime-candidate-search.json',dict(roots=roots,excludedDirectories=['node_modules','.git','secrets','credentials'],
 filenameCriteria=['node','node-v26*','node26*'],candidates=candidates,
 nixStore26_13CandidateSearch=nix.splitlines(),
 limits='Named-candidate search, not global proof that an arbitrarily renamed or inaccessible binary does not exist.'))
archive_nodes=[];zip_names=[];zip_errors=[]
for base in ['attached_assets','generated-artifacts']:
 for p in Path(base).rglob('*.zip'):
  if 'node_modules'in p.parts:continue
  zip_names.append(str(p))
  try:
   with zipfile.ZipFile(p)as z:
    for i in z.infolist():
     if not i.is_dir()and Path(i.filename).name=='node'and i.file_size>1000000:
      with z.open(i)as f:h=hashlib.file_digest(f,'sha256').hexdigest()
      archive_nodes.append({'archive':str(p),'member':i.filename,'bytes':i.file_size,'SHA256':h})
  except (zipfile.BadZipFile,OSError)as e:zip_errors.append({'archive':str(p),'error':type(e).__name__})
save('retained-zip-search.json',dict(archives=zip_names,archiveCount=len(zip_names),nodeMembers=archive_nodes,
 errors=zip_errors,criteria='Member basename node, size > 1000000; no recursive extraction or nested archive expansion'))
assert not zip_errors
# Preserve exact raw source/authority/receipt inputs without changing the originals.
inputs=[
 'attached_assets/Pasted-We-have-completed-the-Development-publication-and-exact_1795897688588.txt',
 'attached_assets/RAHAL_P2.12_A33_U2_RECOVERY_AND_IMPLEMENTATION_1795270752452.md',
 'attached_assets/RAHAL_P2.12_A37.1_MASTER_REPLIT_ONLY_SEQUENTIAL_CLOSURE_1795294665949.md',
 'scripts/p212/owner-canonical-support-correction.md','scripts/p212/README-a33.md',
 'scripts/p212/build-a422.py','scripts/p212/recover-runtime-a33.py',
 'scripts/ci/commands.json','scripts/ci/run.py','.github/workflows/rahal-component.yml',
 '.github/workflows/rahal-u2-qualification.yml','.github/actions/rahal-setup/action.yml',
 'artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts',
 'artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c',
 'artifacts/rahal/lib/rawEvidence/persistence/sealedImageA415.node.h',
 'artifacts/rahal/lib/rawEvidence/persistence/buildA29.node.mjs',
 'artifacts/rahal/lib/rawEvidence/persistence/qualificationRunA29.node.py',
 'artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts',
 'artifacts/rahal/lib/rawEvidence/persistence/u2-a22-build-report.md',
 'artifacts/rahal/lib/rawEvidence/persistence/u2-a27-build-report.md',
 'generated-artifacts/p212-a33/runtime-recovery-public-verifier/recovery.json',
 'generated-artifacts/p212-a33/owner-approved-executable/recovery.json',
 'generated-artifacts/p212-a33/canonical-support-final/checkpoint.json',
 'generated-artifacts/p212-a422/continuation-1795437101365848337/runtime-identity-reconciliation.json',
 'generated-artifacts/p212-u2-r5-full-fixture-20261128/TEST_RESULTS.json',
 'generated-artifacts/p212-u2-r5-full-fixture-20261128/run.py',
 'generated-artifacts/p212-u2-r5-full-fixture-20261128/identity.mjs',
 'generated-artifacts/p212-u2-r5-full-fixture-20261128/attempt1/before-runtime-identities.json',
 'generated-artifacts/p212-u2-r5-full-fixture-20261128/attempt1/after-runtime-identities.json',
 'generated-artifacts/p212-u2-r5-full-fixture-20261128/attempt1/sqlite-runtime-identity.stdout',
 'generated-artifacts/p212-u2-r5-full-fixture-20261128/attempt1/full-r5-fixture.json',
 'generated-artifacts/p212-u2-development-publication-20261128/original-artifacts/component/component-blocked-0.json',
 'generated-artifacts/p212-a34/sqlite-sdk/receipt.json','docs/engineering/CONTINUOUS_TESTING.md']
for name in ['SHASUMS256.txt','SHASUMS256.txt.sig','release-key.gpg','release-key.asc','upstream-README.md']:
 inputs.append(str((RET/name).relative_to(ROOT)))
bindings={}
for name in inputs:
 p=ROOT/name;data=p.read_bytes();target=OUT/'inputs'/name
 target.parent.mkdir(parents=True,exist_ok=True)
 with target.open('xb')as f:f.write(data)
 bindings[name]={'bytes':len(data),'SHA256':hashlib.sha256(data).hexdigest()}
save('input-bindings.json',bindings)
baseline=json.loads((ROOT/'generated-artifacts/p212-u2-development-publication-20261128/after-source-manifest.json').read_text())
count=0
for name,record in baseline['files'].items():
 assert record['kind']=='file'and sha(ROOT/name)==record['sha256'],name
 count+=1
assert run('status-after',G+['status','--porcelain=v1'])==b''
assert run('staged-after',G+['diff','--cached','--binary'])==b''
assert run('working-after',G+['diff','--binary'])==b''
assert sha('.git/index')==before
save('preservation.json',dict(HEAD=H,tree=identity[1],branch=branch,indexSHA256Before=before,indexSHA256After=sha('.git/index'),
 stagedDiffEmpty=True,workingDiffEmpty=True,workingTreeClean=True,unchangedSourceEntries=count,
 NodeCandidatesExecuted=0,nativeBuilds=0,applicationTests=0,qualificationRuns=0,
 SQLiteOpens=0,GuardianOwnerLaunches=0,hostedDispatchesOrReruns=0,GitWrites=0,
 reportOnlyWritesUnder=str(OUT.relative_to(ROOT))))
save('commands.json',commands)
print(json.dumps({'canonicalExecutable':CANON,'sourceRequiredExecutable':OLD,
 'ELFCandidatesFound':sum(p['isELF']for p in candidates),'zipArchivesExamined':len(zip_names),
 'archiveNodeMembers':len(archive_nodes),'canonicalRuntimeExecuted':False,
 'offlineSignatureVerified':True,'sourceFilesPreserved':count,
 'canonicalReferences':sum(r['value']==CANON for r in rows),'supersededReferences':sum(r['value']==OLD for r in rows),
 'indexSHA256':before},indent=2))
