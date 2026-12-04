"""Read-only final source/tooling checks; no suite or application execution."""
from pathlib import Path
import hashlib,json,os,subprocess
OUT=Path(__file__).resolve().parent
CHECKS=OUT/'final-checks'
CHECKS.mkdir(exist_ok=False)
sha=lambda b:hashlib.sha256(b).hexdigest()
env={k:os.environ[k] for k in ['PATH','HOME','LANG','LC_ALL','TZ'] if k in os.environ}
env.update(CI='true',NODE_ENV='test')
def run(name,args,environment=env):
 p=subprocess.run(args,env=environment,capture_output=True)
 (CHECKS/(name+'.stdout')).write_bytes(p.stdout);(CHECKS/(name+'.stderr')).write_bytes(p.stderr)
 (CHECKS/(name+'.json')).write_text(json.dumps({'command':args,'exitCode':p.returncode,
  'stdoutSHA256':sha(p.stdout),'stderrSHA256':sha(p.stderr)},indent=2))
 print(name,p.returncode);assert p.returncode==0,p.stderr.decode()
 return p
run('types',['node',str(OUT/'check.mjs'),'catalogAllocationProof.node.ts','catalogAllocationProof.node.test.ts',
 'resourceCatalogProofA34.node.ts','resourceCatalogProofA34.node.test.ts','resourceProofA34.node.ts',
 'physicalFixtureIdentity.node.ts','physicalFixtureIdentity.node.test.ts','physicalCatalogFile.node.test.ts'])
run('mirrors',['python3','-B','scripts/ci/sync_skills.py','--check'])
run('inventory',['node','--input-type=module','-e',
 "import fs from 'node:fs';import{inventory402}from'./scripts/p212/allocation-inventory-a402.mjs';"+
 "const r=inventory402();fs.writeFileSync('"+str(OUT.relative_to(Path.cwd()))+
 "/allocation-inventory-final.json',JSON.stringify(r,null,2)+'\\n',{flag:'wx'});"+
 "console.log(JSON.stringify({sites:r.sites.length,reviewed:r.sites.filter(s=>s.reviewed).length,missing:r.missing,errors:r.errors,inventoryComplete:r.inventoryComplete,admission:r.admission}));"+
 "if(r.missing.length||r.errors.length||r.inventoryComplete||r.admission!=='REFUSED')throw Error('INVENTORY_EVIDENCE');"])
run('after-capture',['python3','-B',str(OUT/'evidence.py'),'after'],None)
for n in [0,1]:
 run('manifest-'+str(n),['python3','-B','scripts/rahal_source_manifest.py','verify','--manifest',str(OUT/f'after-manifest-{n}.json')],None)
run('diff-check',['git','--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false',
 '-c','diff.autoRefreshIndex=false','diff','--check'],None)
for folder in ['checks-attempt3','checks-r5']:
 loaded=json.loads((OUT/folder/'loaded-runtime.stdout').read_text())
 expected=Path('/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1').resolve()
 assert len(loaded['support'])==1 and loaded['support'][0]['resolved']==str(expected)
 assert sha(expected.read_bytes())==loaded['support'][0]['sha256']=='39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621'
(CHECKS/'support-path-binding.json').write_text(json.dumps({'exactResolvedPath':str(expected),
 'bothLoadedRuntimeReceiptsMatch':True,'exactKernelBackingIdentityClaimed':False},indent=2))
