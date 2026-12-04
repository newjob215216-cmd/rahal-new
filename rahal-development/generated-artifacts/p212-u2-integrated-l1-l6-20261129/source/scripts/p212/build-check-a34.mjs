// A35 affected-source builds only. Historical A34 version is retained in its ZIP.
// Never starts actors, loads the interposer, opens SQLite or runs acceptance.
import {mkdirSync,readFileSync,writeFileSync,existsSync,statSync,copyFileSync} from 'node:fs';
import {resolve,dirname,relative} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {sourceIdentity} from './source-identity.mjs';
const out=process.argv[2]??'generated-artifacts/p212-a35/build-final';
if(!/^generated-artifacts\/p212-a35\/build-[a-z0-9-]+$/.test(out))throw Error('ISOLATED_A35_BUILD_OUTPUT_REQUIRED');
mkdirSync(out,{recursive:false});
const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:'/tmp',GIT_OPTIONAL_LOCKS:'0'};
const records=[],start=sourceIdentity();
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const reuse=process.argv[3];
if(reuse&&!/^generated-artifacts\/p212-a35\/build-[a-z0-9-]+$/.test(reuse))throw Error('A35_REUSE_PATH');
const previous=reuse?JSON.parse(readFileSync(reuse+'/receipt.json','utf8')):null;
writeFileSync(`${out}/source-manifest-before.json`,JSON.stringify(start,null,2)+'\n');
function run(label,args,scopedEnv=env){
  if('LD_PRELOAD' in scopedEnv)throw Error('PRELOAD_FORBIDDEN');
  const old=previous?.records.find(r=>r.label===label);
  const translate=p=>reuse?p.replaceAll(reuse,out):p;
  if(old?.exitCode===0&&Object.keys(old.inputHashes??{}).length&&
    JSON.stringify((old.requestedCommand??old.command).map(translate))===JSON.stringify(args)&&
    Object.entries(old.inputHashes).every(([path,digest])=>existsSync(translate(path))&&hash(translate(path))===digest)&&
    hash(`${reuse}/${label}.stdout`)===old.stdoutSHA256&&hash(`${reuse}/${label}.stderr`)===old.stderrSHA256){
    for(const suffix of ['stdout','stderr','dependencies.stdout','dependencies.stderr'])
      if(existsSync(`${reuse}/${label}.${suffix}`))copyFileSync(`${reuse}/${label}.${suffix}`,`${out}/${label}.${suffix}`);
    let artifact=old.artifact;
    if(artifact){
      const target=translate(artifact.path);
      if(hash(artifact.path)!==artifact.sha256)throw Error('REUSED_ARTIFACT_CHANGED');
      copyFileSync(artifact.path,target);artifact={...artifact,path:target};
    }
    records.push({...old,artifact,requestedCommand:args,
      inputHashes:Object.fromEntries(Object.entries(old.inputHashes).map(([p,d])=>[translate(p),d])),
      reusedFrom:{receipt:reuse+'/receipt.json',sourceIdentity:previous.sourceIdentity,
        inputBytesStillMatch:true,originalCommand:old.command}});
    return true;
  }
  const inputs=new Set(args.filter(p=>existsSync(p)&&statSync(p).isFile()));
  if(label==='a35-new-source-checks'||label==='export-matrices'){
    const visit=path=>{
      path=relative(process.cwd(),resolve(path));if(inputs.has(path+'.visited'))return;
      inputs.add(path+'.visited');inputs.add(path);
      const source=readFileSync(path,'utf8');
      for(const m of source.matchAll(/(?:from\s*|import\s*\()\s*['"]([^'"]+)['"]/g))
        if(m[1].startsWith('.')){
          const dependency=relative(process.cwd(),resolve(dirname(path),m[1]));
          if(existsSync(dependency)&&statSync(dependency).isFile())visit(dependency);
        }
    };
    visit(args.find(p=>p.endsWith('.ts')));
    for(const path of [...inputs])if(path.endsWith('.visited'))inputs.delete(path);
  }
  let dependencyDiscovery=null;
  if(args[0]==='cc'&&args.some(p=>p.endsWith('.c'))){
    const source=args.find(p=>p.endsWith('.c'));
    const command=['cc',...args.filter(p=>p.startsWith('-I')||p.startsWith('-D')),'-MM',source];
    const p=spawnSync(command[0],command.slice(1),{env,encoding:'utf8',timeout:30000});
    writeFileSync(`${out}/${label}.dependencies.stdout`,p.stdout??'');
    writeFileSync(`${out}/${label}.dependencies.stderr`,p.stderr??'');
    dependencyDiscovery={command,exitCode:p.status};
    if(p.status!==0)throw Error('C_DEPENDENCY_DISCOVERY_FAILED:'+label);
    for(const path of p.stdout.replace(/\\\n/g,' ').replace(/^[^:]+:\s*/,'').trim().split(/\s+/))inputs.add(path);
  }
  if(label==='changed-u2-types'){
    const command=[...args,'--listFilesOnly'],p=spawnSync(command[0],command.slice(1),{env,encoding:'utf8',timeout:60000});
    writeFileSync(`${out}/${label}.dependencies.stdout`,p.stdout??'');
    writeFileSync(`${out}/${label}.dependencies.stderr`,p.stderr??'');
    dependencyDiscovery={command,exitCode:p.status};
    for(const path of (p.stdout??'').trim().split('\n'))
      if(existsSync(path)&&statSync(path).isFile())inputs.add(relative(process.cwd(),resolve(path)));
  }
  const inputHashes=Object.fromEntries([...inputs].sort().map(path=>[path,hash(path)]));
  const p=spawnSync(args[0],args.slice(1),{env:scopedEnv,encoding:'utf8',timeout:120000});
  writeFileSync(`${out}/${label}.stdout`,p.stdout??'');writeFileSync(`${out}/${label}.stderr`,p.stderr??String(p.error??''));
  const output=args.indexOf('-o'),artifact=output>=0&&existsSync(args[output+1])?args[output+1]:null;
  records.push({label,command:args,exitCode:p.status,error:p.error?.message??null,dependencyDiscovery,inputHashes,
    artifact:artifact?{path:artifact,sha256:hash(artifact),bytes:statSync(artifact).size}:null,
    stdoutSHA256:hash(`${out}/${label}.stdout`),stderrSHA256:hash(`${out}/${label}.stderr`),
    warningLines:(p.stderr??'').split('\n').filter(line=>/\bwarning:/i.test(line)),
    inputsUnchanged:Object.entries(inputHashes).every(([path,before])=>hash(path)===before)});
  return p.status===0;
}
const native='artifacts/rahal/lib/rawEvidence/persistence/';
const includes='generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node';
const flags=['-std=c11','-O2','-Wall','-Wextra','-Werror'];
run('compiler-version',['cc','--version']);
run('typescript-version',['pnpm','exec','tsc','--version']);
run('python-version',['python','--version']);
run('guardian',['cc',...flags,native+'inspectionGuardianA27.node.c','-o',out+'/guardian','-ldl']);
run('tracer',['cc',...flags,native+'runtimeTraceA28.node.c','-o',out+'/tracer']);
run('lease',['cc',...flags,'-fPIC','-shared','-I'+includes,native+'inspectionLeaseA27.node.c','-o',out+'/lease.node','-ldl','-pthread']);
for(const [name,extra] of [['guardian',[]],['tracer',['-DA34_TRACE']]]){
  if(run(name+'-layout-build',['cc',...flags,...extra,'scripts/p212/native-layout-a34.c','-o',out+'/'+name+'-layout','-ldl']))
    run(name+'-layout',[out+'/'+name+'-layout']);
}
if(run('abi-v1-build',['cc',...flags,'-DA35_REGISTRY_REFUSAL','scripts/p212/native-layout-a34.c','-o',out+'/abi-v1-refusal','-ldl']))
  run('abi-v1-refusal',[out+'/abi-v1-refusal']);
const python=['mapping-forensic-a34.py','executed-images-a34.py','external-build-a34.py','package-checkpoint-a34.py'];
for(const name of python)run('parse-'+name,['python','-c',
  "import ast,pathlib,sys;p=pathlib.Path(sys.argv[1]);ast.parse(p.read_text());print('Parsed',p)",'scripts/p212/'+name]);
for(const name of ['runtime-snapshot-a34.mjs','build-check-a34.mjs'])run('parse-'+name,['node','--check','scripts/p212/'+name]);
run('changed-u2-types',['pnpm','exec','tsc','--strict','--noEmit','--allowImportingTsExtensions','--moduleResolution','bundler',
  '--module','esnext','--target','es2022','--skipLibCheck','--esModuleInterop','--typeRoots','artifacts/rahal/node_modules/@types',
  '--types','node','--lib','es2022',...['mappingEvidenceA33','runtimeClosureA28','resourceProofA34','inspectionMemory',
    'catalogAcquireA28','boundedComparator','boundedObservation'].map(name=>native+name+'.node.ts'),
  'scripts/p212/source-check-a34.ts','scripts/p212/export-matrices-a34.ts']);
const node='generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node';
const support='/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1';
function identities(stage){
  return [[node,'0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b'],
    [support,'39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621']].map(([path,expected])=>{
      const label=stage+'-'+(path===node?'node':'support');
      const okay=run(label,['sha256sum',path]),other=readFileSync(`${out}/${label}.stdout`,'utf8').split(/\s+/)[0];
      const digest=hash(path),matched=okay&&other===expected&&digest===expected;
      records.push({label:label+'-identity',exitCode:matched?0:1,path,sha256:digest,sha256sum:other});
      return matched;
    }).every(Boolean);
}
if(identities('before')){
  const scoped={...env,LD_LIBRARY_PATH:support.slice(0,support.lastIndexOf('/'))};
  run('a35-new-source-checks',[node,'--experimental-strip-types','scripts/p212/source-check-a34.ts','--a35-only'],scoped);
  run('export-matrices',[node,'--experimental-strip-types','scripts/p212/export-matrices-a34.ts',out],scoped);
  identities('after');
}
run('executed-image-ledger',['python','scripts/p212/executed-images-a34.py']);
const identity=sourceIdentity(),stable=identity.sha256===start.sha256;
writeFileSync(`${out}/source-manifest.json`,JSON.stringify(identity,null,2)+'\n');
const receipt={sourceIdentity:identity.sha256,sourceEntries:Object.keys(identity.files).length,sourceStableDuringChecks:stable,
  records,unchangedChecksRerun:false,unchangedCatalogReaderBuild:'REUSED_VERIFIED_A34_INPUTS',
  SQLiteOpened:false,actorsStarted:false,interposerLoaded:false,integratedQualification:'DEFERRED',
  applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',accounting:{complete:false},
  U1:'CLOSED',U2:'OPEN',U3:'NOT_ACTIVATED',U4:'NOT_ACTIVATED'};
writeFileSync(`${out}/receipt.json`,JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify({sourceIdentity:receipt.sourceIdentity,sourceEntries:receipt.sourceEntries,stable,
  records:records.map(({label,exitCode,warningLines})=>({label,exitCode,warningLines}))},null,2));
process.exitCode=!stable||records.some(r=>r.exitCode!==0||r.inputsUnchanged===false)?1:0;
