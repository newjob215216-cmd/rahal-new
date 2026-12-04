from pathlib import Path
import hashlib,json,os,subprocess,time,sys
OUT=Path(__file__).resolve().parent
CHECKS=OUT/(sys.argv[1] if len(sys.argv)>1 else 'checks-attempt1')
CHECKS.mkdir(exist_ok=False)
NODE=Path('generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node').resolve()
LIB=Path('/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1')
sha=lambda b:hashlib.sha256(b).hexdigest()
inputs={str(p):sha(p.read_bytes()) for base in ['artifacts/rahal/lib/rawEvidence','scripts/p212'] for p in sorted(Path(base).rglob('*'))
 if p.is_file() and not p.is_symlink() and 'native-artifacts' not in p.parts and p.suffix in ['.ts','.mjs','.c','.h']}
(CHECKS/'current-inputs.json').write_text(json.dumps(inputs,sort_keys=True,indent=2))
env={k:os.environ[k] for k in ['PATH','HOME','LANG','LC_ALL','TZ'] if k in os.environ}
env.update(CI='true',NODE_ENV='test')
def run(label,args,environment=env):
 start=time.time()
 result=subprocess.run(list(map(str,args)),env=environment,capture_output=True)
 (CHECKS/(label+'.stdout')).write_bytes(result.stdout)
 (CHECKS/(label+'.stderr')).write_bytes(result.stderr)
 (CHECKS/(label+'.json')).write_text(json.dumps({'command':list(map(str,args)),'exitCode':result.returncode,
  'elapsedSeconds':time.time()-start,'stdoutSHA256':sha(result.stdout),'stderrSHA256':sha(result.stderr),
  'currentInputManifestSHA256':sha((CHECKS/'current-inputs.json').read_bytes())},indent=2))
 print(label,result.returncode,flush=True)
 if result.returncode:print(result.stdout.decode()+result.stderr.decode(),flush=True)
 assert result.returncode==0, 'First failure preserved: '+label
 return result
identities=[]
for label,path,expected in [('node',NODE,'0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b'),
 ('support',LIB,'39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621')]:
 digest=sha(path.read_bytes())
 assert run(label+'-sha256sum',['sha256sum',path]).stdout.decode().split()[0]==digest==expected
 run(label+'-elf',['readelf','-h',path])
 identities.append({'path':str(path),'resolved':str(path.resolve()),'sha256':digest})
(CHECKS/'runtime-identities.json').write_text(json.dumps(identities,indent=2))
is_r5=CHECKS.name=='checks-r5'
roots=['physicalFixtureIdentity.node.ts','physicalFixtureIdentity.node.test.ts','physicalCatalogFile.node.test.ts'] if is_r5 else []
run('types',['node',OUT/'check.mjs',*roots])
child=dict(env,LD_LIBRARY_PATH=str(LIB.parent))
run('loaded-runtime',[NODE,'-e',"""const fs=require('node:fs'),c=require('node:crypto');
const paths=[...new Set(fs.readFileSync('/proc/self/maps','utf8').split('\\n').filter(x=>x.includes('libatomic.so')).map(x=>x.trim().split(/\\s+/).slice(5).join(' ')))];
if(process.versions.node!=='26.13.0'||paths.length!==1)throw Error('UNAPPROVED_RUNTIME');
const support=paths.map(path=>({path,resolved:fs.realpathSync(path),sha256:c.createHash('sha256').update(fs.readFileSync(path)).digest('hex')}));
if(support[0].sha256!=='39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621')throw Error('UNAPPROVED_SUPPORT');
console.log(JSON.stringify({node:process.version,executable:fs.realpathSync(process.execPath),support,sqliteOpened:false,exactKernelBackingIdentityClaimed:false}));"""],child)
if is_r5:
 run('focused',[NODE,'--test','artifacts/rahal/lib/rawEvidence/persistence/physicalFixtureIdentity.node.test.ts'],child)
else:
 run('focused',[NODE,'--test','--test-name-pattern=semantic allocation|Comparator compatibility|Catalog payload binds .*boundedComparator',
  'artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.test.ts',
  'artifacts/rahal/lib/rawEvidence/persistence/resourceCatalogProofA34.node.test.ts'],child)
for label,path in [('node',NODE),('support',LIB)]:
 run(label+'-after-sha256sum',['sha256sum',path])
run('diff-check',['git','--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false',
 '-c','diff.autoRefreshIndex=false','diff','--check'],None)
